import { CabezaSalchicha } from "@/components/salchicha";

/* Ilustraciones del home. No usan datos, precios ni lugares reales. */

const DIAS = [
  { dia: "Lun", numero: 12 },
  { dia: "Mar", numero: 13 },
  { dia: "Mié", numero: 14 },
  { dia: "Jue", numero: 15 },
  { dia: "Vie", numero: 16 },
];

const HORAS = ["7:00 a. m.", "9:30 a. m.", "4:00 p. m."];

/** Cerros, casas y arboles detras del perro, en tonos cercanos al fondo. */
export function BarrioFondo() {
  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-64 w-full sm:h-80 lg:h-[25rem]"
      aria-hidden="true"
    >
      <path
        d="M0 210C120 170 200 90 330 110S520 220 660 190 860 40 1010 60s200 130 290 110 100-50 140-60V360H0z"
        fill="#213bd3"
      />
      <g fill="#1d36c5">
        <path d="M60 360V230l55-42 55 42v130zM170 360V256h92v104zM395 360V214h84v146zM479 360V262l50-38 50 38v98zM700 360V240h70v120zM770 360V206l58-44 58 44v154zM1000 360V250l52-40 52 40v110zM1104 360V200h80v160zM1290 360V236l56-42 56 42v124z" />
        <path d="M322 360v-60a36 36 0 1 1 12 0v60zM634 360v-74a42 42 0 1 1 12 0v74zM936 360v-66a38 38 0 1 1 12 0v66zM1232 360v-72a40 40 0 1 1 12 0v72z" />
      </g>
      <path
        d="M100 246h30v30h-30zM414 236h18v24h-18zM444 236h18v24h-18zM726 262h18v24h-18zM812 218h32v32h-32zM1124 224h16v24h-16zM1150 224h16v24h-16zM1332 250h28v28h-28z"
        fill="#2c48e6"
      />
    </svg>
  );
}

export function EjemploReserva() {
  return (
    <div
      role="img"
      aria-label="Ejemplo de reserva: miércoles 14, 9:30 a. m., para Canela, con el precio total y la política de cancelación a la vista."
      className="rounded-3xl bg-pelota p-4 sm:p-10"
    >
      <div className="mx-auto max-w-md rounded-2xl bg-white p-4 sm:p-6">
        <p className="font-display text-xl font-bold">Paseo para Canela</p>
        <div className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
          {DIAS.map(({ dia, numero }) => (
            <div
              key={dia}
              className={`rounded-xl py-2 text-center ${
                numero === 14 ? "bg-cobalto text-white" : "bg-fondo"
              }`}
            >
              <p className="text-sm">{dia}</p>
              <p className="font-display text-xl font-bold tabular-nums">{numero}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-medium">
          {HORAS.map((hora, i) => (
            <span
              key={hora}
              className={`rounded-lg px-3 py-2 whitespace-nowrap tabular-nums ${
                i === 1 ? "bg-cobalto text-white" : "bg-fondo"
              }`}
            >
              {hora}
            </span>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2 border-t border-linea pt-4 text-sm">
          {["Precio total", "Cancelación"].map((texto) => (
            <p key={texto} className="flex items-center justify-between gap-4">
              {texto}
              <span className="font-semibold text-cobalto">Antes de pagar</span>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function EjemploPaseo() {
  return (
    <div
      role="img"
      aria-label="Ejemplo del mapa: recorrido de Canela por el barrio y el parque, 32 minutos de paseo, última ubicación hace 1 minuto."
      className="mapa relative overflow-hidden rounded-3xl bg-cobalto-suave"
    >
      <svg viewBox="0 60 480 370" className="-mb-[16%] block w-full sm:mb-0" aria-hidden="true">
        <g stroke="#fff" strokeWidth="16" fill="none">
          <path d="M-10 90 490 40M-10 205 490 155M-10 320 490 270" />
          <path d="M70-10 120 510M190-10 240 510M310-10 360 510M430-10 480 510" />
        </g>
        <path
          d="M222 194 332 183 341 279 231 290z"
          fill="#bfe3c4"
          stroke="#bfe3c4"
          strokeWidth="14"
          strokeLinejoin="round"
        />
        <g fill="#8fcb9a">
          <circle cx="238" cy="268" r="13" />
          <circle cx="264" cy="275" r="9" />
          <circle cx="309" cy="200" r="11" />
        </g>
        {/* Mismo trazado que .marcador-ruta en globals.css */}
        <path
          className="ruta"
          pathLength="1"
          d="M96 312 85 196 204 184C250 178 262 262 300 250 330 240 338 214 332 172L436 161"
          fill="none"
          stroke="var(--color-cobalto)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="96" cy="312" r="11" fill="#fff" stroke="var(--color-cobalto)" strokeWidth="7" />
        <g className="marcador-ruta">
          <circle r="21" fill="var(--color-cobalto)" />
          <circle r="10" fill="var(--color-pelota)" />
        </g>
      </svg>
      <div className="relative m-3 flex items-center justify-between gap-4 rounded-2xl bg-white p-3 sm:absolute sm:inset-x-5 sm:bottom-5 sm:m-0 sm:p-4">
        <div>
          <p className="font-display text-lg leading-tight font-bold">Paseo de Canela</p>
          <p className="text-sm text-gris">Última ubicación hace 1 min</p>
        </div>
        <p className="font-display text-2xl font-bold whitespace-nowrap tabular-nums">32 min</p>
      </div>
    </div>
  );
}

export function EjemploReporte() {
  return (
    <div
      role="img"
      aria-label="Ejemplo de reporte: fotos del paseo de Canela, novedades del paseador y calificación con estrellas."
      className="rounded-3xl bg-cobalto p-4 sm:p-10"
    >
      <div className="mx-auto max-w-md rounded-2xl bg-white p-4 sm:p-6">
        <p className="font-display text-xl font-bold">Canela ya está en casa</p>
        <div className="mt-4 grid grid-cols-[2fr_1fr] grid-rows-2 gap-2">
          <div className="row-span-2 flex items-end overflow-hidden rounded-xl bg-[#bfe3c4] pt-6">
            <CabezaSalchicha className="pelaje-cobalto block w-full translate-y-[12%]" />
          </div>
          <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" className="size-full rounded-xl" aria-hidden="true">
            <path d="M0 0h100v80H0z" fill="var(--color-cobalto-suave)" />
            <path d="M0 56q50-14 100 0v24H0z" fill="#8fcb9a" />
            <circle cx="52" cy="42" r="15" fill="var(--color-pelota)" />
            <path
              d="M41 32q10 10 1 21M63 32q-10 10-1 21"
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
            />
          </svg>
          <svg viewBox="0 0 100 80" preserveAspectRatio="xMidYMid slice" className="size-full rounded-xl" aria-hidden="true">
            <path d="M0 0h100v80H0z" fill="var(--color-pelota)" />
            <path d="M26 40h48l8 24H18z" fill="var(--color-cobalto)" />
            <ellipse cx="50" cy="40" rx="24" ry="6" fill="#a9b8ff" />
          </svg>
        </div>
        <p className="mt-4 leading-relaxed">
          Jugó con la pelota en el parque y tomó agua. Sin novedades.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-linea pt-4">
          <p className="text-sm font-medium">Califica el paseo</p>
          <svg viewBox="0 0 132 24" className="h-6 w-auto" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                transform={`translate(${i * 27} 0)`}
                d="m12 2 3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z"
                fill="var(--color-cobalto)"
              />
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
