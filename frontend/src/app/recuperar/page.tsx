"use client";

import { useState } from "react";
import { Logo } from "@/components/logo";
import { solicitarRecuperacion } from "@/lib/api";

export default function RecuperarPage() {
  const [correo, setCorreo] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await solicitarRecuperacion(correo);
    } finally {
      setEnviado(true);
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
        <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm">
          <h1 className="font-display text-3xl font-bold tracking-tight">
            Recuperar clave
          </h1>

          {enviado ? (
            <>
              <p className="mt-4 text-sm leading-relaxed text-gris">
                Si <strong>{correo}</strong> tiene cuenta, ya le enviamos un
                enlace para crear una clave nueva. El enlace vale una hora.
                Revisa también la carpeta de spam.
              </p>
              <a href="/admin/login" className="btn btn-primario mt-6 w-full justify-center">
                Volver a entrar
              </a>
            </>
          ) : (
            <form onSubmit={enviar}>
              <p className="mt-2 text-sm text-gris">
                Te enviamos un enlace a tu correo.
              </p>
              <label className="mt-6 block text-sm font-medium" htmlFor="correo">
                Correo
              </label>
              <input
                id="correo"
                type="email"
                required
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className="field-control mt-1.5"
              />
              <button
                type="submit"
                disabled={enviando}
                className="btn btn-primario mt-6 w-full justify-center disabled:opacity-60"
              >
                {enviando ? "Enviando..." : "Enviar enlace"}
              </button>
              <a
                href="/admin/login"
                className="mt-4 block text-center text-sm text-gris hover:underline"
              >
                Volver a entrar
              </a>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
