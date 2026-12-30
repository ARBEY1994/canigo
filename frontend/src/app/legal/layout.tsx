import type { Metadata } from "next";
import { Encabezado, Pie } from "@/components/site";
import { VERSION_LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: { default: "Legal", template: "%s · CaniGo" },
  description:
    "Términos y privacidad de CaniGo, el portal que conecta dueños con paseadores de perros independientes.",
  robots: { index: false, follow: false },
};

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-fondo">
      <Encabezado />
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10 sm:px-8 sm:py-14">
        <p className="rounded-2xl bg-pelota px-4 py-3 text-sm font-medium">
          Borrador versión {VERSION_LEGAL}. Los campos entre corchetes se completan
          al constituir la empresa y tras la revisión del abogado: esto no es
          asesoría legal.
        </p>
        <article className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-10">
          {children}
        </article>
      </main>
      <Pie />
    </div>
  );
}
