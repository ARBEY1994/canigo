import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { http } from "@/lib/api";
import { Encabezado, Pie } from "@/components/site";
import { ContactoReveal } from "@/components/contacto-reveal";

// Ruta de detalle por slug: los datos van sin cachear (el perfil puede cambiar).
// Con Cache Components se declara "instant=false" para renderizar en el request.
export const instant = false;

async function cargar(slug: string) {
  const { data } = await http.get<{
    id: string;
    nombre: string;
    ciudad: string | null;
    zona: string | null;
    bio: string | null;
    experiencia_anios: number;
    tiene_auto: boolean;
    tarifa_libre: string | null;
    max_perros: number;
    documento_revisado_en: string | null;
  }>(`/v1/paseadores/${slug}`);
  return data;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const p = await cargar(slug);
    return { title: `${p.nombre}, paseador`, description: p.bio ?? "Paseador independiente en CaniGo." };
  } catch {
    return { title: "Paseador" };
  }
}

export default async function PaseadorPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let perfil;
  try {
    perfil = await cargar(slug);
  } catch {
    notFound();
  }

  const revisado = perfil.documento_revisado_en
    ? new Date(perfil.documento_revisado_en).toLocaleDateString("es-CO")
    : null;

  return (
    <>
      <div className="sobre-cobalto bg-cobalto text-white">
        <Encabezado />
      </div>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-12 sm:px-8 sm:py-16">
        <article>
          <h1 className="font-display text-5xl font-bold tracking-tight">{perfil.nombre}</h1>
          <p className="mt-1 text-gris">
            {[perfil.ciudad, perfil.zona].filter(Boolean).join(" · ") || "Colombia"}
          </p>

          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            <Etiqueta>{perfil.experiencia_anios} {perfil.experiencia_anios === 1 ? "año" : "años"} de experiencia</Etiqueta>
            <Etiqueta>Hasta {perfil.max_perros} perros</Etiqueta>
            {perfil.tiene_auto && <Etiqueta>Con auto</Etiqueta>}
          </div>

          {revisado && (
            <p className="mt-4 text-sm text-gris">
              Documento revisado el {revisado}.
            </p>
          )}

          {perfil.bio && (
            <p className="mt-6 text-lg leading-relaxed">{perfil.bio}</p>
          )}

          {perfil.tarifa_libre && (
            <div className="mt-6 rounded-3xl bg-fondo p-6">
              <p className="text-sm font-medium text-gris">Tarifas del paseador</p>
              <p className="mt-1 font-display text-2xl font-bold text-cobalto">{perfil.tarifa_libre}</p>
            </div>
          )}

          <div className="mt-8">
            <ContactoReveal slug={slug} nombre={perfil.nombre} />
          </div>
        </article>

        <p className="mt-10 rounded-2xl bg-pelota p-4 text-sm leading-relaxed">
          CaniGo conecta dueños con paseadores independientes. No presta ni cobra
          los paseos. Acuerda las condiciones y firma el contrato directamente con
          el paseador. ¿Tuviste un problema? Puedes reportarlo aquí mismo.
        </p>
      </main>
      <Pie />
    </>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-cobalto-suave px-3 py-1.5 font-medium text-cobalto">
      {children}
    </span>
  );
}
