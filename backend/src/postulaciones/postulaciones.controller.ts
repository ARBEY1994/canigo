import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { Roles, SesionGuard, Usuario } from '../auth/auth.guard';
import { UseGuards } from '@nestjs/common';
import type { SesionUsuario } from '../auth/auth.tipos';
import { PostulacionesService } from './postulaciones.service';

// F-43 / B-05. El paseador (con su cuenta) se postula; el admin gestiona.
@Controller('v1')
export class PostulacionesController {
  constructor(private readonly service: PostulacionesService) {}

  @Post('postulaciones')
  @UseGuards(SesionGuard)
  @HttpCode(201)
  crear(@Usuario() u: SesionUsuario, @Body() body: unknown) {
    return this.service.crear(u, body);
  }

  @Get('admin/postulaciones')
  @UseGuards(SesionGuard)
  @Roles('admin')
  listar(@Query('estado') estado?: string) {
    return this.service.listar('', estado);
  }

  @Patch('admin/postulaciones/:id')
  @UseGuards(SesionGuard)
  @Roles('admin')
  cambiar(
    @Usuario() admin: SesionUsuario,
    @Param('id') id: string,
    @Body() body: { estado?: string; notas_admin?: string; motivo_rechazo?: string },
  ) {
    return this.service.cambiarEstado(admin, id, body);
  }
}
