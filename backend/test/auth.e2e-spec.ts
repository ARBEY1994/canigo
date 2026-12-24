import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '../src/generated/prisma/client';

describe('Auth y permisos (B-01/B-02)', () => {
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
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  const correoUnico = () => `t-${randomUUID().slice(0, 8)}@test.com`;

  it('/health responde sin sesion', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('GET /walkers sin sesion -> 401', async () => {
    const res = await request(app.getHttpServer()).get('/api/walkers');
    expect(res.status).toBe(401);
  });

  it('registro crea dueno y sesion validada por /me', async () => {
    const correo = correoUnico();
    const agent = request.agent(app.getHttpServer());
    const reg = await agent
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    expect(reg.status).toBe(201);
    expect(reg.body.rol).toBe('dueno');
    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.correo).toBe(correo);
  });

  it('clave corta -> 400, correo duplicado -> 409', async () => {
    const correo = correoUnico();
    const corto = await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'corta' });
    expect(corto.status).toBe(400);
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    const dup = await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    expect(dup.status).toBe(409);
  });

  it('login con clave incorrecta -> 401', async () => {
    const correo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo, clave: 'no-es-la-clave' });
    expect(res.status).toBe(401);
  });

  it('dueno NO puede escribir walkers (403); admin SI, y es borrado logico', async () => {
    const adminCorreo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo: adminCorreo, clave: 'secreto123' });
    await prisma.user.update({
      where: { correo: adminCorreo },
      data: { rol: 'admin' },
    });

    const duenoCorreo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo: duenoCorreo, clave: 'secreto123' });
    const dueno = request.agent(app.getHttpServer());
    await dueno
      .post('/api/v1/auth/login')
      .send({ correo: duenoCorreo, clave: 'secreto123' });

    const admin = request.agent(app.getHttpServer());
    await admin
      .post('/api/v1/auth/login')
      .send({ correo: adminCorreo, clave: 'secreto123' });

    const walker = {
      nombre: 'Test Walker',
      telefono: '3001234567',
      email: 'tw@test.com',
      zona: 'norte',
      experiencia_anios: 2,
      tiene_auto: false,
      activo: true,
    };
    const crea = await admin.post('/api/walkers').send(walker);
    expect(crea.status).toBe(201);

    const del403 = await dueno.delete(`/api/walkers/${crea.body.id}`);
    expect(del403.status).toBe(403);

    const del = await admin.delete(`/api/walkers/${crea.body.id}`);
    expect(del.status).toBe(204);
    const fila = await prisma.walker.findUnique({ where: { id: crea.body.id } });
    expect(fila).not.toBeNull();
    expect(fila!.activo).toBe(false);
  });

  it('id no numerico -> 400', async () => {
    const admin = request.agent(app.getHttpServer());
    const correo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    await prisma.user.update({ where: { correo }, data: { rol: 'admin' } });
    await admin.post('/api/v1/auth/login').send({ correo, clave: 'secreto123' });
    const res = await admin.get('/api/walkers/abc');
    expect(res.status).toBe(400);
  });

  it('logout invalida la sesion', async () => {
    const agent = request.agent(app.getHttpServer());
    const correo = correoUnico();
    await agent
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    await agent.post('/api/v1/auth/logout');
    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(401);
  });
});
