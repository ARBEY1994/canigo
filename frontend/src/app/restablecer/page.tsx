"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/logo";
import { ApiError, restablecerClave } from "@/lib/api";

function Formulario() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [clave, setClave] = useState("");
  const [repite, setRepite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (clave.length < 8) {
      setError("La clave debe tener al menos 8 caracteres.");
      return;
    }
    if (clave !== repite) {
      setError("Las dos claves deben ser iguales.");
      return;
    }
    setEnviando(true);
    try {
      await restablecerClave(token, clave);
      setListo(true);
      setTimeout(() => router.replace("/admin/login"), 2500);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Ese enlace ya no sirve (vencido o usado). Pide uno nuevo."
          : "No pudimos guardar la clave nueva. Inténtalo de nuevo.",
      );
    } finally {
      setEnviando(false);
    }
  };

  if (listo) {
    return (
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          Lista
        </h1>
        <p className="mt-3 text-sm text-gris">
          Tu clave nueva ya funciona. Te llevamos al login en un momento...
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
      <h1 className="font-display text-3xl font-bold tracking-tight">
        Clave nueva
      </h1>
      {!token && (
        <p className="mt-3 text-sm text-gris">
          Abre esta página desde el enlace que te enviamos al correo.
        </p>
      )}
      <label className="mt-6 block text-sm font-medium" htmlFor="clave">
        Clave nueva
      </label>
      <input
        id="clave"
        type="password"
        required
        autoComplete="new-password"
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        className="field-control mt-1.5"
      />
      <label className="mt-4 block text-sm font-medium" htmlFor="repite">
        Repetirla
      </label>
      <input
        id="repite"
        type="password"
        required
        autoComplete="new-password"
        value={repite}
        onChange={(e) => setRepite(e.target.value)}
        className="field-control mt-1.5"
      />
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-error">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !token}
        className="btn btn-primario mt-6 w-full justify-center disabled:opacity-60"
      >
        {enviando ? "Guardando..." : "Guardar clave"}
      </button>
      <a
        href="/recuperar"
        className="mt-4 block text-center text-sm text-gris hover:underline"
      >
        Necesito un enlace nuevo
      </a>
    </form>
  );
}

export default function RestablecerPage() {
  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <header className="sobre-cobalto bg-cobalto text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-3 sm:px-8">
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <Suspense fallback={null}>
          <Formulario />
        </Suspense>
      </main>
    </div>
  );
}
