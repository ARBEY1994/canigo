"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  cambiarPostulacion,
  getPostulacionesAdmin,
  logout,
  yo,
  type SesionUsuario,
} from "@/lib/api";
import { Logo } from "@/components/logo";

interface Postulacion {
  id: string;
  nombre: string;
  telefono: string;
  email: string;
  ciudad: string;
  zona: string;
  experiencia_anios: number;
  tiene_auto: boolean;
  max_perros: number;
  documento_tipo: string;
  documento_numero: string;
  direccion_notificaciones: string;
  tiene_primeros_auxilios: boolean;
  estado: string;
  bio: string | null;
  creada_en: string;
}

const ESTADOS = ["recibida", "en_revision", "entrevista", "aprobada", "rechazada"];
const LABEL: Record<string, string> = {
  recibida: "Recibida",
  en_revision: "En revisión",
  entrevista: "Entrevista",
  aprobada: "Aprobada",
  rechazada: "Rechazada",
};
const COLOR: Record<string, string> = {
  recibida: "bg-linea/70 text-tinta",
  en_revision: "bg-cobalto-suave text-cobalto",
  entrevista: "bg-pelota text-tinta",
  aprobada: "bg-tinta text-white",
  rechazada: "bg-error-suave text-error",
};

export function PostulacionesAdmin() {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [lista, setLista] = useState<Postulacion[] | null>(null);
  const [filtro, setFiltro] = useState<string>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; error: boolean } | null>(null);

  const cargar = useCallback(() => {
    return getPostulacionesAdmin(filtro || undefined)
      .then((data) => {
        setLista(data as Postulacion[]);
        setAviso(null);
      })
      .catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 401) return router.replace("/admin/login");
        if (e instanceof ApiError && e.status === 403) return router.replace("/admin/login");
        setLista([]);
        setAviso({ texto: "No pudimos cargar las postulaciones.", error: true });
      });
  }, [filtro, router]);

  useEffect(() => {
    void yo().then(setSesion, () => undefined);
    void cargar();
  }, [cargar]);

  const accion = async (id: string, cuerpo: { estado?: string; motivo_rechazo?: string }) => {
    setBusyId(id);
    try {
      await cambiarPostulacion(id, cuerpo);
      await cargar();
    } catch (e) {
      setAviso({
        texto: e instanceof ApiError && e.status === 409 ? "Transición no permitida para ese estado." : "No pudimos guardar el cambio.",
        error: true,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-1 flex-col bg-fondo">
      <header className="sobre-cobalto bg-cobalto text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Logo />
          <p className="text-sm font-medium">Postulaciones</p>
          {sesion && (
            <button
              type="button"
              onClick={async () => { await logout().catch(() => undefined); router.replace("/admin/login"); }}
              className="ms-auto min-h-11 cursor-pointer rounded-lg border border-white/40 px-3 text-sm font-medium hover:bg-white/10"
            >
              Salir
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        <h1 className="font-display text-4xl font-bold tracking-tight">Postulaciones</h1>
        <p className="mt-2 text-gris">
          Revisa el documento antes de aprobar: la etiqueta «Documento revisado
          el X» debe ser cierta. Al aprobar, el perfil se publica con los 3
          meses de demo (mientras queden los 50 cupos).
        </p>

        <div role="group" aria-label="Filtrar por estado" className="mt-6 flex flex-wrap gap-2">
          <Chip activo={filtro === ""} onClick={() => setFiltro("")}>Todas</Chip>
          {ESTADOS.map((e) => (
            <Chip key={e} activo={filtro === e} onClick={() => setFiltro(e)}>{LABEL[e]}</Chip>
          ))}
        </div>

        {aviso && (
          <p role="alert" className={`mt-4 rounded-2xl p-3 text-sm font-medium ${aviso.error ? "bg-error-suave text-error" : "bg-white"}`}>
            {aviso.texto}
          </p>
        )}

        <section aria-label="Listado de postulaciones" className="mt-5 flex flex-col gap-4">
          {lista === null ? (
            <div aria-hidden="true" className="h-40 animate-pulse rounded-3xl bg-white" />
          ) : !lista.length ? (
            <p className="rounded-3xl bg-white p-8 text-center text-gris">No hay postulaciones en este estado.</p>
          ) : (
            lista.map((p) => (
              <article key={p.id} className="rounded-3xl bg-white p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold">{p.nombre}</h2>
                    <p className="text-sm text-gris">{p.ciudad} · {p.zona} · {p.experiencia_anios} años exp · máx {p.max_perros} perros</p>
                    <p className="mt-1 text-sm text-gris">{p.documento_tipo} {p.documento_numero} · {p.direccion_notificaciones}</p>
                    <p className="mt-1 text-sm text-gris">{p.telefono} · {p.email}</p>
                    {p.tiene_primeros_auxilios && <p className="mt-1 text-sm font-medium text-cobalto">Declara primeros auxilios</p>}
                    {p.bio && <p className="mt-2 max-w-[60ch] text-sm">{p.bio}</p>}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-sm font-medium ${COLOR[p.estado]}`}>{LABEL[p.estado]}</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {p.estado === "recibida" && (
                    <Btn onClick={() => accion(p.id, { estado: "en_revision" })} busy={busyId === p.id}>A revisión</Btn>
                  )}
                  {(p.estado === "recibida" || p.estado === "en_revision") && (
                    <Btn onClick={() => accion(p.id, { estado: "entrevista" })} busy={busyId === p.id}>Entrevista</Btn>
                  )}
                  {p.estado !== "aprobada" && p.estado !== "rechazada" && (
                    <>
                      <Btn tone="ok" onClick={() => accion(p.id, { estado: "aprobada" })} busy={busyId === p.id}>Aprobar y publicar</Btn>
                      <Btn
                        tone="no"
                        onClick={() => { const m = window.prompt("Motivo del rechazo"); if (m) accion(p.id, { estado: "rechazada", motivo_rechazo: m }); }}
                        busy={busyId === p.id}
                      >
                        Rechazar
                      </Btn>
                    </>
                  )}
                </div>
              </article>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`min-h-11 cursor-pointer rounded-xl px-4 text-sm font-medium transition-colors ${activo ? "bg-cobalto text-white" : "bg-white text-gris hover:text-tinta"}`}
    >
      {children}
    </button>
  );
}

function Btn({ onClick, busy, tone = "soft", children }: { onClick: () => void; busy: boolean; tone?: "ok" | "no" | "soft"; children: React.ReactNode }) {
  const clase = tone === "ok" ? "btn btn-primario" : tone === "no" ? "btn btn-peligro" : "btn btn-suave";
  return (
    <button type="button" onClick={onClick} disabled={busy} className={`${clase} text-sm disabled:opacity-60`}>
      {busy ? "..." : children}
    </button>
  );
}
