/**
 * Perro salchicha que se estira con el ancho disponible: los extremos son SVG
 * de proporcion fija y el lomo es un SVG flexible entre ambos.
 * El alto llega por className; el color, por las variables --pelaje,
 * --pelaje-hondo, --rasgo y --collar (ver globals.css).
 */
export function Salchicha({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`salchicha flex ${className}`}>
      <svg viewBox="0 0 150 230" className="h-full w-auto flex-none">
        <path
          className="cola"
          d="M58 102C30 98 14 78 18 46"
          fill="none"
          stroke="var(--pelaje)"
          strokeWidth="17"
          strokeLinecap="round"
        />
        <path
          d="M98 160h40v56a14 14 0 0 1-14 14h-12a14 14 0 0 1-14-14z"
          fill="var(--pelaje-hondo)"
        />
        <path
          d="M151 92H94a50 50 0 0 0-50 50v74a14 14 0 0 0 14 14h14a14 14 0 0 0 14-14v-28h65z"
          fill="var(--pelaje)"
        />
      </svg>
      <svg
        viewBox="0 0 10 230"
        preserveAspectRatio="none"
        className="-mx-px h-full w-0 flex-1"
      >
        <path d="M0 92h10v96H0z" fill="var(--pelaje)" />
      </svg>
      <CabezaSalchicha className="h-full w-auto flex-none" />
    </div>
  );
}

export function CabezaSalchicha({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 270 230" className={className} aria-hidden="true">
      <path
        d="M22 160h40v56a14 14 0 0 1-14 14H36a14 14 0 0 1-14-14z"
        fill="var(--pelaje-hondo)"
      />
      <path
        d="M-1 92h45c22 0 32-12 32-34 0-30 22-48 52-48 26 0 42 13 50 30l58 13a22 22 0 0 1 17 22c0 15-11 25-27 25h-54c-12 0-18 6-18 18v18c0 14-4 26-12 35v45a14 14 0 0 1-14 14h-14a14 14 0 0 1-14-14v-28H-1z"
        fill="var(--pelaje)"
      />
      <path d="M75 100l82 12" stroke="var(--collar)" strokeWidth="15" />
      <circle cx="118" cy="126" r="10" fill="#fff" />
      <path
        d="M104 22c-26 2-38 24-38 48 0 20 10 32 24 32 18 0 28-18 28-42 0-18-4-34-14-38z"
        fill="var(--pelaje-hondo)"
      />
      <circle cx="152" cy="46" r="6.5" fill="var(--rasgo)" />
      <circle cx="243" cy="66" r="11" fill="var(--rasgo)" />
    </svg>
  );
}
