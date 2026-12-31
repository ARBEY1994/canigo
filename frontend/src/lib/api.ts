import axios, { AxiosError } from "axios";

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

// B-01: siempre 200 exista o no la cuenta (la API no revela correos).
export const solicitarRecuperacion = async (correo: string) =>
  http.post("/v1/auth/recuperar", { correo }).then((r) => r.data);

export const restablecerClave = async (token: string, clave: string) =>
  http.post("/v1/auth/restablecer", { token, clave }).then((r) => r.data);

// Modelo de codigos de respaldo (recuperacion sin correo).
export const recuperarConCodigo = async (correo: string, codigo: string, clave: string) =>
  http.post("/v1/auth/recuperar-codigo", { correo, codigo, clave }).then((r) => r.data);

export const generarMisCodigos = async (): Promise<string[]> =>
  (await http.post<{ codigos: string[] }>("/v1/paseador/codigos")).data.codigos;

export const emitirCodigosAdmin = async (correo: string): Promise<string[]> =>
  (await http.post<{ codigos: string[] }>("/v1/admin/codigos", { correo })).data.codigos;

export const yo = async () => {
  const { data } = await http.get<SesionUsuario>("/v1/auth/me");
  return data;
};

// --- Panel del admin (F-45) ---

export interface PaseadorAdmin {
  id: number;
  nombre: string;
  telefono: string;
  email: string;
  zona: string;
  ciudad: string | null;
  experiencia_anios: number;
  tiene_auto: boolean;
  estado: string; // pendiente | publicada | suspendida | retirada
  slug: string | null;
  motivo_suspension: string | null;
  baja_solicitada_en: string | null;
  plan_tipo: string;
  plan_hasta: string | null;
}

export const listarPaseadoresAdmin = async (): Promise<PaseadorAdmin[]> =>
  (await http.get<PaseadorAdmin[]>("/v1/admin/paseadores")).data;

// Ciclo de vida del perfil: publicar/suspender/retirar con motivo y auditoria.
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

// --- Cobertura publica (F-04) ---

export interface Zona {
  id: string;
  nombre: string;
  ciudad: string;
  departamento: string | null;
}

interface Listado<T> {
  datos: T[];
  siguiente_cursor: string | null;
}

export const getZonas = async (): Promise<Zona[]> =>
  (await http.get<Listado<Zona>>("/v1/zonas")).data.datos;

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

// F-44 / B-19: area del paseador.
export interface PerfilPaseador {
  id: number;
  slug: string | null;
  nombre: string;
  telefono: string;
  email: string;
  ciudad: string | null;
  zona: string;
  bio: string | null;
  foto_url: string | null;
  tarifa_libre: string | null;
  max_perros: number;
  tiene_auto: boolean;
  estado: string;
  plan_tipo: string;
  plan_hasta: string | null;
  documento_tipo: string | null;
  documento_numero: string | null;
  baja_solicitada_en: string | null;
}

export const getMiPerfil = async (): Promise<PerfilPaseador> =>
  (await http.get<PerfilPaseador>("/v1/paseador/perfil")).data;

export type MiPerfilEdicion = Partial<{
  bio: string;
  tarifa_libre: string;
  foto_url: string;
  ciudad: string;
  zona: string;
  telefono: string;
  email: string;
  tiene_auto: boolean;
  max_perros: number;
}>;

export const actualizarMiPerfil = (body: MiPerfilEdicion) =>
  http.patch<PerfilPaseador>("/v1/paseador/perfil", body).then((r) => r.data);

export const cerrarCuentaPaseador = async (): Promise<{ ok: boolean; dias_retencion: number }> =>
  (await http.delete("/v1/paseador/cuenta")).data;
