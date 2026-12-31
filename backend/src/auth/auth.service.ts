import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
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

// Codigos de respaldo: alfabeto sin caracteres confusibles (0/O, 1/I/L).
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MAX_INTENTOS_RECUPERACION = 5;
const VENTANA_INTENTOS_MS = 60 * 60 * 1000;

function crearCodigo(): string {
  const bytes = randomBytes(10);
  let s = '';
  for (const b of bytes) s += ALFABETO[b % ALFABETO.length];
  return `${s.slice(0, 5)}-${s.slice(5)}`;
}

// Anti-fuerza-bruta del codigo (5 intentos/hora por correo). En memoria:
// basta para una instancia; con otra detras del balanceador, mover a Redis.
const intentosRecuperacion = new Map<string, { n: number; desde: number }>();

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

  // --- Codigos de respaldo (recuperacion sin correo) ---

  // Regenera el juego: invalida los anteriores. Se muestran UNA sola vez.
  async generarCodigos(usuarioId: string): Promise<string[]> {
    await this.prisma.recoveryCode.deleteMany({ where: { user_id: usuarioId } });
    const planos = Array.from({ length: 6 }, crearCodigo);
    await this.prisma.recoveryCode.createMany({
      data: await Promise.all(
        planos.map(async (codigo) => ({ user_id: usuarioId, token_hash: await hash(codigo) })),
      ),
    });
    return planos;
  }

  async recuperarConCodigo(correo: string, codigo: string, clave: string) {
    const normalizado = correo.trim().toLowerCase();
    const intentos = intentosRecuperacion.get(normalizado);
    if (intentos && Date.now() - intentos.desde < VENTANA_INTENTOS_MS && intentos.n >= MAX_INTENTOS_RECUPERACION) {
      throw new HttpException(
        { codigo: 'demasiados_intentos', mensaje: 'Espera una hora e intentalo de nuevo.' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    if (clave.length < 8) {
      throw new BadRequestException('La clave debe tener al menos 8 caracteres');
    }
    const invalido = new UnauthorizedException('Correo o codigo incorrectos');
    const user = await this.prisma.user.findUnique({ where: { correo: normalizado } });
    if (!user) {
      this.registrarIntentoFallido(normalizado);
      throw invalido;
    }
    const activos = await this.prisma.recoveryCode.findMany({
      where: { user_id: user.id, usada_en: null },
      orderBy: { creada_en: 'asc' },
    });
    const presentado = (codigo ?? '').trim().toUpperCase();
    let usado = null;
    for (const fila of activos) {
      if (await verify(fila.token_hash, presentado).catch(() => false)) {
        usado = fila;
        break;
      }
    }
    if (!usado) {
      this.registrarIntentoFallido(normalizado);
      throw invalido;
    }
    const password_hash = await hash(clave);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { password_hash } }),
      this.prisma.recoveryCode.update({ where: { id: usado.id }, data: { usada_en: new Date() } }),
      this.prisma.session.deleteMany({ where: { user_id: user.id } }),
    ]);
    intentosRecuperacion.delete(normalizado);
    await this.prisma.auditLog.create({
      data: { actor_user_id: null, accion: 'auth.recuperar_codigo', objetivo: `user:${user.id}` },
    });
    void this.notificar.avisoRecuperacion(user.correo);
    return { ok: true };
  }

  private registrarIntentoFallido(correo: string): void {
    const v = intentosRecuperacion.get(correo);
    if (!v || Date.now() - v.desde > VENTANA_INTENTOS_MS) {
      intentosRecuperacion.set(correo, { n: 1, desde: Date.now() });
    } else {
      v.n += 1;
    }
  }
}
