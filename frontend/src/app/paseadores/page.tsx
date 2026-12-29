import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { listarPaseadores } from "@/lib/api";
import { Encabezado, EstadoError, Pie } from "@/components/site";
import { Salchicha } from "@/components/salchicha";

export const metadata: Metadata = {
  title: "Encuentra paseadores",
  description:
    "Directorio de paseadores de perros independientes en Colombia. Contacta directo y acuerda con cada paseador.",
};

export default function PaseadoresPage({
  searchParams,
}: {
  searchParams: Promise<{ ciudad?: string; q?: string }>;
}) {
  return (
    <>
      <div className="sobre-cobalto flex flex-1 flex-col bg-cobalto text-white">
        <Encabezado />
        <div className="mx-auto flex w-full max-w-6xl items-end justify-between gap-6 px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
          <div>
            <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em]">
              Encuentra paseador
              <br />
              en tu zona.
            </h1>
            <p className="mt-5 max-w-[52ch] text-lg leading-relaxed sm:text-xl">
              Cada paseador es independiente: acuerda tarifas y condiciones
              directamente con él. CaniGo no cobra los paseos.
            </p>
          </div>
          <Salchicha className="hidden h-36 w-72 shrink-0 lg:flex" />
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <form action="/paseadores" method="get" className="flex flex-wrap items-end gap-3">
          <div className="min-w-56 flex-1">
            <label htmlFor="ciudad" className="block text-sm font-medium">Ciudad o municipio</label>
            <input id="ciudad" name="ciudad" placeholder="Bogotá, Medellín, Neiva…" className="field-control mt-1.5" />
          </div>
          <div className="min-w-56 flex-1">
            <label htmlFor="q" className="block text-sm font-medium">Nombre del paseador</label>
            <input id="q" name="q" placeholder="Opcional" className="field-control mt-1.5" />
          </div>
          <button type="submit" className="btn btn-primario">Buscar</button>
        </form>

        <Suspense fallback={<EsqueletoGrid />}>
          <Resultados serverPromise={searchParams} />
        </Suspense>
      </main>
      <Pie />
    </>
  );
}

function EsqueletoGrid() {
  return (
    <div aria-hidden="true" className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-56 animate-pulse rounded-3xl bg-fondo" />
      ))}
    </div>
  );
}

async function Resultados({
  serverPromise,
}: {
  serverPromise: Promise<{ ciudad?: string; q?: string }>;
}) {
  const { ciudad, q } = await serverPromise;
  let paseadores;
  try {
    paseadores = await listarPaseadores({
      ...(ciudad ? { ciudad } : {}),
      ...(q ? { q } : {}),
    });
  } catch {
    return (
      <div className="mt-10">
        <EstadoError mensaje="No pudimos cargar los paseadores ahora mismo." />
      </div>
    );
  }

  if (!paseadores.length) {
    return (
      <p className="mt-10 max-w-[50ch] text-gris">
        Todavía no hay paseadores publicados en esa búsqueda. Los perfiles
        aparecen cuando el equipo de CaniGo aprueba la postulación. ¿Paseas
        perros?{" "}
        <Link href="/trabaja-con-nosotros" className="font-medium text-cobalto underline underline-offset-4">
          Postúlate aquí
        </Link>
        .
      </p>
    );
  }

  return (
    <ul className="mt-10 grid list-none gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Paseadores disponibles">
      {paseadores.map((p) => (
        <li key={p.slug}>
          <Link
            href={`/paseadores/${p.slug}`}
            className="block h-full rounded-3xl border border-linea p-6 transition-colors hover:border-cobalto hover:bg-cobalto-suave/40"
          >
            <p className="font-display text-2xl font-bold">{p.nombre}</p>
            <p className="mt-1 text-sm text-gris">
              {[p.ciudad, p.zona].filter(Boolean).join(" · ") || "Colombia"}
            </p>
            {p.tarifa_libre && (
              <p className="mt-4 font-display text-lg font-bold text-cobalto">{p.tarifa_libre}</p>
            )}
            <p className="mt-3 text-sm text-gris">
              {p.experiencia_anios} {p.experiencia_anios === 1 ? "año" : "años"} de experiencia
              {p.tiene_auto ? " · con auto" : ""} · hasta {p.max_perros} perros
            </p>
            {p.documento_revisado_en && (
              <p className="mt-4 text-xs text-gris">
                Documento revisado el{" "}
                {new Date(p.documento_revisado_en).toLocaleDateString("es-CO")}
              </p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
