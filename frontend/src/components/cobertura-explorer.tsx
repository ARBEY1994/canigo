"use client";

import { useMemo, useState } from "react";
import { MAPA_VIEWBOX, MAPA_DEPARTAMENTOS } from "@/components/mapa-colombia";

export interface ZonaCobertura {
  nombre: string;
  ciudad: string;
  departamento: string | null;
}

function sinTildes(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Mapa de Colombia por departamento + buscador de municipios. */
export function CoberturaExplorer({ zonas }: { zonas: ZonaCobertura[] }) {
  const [consulta, setConsulta] = useState("");
  const [dpto, setDpto] = useState<string | null>(null);

  const porDpto = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const z of zonas) {
      const d = z.departamento ?? "Otro";
      const set = m.get(d) ?? new Set<string>();
      set.add(z.ciudad);
      m.set(d, set);
    }
    return m;
  }, [zonas]);

  const resultados = useMemo(() => {
    const q = sinTildes(consulta.trim());
    // Clave departamento+ciudad: hay municipios homonimos en varios dptos
    // ( Medellin en Antioquia y en Meta ) y cada uno cuenta donde esta.
    const porClave = new Map(zonas.map((z) => [`${z.departamento}|${z.ciudad}`, z]));
    return [...porClave.values()]
      .filter((z) => (!dpto || z.departamento === dpto) && (!q || sinTildes(z.ciudad).includes(q)))
      .sort((a, b) => a.ciudad.localeCompare(b.ciudad, "es"))
      .slice(0, 300);
  }, [zonas, consulta, dpto]);

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
      <figure className="m-0">
        <svg
          viewBox={MAPA_VIEWBOX}
          className="mx-auto block h-[60vh] max-h-[560px] w-full"
          role="img"
          aria-label="Mapa de Colombia: departamentos con cobertura CaniGo, resaltados en azul."
        >
          {MAPA_DEPARTAMENTOS.map((d) => {
            const n = dpto === d.nombre;
            const cubiertos = porDpto.get(d.nombre)?.size ?? 0;
            return (
              <path
                key={d.nombre}
                d={d.d}
                onClick={() => setDpto(n ? null : d.nombre)}
                className={`cursor-pointer transition-colors ${
                  n ? "fill-pelota" : "fill-cobalto hover:fill-cobalto-hondo"
                }`}
                stroke="#fff"
                strokeWidth="1.5"
              >
                <title>
                  {d.nombre}: {cubiertos} {cubiertos === 1 ? "municipio" : "municipios"}
                  {n ? " (tocar para quitar el filtro)" : " (tocar para filtrar)"}
                </title>
              </path>
            );
          })}
        </svg>
        <figcaption className="mt-2 text-sm text-gris">
          {dpto ? (
            <>
              Filtrando <strong className="text-tinta">{dpto}</strong>.{" "}
              <button
                type="button"
                onClick={() => setDpto(null)}
                className="text-cobalto underline underline-offset-4"
              >
                Quitar filtro
              </button>
            </>
          ) : (
            <>Toca un departamento para filtrar los municipios.</>
          )}
        </figcaption>
      </figure>

      <div>
        <label htmlFor="municipio" className="font-display text-lg font-bold">
          ¿Cubrimos tu municipio?
        </label>
        <input
          id="municipio"
          type="search"
          value={consulta}
          onChange={(e) => setConsulta(e.target.value)}
          placeholder="Escribe: Fusagasugá, Tibú, Leticia…"
          className="field-control mt-2"
          autoComplete="off"
        />
        <label htmlFor="dpto" className="sr-only">
          Filtrar por departamento
        </label>
        <select
          id="dpto"
          value={dpto ?? ""}
          onChange={(e) => setDpto(e.target.value || null)}
          className="field-control mt-3"
        >
          <option value="">Todos los departamentos</option>
          {MAPA_DEPARTAMENTOS.map((d) => (
            <option key={d.nombre} value={d.nombre}>
              {d.nombre} ({porDpto.get(d.nombre)?.size ?? 0})
            </option>
          ))}
        </select>
        <p className="mt-3 text-sm text-gris" role="status">
          {resultados.length === 0
            ? "Ningún municipio coincide todavía. Escríbelo y te avisamos cuando lleguemos."
            : `${resultados.length}${resultados.length === 300 ? "+ de" : ""} ${
                resultados.length === 1 ? "municipio" : "municipios"
              }${dpto ? ` en ${dpto}` : ""}.`}
        </p>
        <ul className="mt-2 flex max-h-[26rem] flex-col gap-px overflow-y-auto rounded-2xl border border-linea">
          {resultados.map((z) => (
            <li
              key={`${z.departamento}-${z.ciudad}`}
              className="flex items-baseline justify-between gap-3 bg-fondo px-4 py-2.5"
            >
              <span className="font-medium">{z.ciudad}</span>
              <span className="text-sm whitespace-nowrap text-gris">{z.departamento}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
