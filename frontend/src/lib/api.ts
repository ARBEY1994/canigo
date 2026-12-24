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

export type WalkerInput = Omit<Walker, "id">;

interface WalkerPage {
  datos: Walker[];
  siguiente_cursor: string | null;
}

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api";

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Error ${status} al comunicarse con la API`);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include", // envia la cookie de sesion httpOnly
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) throw new ApiError(res.status);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface SesionUsuario {
  id: string;
  correo: string;
  rol: string;
}

export const login = (correo: string, clave: string) =>
  request<SesionUsuario>("/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ correo, clave }),
  });

export const logout = () => request<{ ok: boolean }>("/v1/auth/logout", { method: "POST" });

export const yo = () => request<SesionUsuario>("/v1/auth/me");

export const listWalkers = async (): Promise<Walker[]> => {
  const page = await request<WalkerPage>("/walkers?limite=100");
  return page.datos;
};

export const createWalker = (input: WalkerInput) =>
  request<Walker>("/walkers", { method: "POST", body: JSON.stringify(input) });

export const updateWalker = (id: number, input: WalkerInput) =>
  request<Walker>(`/walkers/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const deleteWalker = (id: number) =>
  request<void>(`/walkers/${id}`, { method: "DELETE" });
