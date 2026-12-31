"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Logo } from "@/components/logo";
import {
  ApiError,
  actualizarMiPerfil,
  cerrarCuentaPaseador,
  generarMisCodigos,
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

type FormPerfil = {
  ciudad: string;
  zona: string;
  telefono: string;
  email: string;
  tarifa_libre: string;
  bio: string;
  foto_url: string;
  max_perros: number;
  tiene_auto: boolean;
};

const formDesde = (p: PerfilPaseador): FormPerfil => ({
  ciudad: p.ciudad ?? "",
  zona: p.zona ?? "",
  telefono: p.telefono ?? "",
  email: p.email ?? "",
  tarifa_libre: p.tarifa_libre ?? "",
  bio: p.bio ?? "",
  foto_url: p.foto_url ?? "",
  max_perros: p.max_perros ?? 1,
  tiene_auto: p.tiene_auto ?? false,
});

export default function PaseadorPage() {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [perfil, setPerfil] = useState<PerfilPaseador | null>(null);
  const [sinPerfil, setSinPerfil] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [form, setForm] = useState<FormPerfil | null>(null);
  const [codigos, setCodigos] = useState<string[] | null>(null);
  const [generando, setGenerando] = useState(false);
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

  const abrirEdicion = () => {
    if (!perfil) return;
    setForm(formDesde(perfil));
    setOkMsg(null);
    setError(null);
    setEditando(true);
  };

  const set = <K extends keyof FormPerfil>(campo: K, valor: FormPerfil[K]) =>
    setForm((f) => (f ? { ...f, [campo]: valor } : f));

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setGuardando(true);
    setError(null);
    try {
      const actualizado = await actualizarMiPerfil(form);
      setPerfil(actualizado);
      setEditando(false);
      setOkMsg("Guardado. Los cambios ya se ven en tu perfil público.");
    } catch {
      setError("No pudimos guardar. Revisa los datos (máximo 8 perros, textos sin excederse).");
    } finally {
      setGuardando(false);
    }
  };

  const generar = async () => {
    setGenerando(true);
    setError(null);
    try {
      setCodigos(await generarMisCodigos());
    } catch {
      setError("No pudimos generar los códigos. Inténtalo de nuevo.");
    } finally {
      setGenerando(false);
    }
  };

  const copiar = async () => {
    if (codigos) await navigator.clipboard?.writeText(codigos.join("\n")).catch(() => undefined);
  };

  const descargar = () => {
    if (!codigos) return;
    const texto = [
      "CaniGo - codigos de recuperacion",
      "Guardalos en un lugar seguro. Cada codigo sirve una sola vez.",
      "",
      ...codigos,
      "",
    ].join("\n");
    const url = URL.createObjectURL(new Blob([texto], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "codigos-canigo.txt";
    a.click();
    URL.revokeObjectURL(url);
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
                {!editando && !perfil.baja_solicitada_en && (
                  <button type="button" onClick={abrirEdicion} className="btn btn-suave ms-auto min-h-11 px-4 text-sm">
                    Editar
                  </button>
                )}
              </div>

              {okMsg && !editando && (
                <p role="status" className="mt-4 rounded-2xl bg-pelota px-4 py-3 text-sm font-medium">
                  {okMsg}
                </p>
              )}

              {editando && form ? (
                <form onSubmit={guardar} className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Campo label="Ciudad" id="f-ciudad">
                    <input id="f-ciudad" value={form.ciudad} onChange={(e) => set("ciudad", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Zona o barrio" id="f-zona">
                    <input id="f-zona" value={form.zona} onChange={(e) => set("zona", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Teléfono público" id="f-telefono">
                    <input id="f-telefono" type="tel" value={form.telefono} onChange={(e) => set("telefono", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Correo público" id="f-email">
                    <input id="f-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Tarifa (tú la pones, como quieras escribirla)" id="f-tarifa">
                    <input id="f-tarifa" value={form.tarifa_libre} placeholder="Ej: $20.000 el paseo de una hora" onChange={(e) => set("tarifa_libre", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Máximo de perros por paseo (tope: 8)" id="f-max">
                    <input id="f-max" type="number" min={1} max={8} value={form.max_perros} onChange={(e) => set("max_perros", Number(e.target.value))} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Foto de perfil (enlace de imagen)" id="f-foto" full>
                    <input id="f-foto" type="url" value={form.foto_url} placeholder="https://..." onChange={(e) => set("foto_url", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <Campo label="Bio: cuéntale a los dueños cómo trabajas" id="f-bio" full>
                    <textarea id="f-bio" rows={4} maxLength={1500} value={form.bio} onChange={(e) => set("bio", e.target.value)} className="field-control mt-1.5" />
                  </Campo>
                  <label className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2">
                    <input type="checkbox" checked={form.tiene_auto} onChange={(e) => set("tiene_auto", e.target.checked)} className="mt-1 size-5" />
                    <span>Tengo auto para traslados</span>
                  </label>
                  <div className="flex justify-end gap-3 sm:col-span-2">
                    <button type="button" onClick={() => setEditando(false)} className="btn btn-suave">
                      Cancelar
                    </button>
                    <button type="submit" disabled={guardando} className="btn btn-primario">
                      {guardando ? "Guardando..." : "Guardar cambios"}
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="mt-5 grid gap-x-8 gap-y-4 text-sm sm:grid-cols-2">
                  <div><dt className="text-gris">Zona</dt><dd className="mt-0.5 font-medium">{perfil.ciudad ?? "—"} · {perfil.zona}</dd></div>
                  <div><dt className="text-gris">Tarifa publicada</dt><dd className="mt-0.5 font-medium">{perfil.tarifa_libre ?? "Sin tarifa aún"}</dd></div>
                  <div><dt className="text-gris">Máximo de perros</dt><dd className="mt-0.5 font-medium">{perfil.max_perros}</dd></div>
                  <div><dt className="text-gris">Plan</dt><dd className="mt-0.5 font-medium">{perfil.plan_tipo} hasta {fecha(perfil.plan_hasta)}</dd></div>
                  <div><dt className="text-gris">Documento en registro</dt><dd className="mt-0.5 font-medium">{perfil.documento_tipo ?? "—"} {perfil.documento_numero ?? ""}</dd></div>
                  <div><dt className="text-gris">Contacto público</dt><dd className="mt-0.5 font-medium break-words">{perfil.telefono} · {perfil.email}</dd></div>
                  {perfil.bio && <div className="sm:col-span-2"><dt className="text-gris">Bio</dt><dd className="mt-0.5 whitespace-pre-line">{perfil.bio}</dd></div>}
                </dl>
              )}

              {perfil.baja_solicitada_en && (
                <p className="mt-5 rounded-2xl bg-linea/50 p-4 text-sm text-gris">
                  Pediste cerrar tu cuenta el {fecha(perfil.baja_solicitada_en)}. Tu perfil ya
                  no es visible.
                </p>
              )}
            </section>

            {!perfil.baja_solicitada_en && (
              <section
                aria-label="Acceso de respaldo"
                className="mt-6 rounded-3xl bg-white p-8 shadow-sm"
              >
                <h2 className="font-display text-xl font-bold">Acceso de respaldo</h2>
                <p className="mt-2 text-sm text-gris">
                  Si olvidas tu clave, con uno de estos códigos la recuperas al
                  instante. Guárdalos en un lugar seguro: solo se muestran ahora,
                  y cada código sirve una sola vez.
                </p>
                {codigos ? (
                  <>
                    <ul className="mt-4 grid gap-2 text-center font-mono text-sm tracking-wider sm:grid-cols-2">
                      {codigos.map((c) => (
                        <li key={c} className="rounded-xl bg-linea/60 px-3 py-2">
                          {c}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex gap-3">
                      <button type="button" onClick={() => void copiar()} className="btn btn-suave min-h-11 px-4 text-sm">
                        Copiar
                      </button>
                      <button type="button" onClick={descargar} className="btn btn-primario min-h-11 px-4 text-sm">
                        Descargar
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void generar()}
                    disabled={generando}
                    className="btn btn-suave mt-5"
                  >
                    {generando ? "Generando..." : "Generar mis códigos"}
                  </button>
                )}
              </section>
            )}

            {!perfil.baja_solicitada_en && (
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
            )}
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

function Campo({ label, id, full, children }: { label: string; id: string; full?: boolean; children: React.ReactNode }) {
  return (
    <div className={full ? "sm:col-span-2" : undefined}>
      <label className="block text-sm font-medium" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
