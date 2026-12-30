import axios, { AxiosError } from "axios";

export interface Walker {
  id: number;
  nombre: string;
  telefono: string;
  email: string;
  zona: string;
  experiencia_anios: number;
  tiene_auto: boolean;
  activo: boolean;
  estado?: string; // pendiente | publicada | suspendida | retirada
  slug?: string | null;
  motivo_suspension?: string | null;
}

export type WalkerInput = Omit<Walker, "id">;

interface WalkerPage {
  datos: Walker[];
  siguiente_cursor: string | null;
}

export class ApiError extends Error {
  constructor(public status: number) {
    super(`Error ${status} al comunicarse con la API`);
  }
}

const http = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api",
  withCredentials: true, // envia la cookie de sesion httpOnly
});
export { http };

// Un solo punto para normalizar errores: cualquier fallo -> ApiError(status)
http.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const status = err.response?.status ?? 0;
    return Promise.reject(new ApiError(status));
  },
);

export interface SesionUsuario {
  id: string;
  correo: string;
  rol: string;
}

export const login = async (correo: string, clave: string) => {
  const { data } = await http.post<SesionUsuario>("/v1/auth/login", {
    correo,
    clave,
  });
  return data;
};

export const logout = async () => {
  await http.post("/v1/auth/logout");
};

export const yo = async () => {
  const { data } = await http.get<SesionUsuario>("/v1/auth/me");
  return data;
};

export const listWalkers = async (): Promise<Walker[]> => {
  const { data } = await http.get<WalkerPage>("/walkers", {
    params: { limite: 100 },
  });
  return data.datos;
};

export const createWalker = (input: WalkerInput) =>
  http.post<Walker>("/walkers", input).then((r) => r.data);

export const updateWalker = (id: number, input: WalkerInput) =>
  http.put<Walker>(`/walkers/${id}`, input).then((r) => r.data);

export const deleteWalker = (id: number) => http.delete(`/walkers/${id}`);

// Catalogo publico (Fase 1). Dinero en pesos enteros, formato del contrato 6.1.
export interface Zona {
  id: string;
  nombre: string;
  ciudad: string;
  departamento: string | null;
}

export interface Servicio {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface Precio {
  id: string;
  servicio_id: string;
  duracion_min: number;
  cantidad_perros: number;
  dinero: { monto: number; moneda: string };
}

interface Listado<T> {
  datos: T[];
  siguiente_cursor: string | null;
}

export const getZonas = async (): Promise<Zona[]> =>
  (await http.get<Listado<Zona>>("/v1/zonas")).data.datos;

export const getServicios = async (): Promise<Servicio[]> =>
  (await http.get<Listado<Servicio>>("/v1/servicios")).data.datos;

export const getPrecios = async (): Promise<Precio[]> =>
  (await http.get<Listado<Precio>>("/v1/precios")).data.datos;

const cop = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

export const formatearCop = (monto: number) => cop.format(monto);

// --- Portal de contacto (contrato v0.5) ---

export interface PaseadorPublico {
  slug: string;
  nombre: string;
  ciudad: string | null;
  zona: string | null;
  bio: string | null;
  foto_url: string | null;
  experiencia_anios: number;
  tiene_auto: boolean;
  tarifa_libre: string | null;
  max_perros: number;
  documento_revisado_en: string | null;
  telefono?: string;
  email?: string;
}

export interface PaseadorPage {
  datos: PaseadorPublico[];
  siguiente_cursor: string | null;
}

export type PostulacionPayload = {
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
  terminos_aceptados: boolean;
  terminos_version: string;
};

export const registrarPaseador = async (correo: string, clave: string) => {
  const { data } = await http.post<SesionUsuario>("/v1/auth/registro", {
    correo,
    clave,
    rol: "paseador",
  });
  return data;
};

export const postular = (payload: PostulacionPayload) =>
  http.post("/v1/postulaciones", payload).then((r) => r.data);

export const listarPaseadores = async (params: {
  ciudad?: string;
  q?: string;
}): Promise<PaseadorPublico[]> =>
  (await http.get<PaseadorPage>("/v1/paseadores", { params })).data.datos;

export const getPostulacionesAdmin = async (estado?: string) =>
  (await http.get("/v1/admin/postulaciones", { params: { estado } })).data;

export const cambiarPostulacion = (id: string, body: { estado?: string; motivo_rechazo?: string; notas_admin?: string }) =>
  http.patch(`/v1/admin/postulaciones/${id}`, body).then((r) => r.data);

// Ciclo de vida del perfil (reemplaza el viejo toggle "activo").
export const cambiarEstadoPaseador = (id: number, body: { estado: string; motivo?: string }) =>
  http.patch(`/v1/admin/paseadores/${id}`, body).then((r) => r.data);

// B-31: descarga el registro de oferentes (art. 53) en CSV; la auditoria la hace el backend.
export const descargarRegistroSic = async () => {
  const res = await http.get<Blob>("/v1/admin/registro-sic.csv", { responseType: "blob" });
  const nombre =
    /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
    "registro-ofertentes.csv";
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
