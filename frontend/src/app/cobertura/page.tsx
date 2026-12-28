import { Suspense } from "react";
import type { Metadata } from "next";
import { getZonas } from "@/lib/api";
import { CoberturaExplorer } from "@/components/cobertura-explorer";
import { Encabezado, EstadoError, Pie } from "@/components/site";
import { MAPA_DEPARTAMENTOS } from "@/components/mapa-colombia";

export const metadata: Metadata = {
  title: "Cobertura",
  description:
    "Mapa de cobertura de CaniGo en Colombia: municipios y barrios atendidos, departamento por departamento.",
};

export default function CoberturaPage() {
  return (
    <>
      <div className="sobre-cobalto flex flex-1 flex-col bg-cobalto text-white">
        <Encabezado />
        <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em]">
            Tu barrio,
            <br />
            a pocos minutos.
          </h1>
          <p className="mt-5 max-w-[52ch] text-lg leading-relaxed sm:text-xl">
            CaniGo es para todo Colombia: {MAPA_DEPARTAMENTOS.length}{" "}
            departamentos y sus municipios, activando cada casco urbano a
            medida que hay paseadores verificados en él.
          </p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14 sm:px-8 sm:py-20">
        <Suspense
          fallback={
            <div
              aria-hidden="true"
              className="h-[60vh] animate-pulse rounded-3xl border border-linea bg-fondo"
            />
          }
        >
          <ZonasPublicadas />
        </Suspense>
      </main>
      <Pie />
    </>
  );
}

async function ZonasPublicadas() {
  let zonas;
  try {
    zonas = await getZonas();
  } catch {
    return <EstadoError mensaje="No pudimos cargar las zonas ahora mismo." />;
  }
  if (!zonas.length) {
    return <EstadoError mensaje="Todavía no hay zonas publicadas." vacio />;
  }

  return <CoberturaExplorer zonas={zonas} />;
}
