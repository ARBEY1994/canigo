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

  it('GET /v1/admin/paseadores sin sesion -> 401', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/admin/paseadores');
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

  it('dueno NO ve el listado admin (403); admin SI (200)', async () => {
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

    const denegado = await dueno.get('/api/v1/admin/paseadores');
    expect(denegado.status).toBe(403);
    const lista = await admin.get('/api/v1/admin/paseadores');
    expect(lista.status).toBe(200);
    expect(Array.isArray(lista.body)).toBe(true);
  });

  it('id no numerico -> 400', async () => {
    const admin = request.agent(app.getHttpServer());
    const correo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    await prisma.user.update({ where: { correo }, data: { rol: 'admin' } });
    await admin.post('/api/v1/auth/login').send({ correo, clave: 'secreto123' });
    const res = await admin.patch('/api/v1/admin/paseadores/abc').send({ estado: 'suspendida', motivo: 'x' });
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
