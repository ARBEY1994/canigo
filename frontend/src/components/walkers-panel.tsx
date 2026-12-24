"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  createWalker,
  deleteWalker,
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
  { id: "todos", label: "Todos" },
  { id: "activos", label: "Activos" },
  { id: "inactivos", label: "Inactivos" },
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
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [editing, setEditing] = useState<Walker | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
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

  const zones = useMemo(
    () => [...new Set((walkers ?? []).map((w) => w.zona))],
    [walkers],
  );

  const activos = walkers?.filter((w) => w.activo).length ?? 0;
  const total = walkers?.length ?? 0;
  const conteo = { todos: total, activos, inactivos: total - activos };

  const filtered = useMemo(() => {
    const q = normalizar(query.trim());
    return (walkers ?? []).filter(
      (w) =>
        (filtro === "todos" || w.activo === (filtro === "activos")) &&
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

  const handleToggle = async (w: Walker) => {
    setBusyId(w.id);
    const { id, ...input } = w;
    try {
      await updateWalker(id, { ...input, activo: !w.activo });
      setAviso({
        texto: `${w.nombre} ahora está ${w.activo ? "inactivo" : "activo"}.`,
        error: false,
      });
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

  const handleDelete = async (w: Walker) => {
    setBusyId(w.id);
    try {
      await deleteWalker(w.id);
      setAviso({
        texto: `${w.nombre} quedó inactivo. Puedes reactivarlo cuando quieras.`,
        error: false,
      });
      await load();
    } catch {
      setAviso({
        texto: `No pudimos eliminar a ${w.nombre}. Inténtalo de nuevo.`,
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
                `${activos} de ${total} ${total === 1 ? "disponible" : "disponibles"} para pasear`}
            </p>
          </div>
          {sesion?.rol === "admin" && (
            <button type="button" onClick={() => openForm(null)} className="btn btn-primario">
              <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
                <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" />
              </svg>
              Registrar paseador
            </button>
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
                setFiltro("todos");
              }}
              onEdit={openForm}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          )}
        </section>
      </main>

      <dialog ref={formDialog} aria-labelledby="form-title" className="panel-lateral">
        <WalkerForm
          key={formKey}
          editing={editing}
          zones={zones}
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
