/** Bloque tipográfico reutilizable de las páginas legales (/legal). */

export function Intro({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl bg-linea/50 p-4 text-sm leading-relaxed text-gris">
      {children}
    </p>
  );
}

export function Cl({
  n,
  titulo,
  children,
}: {
  n: number;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-xl font-bold tracking-tight">
        {n}. {titulo}
      </h2>
      <div className="mt-2 flex flex-col gap-2 text-[15px] leading-relaxed">
        {children}
      </div>
    </section>
  );
}
