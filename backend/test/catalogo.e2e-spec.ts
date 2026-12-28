import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '../src/generated/prisma/client';

describe('Catalogo publico (Fase 1, B-08)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  let servicioId: string;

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

    const servicio = await prisma.servicio.create({
      data: { nombre: 'paseo-test', descripcion: 'Paseo de prueba' },
    });
    servicioId = servicio.id;
    await prisma.zona.createMany({
      data: [
        { nombre: 'Chapinero', ciudad: 'Bogota' },
        { nombre: 'Suba', ciudad: 'Bogota', activo: false },
        { nombre: 'El Poblado', ciudad: 'Medellin' },
      ],
    });
    const ahora = Date.now();
    await prisma.precio.createMany({
      data: [
        { servicio_id: servicioId, duracion_min: 60, cantidad_perros: 1, monto: 25000 },
        {
          servicio_id: servicioId,
          duracion_min: 60,
          cantidad_perros: 2,
          monto: 34000,
          vigencia_desde: new Date(ahora + 60_000), // futura: no vigente
        },
        {
          servicio_id: servicioId,
          duracion_min: 30,
          cantidad_perros: 1,
          monto: 18000,
          vigencia_hasta: new Date(ahora - 60_000), // expirada: no vigente
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  it('GET /v1/zonas publico: solo activas, orden ciudad+nombre', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/zonas');
    expect(res.status).toBe(200);
    expect(res.body.siguiente_cursor).toBeNull();
    // orden: Bogota < Medellin por ciudad
    expect(res.body.datos.map((z: { nombre: string }) => z.nombre)).toEqual([
      'Chapinero',
      'El Poblado',
    ]);
    expect(res.body.datos[0]).not.toHaveProperty('activo');
  });

  it('GET /v1/servicios publico: sin datos internos', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/servicios');
    expect(res.status).toBe(200);
    const servicio = res.body.datos.find((s: { nombre: string }) => s.nombre === 'paseo-test');
    expect(servicio.descripcion).toBe('Paseo de prueba');
    expect(servicio).not.toHaveProperty('activo');
    expect(servicio).not.toHaveProperty('vigencia_desde');
  });

  it('GET /v1/precios: solo vigentes y dinero como {monto, moneda}', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/precios');
    expect(res.status).toBe(200);
    expect(res.body.datos).toHaveLength(1);
    expect(res.body.datos[0]).toMatchObject({
      duracion_min: 60,
      cantidad_perros: 1,
      dinero: { monto: 25000, moneda: 'COP' },
    });
  });

  it('filtros duracion_min y cantidad_perros; valores invalidos -> 400', async () => {
    const ok = await request(app.getHttpServer())
      .get('/api/v1/precios')
      .query({ duracion_min: 60, cantidad_perros: 1 });
    expect(ok.body.datos).toHaveLength(1);
    const vacio = await request(app.getHttpServer())
      .get('/api/v1/precios')
      .query({ cantidad_perros: 9 });
    expect(vacio.body.datos).toHaveLength(0);
    const malo = await request(app.getHttpServer())
      .get('/api/v1/precios')
      .query({ duracion_min: 'abc' });
    expect(malo.status).toBe(400);
  });
});
