import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '../src/generated/prisma/client';

// Unica superviviente del catalogo v0.4 tras la decision #6: las zonas.
describe('Zonas de cobertura (F-04)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });

    await prisma.zona.createMany({
      data: [
        { nombre: 'Chapinero', ciudad: 'Bogota', departamento: 'Cundinamarca' },
        { nombre: 'Suba', ciudad: 'Bogota', departamento: 'Cundinamarca', activo: false },
        { nombre: 'El Poblado', ciudad: 'Medellin', departamento: 'Antioquia' },
      ],
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  it('GET /v1/zonas publico: solo activas, orden departamento+ciudad', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/zonas');
    expect(res.status).toBe(200);
    expect(res.body.siguiente_cursor).toBeNull();
    // orden: Antioquia < Cundinamarca por departamento
    expect(res.body.datos.map((z: { nombre: string }) => z.nombre)).toEqual([
      'El Poblado',
      'Chapinero',
    ]);
    expect(res.body.datos[0]).not.toHaveProperty('activo');
    expect(res.body.datos[0]).not.toHaveProperty('creado_en');
  });

  it('servicios y precios ya no existen (catalogo v0.4 retirado)', async () => {
    const servicios = await request(app.getHttpServer()).get('/api/v1/servicios');
    expect(servicios.status).toBe(404);
    const precios = await request(app.getHttpServer()).get('/api/v1/precios');
    expect(precios.status).toBe(404);
  });
});
