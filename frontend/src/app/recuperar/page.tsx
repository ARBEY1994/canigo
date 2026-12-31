"use client";

import { useState } from "react";
import { Logo } from "@/components/logo";
import { ApiError, recuperarConCodigo } from "@/lib/api";
import { CORREO_SOPORTE } from "@/lib/legal";

export default function RecuperarPage() {
  const [correo, setCorreo] = useState("");
  const [codigo, setCodigo] = useState("");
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
      await recuperarConCodigo(correo, codigo, clave);
      setListo(true);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "El correo o el código no coinciden. Si no tienes códigos, escríbenos y te ayudamos."
          : err instanceof ApiError && err.status === 429
            ? "Muchos intentos seguidos. Espera una hora e inténtalo de nuevo."
            : "No pudimos completar el cambio. Inténtalo de nuevo.",
      );
    } finally {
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
          {listo ? (
            <>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                Clave cambiada
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-gris">
                Ya puedes entrar con tu clave nueva. Usa el siguiente código que
                aparezca cuando generes otros.
              </p>
              <a
                href="/admin/login"
                className="btn btn-primario mt-6 w-full justify-center"
              >
                Entrar
              </a>
            </>
          ) : (
            <form onSubmit={enviar}>
              <h1 className="font-display text-3xl font-bold tracking-tight">
                Recuperar clave
              </h1>
              <p className="mt-2 text-sm text-gris">
                Necesitas tu correo y uno de tus códigos de respaldo.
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

              <label className="mt-4 block text-sm font-medium" htmlFor="codigo">
                Código de respaldo
              </label>
              <input
                id="codigo"
                required
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="XXXXX-XXXXX"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                className="field-control mt-1.5 font-mono uppercase"
              />

              <label className="mt-4 block text-sm font-medium" htmlFor="clave">
                Clave nueva
              </label>
              <input
                id="clave"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                className="field-control mt-1.5"
              />

              <label className="mt-4 block text-sm font-medium" htmlFor="repite">
                Repetir la clave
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
                disabled={enviando}
                className="btn btn-primario mt-6 w-full justify-center disabled:opacity-60"
              >
                {enviando ? "Guardando..." : "Cambiar mi clave"}
              </button>

              <p className="mt-4 text-center text-sm text-gris">
                ¿No tienes tus códigos? Escríbenos a{" "}
                <a
                  href={`mailto:${CORREO_SOPORTE}?subject=Recuperar%20acceso%20CaniGo`}
                  className="font-medium text-cobalto hover:underline"
                >
                  {CORREO_SOPORTE}
                </a>{" "}
                con tu documento a la mano y te ayudamos.
              </p>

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
