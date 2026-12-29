import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma.service';
import type { SesionUsuario } from './auth.tipos';

const DIA_MS = 24 * 60 * 60 * 1000;
const DURACION_SESION = 14 * DIA_MS;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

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
}
