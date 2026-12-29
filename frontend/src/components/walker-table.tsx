"use client";

import { useState } from "react";
import type { Walker } from "@/lib/api";

interface Props {
  /** null mientras carga */
  walkers: Walker[] | null;
  hasAny: boolean;
  busyId: number | null;
  onCreate: () => void;
  onClearFilters: () => void;
  onEdit: (w: Walker) => void;
  onEstado: (w: Walker, estado: string, motivo?: string) => void;
  puedeEditar?: boolean;
}

const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

const experiencia = (n: number) =>
  n === 0 ? "Sin experiencia" : n === 1 ? "1 año" : `${n} años`;

const CHIP: Record<string, string> = {
  pendiente: "bg-linea/70 text-gris",
  publicada: "bg-pelota text-tinta",
  suspendida: "bg-error-suave text-error",
  retirada: "bg-tinta text-white",
};
const LABEL: Record<string, string> = {
  pendiente: "Pendiente",
  publicada: "Publicada",
  suspendida: "Suspendida",
  retirada: "Retirada",
};
const ACCION: Record<string, string> = {
  pendiente: "Publicar",
  publicada: "Suspender",
  suspendida: "Reactivar",
  retirada: "Reactivar",
};

export function WalkerTable({
  walkers,
  hasAny,
  busyId,
  onCreate,
  onClearFilters,
  onEdit,
  onEstado,
  puedeEditar = true,
}: Props) {
  // Confirmacion con motivo para acciones que sacan al paseador del directorio.
  const [dialogo, setDialogo] = useState<{ w: Walker; destino: "suspendida" | "retirada" } | null>(null);
  const [motivo, setMotivo] = useState("");
  const [errMotivo, setErrMotivo] = useState(false);

  if (!walkers) {
    return (
      <div role="status" className="p-5">
        <span className="visually-hidden">Cargando paseadores</span>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex animate-pulse items-center gap-4 py-3.5 motion-reduce:animate-none">
            <div className="size-11 rounded-full bg-linea" />
            <div className="h-4 w-40 rounded bg-linea" />
            <div className="ms-auto h-4 w-1/3 rounded bg-fondo" />
          </div>
        ))}
      </div>
    );
  }

  if (walkers.length === 0) {
    return (
      <div className="px-6 py-16 text-center">
        <h2 className="font-display text-2xl font-bold">
          {hasAny ? "Nadie coincide con tu búsqueda" : "Aún no hay paseadores"}
        </h2>
        <p className="mt-2 text-gris">
          {hasAny
            ? "Prueba con otro nombre, barrio o estado."
            : "Cuando alguien se postule en Trabaja con nosotros, aparecerá aquí."}
        </p>
        <button
          type="button"
          onClick={hasAny ? onClearFilters : onCreate}
          className={`btn mt-6 ${hasAny ? "btn-suave" : "btn-primario"}`}
        >
          {hasAny ? "Quitar filtros" : "Registrar paseador"}
        </button>
      </div>
    );
  }

  const pulsar = (w: Walker) => {
    const destino = siguienteEstado(w.estado ?? "pendiente");
    if (destino === "suspendida" || destino === "retirada") {
      setMotivo("");
      setErrMotivo(false);
      setDialogo({ w, destino });
    } else {
      onEstado(w, destino);
    }
  };

  const confirmar = () => {
    if (!motivo.trim()) {
      setErrMotivo(true);
      return;
    }
    if (dialogo) onEstado(dialogo.w, dialogo.destino, motivo.trim());
    setDialogo(null);
  };

  return (
    <>
      <div className="table-wrapper">
        <table className="walker-table">
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col">Barrio o localidad</th>
              <th scope="col">Contacto</th>
              <th scope="col">Experiencia</th>
              <th scope="col">Estado</th>
              <th scope="col">
                <span className="visually-hidden">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {walkers.map((w) => {
              const estado = w.estado ?? "pendiente";
              const accion = ACCION[estado];
              return (
                <tr key={w.id}>
                  <th scope="row" className="celda-ancha">
                    <span className="flex items-center gap-3 font-semibold">
                      <span
                        aria-hidden="true"
                        className={`grid size-11 flex-none place-items-center rounded-full font-display font-bold ${estado === "publicada" ? "bg-pelota" : "bg-linea text-gris"}`}
                      >
                        {iniciales(w.nombre)}
                      </span>
                      <span className="min-w-0 wrap-anywhere">{w.nombre}</span>
                    </span>
                  </th>
                  <td data-label="Barrio o localidad">{w.zona}</td>
                  <td data-label="Contacto" className="celda-ancha order-1 text-sm">
                    <a
                      href={`tel:${w.telefono.replace(/[^\d+]/g, "")}`}
                      className="block w-fit py-0.5 font-medium tabular-nums hover:text-cobalto hover:underline"
                    >
                      {w.telefono}
                    </a>
                    <a
                      href={`mailto:${w.email}`}
                      className="block w-fit py-0.5 wrap-anywhere text-gris hover:text-cobalto hover:underline"
                    >
                      {w.email}
                    </a>
                  </td>
                  <td data-label="Experiencia">
                    {experiencia(w.experiencia_anios)}
                    {w.tiene_auto && (
                      <span className="block text-sm text-gris">Con carro propio</span>
                    )}
                  </td>
                  <td className="order-2">
                    <span className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${CHIP[estado]}`}>
                      {LABEL[estado]}
                    </span>
                    {w.motivo_suspension && estado === "suspendida" && (
                      <span className="mt-1 block max-w-[24ch] text-xs text-gris" title={w.motivo_suspension}>
                        {w.motivo_suspension}
                      </span>
                    )}
                  </td>
                  <td className="order-3">
                    <div className="flex justify-end gap-1">
                      {puedeEditar && (
                        <>
                          <button
                            type="button"
                            aria-label={`Editar a ${w.nombre}`}
                            title="Editar"
                            disabled={busyId === w.id}
                            onClick={() => onEdit(w)}
                            className="btn-icono"
                          >
                            <Icono d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />
                          </button>
                          {accion && estado !== "retirada" && (
                            <button
                              type="button"
                              disabled={busyId === w.id}
                              onClick={() => pulsar(w)}
                              className={`btn min-h-11 px-3 text-sm ${accion === "Suspender" ? "btn-peligro" : "btn-suave"}`}
                            >
                              {busyId === w.id ? "..." : accion}
                            </button>
                          )}
                          {estado === "suspendida" && (
                            <button
                              type="button"
                              disabled={busyId === w.id}
                              onClick={() => {
                                setMotivo("");
                                setErrMotivo(false);
                                setDialogo({ w, destino: "retirada" });
                              }}
                              className="btn btn-suave min-h-11 px-3 text-sm"
                            >
                              Retirar
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {dialogo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="estado-title"
          className="fixed inset-0 z-50 grid place-items-center bg-tinta/55 p-4"
          onClick={() => setDialogo(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              confirmar();
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white p-6"
          >
            <h2 id="estado-title" className="font-display text-2xl font-bold text-balance">
              {dialogo.destino === "suspendida"
                ? `¿Suspender a ${dialogo.w.nombre}?`
                : `¿Retirar a ${dialogo.w.nombre}?`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gris">
              {dialogo.destino === "suspendida"
                ? "Sale del directorio pero conserva su cuenta y puede reactivarse con el motivo."
                : "Retiro definitivo. Para volver a aparecer deberia postularse de nuevo."}
              El motivo queda registrado en la auditoria.
            </p>
            <label className="mt-4 block text-sm font-medium" htmlFor="motivo">
              Motivo (obligatorio)
            </label>
            <input
              id="motivo"
              autoFocus
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                if (e.target.value.trim()) setErrMotivo(false);
              }}
              aria-invalid={errMotivo}
              className="field-control mt-1.5"
            />
            {errMotivo && (
              <p role="alert" className="mt-2 text-sm font-medium text-error">
                Escribe un motivo para continuar.
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setDialogo(null)} className="btn btn-suave">
                Cancelar
              </button>
              <button
                type="submit"
                className={`btn ${dialogo.destino === "suspendida" ? "btn-peligro" : "btn-primario"}`}
              >
                {dialogo.destino === "suspendida" ? "Suspender" : "Retirar"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

// Accion unica por estado: pendiente->publicar, publicada->suspender,
// suspendida->reactivar. "retirada" no ofrece accion (repostular).
function siguienteEstado(estado: string): "publicada" | "suspendida" | "retirada" {
  if (estado === "publicada") return "suspendida";
  return "publicada";
}

function Icono({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
