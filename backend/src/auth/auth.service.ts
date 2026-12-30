import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import { NotificarService } from '../notificar/notificar.service';
import type { SesionUsuario } from './auth.tipos';

const DIA_MS = 24 * 60 * 60 * 1000;
const DURACION_SESION = 14 * DIA_MS;
const DURACION_RESET_MS = 60 * 60 * 1000; // el enlace de recuperacion vive 1 hora

// El token se guarda solo como sha256: nadie lee enlaces validos de la tabla.
const sha256 = (v: string) => createHash('sha256').update(v).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificar: NotificarService,
  ) {}

  async registrar(correo: string, clave: string, rol: 'dueno' | 'paseador' = 'dueno') {
    const password_hash = await hash(clave);
    try {
      const user = await this.prisma.user.create({
        data: { correo, password_hash, rol },
      });
      return { id: user.id, correo: user.correo, rol: user.rol };
    } catch (e: any) {
      if (e?.code === 'P2002') {
        throw new ConflictException('Ese correo ya esta registrado');
      }
      throw e;
    }
  }

  async login(correo: string, clave: string): Promise<string> {
    const user = await this.prisma.user.findUnique({ where: { correo } });
    // Mensaje uniforme para no revelar si el correo existe o no (BN-02).
    let valido = false;
    if (user) {
      valido = await verify(user.password_hash, clave).catch(() => false);
    }
    if (!user || !valido) {
      throw new UnauthorizedException('Correo o clave incorrectos');
    }
    const sesionId = randomUUID();
    await this.prisma.session.create({
      data: {
        id: sesionId,
        user_id: user.id,
        expira_en: new Date(Date.now() + DURACION_SESION),
      },
    });
    return sesionId;
  }

  async verificarSesion(sesionId: string): Promise<SesionUsuario | null> {
    const sesion = await this.prisma.session.findUnique({
      where: { id: sesionId },
      include: { user: true },
    });
    if (!sesion || sesion.expira_en < new Date()) return null;
    return {
      id: sesion.user.id,
      correo: sesion.user.correo,
      rol: sesion.user.rol,
      sesion_id: sesion.id,
    };
  }

  async cerrarSesion(sesionId: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { id: sesionId } });
  }

  // B-01: olvide mi clave. Responde igual exista o no el correo (no revela
  // cuentas). El enlace sale por correo; sin SMTP queda loggeado y no pasa nada.
  async solicitarRecuperacion(correo: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { correo } });
    if (!user) return;
    const token = randomBytes(32).toString('hex');
    // Un solo enlace vivo por cuenta: el anterior se rinde.
    await this.prisma.passwordReset.updateMany({
      where: { user_id: user.id, usado_en: null },
      data: { usado_en: new Date() },
    });
    await this.prisma.passwordReset.create({
      data: {
        user_id: user.id,
        token_hash: sha256(token),
        expira_en: new Date(Date.now() + DURACION_RESET_MS),
      },
    });
    const base = process.env.FRONT_URL ?? 'http://localhost:3000';
    await this.notificar.recuperarClave(user.correo, `${base}/restablecer?token=${token}`);
  }

  async restablecerClave(
    token: string,
    clave: string,
  ): Promise<{ ok: true }> {
    if (clave.length < 8) {
      throw new BadRequestException('La clave debe tener al menos 8 caracteres');
    }
    const fila = await this.prisma.passwordReset.findUnique({
      where: { token_hash: sha256(token ?? '') },
    });
    if (!fila || fila.usado_en || fila.expira_en < new Date()) {
      throw new UnauthorizedException('Enlace invalido o vencido');
    }
    const password_hash = await hash(clave);
    // En transaccion: clave nueva, token quemado y TODAS las sesiones viejas fuera.
    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: fila.user_id },
        data: { password_hash },
      }),
      this.prisma.passwordReset.update({
        where: { id: fila.id },
        data: { usado_en: new Date() },
      }),
      this.prisma.session.deleteMany({ where: { user_id: fila.user_id } }),
    ]);
    return { ok: true };
  }
}
