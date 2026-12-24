"use client";

import { useRef, useState } from "react";
import type { Walker } from "@/lib/api";

interface Props {
  /** null mientras carga */
  walkers: Walker[] | null;
  hasAny: boolean;
  busyId: number | null;
  onCreate: () => void;
  onClearFilters: () => void;
  onEdit: (w: Walker) => void;
  onToggle: (w: Walker) => void;
  onDelete: (w: Walker) => void;
  /** false = solo lectura (usuario autenticado sin rol admin) */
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

export function WalkerTable({
  walkers,
  hasAny,
  busyId,
  onCreate,
  onClearFilters,
  onEdit,
  onToggle,
  onDelete,
  puedeEditar = true,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState<Walker | null>(null);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.returnValue === "confirm" && pending) onDelete(pending);
    if (dialog) dialog.returnValue = "";
    setPending(null);
  };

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
            : "Registra al primero para empezar a armar el equipo."}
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
            {walkers.map((w) => (
              <tr key={w.id}>
                <th scope="row" className="celda-ancha">
                  <span className="flex items-center gap-3 font-semibold">
                    <span
                      aria-hidden="true"
                      className={`grid size-11 flex-none place-items-center rounded-full font-display font-bold ${w.activo ? "bg-pelota" : "bg-linea text-gris"}`}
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
                  {puedeEditar ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={w.activo}
                      aria-label={`${w.nombre} disponible para pasear`}
                      disabled={busyId === w.id}
                      onClick={() => onToggle(w)}
                      className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg text-sm font-medium disabled:cursor-wait disabled:opacity-50"
                    >
                      <span className="interruptor" />
                      <span className="w-14 text-start">{w.activo ? "Activo" : "Inactivo"}</span>
                    </button>
                  ) : (
                    <span className="text-sm font-medium">
                      {w.activo ? "Activo" : "Inactivo"}
                    </span>
                  )}
                </td>
                <td className="order-3">
                  <div className="flex justify-end">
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
                    <button
                      type="button"
                      aria-label={`Eliminar a ${w.nombre}`}
                      title="Eliminar"
                      disabled={busyId === w.id}
                      onClick={() => {
                        setPending(w);
                        dialogRef.current?.showModal();
                      }}
                      className="btn-icono hover:bg-error-suave hover:text-error"
                    >
                      <Icono d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
                    </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dialog ref={dialogRef} onClose={handleClose} aria-labelledby="delete-title">
        <h2 id="delete-title" className="font-display text-2xl font-bold text-balance">
          ¿Desactivar a {pending?.nombre}?
        </h2>
        <p className="mt-2 leading-relaxed text-gris">
          Dejará de aparecer como disponible, pero conservamos su historial por
          si vuelve a trabajar con nosotros.
        </p>
        <form method="dialog" className="mt-6 flex justify-end gap-3">
          <button autoFocus type="submit" value="cancel" className="btn btn-suave">
            Cancelar
          </button>
          <button type="submit" value="confirm" className="btn btn-peligro">
            Desactivar
          </button>
        </form>
      </dialog>
    </>
  );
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
