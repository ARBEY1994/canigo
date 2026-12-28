import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  formatearCop,
  getPrecios,
  getServicios,
  type Precio,
  type Servicio,
} from "@/lib/api";
import { Encabezado, EstadoError, Pie } from "@/components/site";

export const metadata: Metadata = {
  title: "Precios",
  description:
    "Tabla de precios de los paseos por duración y número de perros, en pesos colombianos. Un solo precio, sin cargos sorpresa.",
};

type Carga =
  | { error: false; servicios: Servicio[]; precios: Precio[] }
  | { error: true };

async function cargar(): Promise<Carga> {
  try {
    const [servicios, precios] = await Promise.all([getServicios(), getPrecios()]);
    return { error: false, servicios, precios };
  } catch {
    return { error: true };
  }
}

export default function PreciosPage() {
  return (
    <>
      <div className="sobre-cobalto flex flex-1 flex-col bg-cobalto text-white">
        <Encabezado />
        <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em]">
            Precios claros,
            <br />
            sin sorpresas.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed sm:text-xl">
            El precio depende solo de la duración del paseo y del número de
            perros. Lo que ves aquí es lo que se cobra.
          </p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14 sm:px-8 sm:py-20">
        <Suspense fallback={<EsqueletoTabla />}>
          <PreciosDelCatalogo />
        </Suspense>
        <p className="mt-8 max-w-[60ch] text-gris">
          ¿Paseas perros? <Link href="/paseos" className="font-medium text-cobalto underline underline-offset-4">Mira qué incluye un paseo</Link>{" "}
          y cuánto queda para ti después de la comisión de CaniGo.
        </p>
      </main>
      <Pie />
    </>
  );
}

function EsqueletoTabla() {
  return (
    <div
      aria-hidden="true"
      className="h-72 animate-pulse rounded-3xl border border-linea bg-fondo"
    />
  );
}

async function PreciosDelCatalogo() {
  const carga = await cargar();
  if (carga.error) {
    return <EstadoError mensaje="No pudimos cargar los precios en este momento." />;
  }
  const { servicios, precios } = carga;
  if (!servicios.length || !precios.length) {
    return (
      <EstadoError
        mensaje="Todavía no hay precios publicados. Vuelve pronto."
        vacio
      />
    );
  }
  const duraciones = [...new Set(precios.map((p) => p.duracion_min))].sort(
    (a, b) => a - b,
  );
  const perros = [...new Set(precios.map((p) => p.cantidad_perros))].sort(
    (a, b) => a - b,
  );
  const monto = (duracion: number, cantidad: number) =>
    precios.find((p) => p.duracion_min === duracion && p.cantidad_perros === cantidad);

  return (
    <div className="overflow-x-auto rounded-3xl border border-linea">
      <table className="walker-table w-full min-w-96 text-start">
        <caption className="sr-only">
          Precios por duración del paseo y número de perros, en pesos
          colombianos.
        </caption>
        <thead>
          <tr>
            <th scope="col">Duración</th>
            {perros.map((n) => (
              <th key={n} scope="col" className="text-end">
                {n === 1 ? "1 perro" : `${n} perros`}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {duraciones.map((d) => (
            <tr key={d}>
              <th scope="row" className="font-medium">
                {d} min
              </th>
              {perros.map((n) => {
                const precio = monto(d, n);
                return (
                  <td key={n} className="text-end font-display text-xl font-bold tabular-nums">
                    {precio ? formatearCop(precio.dinero.monto) : "—"}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

