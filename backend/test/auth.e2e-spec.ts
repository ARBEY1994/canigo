import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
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

  it('recuperacion: no revela si el correo existe; formato invalido -> 400', async () => {
    const inventado = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar')
      .send({ correo: 'no-existe-9x@test.com' });
    expect(inventado.status).toBe(200);
    expect(await prisma.passwordReset.count({ where: { user: { correo: 'no-existe-9x@test.com' } } })).toBe(0);
    const malo = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar')
      .send({ correo: 'sin-arroba' });
    expect(malo.status).toBe(400);
  });

  it('recuperacion: token de un uso, cambia la clave y tumba las sesiones', async () => {
    const correo = correoUnico();
    const agent = request.agent(app.getHttpServer());
    const reg = await agent
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123' });
    await agent.post('/api/v1/auth/recuperar').send({ correo });
    const fila = await prisma.passwordReset.findFirstOrThrow({ where: { user: { correo } } });

    // El correo real no sale en tests (sin SMTP); fijamos un token conocido sobre la fila emitida.
    const token = 'f'.repeat(64);
    await prisma.passwordReset.update({
      where: { id: fila.id },
      data: { token_hash: createHash('sha256').update(token).digest('hex') },
    });

    const inventado = await request(app.getHttpServer())
      .post('/api/v1/auth/restablecer')
      .send({ token: 'a'.repeat(64), clave: 'nuevoclave1' });
    expect(inventado.status).toBe(401);
    const corta = await request(app.getHttpServer())
      .post('/api/v1/auth/restablecer')
      .send({ token, clave: 'corta' });
    expect(corta.status).toBe(400);

    const ok = await request(app.getHttpServer())
      .post('/api/v1/auth/restablecer')
      .send({ token, clave: 'nuevoclave1' });
    expect(ok.status).toBe(200);

    // Un solo uso: reutilizar el mismo enlace falla.
    const reuso = await request(app.getHttpServer())
      .post('/api/v1/auth/restablecer')
      .send({ token, clave: 'nuevoclave2' });
    expect(reuso.status).toBe(401);

    // Sesiones viejas fuera y la clave nueva entra.
    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(401);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo, clave: 'nuevoclave1' });
    expect(login.status).toBe(201);
    expect(login.body.id).toBe(reg.body.id);
  });

  it('recuperacion: enlace vencido no sirve', async () => {
    const correo = correoUnico();
    const user = await prisma.user.create({
      data: { correo, password_hash: 'x', rol: 'paseador' },
    });
    const token = 'e'.repeat(64);
    await prisma.passwordReset.create({
      data: {
        user_id: user.id,
        token_hash: createHash('sha256').update(token).digest('hex'),
        expira_en: new Date(Date.now() - 1000),
      },
    });
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/restablecer')
      .send({ token, clave: 'nuevoclave3' });
    expect(res.status).toBe(401);
  });

  it('codigos de respaldo: generar, recuperar clave, un solo uso, audita', async () => {
    const correo = correoUnico();
    const agente = request.agent(app.getHttpServer());
    await agente
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123', rol: 'paseador' });

    const sinSesion = await request(app.getHttpServer())
      .post('/api/v1/paseador/codigos')
      .send({});
    expect(sinSesion.status).toBe(401);

    const gen = await agente.post('/api/v1/paseador/codigos').send({});
    expect(gen.status).toBe(201);
    expect(gen.body.codigos).toHaveLength(6);
    expect(gen.body.codigos[0]).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);

    const malo = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar-codigo')
      .send({ correo, codigo: 'ZZZZZ-ZZZZZ', clave: 'recup12345' });
    expect(malo.status).toBe(401);

    const [usado, siguiente] = gen.body.codigos as string[];
    const ok = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar-codigo')
      .send({ correo, codigo: usado.toLowerCase(), clave: 'recup12345' });
    expect(ok.status).toBe(200);

    const reuso = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar-codigo')
      .send({ correo, codigo: usado, clave: 'recup12345x' });
    expect(reuso.status).toBe(401);

    // Clave nueva entra; la sesion anterior murio.
    const me = await agente.get('/api/v1/auth/me');
    expect(me.status).toBe(401);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ correo, clave: 'recup12345' });
    expect(login.status).toBe(201);

    // El juego sigue vivo: otro codigo intacto funciona.
    const ok2 = await request(app.getHttpServer())
      .post('/api/v1/auth/recuperar-codigo')
      .send({ correo, codigo: siguiente, clave: 'recup67890' });
    expect(ok2.status).toBe(200);

    const auditoria = await prisma.auditLog.findMany({
      where: { accion: 'auth.recuperar_codigo' },
    });
    expect(auditoria).toHaveLength(2);
  });

  it('codigos: el admin repone tras verificacion manual; no-admin 403', async () => {
    const objetivo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo: objetivo, clave: 'secreto123', rol: 'paseador' });

    const duenoCorreo = correoUnico();
    const dueno = request.agent(app.getHttpServer());
    await dueno
      .post('/api/v1/auth/registro')
      .send({ correo: duenoCorreo, clave: 'secreto123' });
    const noAdmin = await dueno.post('/api/v1/admin/codigos').send({ correo: objetivo });
    expect(noAdmin.status).toBe(403);

    const adminCorreo = correoUnico();
    await request(app.getHttpServer())
      .post('/api/v1/auth/registro')
      .send({ correo: adminCorreo, clave: 'secreto123' });
    await prisma.user.update({ where: { correo: adminCorreo }, data: { rol: 'admin' } });
    const admin = request.agent(app.getHttpServer());
    await admin.post('/api/v1/auth/login').send({ correo: adminCorreo, clave: 'secreto123' });

    const emitido = await admin.post('/api/v1/admin/codigos').send({ correo: objetivo });
    expect(emitido.status).toBe(201);
    expect(emitido.body.codigos).toHaveLength(6);

    const fantasma = await admin.post('/api/v1/admin/codigos').send({ correo: 'nadie@test.com' });
    expect(fantasma.status).toBe(404);
  });
});
