import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getPrecios, getServicios, formatearCop } from "@/lib/api";
import { Encabezado, EstadoError, Pie } from "@/components/site";
import { Salchicha } from "@/components/salchicha";

export const metadata: Metadata = {
  title: "Paseos",
  description:
    "Qué incluye un paseo de CaniGo: paseador a solas con tu perro, GPS en vivo y reporte con fotos. Precios desde la API.",
};

const INCLUYE = [
  {
    titulo: "Paseo a solas",
    texto:
      "El paseador va con tu perro, sin mezclarlo con otros animales ni con grupos grandes.",
  },
  {
    titulo: "Recorrido en vivo",
    texto:
      "Sigues el paseo en el mapa desde el navegador y ves la hora de la última ubicación.",
  },
  {
    titulo: "Reporte con fotos",
    texto:
      "Al terminar recibes la ruta, las fotos y las novedades del paseo, y lo calificas.",
  },
  {
    titulo: "Antes de pagar, todo claro",
    texto:
      "El precio total y la política de cancelación se muestran antes de confirmar. Después no hay cargos sorpresa.",
  },
];

const REGLAS = [
  "El precio depende solo de la duración y del número de perros.",
  "Recogida y devolución a la puerta de tu casa, dentro de la zona atendida.",
  "Puedes cancelar gratis hasta el límite que se muestra al reservar.",
];

type Carga =
  | { error: false; servicios: Awaited<ReturnType<typeof getServicios>>; desde: number | null }
  | { error: true };

async function cargar(): Promise<Carga> {
  try {
    const [servicios, precios] = await Promise.all([getServicios(), getPrecios()]);
    const paseos = servicios.filter((s) => s.nombre === "paseo");
    const desde = precios.length
      ? Math.min(...precios.map((p) => p.dinero.monto))
      : null;
    return { error: false, servicios: paseos.length ? paseos : servicios, desde };
  } catch {
    return { error: true };
  }
}

export default function PaseosPage() {
  return (
    <>
      <div className="sobre-cobalto flex flex-1 flex-col bg-cobalto text-white">
        <Encabezado />
        <div className="mx-auto flex w-full max-w-6xl items-end gap-6 px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em]">
              Un paseo,
              <br />
              bien hecho.
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed sm:text-xl">
              Esto es lo que hace CaniGo por tu perro cada vez que reservas.
            </p>
          </div>
          <Salchicha className="hidden h-40 w-72 shrink-0 lg:flex" />
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid gap-6 sm:grid-cols-2">
          {INCLUYE.map((item) => (
            <article key={item.titulo} className="rounded-3xl bg-fondo p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold">{item.titulo}</h2>
              <p className="mt-2 leading-relaxed text-gris">{item.texto}</p>
            </article>
          ))}
        </div>
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="mt-10 h-80 animate-pulse rounded-3xl border border-linea bg-fondo"
            />
          }
        >
          <OfertaDelCatalogo />
        </Suspense>
      </main>
      <Pie />
    </>
  );
}

async function OfertaDelCatalogo() {
  const carga = await cargar();
  if (carga.error) {
    return <EstadoError mensaje="No pudimos cargar los servicios ahora mismo." />;
  }
  if (!carga.servicios.length) {
    return <EstadoError mensaje="Todavía no hay paseos publicados." vacio />;
  }
  return (
    <>
      {carga.servicios.map((servicio) => (
        <section
          key={servicio.id}
          className="mt-10 rounded-3xl border border-linea p-6 sm:p-8"
          aria-labelledby={`servicio-${servicio.id}`}
        >
          <h2 id={`servicio-${servicio.id}`} className="font-display text-2xl font-bold">
            {servicio.nombre === "paseo" ? "Paseos" : servicio.nombre}
          </h2>
          <p className="mt-2 max-w-[70ch] leading-relaxed text-gris">
            {servicio.descripcion}
          </p>
          <ul className="mt-5 flex flex-col gap-2">
            {REGLAS.map((regla) => (
              <li key={regla} className="flex gap-3 leading-relaxed">
                <span aria-hidden="true" className="mt-2 size-2 flex-none rounded-full bg-cobalto" />
                {regla}
              </li>
            ))}
          </ul>
          <p className="mt-6 font-display text-2xl font-bold">
            {carga.desde !== null ? (
              <>
                Desde {formatearCop(carga.desde)}{" "}
                <span className="text-base font-normal text-gris">por paseo</span>
              </>
            ) : (
              "Precios por publicar"
            )}
          </p>
          <Link href="/precios" className="btn btn-primario mt-6">
            Ver la tabla de precios
          </Link>
        </section>
      ))}
    </>
  );
}
