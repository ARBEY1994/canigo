import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { PlanService } from '../plan/plan.service';
import { NotificarService } from '../notificar/notificar.service';
import type { SesionUsuario } from '../auth/auth.tipos';

// ENFOQUE-LEGAL 4: datos minimos del oferente (art. 53) + declaraciones Kiara.
const DOCUMENTOS = ['C.C.', 'C.E.', 'T.I.', 'PASAPORTE'];
const ESTADOS = ['recibida', 'en_revision', 'entrevista', 'aprobada', 'rechazada'];
const TRANSICIONES: Record<string, string[]> = {
  recibida: ['en_revision', 'rechazada', 'aprobada'],
  en_revision: ['entrevista', 'rechazada', 'aprobada'],
  entrevista: ['aprobada', 'rechazada'],
  aprobada: [],
  rechazada: ['recibida'], // reabrir tras corrigir datos
};
const TEXTO_MAX = 1500;

function str(v: unknown, campo: string, obligatorio = true, max = 300): string {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!s && obligatorio) throw new BadRequestException(`Datos invalidos: ${campo} es obligatorio`);
  if (s.length > max) throw new BadRequestException(`Datos invalidos: ${campo} es demasiado largo`);
  return s;
}
function bool(v: unknown) {
  return v === true;
}

export interface PostulacionInput {
  nombre: string;
  telefono: string;
  email: string;
  ciudad: string;
  zona: string;
  experiencia_anios: number;
  tiene_auto: boolean;
  bio?: string;
  documento_tipo: string;
  documento_numero: string;
  direccion_notificaciones: string;
  max_perros: number;
  tiene_primeros_auxilios: boolean;
  declara_sin_sanciones: boolean;
  terminos_version: string;
}

export function parsePostulacion(body: unknown): PostulacionInput {
  if (typeof body !== 'object' || body === null) {
    throw new BadRequestException('Datos invalidos: cuerpo vacio');
  }
  const d = body as Record<string, unknown>;
  const telefono = str(d.telefono, 'telefono');
  const email = str(d.email, 'email');
  const exp = Number(d.experiencia_anios ?? 0);
  const maxPerros = Number(d.max_perros ?? 8);
  const docTipo = str(d.documento_tipo, 'documento_tipo');
  if (!/^[0-9+()\-\s]{7,15}$/.test(telefono)) throw new BadRequestException('Datos invalidos: telefono invalido');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('Datos invalidos: correo invalido');
  if (!Number.isInteger(exp) || exp < 0 || exp > 60) throw new BadRequestException('Datos invalidos: experiencia invalida');
  if (!DOCUMENTOS.includes(docTipo)) throw new BadRequestException(`Datos invalidos: documento_tipo debe ser ${DOCUMENTOS.join(', ')}`);
  if (maxPerros < 1 || maxPerros > 8) throw new BadRequestException('Datos invalidos: max_perros debe estar entre 1 y 8 (Ley Kiara)');
  // Las dos declaraciones Kiara son condicion de admision (ENFOQUE-LEGAL 4).
  if (!bool(d.declara_sin_sanciones)) throw new BadRequestException('Datos invalidos: se requiere la declaracion de no tener sanciones por maltrato animal');
  if (!bool(d.terminos_aceptados)) throw new BadRequestException('Datos invalidos: debes aceptar los terminos (B-18)');
  return {
    nombre: str(d.nombre, 'nombre'),
    telefono,
    email: email.toLowerCase(),
    ciudad: str(d.ciudad, 'ciudad'),
    zona: str(d.zona, 'zona'),
    experiencia_anios: exp,
    tiene_auto: bool(d.tiene_auto),
    bio: str(d.bio, 'bio', false, TEXTO_MAX) || undefined,
    documento_tipo: docTipo,
    documento_numero: str(d.documento_numero, 'documento_numero', true, 30),
    direccion_notificaciones: str(d.direccion_notificaciones, 'direccion_notificaciones'),
    max_perros: maxPerros,
    tiene_primeros_auxilios: bool(d.tiene_primeros_auxilios),
    declara_sin_sanciones: true,
    terminos_version: str(d.terminos_version, 'terminos_version'),
  };
}

@Injectable()
export class PostulacionesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plan: PlanService,
    private readonly notificar: NotificarService,
  ) {}

  // Anti-spam: un usuario o correo con postulacion viva (no rechazada) no repite.
  // Flujo: nace 'recibida' (APROBACION MANUAL del operador) + aviso por correo.
  async crear(usuario: SesionUsuario, body: unknown) {
    const input = parsePostulacion(body);
    const viva = await this.prisma.postulacion.findFirst({
      where: {
        estado: { not: 'rechazada' },
        OR: [{ user_id: usuario.id }, { email: input.email }],
      },
    });
    if (viva) {
      throw new ConflictException('Ya tienes una postulacion en curso');
    }
    const existente = await this.prisma.walker.findFirst({ where: { user_id: usuario.id } });
    if (existente) {
      throw new ConflictException('Ese usuario ya tiene perfil de paseador');
    }
    const postulacion = await this.prisma.postulacion.create({
      data: {
        ...input,
        user_id: usuario.id,
        // B-18: registro del consentimiento con version y fecha/hora.
        terminos_aceptado_en: new Date(),
      },
    });
    void this.notificar.nuevaPostulacion(postulacion);
    return postulacion;
  }

  async listar(adminId: string, estado?: string) {
    if (estado && !ESTADOS.includes(estado)) {
      throw new BadRequestException(`Datos invalidos: estado debe ser ${ESTADOS.join(', ')}`);
    }
    return this.prisma.postulacion.findMany({
      where: estado ? { estado } : {},
      orderBy: { creada_en: 'asc' },
    });
  }

  // Transicion de estado con maquina de estados (contrato v0.5 3.3).
  async cambiarEstado(
    admin: SesionUsuario,
    id: string,
    body: { estado?: string; notas_admin?: string; motivo_rechazo?: string },
  ) {
    const postulacion = await this.prisma.postulacion.findUnique({ where: { id } });
    if (!postulacion) throw new NotFoundException('Postulacion no encontrada');
    const nuevo = str(body.estado, 'estado');
    if (!TRANSICIONES[postulacion.estado]?.includes(nuevo)) {
      throw new ConflictException(`Transicion invalida: ${postulacion.estado} -> ${nuevo}`);
    }
    if (nuevo === 'rechazada' && !str(body.motivo_rechazo, 'motivo_rechazo', false)) {
      throw new BadRequestException('Datos invalidos: rechazar requiere motivo_rechazo');
    }
    if (nuevo === 'aprobada') {
      const walker = await this.publicar(postulacion);
      await this.auditar(admin, 'postulacion.aprobada', `postulacion:${id}`, {
        walker_id: walker.id,
        manual: true,
      });
      return this.prisma.postulacion.findUnique({ where: { id } });
    }

    const actualizada = await this.prisma.postulacion.update({
      where: { id },
      data: {
        estado: nuevo,
        ...(body.notas_admin ? { notas_admin: String(body.notas_admin) } : {}),
        ...(body.motivo_rechazo ? { motivo_rechazo: String(body.motivo_rechazo) } : {}),
      },
    });
    await this.auditar(admin, `postulacion.${nuevo}`, `postulacion:${id}`, {
      motivo_rechazo: body.motivo_rechazo,
    });
    return actualizada;
  }

  // Nace el perfil publicado, ligado al usuario y con plan asignado (promo o mensual).
  private async publicar(p: any) {
    return this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: p.user_id }, data: { rol: 'paseador' } });
      const plan = await this.plan.reservar(tx);
      const ahora = new Date();
      const base = p.nombre
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const creado = await tx.walker.create({
        data: {
          nombre: p.nombre,
          telefono: p.telefono,
          email: p.email,
          zona: p.zona,
          ciudad: p.ciudad,
          experiencia_anios: p.experiencia_anios,
          tiene_auto: p.tiene_auto,
          bio: p.bio,
          max_perros: p.max_perros,
          documento_tipo: p.documento_tipo,
          documento_numero: p.documento_numero,
          direccion_notificaciones: p.direccion_notificaciones,
          documento_revisado_en: ahora,
          // Sin plan vigente el perfil existe pero NO aparece en el directorio.
          estado: plan.plan_hasta ? 'publicada' : 'pendiente',
          user_id: p.user_id,
        },
      });
      const conSlug = await tx.walker.update({
        where: { id: creado.id },
        data: {
          slug: `${base || 'paseador'}-${creado.id}`,
          plan_tipo: plan.plan_tipo,
          plan_desde: plan.plan_hasta ? ahora : null,
          plan_hasta: plan.plan_hasta,
          cupo_usado: plan.cupo_usado,
        },
      });
      await tx.postulacion.update({
        where: { id: p.id },
        data: { estado: 'aprobada', walker_id: creado.id },
      });
      return conSlug;
    });
  }

  private auditar(admin: SesionUsuario, accion: string, objetivo: string, detalle?: object) {
    return this.prisma.auditLog.create({
      data: { actor_user_id: admin.id, accion, objetivo, detalle: detalle as object },
    });
  }
}
