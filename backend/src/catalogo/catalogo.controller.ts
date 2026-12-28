import { Controller, Get, Query } from '@nestjs/common';
import {
  CatalogoService,
  type Listado,
  type PrecioPublico,
  type ServicioPublico,
  type ZonaPublica,
} from './catalogo.service';

// F-02/F-03/F-04 consumen este catalogo: publico por contrato (seccion 6.2),
// solo devuelve lo vigente y nunca datos de contacto.
@Controller('v1')
export class CatalogoController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get('zonas')
  zonas(): Promise<Listado<ZonaPublica>> {
    return this.catalogo.zonas();
  }

  @Get('servicios')
  servicios(): Promise<Listado<ServicioPublico>> {
    return this.catalogo.servicios();
  }

  @Get('precios')
  precios(
    @Query('duracion_min') duracionMin?: string,
    @Query('cantidad_perros') cantidadPerros?: string,
  ): Promise<Listado<PrecioPublico>> {
    return this.catalogo.precios({
      duracion_min: duracionMin,
      cantidad_perros: cantidadPerros,
    });
  }
}
