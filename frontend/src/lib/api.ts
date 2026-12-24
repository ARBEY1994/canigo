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
