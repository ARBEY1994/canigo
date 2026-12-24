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
    return this.prisma.walker.create({ data: input });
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

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.walker.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') {
        throw new NotFoundException('Paseador no encontrado');
      }
      throw e;
    }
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
