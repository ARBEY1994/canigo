import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { AuthService } from '../auth/auth.service';
import type { SesionUsuario } from '../auth/auth.tipos';

// Campos que un visitante puede ver. El telefono/email solo tras el aviso (F-42).
const CAMPOS_PUBLICOS = {
  slug: true,
  nombre: true,
  ciudad: true,
  zona: true,
  bio: true,
  foto_url: true,
  experiencia_anios: true,
  tiene_auto: true,
  tarifa_libre: true,
  max_perros: true,
  documento_revisado_en: true,
} as const;

const TEXTO_MAX = 1500;
// Decision 5 (contrato v0.6): la cuenta muere al pedirlo; del registro SIC (D.1377
// art. 9: deber legal -> la supresion no procede) solo quedan los datos minimos
// hasta la prescripcion de la accion ejecutiva. 730 dias = 2 anios.
export const DIAS_RETENCION_BAJA = 730;

@Injectable()
export class PaseadoresService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  // F-45: listado admin (reemplaza el viejo GET /walkers v0.4): filas completas,
  // incluida identidad y plan, porque el admin responde por el registro SIC.
  async listarParaAdmin() {
    return this.prisma.walker.findMany({ orderBy: { id: 'desc' } });
  }

  // F-41: solo perfiles publicados, activos Y con plan vigente. Nunca datos de
  // contacto ni identidad. (Vencido/sin pagar = invisible, contrato 3.3.)
  async listado(query: { ciudad?: string; q?: string; limite?: string; cursor?: string }) {
    const limite = Math.min(Math.max(Number(query.limite) || 20, 1), 50);
    const cursor = Number(query.cursor);
    if (query.cursor !== undefined && (!Number.isInteger(cursor) || cursor < 1)) {
      throw new BadRequestException('Datos invalidos: cursor invalido');
    }
    const filas = await this.prisma.walker.findMany({
      where: {
        estado: 'publicada',
        activo: true,
        plan_hasta: { gt: new Date() },
        ...(query.ciudad ? { ciudad: query.ciudad } : {}),
        ...(query.q ? { nombre: { contains: query.q, mode: 'insensitive' } } : {}),
        ...(Number.isInteger(cursor) && cursor > 0 ? { id: { lt: cursor } } : {}),
      },
      orderBy: { id: 'desc' },
      take: limite + 1,
      select: { id: true, ...CAMPOS_PUBLICOS },
    });
    const pagina = filas.slice(0, limite);
    return {
      datos: pagina.map(({ id, ...resto }) => resto),
      siguiente_cursor: pagina.length < filas.length ? String(pagina[pagina.length - 1].id) : null,
    };
  }

  // F-42: detalle publico; muestra_contacto=si porque el front ya mostro el aviso.
  async perfil(slug: string, muestraContacto: boolean) {
    const walker = await this.prisma.walker.findFirst({
      where: {
        slug,
        estado: 'publicada',
        activo: true,
        plan_hasta: { gt: new Date() },
      },
    });
    if (!walker) throw new NotFoundException('Paseador no encontrado');
    const { id, user_id, documento_numero, documento_tipo, direccion_notificaciones, motivo_suspension, activo, estado, ...resto } = walker;
    if (muestraContacto) return resto;
    const { telefono, email, ...sinContacto } = resto;
    return sinContacto;
  }

  // F-44: el paseador edita SU perfil (B-02: solo el dueno de la cuenta).
  async miPerfil(usuario: SesionUsuario) {
    const walker = await this.prisma.walker.findFirst({ where: { user_id: usuario.id } });
    if (!walker) throw new NotFoundException('No tienes perfil aun: te falta completar la postulacion');
    return walker;
  }

  async actualizarPerfil(usuario: SesionUsuario, body: Record<string, unknown>) {
    const walker = await this.prisma.walker.findFirst({ where: { user_id: usuario.id } });
    if (!walker) throw new NotFoundException('No tienes perfil aun');
    const data: Record<string, unknown> = {};
    const texto = (campo: string, max = 300) => {
      if (body[campo] === undefined) return;
      const v = typeof body[campo] === 'string' ? (body[campo] as string).trim() : '';
      if (v.length > max) throw new BadRequestException(`Datos invalidos: ${campo} es demasiado largo`);
      data[campo] = v || null;
    };
    texto('bio', TEXTO_MAX);
    texto('tarifa_libre', TEXTO_MAX);
    texto('foto_url', 500);
    texto('ciudad');
    texto('zona');
    texto('telefono');
    texto('email');
    if (body.tiene_auto !== undefined) data.tiene_auto = Boolean(body.tiene_auto);
    if (body.max_perros !== undefined) {
      const n = Number(body.max_perros);
      // Tope duro de la Ley Kiara: la plataforma no deja declararlo mayor.
      if (!Number.isInteger(n) || n < 1 || n > 8) {
        throw new BadRequestException('Datos invalidos: max_perros debe estar entre 1 y 8 (Ley Kiara)');
      }
      data.max_perros = n;
    }
    if (!Object.keys(data).length) throw new BadRequestException('Datos invalidos: nada por actualizar');
    return this.prisma.walker.update({ where: { id: walker.id }, data });
  }

  // B-35: cualquier visitante puede reportar (sin cuenta).
  async reportar(body: Record<string, unknown>) {
    const slug = typeof body.paseador === 'string' ? (body.paseador as string).trim() : '';
    const mensaje = typeof body.mensaje === 'string' ? (body.mensaje as string).trim() : '';
    if (!slug || !mensaje) throw new BadRequestException('Datos invalidos: paseador y mensaje son obligatorios');
    if (mensaje.length > 2000) throw new BadRequestException('Datos invalidos: mensaje demasiado largo');
    const walker = await this.prisma.walker.findFirst({ where: { slug } });
    if (!walker) throw new NotFoundException('Paseador no encontrado');
    const correo = typeof body.correo === 'string' ? (body.correo as string).trim() : '';
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      throw new BadRequestException('Datos invalidos: correo invalido');
    }
    const creado = await this.prisma.reporte.create({
      data: {
        walker_id: walker.id,
        mensaje,
        nombre_reportante: typeof body.nombre === 'string' ? (body.nombre as string).trim() || null : null,
        correo_reportante: correo || null,
      },
    });
    return { id: creado.id, ok: true };
  }

  // F-45: suspension/retiro con motivo y due process (ENFOQUE-LEGAL 5.7).
  async cambiarEstadoPaseador(
    admin: SesionUsuario,
    id: number,
    body: { estado?: string; motivo?: string },
  ) {
    const walker = await this.prisma.walker.findUnique({ where: { id } });
    if (!walker) throw new NotFoundException('Paseador no encontrado');
    const nuevo = typeof body.estado === 'string' ? body.estado : '';
    if (!['publicada', 'suspendida', 'retirada'].includes(nuevo)) {
      throw new BadRequestException('Datos invalidos: estado debe ser publicada, suspendida o retirada');
    }
    const motivo = typeof body.motivo === 'string' ? body.motivo.trim() : '';
    if (nuevo !== 'publicada' && !motivo) {
      throw new BadRequestException('Datos invalidos: suspender o retirar requiere motivo');
    }
    if (walker.estado === 'retirada' && nuevo !== 'retirada') {
      throw new ConflictException('Un perfil retirado no se reactiva: se crea uno nuevo');
    }
    await this.prisma.auditLog.create({
      data: {
        actor_user_id: admin.id,
        accion: `paseador.${nuevo}`,
        objetivo: `walker:${id}`,
        detalle: { motivo: motivo || null, anterior: walker.estado },
      },
    });
    return this.prisma.walker.update({
      where: { id },
      data: { estado: nuevo, motivo_suspension: nuevo === 'publicada' ? null : motivo },
    });
  }

  async listarReportes(adminId: string, estado?: string) {
    return this.prisma.reporte.findMany({
      where: estado ? { estado } : {},
      orderBy: { creada_en: 'asc' },
    });
  }

  async cerrarReporte(admin: SesionUsuario, id: string, resultado: string) {
    const reporte = await this.prisma.reporte.findUnique({ where: { id } });
    if (!reporte) throw new NotFoundException('Reporte no encontrado');
    if (reporte.estado === 'cerrado') throw new ConflictException('El reporte ya esta cerrado');
    const nota = typeof resultado === 'string' ? resultado.trim() : '';
    if (!nota) throw new BadRequestException('Datos invalidos: cerrar requiere resultado');
    await this.prisma.auditLog.create({
      data: { actor_user_id: admin.id, accion: 'reporte.cerrado', objetivo: `reporte:${id}` },
    });
    return this.prisma.reporte.update({ where: { id }, data: { estado: 'cerrado', resultado: nota } });
  }

  // B-31: registro de oferentes (art. 53, Ley 1480) en CSV para la SIC o un
  // reclamante. Solo datos declarados (jamas imagenes); la descarga se audita (B-20).
  async exportarRegistroSic(admin: SesionUsuario) {
    const walkers = await this.prisma.walker.findMany({ orderBy: { id: 'asc' } });
    const columnas = [
      'nombre',
      'documento_tipo',
      'documento_numero',
      'direccion_notificaciones',
      'telefono',
      'correo',
      'ciudad',
      'zona',
      'estado',
      'documento_revisado_en',
    ];
    // Excel es-CO: separador ;, CRLF y BOM; comillas dobles dentro del campo.
    const celda = (v: string) => (/[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const fecha = (d: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : '');
    const filas = walkers.map((w) =>
      [
        w.nombre,
        w.documento_tipo ?? '',
        w.documento_numero ?? '',
        w.direccion_notificaciones ?? '',
        w.telefono,
        w.email,
        w.ciudad ?? '',
        w.zona,
        w.estado,
        fecha(w.documento_revisado_en),
      ]
        .map(celda)
        .join(';'),
    );
    await this.prisma.auditLog.create({
      data: {
        actor_user_id: admin.id,
        accion: 'registro_sic.exportado',
        objetivo: 'registro:ofertentes',
        detalle: { filas: walkers.length },
      },
    });
    return {
      cuerpo: `\uFEFF${[columnas.join(';'), ...filas].join('\r\n')}\r\n`,
      nombre_archivo: `registro-ofertentes-${new Date().toISOString().slice(0, 10)}.csv`,
    };
  }

  // B-19: el paseador cierra SU cuenta. Al instante: fuera del directorio
  // (retirada), sin bio/foto/tarifa y sin sesiones. Del registro SIC solo quedan
  // nombre, documento, direccion y telefono hasta la purga (decision 5: 2 anios).
  async darBaja(usuario: SesionUsuario) {
    const walker = await this.prisma.walker.findFirst({ where: { user_id: usuario.id } });
    if (!walker) throw new NotFoundException('No tienes perfil de paseador');
    const ahora = new Date();
    const actualizado = await this.prisma.walker.update({
      where: { id: walker.id },
      data: {
        estado: 'retirada',
        baja_solicitada_en: walker.baja_solicitada_en ?? ahora,
        bio: null,
        foto_url: null,
        tarifa_libre: null,
      },
    });
    await this.prisma.session.deleteMany({ where: { user_id: usuario.id } });
    await this.prisma.auditLog.create({
      data: {
        actor_user_id: usuario.id,
        accion: 'paseador.baja_solicitada',
        objetivo: `walker:${walker.id}`,
        detalle: { purga_despues_del: new Date(ahora.getTime() + DIAS_RETENCION_BAJA * 86400_000).toISOString() },
      },
    });
    return {
      ok: true,
      estado: actualizado.estado,
      baja_solicitada_en: actualizado.baja_solicitada_en,
      dias_retencion: DIAS_RETENCION_BAJA,
    };
  }

  // Purga fisica de bajas con mas de DIAS_RETENCION_BAJA dias (cron / boton admin).
  // Borra perfil, postulaciones e identidad (users + sessions en cascada).
  async purgarBajas() {
    const umbral = new Date(Date.now() - DIAS_RETENCION_BAJA * 86400_000);
    const candidatas = await this.prisma.walker.findMany({
      where: { baja_solicitada_en: { not: null, lte: umbral } },
      select: { id: true, user_id: true },
    });
    const ids = candidatas.map((w) => w.id);
    const user_ids = candidatas.map((w) => w.user_id).filter((x): x is string => Boolean(x));
    await this.prisma.$transaction(async (tx) => {
      if (ids.length) await tx.reporte.deleteMany({ where: { walker_id: { in: ids } } });
      if (user_ids.length) await tx.postulacion.deleteMany({ where: { user_id: { in: user_ids } } });
      if (ids.length) await tx.walker.deleteMany({ where: { id: { in: ids } } });
      if (user_ids.length) await tx.user.deleteMany({ where: { id: { in: user_ids } } });
    });
    if (ids.length) {
      await this.prisma.auditLog.create({
        data: {
          actor_user_id: null,
          accion: 'paseador.purga_bajas',
          objetivo: 'batch:bajas',
          detalle: { eliminados: ids.length, ids },
        },
      });
    }
    return { eliminados: ids.length };
  }

  // Codigos de respaldo del propio dueno: se regeneran (los anteriores quedan
  // invalidados) y se muestran una sola vez.
  async generarMisCodigos(usuario: SesionUsuario) {
    const codigos = await this.auth.generarCodigos(usuario.id);
    await this.prisma.auditLog.create({
      data: {
        actor_user_id: usuario.id,
        accion: 'paseador.codigos_generados',
        objetivo: `user:${usuario.id}`,
      },
    });
    return { codigos };
  }

  // Cuando el paseador perdio clave Y codigos: el admin verifica la identidad
  // fuera de banda (documento del registro) y emite un juego nuevo.
  async emitirCodigosPara(admin: SesionUsuario, correo: string) {
    const limpio = (correo ?? '').trim().toLowerCase();
    const user = limpio
      ? await this.prisma.user.findUnique({ where: { correo: limpio } })
      : null;
    if (!user) throw new NotFoundException('No existe una cuenta con ese correo');
    const codigos = await this.auth.generarCodigos(user.id);
    await this.prisma.auditLog.create({
      data: {
        actor_user_id: admin.id,
        accion: 'admin.codigos_emitidos',
        objetivo: `user:${user.id}`,
        detalle: { correo: limpio },
      },
    });
    return { codigos };
  }
}
