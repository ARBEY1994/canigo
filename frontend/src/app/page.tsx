import Link from "next/link";
import { Logo } from "@/components/logo";
import { NAV_SITIO } from "@/components/site";
import {
  BarrioFondo,
  EjemploAcuerdan,
  EjemploBusca,
  EjemploContacta,
} from "@/components/home-ilustraciones";
import { Salchicha } from "@/components/salchicha";

const PASOS = [
  {
    titulo: "Busca",
    Ejemplo: EjemploBusca,
    texto:
      "Filtra por tu ciudad o barrio y mira perfiles reales: experiencia, tarifas que pone cada paseador y hasta cuántos perros lleva.",
  },
  {
    titulo: "Contacta",
    Ejemplo: EjemploContacta,
    texto:
      "Del perfil vas directo a su teléfono o correo. CaniGo muestra la fecha en que revisó su documento, nada más.",
  },
  {
    titulo: "Acuerdan",
    Ejemplo: EjemploAcuerdan,
    texto:
      "Tarifas, horarios y pago se arreglan entre tú y el paseador, con contrato directo. La plataforma no cobra los paseos.",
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
            {NAV_SITIO.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="hidden min-h-11 items-center rounded-lg px-3 hover:underline md:flex"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/admin/paseadores"
              className="flex min-h-11 items-center rounded-lg px-3 hover:underline"
            >
              Panel del equipo
            </Link>
          </nav>
        </header>

        <div className="relative">
          <BarrioFondo />
          <div className="relative mx-auto w-full max-w-6xl px-5 pt-10 sm:px-8 sm:pt-16">
            <h1 className="font-display text-[clamp(3.1rem,9.4vw,8.5rem)] leading-[0.94] font-bold tracking-[-0.035em]">
              <span className="block">Paseos largos,</span>{" "}
              <span className="block">dueños tranquilos.</span>
            </h1>
            <p className="mt-7 max-w-[44ch] text-lg leading-relaxed text-pretty sm:text-xl sm:leading-relaxed">
              CaniGo conecta dueños de perros con paseadores independientes de
              su barrio en Colombia. Muy pronto.
            </p>
            <Link href="/paseadores" className="btn btn-pelota mt-7">
              Ver paseadores
            </Link>
          </div>

          <div className="relative mt-14 pr-5 pl-5 sm:mt-16 sm:pr-[6vw] sm:pl-[10vw]">
            <Salchicha className="h-36 w-full sm:h-52 lg:h-64" />
          </div>
        </div>
        <div className="h-5 bg-cobalto-hondo" />
      </div>

      <main className="flex flex-1 flex-col">
        <section
          id="paseo"
          aria-labelledby="paseo-titulo"
          className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
        >
          <h2
            id="paseo-titulo"
            className="max-w-[14ch] font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.03em] text-balance"
          >
            De tu puerta al parque, y de vuelta
          </h2>
          <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-gris">
            Así funciona CaniGo. Los perfiles ilustrados son ejemplos.
          </p>

          <ol className="mt-14 sm:mt-20">
            {PASOS.map(({ titulo, texto, Ejemplo }, i) => (
              <li
                key={titulo}
                className="group relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 gap-y-6 pb-14 last:pb-0 sm:gap-x-6 lg:grid-cols-[2.75rem_minmax(0,1fr)_minmax(0,1.25fr)] lg:items-center lg:gap-x-8 lg:pb-20"
              >
                {/* La ruta que une las paradas */}
                <span
                  aria-hidden="true"
                  className="absolute top-0 bottom-0 left-[1.125rem] w-2 bg-cobalto group-first:top-5 group-last:bottom-auto group-last:h-5 lg:group-first:top-[calc(50%-2.5rem)] lg:group-last:h-1/2"
                />
                <span
                  aria-hidden="true"
                  className="relative grid size-11 place-items-center rounded-full bg-cobalto font-display text-xl font-bold text-white"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-display text-3xl leading-tight font-bold tracking-tight sm:text-4xl">
                    {titulo}
                  </h3>
                  <p className="mt-2 max-w-[40ch] text-lg leading-relaxed text-gris">
                    {texto}
                  </p>
                </div>
                <div className="col-start-2 lg:col-start-3">
                  <Ejemplo />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-1 flex-col justify-between overflow-hidden bg-pelota">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-16">
            <h2 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-bold tracking-[-0.03em] text-balance">
              ¿Paseas perros en tu barrio?
            </h2>
            <p className="max-w-[48ch] text-lg leading-relaxed">
              Publica tu perfil con tus tarifas y tu zona, y recibe el contacto
              de dueños de tu barrio. Para arrancar, publicar es gratis para
              todos; los 50 primeros tendrán 3 meses de ventaja antes del cobro
              mensual.
            </p>
          </div>
          <div className="mx-auto mt-8 w-full max-w-6xl px-5 sm:px-8">
            <Link href="/trabaja-con-nosotros" className="btn btn-primario">
              Postularme como paseador
            </Link>
          </div>
          <div className="mx-auto mt-14 flex w-full max-w-7xl items-end gap-3 px-5 sm:mt-20 sm:gap-8 sm:px-8">
            <Salchicha className="pelaje-cobalto h-16 flex-[3] sm:h-28 lg:h-40" />
            <Salchicha className="pelaje-blanco h-12 flex-1 sm:h-20 lg:h-28" />
            <div className="hidden flex-[2] md:block">
              <Salchicha className="pelaje-tinta h-24 lg:h-32" />
            </div>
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
