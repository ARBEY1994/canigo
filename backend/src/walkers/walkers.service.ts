import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma.service';
import {
  parseWalkerInput,
  type Walker,
  type WalkerInput,
  type WalkerPage,
} from './walker.schema';

@Injectable()
export class WalkersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(limite = 20, cursor?: number): Promise<WalkerPage> {
    const take = Math.min(Math.max(limite || 20, 1), 100);
    const rows = await this.prisma.walker.findMany({
      orderBy: { id: 'desc' },
      take: take + 1,
      ...(cursor !== undefined ? { where: { id: { lt: cursor } } } : {}),
    });
    const datos = rows.slice(0, take);
    return {
      datos,
      siguiente_cursor: rows.length > take ? String(datos[datos.length - 1].id) : null,
    };
  }

  async get(id: number): Promise<Walker> {
    const walker = await this.prisma.walker.findUnique({ where: { id } });
    if (!walker) throw new NotFoundException('Paseador no encontrado');
    return walker;
  }

  async create(body: unknown): Promise<Walker> {
    const input = this.parse(body);
    // Creacion manual del admin = aprobada implicita: nace publicada y con slug.
    const creado = await this.prisma.walker.create({ data: { ...input, estado: 'publicada' } });
    return this.prisma.walker.update({
      where: { id: creado.id },
      data: { slug: `${slugify(creado.nombre) || 'paseador'}-${creado.id}` },
    });
  }

  async update(id: number, body: unknown): Promise<Walker> {
    const input = this.parse(body);
    try {
      return await this.prisma.walker.update({ where: { id }, data: input });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        throw new NotFoundException('Paseador no encontrado');
      }
      throw e;
    }
  }

  // Borrado logico (contrato seccion 2): la fila se desactiva, no se elimina.
  // El borrado fisico llegara con la exportacion/eliminacion de cuenta (B-19).
  async remove(id: number): Promise<void> {
    await this.get(id); // 404 si no existe
    await this.prisma.walker.update({ where: { id }, data: { activo: false } });
  }

  private parse(body: unknown): WalkerInput {
    try {
      return parseWalkerInput(body);
    } catch (e) {
      throw new BadRequestException(
        `Datos invalidos: ${(e as Error).message}`,
      );
    }
  }
}

function slugify(nombre: string): string {
  return nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
