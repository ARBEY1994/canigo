export interface Walker {
  id: number;
  nombre: string;
  telefono: string;
  email: string;
  zona: string;
  experiencia_anios: number;
  tiene_auto: boolean;
  activo: boolean;
}

export type WalkerInput = Omit<Walker, 'id'>;

// Convencion de paginacion del contrato (seccion 6.1)
export interface WalkerPage {
  datos: Walker[];
  siguiente_cursor: string | null;
}

export function parseWalkerInput(data: unknown): WalkerInput {
  if (typeof data !== 'object' || data === null) {
    throw new Error('cuerpo invalido');
  }
  const d = data as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const nombre = str(d.nombre);
  const telefono = str(d.telefono);
  const email = str(d.email);
  const zona = str(d.zona);
  const exp = Number(d.experiencia_anios);
  if (!nombre || !telefono || !email || !zona) {
    throw new Error('faltan campos obligatorios');
  }
  if (!/^[0-9+()\-\s]{7,15}$/.test(telefono)) {
    throw new Error('telefono invalido');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('correo invalido');
  }
  if (!Number.isInteger(exp) || exp < 0 || exp > 60) {
    throw new Error('experiencia invalida');
  }
  return {
    nombre,
    telefono,
    email,
    zona,
    experiencia_anios: exp,
    tiene_auto: Boolean(d.tiene_auto),
    activo: Boolean(d.activo),
  };
}
