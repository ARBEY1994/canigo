"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import {
  ApiError,
  cerrarCuentaPaseador,
  getMiPerfil,
  logout,
  yo,
  type PerfilPaseador,
  type SesionUsuario,
} from "@/lib/api";

const ESTADO_TEXTO: Record<string, string> = {
  publicada: "Publicada en el directorio",
  pendiente: "Pendiente (sin plan vigente)",
  suspendida: "Suspendida",
  retirada: "Retirada",
};

export default function PaseadorPage() {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [perfil, setPerfil] = useState<PerfilPaseador | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bajaDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    yo().then(
      (u) => {
        if (u.rol === "admin") {
          router.replace("/admin/paseadores");
          return;
        }
        if (u.rol !== "paseador") {
          router.replace("/");
          return;
        }
        setSesion(u);
        return getMiPerfil().then(
          setPerfil,
          (e: unknown) => {
            if (e instanceof ApiError && e.status === 404) setSinPerfil(true);
            else if (e instanceof ApiError && e.status === 401) router.replace("/admin/login");
            else setError("No pudimos cargar tu perfil. Inténtalo de nuevo.");
          },
        );
      },
      () => router.replace("/admin/login"),
    );
  }, [router]);

  const cerrar = async () => {
    setCerrando(true);
    try {
      await cerrarCuentaPaseador();
      bajaDialog.current?.close();
      router.replace("/");
    } catch {
      setError("No pudimos cerrar la cuenta. Inténtalo de nuevo.");
      setCerrando(false);
    }
  };

  const fecha = (iso: string | null) =>
    iso ? new Date(iso).toLocaleDateString("es-CO") : "—";

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <header className="sobre-cobalto bg-cobalto text-white">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
          <Logo />
          {sesion && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm opacity-90 sm:inline">{sesion.correo}</span>
              <button
                type="button"
                onClick={async () => {
                  await logout().catch(() => undefined);
                  router.replace("/");
                }}
                className="min-h-11 cursor-pointer rounded-lg border border-white/40 px-3 text-sm font-medium transition-colors hover:bg-white/10"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-8">
        <h1 className="font-display text-4xl font-bold tracking-tight">Mi cuenta</h1>

        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-error">{error}</p>
        )}

        {sinPerfil && (
          <div className="mt-6 rounded-3xl bg-white p-8 shadow-sm">
            <p className="text-gris">
              Aún no tienes perfil de paseador. Completa tu postulación y, cuando el equipo
              la apruebe, tu perfil aparecerá aquí.
            </p>
            <a href="/trabaja-con-nosotros" className="btn btn-primario mt-5">Postularme</a>
          </div>
        )}

        {perfil && (
          <>
            <section
              aria-label="Datos del perfil"
              className="mt-6 rounded-3xl bg-white p-8 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl font-bold">{perfil.nombre}</h2>
                <span className="rounded-full bg-linea/70 px-3 py-1 text-sm font-medium text-gris">
                  {perfil.baja_solicitada_en ? "Baja en trámite" : (ESTADO_TEXTO[perfil.estado] ?? perfil.estado)}
                </span>
              </div>
              <dl className="mt-5 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                <div><dt className="text-gris">Zona</dt><dd className="mt-0.5 font-medium">{perfil.ciudad ?? "—"} · {perfil.zona}</dd></div>
                <div><dt className="text-gris">Tarifa publicada</dt><dd className="mt-0.5 font-medium">{perfil.tarifa_libre ?? "Sin tarifa aún"}</dd></div>
                <div><dt className="text-gris">Máximo de perros</dt><dd className="mt-0.5 font-medium">{perfil.max_perros}</dd></div>
                <div><dt className="text-gris">Plan</dt><dd className="mt-0.5 font-medium">{perfil.plan_tipo} hasta {fecha(perfil.plan_hasta)}</dd></div>
                <div><dt className="text-gris">Documento en registro</dt><dd className="mt-0.5 font-medium">{perfil.documento_tipo ?? "—"} {perfil.documento_numero ?? ""}</dd></div>
                <div><dt className="text-gris">Contacto público</dt><dd className="mt-0.5 font-medium break-words">{perfil.telefono} · {perfil.email}</dd></div>
              </dl>
              {perfil.baja_solicitada_en && (
                <p className="mt-5 rounded-2xl bg-linea/50 p-4 text-sm text-gris">
                  Pediste cerrar tu cuenta el {fecha(perfil.baja_solicitada_en)}. Tu perfil ya
                  no es visible.
                </p>
              )}
            </section>

            <section
              aria-label="Cerrar cuenta"
              className="mt-6 rounded-3xl border border-error/30 bg-white p-8"
            >
              <h2 className="font-display text-xl font-bold">Cerrar mi cuenta</h2>
              <button
                type="button"
                onClick={() => bajaDialog.current?.showModal()}
                className="btn btn-suave mt-5 text-error"
              >
                Cerrar mi cuenta
              </button>
            </section>
          </>
        )}
      </main>

      <dialog ref={bajaDialog} aria-labelledby="baja-title" className="rounded-3xl p-0 backdrop:bg-tinta/50">
        <div className="w-[min(92vw,28rem)] bg-white p-8">
          <h2 id="baja-title" className="font-display text-2xl font-bold">¿Cerrar tu cuenta?</h2>
          <p className="mt-3 text-sm text-gris">
            ¿Seguro que quieres cerrar tu cuenta? No se puede deshacer.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => bajaDialog.current?.close()}
              className="btn btn-suave"
            >
              Seguir publicado
            </button>
            <button
              type="button"
              onClick={() => void cerrar()}
              disabled={cerrando}
              className="btn bg-error text-white hover:bg-error/90"
            >
              {cerrando ? "Cerrando..." : "Sí, cerrarla"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
