"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  cambiarEstadoPaseador,
  createWalker,
  descargarRegistroSic,
  listWalkers,
  logout,
  updateWalker,
  yo,
  type SesionUsuario,
  type Walker,
  type WalkerInput,
} from "@/lib/api";
import { Logo } from "@/components/logo";
import { WalkerForm } from "@/components/walker-form";
import { WalkerTable } from "@/components/walker-table";

const FILTROS = [
  { id: "todas", label: "Todas" },
  { id: "publicada", label: "Publicadas" },
  { id: "suspendida", label: "Suspendidas" },
  { id: "retirada", label: "Retiradas" },
  { id: "pendiente", label: "Pendientes" },
] as const;

type Filtro = (typeof FILTROS)[number]["id"];
type Aviso = { texto: string; error: boolean };

/** Permite buscar "usaquen" y encontrar "Usaquén". */
const normalizar = (s: string) =>
  s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function WalkersPanel() {
  const router = useRouter();
  const [sesion, setSesion] = useState<SesionUsuario | null>(null);
  const [walkers, setWalkers] = useState<Walker[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [editing, setEditing] = useState<Walker | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [sicBusy, setSicBusy] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const formDialog = useRef<HTMLDialogElement>(null);

  const load = useCallback(
    () =>
      listWalkers().then(
        (data) => {
          setWalkers(data);
          setLoadError(false);
        },
        (e: unknown) => {
          if (e instanceof ApiError && e.status === 401) {
            router.replace("/admin/login");
            return;
          }
          setLoadError(true);
        },
      ),
    [router],
  );

  useEffect(() => {
    void yo().then(setSesion, () => undefined);
    void load();
  }, [load]);

  useEffect(() => {
    if (!aviso || aviso.error) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  const zonas = useMemo(
    () => [...new Set((walkers ?? []).map((w) => w.zona))],
    [walkers],
  );

  const estadoDe = (w: Walker) => w.estado ?? "pendiente";
  const porEstado = (e: string) => walkers?.filter((w) => estadoDe(w) === e).length ?? 0;
  const total = walkers?.length ?? 0;
  const conteo: Record<Filtro, number> = {
    todas: total,
    publicada: porEstado("publicada"),
    suspendida: porEstado("suspendida"),
    retirada: porEstado("retirada"),
    pendiente: porEstado("pendiente"),
  };

  const filtered = useMemo(() => {
    const q = normalizar(query.trim());
    return (walkers ?? []).filter(
      (w) =>
        (filtro === "todas" || estadoDe(w) === filtro) &&
        (normalizar(w.nombre).includes(q) || normalizar(w.zona).includes(q)),
    );
  }, [walkers, query, filtro]);

  const openForm = (w: Walker | null) => {
    setEditing(w);
    setFormKey((k) => k + 1);
    formDialog.current?.showModal();
  };

  const handleSubmit = async (
    input: WalkerInput,
    id: number | null,
  ): Promise<boolean> => {
    try {
      if (id === null) await createWalker(input);
      else await updateWalker(id, input);
    } catch {
      return false;
    }
    formDialog.current?.close();
    setAviso({
      texto:
        id === null
          ? `${input.nombre} ya hace parte del equipo.`
          : `Guardamos los cambios de ${input.nombre}.`,
      error: false,
    });
    await load();
    return true;
  };

  const handleSic = async () => {
    setSicBusy(true);
    try {
      await descargarRegistroSic();
      setAviso({ texto: "Registro de oferentes descargado (la descarga quedó auditada).", error: false });
    } catch {
      setAviso({ texto: "No pudimos descargar el registro SIC. Inténtalo de nuevo.", error: true });
    } finally {
      setSicBusy(false);
    }
  };

  const handleEstado = async (w: Walker, destino: string, motivo?: string) => {
    setBusyId(w.id);
    try {
      await cambiarEstadoPaseador(w.id, { estado: destino, motivo });
      const texto =
        destino === "publicada"
          ? `${w.nombre} está publicado en el directorio.`
          : destino === "suspendida"
            ? `${w.nombre} quedó suspendido (con motivo y auditoría).`
            : `${w.nombre} fue retirado del directorio.`;
      setAviso({ texto, error: false });
      await load();
    } catch {
      setAviso({
        texto: `No pudimos cambiar el estado de ${w.nombre}. Inténtalo de nuevo.`,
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
          <p className="text-sm font-medium">Panel del equipo</p>
          {sesion && (
            <div className="ms-auto flex items-center gap-3">
              <span className="hidden text-sm opacity-90 sm:inline">
                {sesion.correo} · {sesion.rol}
              </span>
              <button
                type="button"
                onClick={async () => {
                  await logout().catch(() => undefined);
                  router.replace("/admin/login");
                }}
                className="min-h-11 cursor-pointer rounded-lg border border-white/40 px-3 text-sm font-medium transition-colors hover:bg-white/10"
              >
                Salir
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="font-display text-4xl leading-none font-bold tracking-tight sm:text-5xl">
              Paseadores
            </h1>
            <p className="mt-3 min-h-6 text-gris">
              {walkers &&
                `${porEstado("publicada")} de ${total} ${total === 1 ? "perfil" : "perfiles"} publicado${total === 1 ? "" : "s"}`}
            </p>
          </div>
          {sesion?.rol === "admin" && (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSic()}
                disabled={sicBusy}
                title="Registro de oferentes (art. 53, Ley 1480) para la SIC"
                className="btn btn-suave"
              >
                <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                  <path d="M10 3v9m0 0 3.5-3.5M10 12 6.5 8.5M4 16h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
                Registro SIC (CSV)
              </button>
              <button type="button" onClick={() => openForm(null)} className="btn btn-primario">
                <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                  <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
                </svg>
                Registrar paseador
              </button>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div role="group" aria-label="Filtrar por estado" className="flex rounded-xl bg-linea/60 p-1">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className="min-h-11 cursor-pointer rounded-lg px-3.5 text-sm font-medium text-gris transition-colors hover:text-tinta aria-pressed:bg-white aria-pressed:text-tinta sm:px-4"
              >
                {f.label}{" "}
                <span className="tabular-nums">{walkers ? conteo[f.id] : ""}</span>
              </button>
            ))}
          </div>
          <search className="w-full sm:w-80">
            <label htmlFor="q" className="visually-hidden">
              Buscar por nombre o barrio
            </label>
            <input
              id="q"
              type="search"
              placeholder="Buscar por nombre o barrio"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="field-control"
            />
          </search>
        </div>

        <section aria-label="Equipo de paseadores" className="mt-4 overflow-hidden rounded-3xl bg-white">
          {loadError ? (
            <div role="alert" className="px-6 py-16 text-center">
              <h2 className="font-display text-2xl font-bold">
                No pudimos cargar el equipo
              </h2>
              <p className="mx-auto mt-2 max-w-[44ch] text-gris">
                El servidor no respondió. Comprueba que el backend esté
                encendido y vuelve a intentarlo.
              </p>
              <button type="button" onClick={() => void load()} className="btn btn-primario mt-6">
                Reintentar
              </button>
            </div>
          ) : (
            <WalkerTable
              walkers={walkers === null ? null : filtered}
              hasAny={total > 0}
              busyId={busyId}
              puedeEditar={sesion?.rol === "admin"}
              onCreate={() => openForm(null)}
              onClearFilters={() => {
                setQuery("");
                setFiltro("todas");
              }}
              onEdit={openForm}
              onEstado={handleEstado}
            />
          )}
        </section>
      </main>

      <dialog ref={formDialog} aria-labelledby="form-title" className="panel-lateral">
        <WalkerForm
          key={formKey}
          editing={editing}
          zones={zonas}
          onSubmit={handleSubmit}
          onCancel={() => formDialog.current?.close()}
        />
      </dialog>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-5 z-10 flex justify-center"
      >
        {aviso && (
          <div
            className={`pointer-events-auto flex items-center gap-2 rounded-2xl py-1.5 ps-5 pe-1.5 text-white ${aviso.error ? "bg-error" : "bg-tinta"}`}
          >
            <p className="py-2 text-sm font-medium">{aviso.texto}</p>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setAviso(null)}
              className="grid size-11 flex-none cursor-pointer place-items-center rounded-xl hover:bg-white/15"
            >
              <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
