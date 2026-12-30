import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export interface Listado<T> {
  datos: T[];
  siguiente_cursor: string | null;
}

export interface ZonaPublica {
  id: string;
  nombre: string;
  ciudad: string;
  departamento: string | null;
}

@Injectable()
export class CatalogoService {
  constructor(private readonly prisma: PrismaService) {}

  // Zonas publicas: solo activas, orden departamento+ciudad+nombre.
  async zonas(): Promise<Listado<ZonaPublica>> {
    const filas = await this.prisma.zona.findMany({
      where: { activo: true },
      orderBy: [{ departamento: 'asc' }, { ciudad: 'asc' }, { nombre: 'asc' }],
    });
    return {
      datos: filas.map(({ id, nombre, ciudad, departamento }) => ({
        id,
        nombre,
        ciudad,
        departamento,
      })),
      siguiente_cursor: null,
    };
  }
}
