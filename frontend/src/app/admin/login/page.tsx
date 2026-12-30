"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, login } from "@/lib/api";
import { Logo } from "@/components/logo";

export default function LoginPage() {
  const router = useRouter();
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      const u = await login(correo, clave);
      router.push(
        u.rol === "admin" ? "/admin/paseadores" : u.rol === "paseador" ? "/paseador" : "/",
      );
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Correo o clave incorrectos."
          : "No pudimos conectar con el servidor. ¿El backend está encendido?",
      );
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-fondo">
      <header className="sobre-cobalto bg-cobalto text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center px-4 py-3 sm:px-8">
          <Logo />
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <form
          onSubmit={enviar}
          className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm"
          aria-label="Iniciar sesion"
        >
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Entrar al panel
          </h1>
          <p className="mt-2 text-sm text-gris">
            Solo personal autorizado de CaniGo.
          </p>

          <label className="mt-6 block text-sm font-medium" htmlFor="correo">
            Correo
          </label>
          <input
            id="correo"
            type="email"
            required
            autoComplete="username"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            className="field-control mt-1.5"
          />

          <label className="mt-4 block text-sm font-medium" htmlFor="clave">
            Clave
          </label>
          <input
            id="clave"
            type="password"
            required
            autoComplete="current-password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            className="field-control mt-1.5"
          />

          {error && (
            <p role="alert" className="mt-4 text-sm font-medium text-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={enviando}
            className="btn btn-primario mt-6 w-full justify-center disabled:opacity-60"
          >
            {enviando ? "Entrando..." : "Entrar"}
          </button>

          <a
            href="/recuperar"
            className="mt-4 block text-center text-sm font-medium text-cobalto hover:underline"
          >
            ¿Olvidaste tu clave?
          </a>
        </form>
      </main>
    </div>
  );
}
