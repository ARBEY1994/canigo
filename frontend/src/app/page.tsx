import Link from "next/link";
import { Logo } from "@/components/logo";
import { Salchicha } from "@/components/salchicha";

const PASOS = [
  {
    titulo: "Reserva",
    texto:
      "Eliges el día, la hora y el paseador. Ves el precio total y la política de cancelación antes de pagar.",
  },
  {
    titulo: "Paseo",
    texto:
      "Tu paseador recoge al perro y comparte el recorrido. Tú lo sigues en el mapa, con la hora de la última ubicación.",
  },
  {
    titulo: "Reporte",
    texto:
      "Al terminar recibes la ruta, las fotos y las novedades. Después calificas el paseo.",
  },
];

export default function Home() {
  return (
    <>
      <div className="sobre-cobalto overflow-hidden bg-cobalto text-white">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Logo />
          <nav aria-label="Principal" className="flex items-center gap-1 font-medium">
            <a
              href="#paseo"
              className="hidden min-h-11 items-center rounded-lg px-3 hover:underline sm:flex"
            >
              Cómo funciona
            </a>
            <Link
              href="/admin/paseadores"
              className="flex min-h-11 items-center rounded-lg px-3 hover:underline"
            >
              Panel del equipo
            </Link>
          </nav>
        </header>

        <div className="mx-auto w-full max-w-6xl px-5 pt-12 sm:px-8 sm:pt-16">
          <h1 className="max-w-[12ch] font-display text-[clamp(3.25rem,10vw,7.5rem)] leading-[0.96] font-bold tracking-[-0.035em] text-balance">
            Paseos largos, dueños tranquilos.
          </h1>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-6">
            <p className="max-w-[44ch] text-lg leading-relaxed text-pretty">
              CaniGo te conectará con paseadores de tu barrio y te mostrará por
              dónde va tu perro. Muy pronto en Colombia.
            </p>
            <a href="#paseo" className="btn btn-pelota">
              Mira cómo será un paseo
            </a>
          </div>
        </div>

        <div className="mt-10 pr-5 pl-5 sm:mt-14 sm:pr-[6vw] sm:pl-[10vw]">
          <Salchicha />
        </div>
        <div className="h-5 bg-cobalto-hondo" />
      </div>

      <main className="flex-1">
        <section
          id="paseo"
          aria-labelledby="paseo-titulo"
          className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-20"
        >
          <div>
            <h2
              id="paseo-titulo"
              className="font-display text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl"
            >
              De tu puerta al parque, y de vuelta
            </h2>
            <ol className="mt-10 flex flex-col gap-8">
              {PASOS.map((paso, i) => (
                <li key={paso.titulo} className="flex gap-5">
                  <span
                    aria-hidden="true"
                    className="grid size-11 flex-none place-items-center rounded-full bg-cobalto font-display text-xl font-bold text-white"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-display text-2xl font-bold">{paso.titulo}</h3>
                    <p className="mt-1 max-w-[46ch] leading-relaxed text-gris">
                      {paso.texto}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <MapaEjemplo />
        </section>

        <section className="bg-pelota">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-end lg:gap-20">
            <h2 className="font-display text-4xl leading-none font-bold tracking-tight text-balance sm:text-5xl">
              ¿Paseas perros en tu barrio?
            </h2>
            <p className="max-w-[48ch] text-lg leading-relaxed">
              Podrás postularte aquí mismo, definir tus zonas y horarios, y
              aceptar los paseos que te sirvan. Las postulaciones abrirán antes
              del lanzamiento.
            </p>
          </div>
        </section>
      </main>

      <footer className="bg-tinta text-white">
        <div className="sobre-cobalto mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
          <Logo />
          <p className="text-sm text-white/80">Paseos de perros en Colombia</p>
        </div>
      </footer>
    </>
  );
}

/** Ilustracion de un recorrido; no usa datos ni lugares reales. */
function MapaEjemplo() {
  return (
    <figure>
      <div className="relative overflow-hidden rounded-3xl bg-cobalto-suave">
        <svg viewBox="0 0 480 500" className="block w-full" aria-hidden="true">
          <g stroke="#fff" strokeWidth="16" fill="none">
            <path d="M-10 90 490 40M-10 205 490 155M-10 320 490 270M-10 435 490 385" />
            <path d="M70-10 120 510M190-10 240 510M310-10 360 510M430-10 480 510" />
          </g>
          <path
            d="M222 194 332 183 341 279 231 290z"
            fill="#bfe3c4"
            stroke="#bfe3c4"
            strokeWidth="14"
            strokeLinejoin="round"
          />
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
          <circle cx="436" cy="161" r="21" fill="var(--color-cobalto)" />
          <circle cx="436" cy="161" r="10" fill="var(--color-pelota)" />
        </svg>
        <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 rounded-2xl bg-white p-4">
          <div>
            <p className="font-display text-lg font-bold">Paseo de Canela</p>
            <p className="text-sm text-gris">Última ubicación hace 1 min</p>
          </div>
          <p className="font-display text-2xl font-bold tabular-nums">32 min</p>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-gris">
        Ejemplo de cómo verás el recorrido.
      </figcaption>
    </figure>
  );
}
