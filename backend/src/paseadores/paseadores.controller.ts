import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { Roles, SesionGuard, Usuario } from '../auth/auth.guard';
import { COOKIE_SESION } from '../auth/auth.tipos';
import type { SesionUsuario } from '../auth/auth.tipos';
import { PaseadoresService } from './paseadores.service';

@Controller('v1')
export class PaseadoresController {
  constructor(private readonly service: PaseadoresService) {}

  // ---- Directorio publico (F-41/F-42): sin sesion, solo perfiles publicados ----

  @Get('paseadores')
  listado(
    @Query('ciudad') ciudad?: string,
    @Query('q') q?: string,
    @Query('limite') limite?: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.service.listado({ ciudad, q, limite, cursor });
  }

  @Get('paseadores/:slug')
  perfil(
    @Param('slug') slug: string,
    @Query('muestra_contacto') muestraContacto?: string,
  ) {
    return this.service.perfil(slug, muestraContacto === 'si');
  }

  // B-35: el dueño-visitante reporta sin tener cuenta.
  @Post('reportes')
  @HttpCode(201)
  reportar(@Body() body: Record<string, unknown>) {
    return this.service.reportar(body);
  }

  // ---- Area del paseador (F-44) ----

  @Get('paseador/perfil')
  @UseGuards(SesionGuard)
  @Roles('paseador')
  miPerfil(@Usuario() u: SesionUsuario) {
    return this.service.miPerfil(u);
  }

  @Patch('paseador/perfil')
  @UseGuards(SesionGuard)
  @Roles('paseador')
  actualizar(@Usuario() u: SesionUsuario, @Body() body: Record<string, unknown>) {
    return this.service.actualizarPerfil(u, body);
  }

  // B-19: cierre de cuenta voluntario (supresion Ley 1581; registro SIC 2 anios).
  @Delete('paseador/cuenta')
  @UseGuards(SesionGuard)
  @Roles('paseador')
  async cerrarCuenta(
    @Usuario() u: SesionUsuario,
    @Res({ passthrough: true }) res: Response,
  ) {
    const r = await this.service.darBaja(u);
    res.clearCookie(COOKIE_SESION);
    return r;
  }

  // Codigos de respaldo: el paseador se genera su propio juego desde su area.
  @Post('paseador/codigos')
  @UseGuards(SesionGuard)
  @Roles('paseador')
  misCodigos(@Usuario() u: SesionUsuario) {
    return this.service.generarMisCodigos(u);
  }

  // ---- Administracion (F-45) ----

  @Get('admin/paseadores')
  @UseGuards(SesionGuard)
  @Roles('admin')
  listadoAdmin() {
    return this.service.listarParaAdmin();
  }

  @Patch('admin/paseadores/:id')
  @UseGuards(SesionGuard)
  @Roles('admin')
  cambiarEstado(
    @Usuario() admin: SesionUsuario,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { estado?: string; motivo?: string },
  ) {
    return this.service.cambiarEstadoPaseador(admin, id, body);
  }

  @Get('admin/reportes')
  @UseGuards(SesionGuard)
  @Roles('admin')
  reportes(@Query('estado') estado?: string) {
    return this.service.listarReportes('', estado);
  }

  @Patch('admin/reportes/:id')
  @UseGuards(SesionGuard)
  @Roles('admin')
  cerrarReporte(
    @Usuario() admin: SesionUsuario,
    @Param('id') id: string,
    @Body() body: { resultado?: string },
  ) {
    return this.service.cerrarReporte(admin, id, body?.resultado ?? '');
  }

  // B-31: descarga del registro de oferentes para la SIC (auditada).
  @Get('admin/registro-sic.csv')
  @UseGuards(SesionGuard)
  @Roles('admin')
  async registroSic(@Usuario() admin: SesionUsuario, @Res({ passthrough: true }) res: Response) {
    const { cuerpo, nombre_archivo } = await this.service.exportarRegistroSic(admin);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${nombre_archivo}"`);
    return cuerpo;
  }

  // B-19: purga de bajas con mas de 2 anos (decision 5). La llama el cron o el admin.
  @Post('admin/purga-bajas')
  @UseGuards(SesionGuard)
  @Roles('admin')
  purgarBajas() {
    return this.service.purgarBajas();
  }

  // Reposicion de codigos tras verificacion manual de identidad.
  @Post('admin/codigos')
  @UseGuards(SesionGuard)
  @Roles('admin')
  emitirCodigos(
    @Usuario() admin: SesionUsuario,
    @Body() body: { correo?: string },
  ) {
    return this.service.emitirCodigosPara(admin, body?.correo ?? '');
  }
}
