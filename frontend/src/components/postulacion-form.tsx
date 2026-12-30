"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  postular,
  registrarPaseador,
  type PostulacionPayload,
} from "@/lib/api";

const DOCS = ["C.C.", "C.E.", "PASAPORTE"];
const AVISO =
  "CaniGo conecta dueños con paseadores independientes. No presta ni cobra los paseos: acuerdas las condiciones y te pagan directamente. Publicar tu perfil requiere suscripción mensual (disponible muy pronto).";

const INICIALES: PostulacionPayload = {
  nombre: "",
  telefono: "",
  email: "",
  ciudad: "",
  zona: "",
  experiencia_anios: 0,
  tiene_auto: false,
  bio: "",
  documento_tipo: "C.C.",
  documento_numero: "",
  direccion_notificaciones: "",
  max_perros: 4,
  tiene_primeros_auxilios: false,
  declara_sin_sanciones: false,
  terminos_aceptados: false,
  terminos_version: "2026-12",
};

export function PostulacionForm() {
  const router = useRouter();
  const [paso, setPaso] = useState<1 | 2>(1);
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [datos, setDatos] = useState(INICIALES);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const set = <K extends keyof PostulacionPayload>(k: K, v: PostulacionPayload[K]) =>
    setDatos((d) => ({ ...d, [k]: v }));

  const crearCuenta = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await registrarPaseador(correo, clave);
      setDatos((d) => ({ ...d, email: correo }));
      setPaso(2);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? "Ese correo ya tiene cuenta. Inicia sesión para completar tu perfil."
          : "No pudimos crear la cuenta. Revisa el correo y una clave de al menos 8 caracteres.",
      );
    } finally {
      setEnviando(false);
    }
  };

  const enviarPostulacion = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await postular(datos);
      setOk(true);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? "Ya tienes una postulación en curso. Te contactaremos para revisarla."
          : err instanceof ApiError && err.status === 401
            ? "Tu sesión venció. Vuelve al paso 1."
            : "Faltan datos obligatorios o hay un error. Revisa el formulario.",
      );
    } finally {
      setEnviando(false);
    }
  };

  if (ok) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center shadow-sm">
        <h2 className="font-display text-3xl font-bold">Postulación enviada</h2>
        <p className="mx-auto mt-3 max-w-[46ch] text-gris">
          Nuestro equipo revisará tu documento. Si todo está en orden, tu perfil
          queda publicado y gratis mientras crecemos. Los 50 primeros además
          quedan primeros en la cola cuando se active el cobro. Te avisaremos
          por correo.
        </p>
        <button type="button" onClick={() => router.push("/")} className="btn btn-primario mt-6">
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold text-cobalto">
        Paso {paso} de 2 — {paso === 1 ? "tu cuenta" : "tus datos"}
      </p>

      {paso === 1 ? (
        <form onSubmit={crearCuenta} className="mt-4">
          <h2 className="font-display text-2xl font-bold">Crea tu cuenta de paseador</h2>
          <p className="mt-1 text-sm text-gris">
            La clave es solo tuya. CaniGo nunca te cobra los paseos.
          </p>
          <Campo label="Correo" id="correo">
            <input
              id="correo"
              type="email"
              required
              autoComplete="username"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              className="field-control mt-1.5"
            />
          </Campo>
          <Campo label="Clave (mínimo 8 caracteres)" id="clave">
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
          </Campo>
          {error && <Error texto={error} />}
          <button type="submit" disabled={enviando} className="btn btn-primario mt-6 w-full justify-center">
            {enviando ? "Creando..." : "Continuar"}
          </button>
        </form>
      ) : (
        <form onSubmit={enviarPostulacion} className="mt-4">
          <h2 className="font-display text-2xl font-bold">Completa tu perfil</h2>
          <p className="mt-2 rounded-2xl bg-fondo p-3 text-sm text-gris">{AVISO}</p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Campo label="Nombre o razón social" id="nombre">
              <input id="nombre" required value={datos.nombre} onChange={(e) => set("nombre", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Teléfono" id="telefono">
              <input id="telefono" required value={datos.telefono} onChange={(e) => set("telefono", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Ciudad" id="ciudad">
              <input id="ciudad" required value={datos.ciudad} onChange={(e) => set("ciudad", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Zona o barrio" id="zona">
              <input id="zona" required value={datos.zona} onChange={(e) => set("zona", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Documento" id="documento_tipo">
              <select id="documento_tipo" value={datos.documento_tipo} onChange={(e) => set("documento_tipo", e.target.value)} className="field-control mt-1.5">
                {DOCS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Campo>
            <Campo label="Número de documento" id="documento_numero">
              <input id="documento_numero" required value={datos.documento_numero} onChange={(e) => set("documento_numero", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Dirección de notificaciones" id="direccion">
              <input id="direccion" required value={datos.direccion_notificaciones} onChange={(e) => set("direccion_notificaciones", e.target.value)} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Años de experiencia" id="exp">
              <input id="exp" type="number" min={0} max={60} value={datos.experiencia_anios} onChange={(e) => set("experiencia_anios", Number(e.target.value))} className="field-control mt-1.5" />
            </Campo>
            <Campo label="Máximo de perros por paseo (tope legal: 8)" id="max">
              <input id="max" type="number" min={1} max={8} value={datos.max_perros} onChange={(e) => set("max_perros", Number(e.target.value))} className="field-control mt-1.5" />
            </Campo>
          </div>

          <Campo label="Sobre ti (opcional, 1500 caracteres)" id="bio">
            <textarea id="bio" rows={3} maxLength={1500} value={datos.bio} onChange={(e) => set("bio", e.target.value)} className="field-control mt-1.5" />
          </Campo>

          <div className="mt-4 flex flex-col gap-3">
            <Check label="Tengo auto para traslados" checked={datos.tiene_auto} onChange={(v) => set("tiene_auto", v)} />
            <Check label="Cuento con primeros auxilios para perros" checked={datos.tiene_primeros_auxilios} onChange={(v) => set("tiene_primeros_auxilios", v)} />
            <Check required label="Declaro no tener sanciones por maltrato animal (Ley Kiara)" checked={datos.declara_sin_sanciones} onChange={(v) => set("declara_sin_sanciones", v)} />
            <Check
              required
              label={
                <>
                  Acepto los{" "}
                  <a href="/legal/terminos-paseador" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    términos del paseador
                  </a>{" "}
                  y la{" "}
                  <a href="/legal/privacidad" target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    autorización de datos
                  </a>
                  .
                </>
              }
              checked={datos.terminos_aceptados}
              onChange={(v) => set("terminos_aceptados", v)}
            />
          </div>

          {error && <Error texto={error} />}
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setPaso(1)} className="btn btn-suave">Atrás</button>
            <button type="submit" disabled={enviando} className="btn btn-primario flex-1 justify-center">
              {enviando ? "Enviando..." : "Enviar postulación"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function Campo({ label, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium" htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

function Check({ label, checked, onChange, required }: { label: React.ReactNode; checked: boolean; onChange: (v: boolean) => void; required?: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" required={required} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-5" />
      <span>{label}</span>
    </label>
  );
}

function Error({ texto }: { texto: string }) {
  return <p role="alert" className="mt-4 text-sm font-medium text-error">{texto}</p>;
}
