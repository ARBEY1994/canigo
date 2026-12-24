import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { COOKIE_SESION, type SesionUsuario } from './auth.tipos';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

function cookieValor(req: Request, nombre: string): string | undefined {
  const raw = req.headers.cookie ?? '';
  for (const parte of raw.split(';')) {
    const [k, ...v] = parte.trim().split('=');
    if (k === nombre) return decodeURIComponent(v.join('='));
  }
  return undefined;
}

/** Requiere sesion valida (cookie httpOnly). Cualquier rol. */
@Injectable()
export class SesionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request & { usuario?: SesionUsuario }>();
    const token = cookieValor(req, COOKIE_SESION);
    if (!token) throw new UnauthorizedException('Inicia sesion para continuar');
    const usuario = await this.auth.verificarSesion(token);
    if (!usuario) throw new UnauthorizedException('Tu sesion expiro, entra de nuevo');
    req.usuario = usuario;

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (roles && !roles.includes(usuario.rol)) {
      throw new ForbiddenException('No tienes permiso para esta accion');
    }
    return true;
  }
}

/** Decorador: inyecta el usuario de la sesion en un handler. */
import { createParamDecorator } from '@nestjs/common';
export const Usuario = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SesionUsuario =>
    ctx.switchToHttp().getRequest().usuario,
);
