import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

// Parametros de suscripcion, editables sin desplegar.
// Decision 28-12: mientras ganamos usuarios (modo_crecimiento=1) TODOS son gratis;
// los primeros `promo_plazas` guardan la condicion de pago a los `promo_dias` dias
// para cuando se active la cobranza (modo_crecimiento=0 -> el resto pasa a mensual).
export const DEFAULTS = {
  promo_plazas: 50,
  promo_dias: 90,
  mensual_monto: 10000,
  gratis_dias: 3650, // "gratis por ahora": horizonte largo; se corta al activar cobranza
  modo_crecimiento: 1, // 1 = gratis para todos, 0 = cobranza activa (promo para los 50)
} as const;

export interface PlanAsignado {
  plan_tipo: 'demo' | 'gratis' | 'mensual';
  cupo_usado: boolean;
  plan_hasta: Date | null;
}

const DIA_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class PlanService {
  constructor(private readonly prisma: PrismaService) {}

  async int(clave: keyof typeof DEFAULTS): Promise<number> {
    const fila = await this.prisma.configuracion.findUnique({ where: { clave } });
    const n = Number(fila?.valor);
    // El 0 es un valor legitimo (ej. modo_crecimiento=0, promo_plazas=0).
    return Number.isFinite(n) && n >= 0 ? n : DEFAULTS[clave];
  }

  // Un cupo promo por paseador mientras queden plazas (3 meses y luego pago).
  // Con modo crecimiento, quien no alcanza cupo igual se publica gratis.
  // La reserva corre dentro de la transaccion para no pasar del limite.
  async reservar(tx: any): Promise<PlanAsignado> {
    const [plazas, dias, crecimiento, gratisDias, usados] = await Promise.all([
      this.int('promo_plazas'),
      this.int('promo_dias'),
      this.int('modo_crecimiento'),
      this.int('gratis_dias'),
      tx.walker.count({ where: { cupo_usado: true } }),
    ]);
    const ahora = new Date();
    if (usados < plazas) {
      return { plan_tipo: 'demo', cupo_usado: true, plan_hasta: new Date(ahora.getTime() + dias * DIA_MS) };
    }
    if (crecimiento >= 1) {
      return { plan_tipo: 'gratis', cupo_usado: false, plan_hasta: new Date(ahora.getTime() + gratisDias * DIA_MS) };
    }
    // Cobranza activa y sin cupo: requiere pago para aparecer (sin cobertura).
    return { plan_tipo: 'mensual', cupo_usado: false, plan_hasta: null };
  }

  // Vigencia real del plan: demo/gratis con fecha futura.
  static tieneCobertura(w: { plan_hasta: Date | null }): boolean {
    return !!w.plan_hasta && w.plan_hasta > new Date();
  }
}
