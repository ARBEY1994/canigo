import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { Roles, SesionGuard, Usuario } from './auth.guard';
import { COOKIE_SESION, type SesionUsuario } from './auth.tipos';
import { UseGuards } from '@nestjs/common';

const DURACION_COOKIE_MS = 14 * 24 * 60 * 60 * 1000;

function opcionesCookie() {
  return {
    httpOnly: true, // JS del navegador no puede leerla (XSS no roba la sesion)
    sameSite: 'lax' as const, // mitiga CSRF en POSTs cross-site
    secure: process.env.NODE_ENV === 'production', // solo https en produccion
    path: '/',
    maxAge: DURACION_COOKIE_MS,
  };
}

function credenciales(body: any): { correo: string; clave: string } {
  const correo =
    typeof body?.correo === 'string' ? body.correo.trim().toLowerCase() : '';
  const clave = typeof body?.clave === 'string' ? body.clave : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new BadRequestException('Correo invalido');
  }
  if (clave.length < 8) {
    throw new BadRequestException('La clave debe tener al menos 8 caracteres');
  }
  return { correo, clave };
}

@Controller('v1/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('registro')
  @HttpCode(201)
  async registro(@Body() body: any, @Res({ passthrough: true }) res: Response) {
    const { correo, clave } = credenciales(body);
    // v0.5: el paseador crea SU cuenta; admin no se autorregistra.
    const rol = body?.rol === 'paseador' ? 'paseador' : 'dueno';
    const usuario = await this.auth.registrar(correo, clave, rol);
    const sesionId = await this.auth.login(correo, clave);
    res.cookie(COOKIE_SESION, sesionId, opcionesCookie());
    return usuario;
  }

  @Post('login')
  async login(@Body() body: any, @Res({ passthrough: true }) res: Response) {
    const { correo, clave } = credenciales(body);
    const sesionId = await this.auth.login(correo, clave);
    res.cookie(COOKIE_SESION, sesionId, opcionesCookie());
    const u = await this.auth.verificarSesion(sesionId);
    return { id: u!.id, correo: u!.correo, rol: u!.rol };
  }

  // B-01: recuperacion de clave (publico; no revela si el correo existe).
  @Post('recuperar')
  @HttpCode(200)
  async recuperar(@Body() body: any) {
    const correo =
      typeof body?.correo === 'string' ? body.correo.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      throw new BadRequestException('Correo invalido');
    }
    await this.auth.solicitarRecuperacion(correo);
    return { ok: true };
  }

  @Post('restablecer')
  @HttpCode(200)
  async restablecer(@Body() body: any) {
    const token = typeof body?.token === 'string' ? body.token.trim() : '';
    const clave = typeof body?.clave === 'string' ? body.clave : '';
    await this.auth.restablecerClave(token, clave);
    return { ok: true };
  }

  // Modelo de codigos de respaldo: correo + codigo + clave nueva, sin correo.
  @Post('recuperar-codigo')
  @HttpCode(200)
  async recuperarCodigo(@Body() body: any) {
    const correo =
      typeof body?.correo === 'string' ? body.correo.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      throw new BadRequestException('Correo invalido');
    }
    const codigo = typeof body?.codigo === 'string' ? body.codigo : '';
    const clave = typeof body?.clave === 'string' ? body.clave : '';
    return this.auth.recuperarConCodigo(correo, codigo, clave);
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw = req.headers.cookie ?? '';
    const parte = raw
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${COOKIE_SESION}=`));
    if (parte) {
      await this.auth.cerrarSesion(decodeURIComponent(parte.split('=')[1] ?? ''));
    }
    res.clearCookie(COOKIE_SESION);
    return { ok: true };
  }

  @Get('me')
  @UseGuards(SesionGuard)
  @Roles('dueno', 'paseador', 'admin')
  yo(@Usuario() u: SesionUsuario) {
    return u;
  }
}
