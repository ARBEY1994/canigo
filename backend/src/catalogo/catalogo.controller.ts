import { Controller, Get } from '@nestjs/common';
import { CatalogoService, type Listado, type ZonaPublica } from './catalogo.service';

// Cobertura nacional (F-04 y el mapa): unicas piezas del catalogo v0.4 que
// sobrevivieron al pivote. Tarifas y servicios los define cada paseador.
@Controller('v1')
export class CatalogoController {
  constructor(private readonly catalogo: CatalogoService) {}

  @Get('zonas')
  zonas(): Promise<Listado<ZonaPublica>> {
    return this.catalogo.zonas();
  }
}
