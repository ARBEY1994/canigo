import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/site";
import { PostulacionForm } from "@/components/postulacion-form";

export const metadata: Metadata = {
  title: "Trabaja con nosotros",
  description:
    "Publica tu perfil de paseador de perros en CaniGo. Tú pones las tarifas y los horarios; los dueños te contactan directo.",
};

const REQUISITOS = [
  ["Mayor de edad con documento vigente", "Necesitamos identificarte para cumplir el registro de portales de contacto."],
  ["Sin sanciones por maltrato animal", "Declaración obligatoria (Ley 2480 de 2025)."],
  ["Máximo 8 perros por paseo", "Es el tope legal; no podemos publicarte con más."],
  ["Primeros auxilios para perros", "Recomendado: te destacamos en el perfil cuando lo acredites."],
];

export default function TrabajaPage() {
  return (
    <>
      <div className="sobre-cobalto flex flex-1 flex-col bg-cobalto text-white">
        <Encabezado />
        <div className="mx-auto w-full max-w-6xl px-5 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-20">
          <h1 className="font-display text-[clamp(2.5rem,7vw,5.5rem)] leading-[0.95] font-bold tracking-[-0.03em]">
            Pasea a tu ritmo.
            <br />
            Tú pones las reglas.
          </h1>
          <p className="mt-5 max-w-[56ch] text-lg leading-relaxed sm:text-xl">
            CaniGo publica tu perfil para que los dueños de tu zona te
            encuentren y te contacten directo. Tú decides tarifas, horarios y
            cuántos perros llevas. La plataforma no cobra paseos ni se queda
            con un porcentaje.
          </p>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-14 sm:px-8 sm:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr]">
          <section aria-labelledby="req">
            <h2 id="req" className="font-display text-3xl font-bold tracking-tight">
              Qué necesitas
            </h2>
            <ul className="mt-6 flex flex-col gap-5">
              {REQUISITOS.map(([titulo, detalle]) => (
                <li key={titulo}>
                  <h3 className="font-display text-xl font-bold">{titulo}</h3>
                  <p className="mt-1 text-gris">{detalle}</p>
                </li>
              ))}
            </ul>
            <p className="mt-8 max-w-[46ch] rounded-2xl bg-pelota p-4 text-sm font-medium">
              Nuestro equipo revisa tu documento antes de publicar. Si apruebas,
              tu ficha sale con: nombre, ciudad, zona, bio, experiencia, tu
              tarifa y la fecha de revisión. CaniGo no interviene los paseos ni
              los pagos: los dueños te contactan directo.
            </p>
          </section>
          <PostulacionForm />
        </div>
      </main>
      <Pie />
    </>
  );
}
