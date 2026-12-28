import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

export interface Dinero {
  monto: number;
  moneda: 'COP';
}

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

export interface ServicioPublico {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface PrecioPublico {
  id: string;
  servicio_id: string;
  duracion_min: number;
  cantidad_perros: number;
  dinero: Dinero;
}

@Injectable()
export class CatalogoService {
  constructor(private readonly prisma: PrismaService) {}

  // Catalogo publico: solo filas activas y dentro de su ventana de vigencia.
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

  async servicios(): Promise<Listado<ServicioPublico>> {
    const filas = await this.prisma.servicio.findMany({
      where: { AND: [{ activo: true }, enVigencia()] },
      orderBy: { nombre: 'asc' },
    });
    return {
      datos: filas.map(({ id, nombre, descripcion }) => ({
        id,
        nombre,
        descripcion,
      })),
      siguiente_cursor: null,
    };
  }

  async precios(filtro: {
    duracion_min?: string;
    cantidad_perros?: string;
  }): Promise<Listado<PrecioPublico>> {
    const duracion = enteroOpcional(filtro.duracion_min, 'duracion_min');
    const perros = enteroOpcional(filtro.cantidad_perros, 'cantidad_perros');
    const filas = await this.prisma.precio.findMany({
      where: {
        AND: [
          enVigencia(),
          { servicio: { AND: [{ activo: true }, enVigencia()] } },
          ...(duracion !== undefined ? [{ duracion_min: duracion }] : []),
          ...(perros !== undefined ? [{ cantidad_perros: perros }] : []),
        ],
      },
      orderBy: [{ duracion_min: 'asc' }, { cantidad_perros: 'asc' }],
    });
    return {
      datos: filas.map(({ id, servicio_id, duracion_min, cantidad_perros, monto }) => ({
        id,
        servicio_id,
        duracion_min,
        cantidad_perros,
        dinero: { monto, moneda: 'COP' as const },
      })),
      siguiente_cursor: null,
    };
  }
}

// Precios no tienen bandera propia: su vigencia (y la del servicio) decide.
function enVigencia() {
  const ahora = new Date();
  return {
    AND: [
      { vigencia_desde: { lte: ahora } },
      { OR: [{ vigencia_hasta: null }, { vigencia_hasta: { gt: ahora } }] },
    ],
  };
}

// Igual que el fix de id en walkers: nada de NaN llegando a la BD (contrato seccion 2).
function enteroOpcional(valor: string | undefined, campo: string): number | undefined {
  if (valor === undefined || valor === '') return undefined;
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) {
    throw new BadRequestException(`Datos invalidos: ${campo} debe ser un entero positivo`);
  }
  return n;
}
