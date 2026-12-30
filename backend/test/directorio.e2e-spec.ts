import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '../src/generated/prisma/client';

// Contrato v0.5: el paseador se registra y postula solo; el admin aprueba,
// el perfil sale al directorio y puede suspenderse con motivo.
describe('Directorio de paseadores (F-41..F-45)', () => {
  let app: INestApplication;
  let prisma: PrismaClient;
  const http = () => app.getHttpServer();
  const correoUnico = () => `d-${randomUUID().slice(0, 8)}@test.com`;

  let paseador: request.Agent;
  let admin: request.Agent;
  let slug = '';
  let walkerId = 0;
  let postulacionId = '';

  const postulacionBase = (email: string) => ({
    nombre: 'Ana Perrez',
    telefono: '3001112233',
    email,
    ciudad: 'Bogotá',
    zona: 'Chapinero',
    experiencia_anios: 3,
    tiene_auto: true,
    bio: 'Paseadora de barrio',
    documento_tipo: 'C.C.',
    documento_numero: '1023456789',
    direccion_notificaciones: 'Calle 60 #12-34',
    max_perros: 4,
    tiene_primeros_auxilios: true,
    declara_sin_sanciones: true,
    terminos_aceptados: true,
    terminos_version: 'v1-test',
  });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
    paseador = request.agent(http());

    const correoAdmin = correoUnico();
    await request(http()).post('/api/v1/auth/registro').send({ correo: correoAdmin, clave: 'secreto123' });
    await prisma.user.update({ where: { correo: correoAdmin }, data: { rol: 'admin' } });
    admin = request.agent(http());
    await admin.post('/api/v1/auth/login').send({ correo: correoAdmin, clave: 'secreto123' });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  it('el paseador crea SU cuenta con rol paseador', async () => {
    const correo = correoUnico();
    const reg = await request(http())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123', rol: 'paseador' });
    expect(reg.status).toBe(201);
    expect(reg.body.rol).toBe('paseador');
    const login = await paseador.post('/api/v1/auth/login').send({ correo, clave: 'secreto123' });
    expect([200, 201]).toContain(login.status);
  });

  it('postular sin sesion -> 401; datos invalidos -> 400', async () => {
    const anonimo = await request(http())
      .post('/api/v1/postulaciones')
      .send(postulacionBase('anon@test.com'));
    expect(anonimo.status).toBe(401);

    const sinConsentir = await paseador
      .post('/api/v1/postulaciones')
      .send({ ...postulacionBase('x@test.com'), terminos_aceptados: false });
    expect(sinConsentir.status).toBe(400);

    // Tope duro de la Ley Kiara.
    const nuevePerros = await paseador
      .post('/api/v1/postulaciones')
      .send({ ...postulacionBase('x@test.com'), max_perros: 9 });
    expect(nuevePerros.status).toBe(400);

    // Solo mayores de edad: T.I. (documento de menor) no se acepta.
    const menor = await paseador
      .post('/api/v1/postulaciones')
      .send({ ...postulacionBase('x@test.com'), documento_tipo: 'T.I.', documento_numero: '1012345678' });
    expect(menor.status).toBe(400);
  });

  it('postular deja la solicitud RECIBIDA (aprobacion manual); duplicar -> 409', async () => {
    const res = await paseador
      .post('/api/v1/postulaciones')
      .send(postulacionBase('x@test.com'));
    expect(res.status).toBe(201);
    expect(res.body.estado).toBe('recibida');
    expect(res.body.walker_id).toBeFalsy(); // aun no hay perfil: espera aprobacion
    postulacionId = res.body.id;
    const dup = await paseador
      .post('/api/v1/postulaciones')
      .send(postulacionBase('x@test.com'));
    expect(dup.status).toBe(409);
  });

  it('el admin aprueba: nace el perfil con plan demo de 90 dias', async () => {
    const aprueba = await admin
      .patch(`/api/v1/admin/postulaciones/${postulacionId}`)
      .send({ estado: 'aprobada' });
    expect(aprueba.status).toBe(200);
    expect(aprueba.body.estado).toBe('aprobada');

    const walker = await prisma.walker.findUniqueOrThrow({ where: { id: aprueba.body.walker_id } });
    slug = walker.slug!;
    walkerId = walker.id;
    expect(walker.estado).toBe('publicada');
    expect(walker.plan_tipo).toBe('demo');
    expect(walker.cupo_usado).toBe(true);
    expect(walker.plan_hasta!.getTime()).toBeGreaterThan(Date.now() + 89 * 86400_000);
  });

  it('vencido el plan, el perfil se oculta del directorio y del detalle', async () => {
    await prisma.walker.update({
      where: { id: walkerId },
      data: { plan_hasta: new Date(Date.now() - 60_000) },
    });
    const lista = await request(http()).get('/api/v1/paseadores').query({ ciudad: 'Bogotá' });
    expect(lista.body.datos.some((p: { slug: string }) => p.slug === slug)).toBe(false);
    const detalle = await request(http()).get(`/api/v1/paseadores/${slug}`);
    expect(detalle.status).toBe(404);
    // lo devolvemos a la vigencia para el resto de la suite
    await prisma.walker.update({
      where: { id: walkerId },
      data: { plan_hasta: new Date(Date.now() + 90 * 86400_000) },
    });
  });

  it('solo el admin gestiona postulaciones', async () => {
    const sinRol = await paseador.get('/api/v1/admin/postulaciones');
    expect(sinRol.status).toBe(403);
    const lista = await admin.get('/api/v1/admin/postulaciones').query({ estado: 'aprobada' });
    expect(lista.status).toBe(200);
    expect(lista.body.some((p: { id: string }) => p.id === postulacionId)).toBe(true);
  });

  it('el admin puede aprobar manualmente una reapertura (maquina de estados)', async () => {
    // Simula una postulacion legacy/reabierta recibida por API.
    const correo = correoUnico();
    const reg = await request(http())
      .post('/api/v1/auth/registro')
      .send({ correo, clave: 'secreto123', rol: 'paseador' });
    const p = await prisma.postulacion.create({
      data: {
        user_id: reg.body.id,
        nombre: 'Bea Manual',
        telefono: '3002223344',
        email: correo,
        ciudad: 'Medellín',
        zona: 'Laureles',
        documento_tipo: 'C.C.',
        documento_numero: '99887766',
        direccion_notificaciones: 'Crr 50 #10-20',
        terminos_version: 'v1-test',
        estado: 'recibida',
      },
    });
    const invalida = await admin
      .patch(`/api/v1/admin/postulaciones/${p.id}`)
      .send({ estado: 'entrevista' }); // recibida no salta a entrevista
    expect(invalida.status).toBe(409);
    const aprueba = await admin
      .patch(`/api/v1/admin/postulaciones/${p.id}`)
      .send({ estado: 'aprobada' });
    expect(aprueba.status).toBe(200);
    expect(aprueba.body.estado).toBe('aprobada');
    expect(aprueba.body.walker_id).toBeTruthy();
    const med = await request(http()).get('/api/v1/paseadores').query({ ciudad: 'Medellín' });
    expect(med.body.datos.some((x: { nombre: string }) => x.nombre === 'Bea Manual')).toBe(true);
  });

  it('copas llenas: modo crecimiento publica GRATIS; con cobranza on queda pendiente', async () => {
    // Agota los cupos demo y crea un aspirante fuera de ellos.
    await prisma.configuracion.upsert({
      where: { clave: 'promo_plazas' },
      create: { clave: 'promo_plazas', valor: '1' },
      update: { valor: '1' },
    });

    const postular = async (nombre: string) => {
      const correo = correoUnico();
      const reg = await request(http())
        .post('/api/v1/auth/registro')
        .send({ correo, clave: 'secreto123', rol: 'paseador' });
      const p = await prisma.postulacion.create({
        data: {
          user_id: reg.body.id,
          nombre,
          telefono: '3005556677',
          email: correo,
          ciudad: 'Bogotá',
          zona: 'Kennedy',
          documento_tipo: 'C.C.',
          documento_numero: '55667788',
          direccion_notificaciones: 'Av 1',
          terminos_version: 'v1-test',
          estado: 'recibida',
        },
      });
      const apr = await admin.patch(`/api/v1/admin/postulaciones/${p.id}`).send({ estado: 'aprobada' });
      return apr.body.walker_id as number;
    };

    // ya hay >=1 cupo usado por tests previos -> este cae fuera de promo_plazas=1
    const gratisId = await postular('Carlos Gratis');
    const gratis = await prisma.walker.findUniqueOrThrow({ where: { id: gratisId } });
    expect(gratis.plan_tipo).toBe('gratis');
    expect(gratis.cupo_usado).toBe(false);
    expect(gratis.estado).toBe('publicada');
    expect(gratis.plan_hasta!.getTime()).toBeGreaterThan(Date.now() + 300 * 86400_000);
    const visible = await request(http()).get(`/api/v1/paseadores/${gratis.slug}`);
    expect(visible.status).toBe(200);

    // Cobranza activada: el que no tiene cupo ni pago NO se publica.
    await prisma.configuracion.upsert({
      where: { clave: 'modo_crecimiento' },
      create: { clave: 'modo_crecimiento', valor: '0' },
      update: { valor: '0' },
    });
    const mensualId = await postular('Dana Mensual');
    const mensual = await prisma.walker.findUniqueOrThrow({ where: { id: mensualId } });
    expect(mensual.plan_tipo).toBe('mensual');
    expect(mensual.plan_hasta).toBeNull();
    expect(mensual.estado).toBe('pendiente');
    // restaura crecimiento para el resto de la suite
    await prisma.configuracion.upsert({
      where: { clave: 'modo_crecimiento' },
      create: { clave: 'modo_crecimiento', valor: '1' },
      update: { valor: '1' },
    });
  });

  it('directorio publico: aparece sin contacto; contacto solo tras el aviso', async () => {
    const lista = await request(http()).get('/api/v1/paseadores').query({ ciudad: 'Bogotá' });
    expect(lista.status).toBe(200);
    const tarjeta = lista.body.datos.find((p: { slug: string }) => p.slug === slug);
    expect(tarjeta).toBeTruthy();
    expect(tarjeta).not.toHaveProperty('telefono');
    expect(tarjeta).not.toHaveProperty('email');
    expect(tarjeta).not.toHaveProperty('documento_numero');

    const perfil = await request(http()).get(`/api/v1/paseadores/${slug}`);
    expect(perfil.body).not.toHaveProperty('telefono');
    const conContacto = await request(http()).get(`/api/v1/paseadores/${slug}`).query({ muestra_contacto: 'si' });
    expect(conContacto.body.telefono).toBe('3001112233');
  });

  it('el paseador edita su perfil; no puede pasarse de 8 perros', async () => {
    const ok = await paseador.patch('/api/v1/paseador/perfil').send({ tarifa_libre: '$25.000 por hora', max_perros: 6 });
    expect(ok.status).toBe(200);
    expect(ok.body.tarifa_libre).toBe('$25.000 por hora');
    const malo = await paseador.patch('/api/v1/paseador/perfil').send({ max_perros: 10 });
    expect(malo.status).toBe(400);
    const dueno = request.agent(http());
    const correo = correoUnico();
    await request(http()).post('/api/v1/auth/registro').send({ correo, clave: 'secreto123' });
    await dueno.post('/api/v1/auth/login').send({ correo, clave: 'secreto123' });
    const sinPermiso = await dueno.get('/api/v1/paseador/perfil');
    expect(sinPermiso.status).toBe(403);
  });

  it('reporte publico alimenta la suspension con debido proceso', async () => {
    const reporte = await request(http())
      .post('/api/v1/reportes')
      .send({ paseador: slug, mensaje: 'No devolvio al perro a la hora acordada' });
    expect(reporte.status).toBe(201);
    const sinMensaje = await request(http()).post('/api/v1/reportes').send({ paseador: slug });
    expect(sinMensaje.status).toBe(400);

    const listaReportes = await admin.get('/api/v1/admin/reportes');
    expect(listaReportes.body[0].mensaje).toContain('No devolvio');
    const cerrarSinNota = await admin.patch(`/api/v1/admin/reportes/${reporte.body.id}`).send({});
    expect(cerrarSinNota.status).toBe(400);
    const cerrar = await admin
      .patch(`/api/v1/admin/reportes/${reporte.body.id}`)
      .send({ resultado: 'Se acordo devolucion' });
    expect(cerrar.status).toBe(200);

    const suspSinMotivo = await admin.patch(`/api/v1/admin/paseadores/${walkerId}`).send({ estado: 'suspendida' });
    expect(suspSinMotivo.status).toBe(400);
    const susp = await admin
      .patch(`/api/v1/admin/paseadores/${walkerId}`)
      .send({ estado: 'suspendida', motivo: 'Reporte fundado en revision' });
    expect(susp.status).toBe(200);
    expect(susp.body.motivo_suspension).toContain('Reporte');

    const despues = await request(http()).get('/api/v1/paseadores').query({ ciudad: 'Bogotá' });
    expect(despues.body.datos.some((p: { slug: string }) => p.slug === slug)).toBe(false);
    const perfil404 = await request(http()).get(`/api/v1/paseadores/${slug}`);
    expect(perfil404.status).toBe(404);

    // Due process: se puede reactivar y vuelve al directorio.
    const reactiva = await admin.patch(`/api/v1/admin/paseadores/${walkerId}`).send({ estado: 'publicada' });
    expect(reactiva.status).toBe(200);
    const deVuelta = await request(http()).get(`/api/v1/paseadores/${slug}`);
    expect(deVuelta.status).toBe(200);
  });

  it('audita las acciones del admin (B-20)', async () => {
    const auditoria = await prisma.auditLog.findMany({
      where: { objetivo: `walker:${walkerId}` },
    });
    expect(auditoria.map((a) => a.accion)).toEqual(
      expect.arrayContaining(['paseador.suspendida', 'paseador.publicada']),
    );
  });

  it('registro SIC: CSV solo admin, con datos del art. 53 y descarga auditada (B-31)', async () => {
    const anonimo = await request(http()).get('/api/v1/admin/registro-sic.csv');
    expect(anonimo.status).toBe(401);
    const noAdmin = await paseador.get('/api/v1/admin/registro-sic.csv');
    expect(noAdmin.status).toBe(403);

    const res = await admin.get('/api/v1/admin/registro-sic.csv');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.headers['content-disposition']).toMatch(/registro-ofertentes-\d{4}-\d{2}-\d{2}\.csv/);
    expect(res.text.startsWith('\uFEFF')).toBe(true); // BOM para Excel
    const lineas = res.text.slice(1).trim().split('\r\n');
    expect(lineas[0]).toBe(
      'nombre;documento_tipo;documento_numero;direccion_notificaciones;telefono;correo;ciudad;zona;estado;documento_revisado_en',
    );
    const ana = lineas.find((l: string) => l.startsWith('Ana Perrez;'));
    expect(ana).toBeTruthy();
    expect(ana).toContain('1023456789');
    expect(ana).toContain('Calle 60 #12-34');
    expect(ana).toContain(';3001112233;');

    const auditoria = await prisma.auditLog.findMany({
      where: { accion: 'registro_sic.exportado' },
    });
    expect(auditoria.length).toBeGreaterThan(0);
    expect(auditoria[0].actor_user_id).toBeTruthy();
  });

  it('B-19: baja voluntaria cierra la cuenta al instante; purga fisica tras la retencion', async () => {
    const baja = await paseador.delete('/api/v1/paseador/cuenta');
    expect(baja.status).toBe(200);
    expect(baja.body.estado).toBe('retirada');
    expect(baja.body.dias_retencion).toBe(730);

    // Sin sesiones y fuera del directorio desde ya.
    const sinSesion = await paseador.get('/api/v1/auth/me');
    expect(sinSesion.status).toBe(401);
    const perf404 = await request(http()).get(`/api/v1/paseadores/${slug}`);
    expect(perf404.status).toBe(404);

    const w = await prisma.walker.findUniqueOrThrow({ where: { id: walkerId } });
    expect(w.bio).toBeNull();
    expect(w.tarifa_libre).toBeNull();
    expect(w.foto_url).toBeNull();
    expect(w.baja_solicitada_en).toBeTruthy();
    // Del registro SIC quedan los campos del art. 53 hasta la purga.
    expect(w.documento_numero).toBe('1023456789');
    expect(w.direccion_notificaciones).toBe('Calle 60 #12-34');

    // Todavia no cumple la retencion: la purga no la toca.
    const pronto = await admin.post('/api/v1/admin/purga-bajas');
    expect(pronto.body.eliminados).toBe(0);
    expect(await prisma.walker.findUnique({ where: { id: walkerId } })).toBeTruthy();

    // Viaje en el tiempo: baja de 731 dias -> desaparece todo (usuarios, sesiones,
    // postulaciones y reportes vivos incluidos).
    await prisma.walker.update({
      where: { id: walkerId },
      data: { baja_solicitada_en: new Date(Date.now() - 731 * 86400_000) },
    });
    const purga = await admin.post('/api/v1/admin/purga-bajas');
    expect(purga.status).toBe(201);
    expect(purga.body.eliminados).toBe(1);
    expect(await prisma.walker.findUnique({ where: { id: walkerId } })).toBeNull();
    expect(await prisma.user.findUnique({ where: { id: w.user_id! } })).toBeNull();
    expect(await prisma.postulacion.findMany({ where: { user_id: w.user_id! } })).toHaveLength(0);
    const audit = await prisma.auditLog.findFirst({ where: { accion: 'paseador.purga_bajas' } });
    expect(audit).toBeTruthy();
  });
});
