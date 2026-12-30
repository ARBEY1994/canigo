import Link from "next/link";
import { Logo } from "@/components/logo";

export const NAV_SITIO = [
  { href: "/paseadores", label: "Paseadores" },
  { href: "/cobertura", label: "Cobertura" },
  { href: "/trabaja-con-nosotros", label: "Trabaja con nosotros" },
];

/** Encabezado de las paginas publicas, con la misma barra del inicio. */
export function Encabezado({ inicio = false }: { inicio?: boolean }) {
  return (
    <header className="sobre-cobalto mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Logo />
      <nav aria-label="Principal" className="flex items-center gap-1 font-medium">
        {inicio ? (
          <a
            href="#paseo"
            className="hidden min-h-11 items-center rounded-lg px-3 hover:underline sm:flex"
          >
            Cómo funciona
          </a>
        ) : (
          <Link href="/" className="flex min-h-11 items-center rounded-lg px-3 hover:underline">
            Inicio
          </Link>
        )}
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
  );
}

export function Pie() {
  return (
    <footer className="bg-tinta text-white">
      <div className="sobre-cobalto mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
        <Logo />
        <p className="text-sm text-white/80">Paseos de perros en Colombia</p>
        <nav aria-label="Legal" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
          <Link href="/legal/terminos-paseador" className="min-h-11 whitespace-nowrap hover:underline">
            Términos del paseador
          </Link>
          <Link href="/legal/terminos-dueno" className="min-h-11 whitespace-nowrap hover:underline">
            Términos del dueño
          </Link>
          <Link href="/legal/privacidad" className="min-h-11 whitespace-nowrap hover:underline">
            Privacidad
          </Link>
        </nav>
      </div>
    </footer>
  );
}

/** Portada corta de una pagina publica sobre el azul de la marca. */
export function PortadaPagina({
  titulo,
  intro,
}: {
  titulo: string;
  intro: string;
}) {
  return (
    <div className="sobre-cobalto bg-cobalto text-white">
      <Encabezado />
      <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
        <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em] text-balance">
          {titulo}
        </h1>
        <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-pretty sm:text-xl">
          {intro}
        </p>
      </div>
    </div>
  );
}

/** Estado de error o de catalogo vacio (FN-06). */
export function EstadoError({
  mensaje,
  vacio = false,
}: {
  mensaje: string;
  vacio?: boolean;
}) {
  return (
    <div className="rounded-3xl bg-fondo p-8 text-center">
      <p className="font-display text-xl font-bold">{mensaje}</p>
      <p className="mt-2 text-gris">
        {vacio
          ? "Estamos publicando la oferta inicial."
          : "Revisa tu conexión o inténtalo de nuevo en un minuto."}
      </p>
      {!vacio && (
        <a href="" className="btn btn-primario mt-6">
          Reintentar
        </a>
      )}
    </div>
  );
}
