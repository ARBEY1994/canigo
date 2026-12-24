import Link from "next/link";

/** La "C" es una correa enrollada; el punto es la placa del collar. */
export function Logo() {
  return (
    <Link
      href="/"
      className="inline-flex min-h-11 items-center gap-2 rounded-lg font-display text-2xl font-bold tracking-tight"
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path
          d="M24 8.5A11 11 0 1 0 24 23.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <circle cx="25" cy="16" r="3.5" fill="currentColor" />
      </svg>
      CaniGo
    </Link>
  );
}
