"use client";

import { useState } from "react";
import { http } from "@/lib/api";

interface Contacto {
  telefono?: string;
  email?: string;
}

/**
 * F-42: el contacto del paseador se muestra solo DESPUES de que el dueno
 * lea y acepte el aviso (ENFOQUE-LEGAL 7). No exponemos el dato por defecto.
 */
export function ContactoReveal({ slug, nombre }: { slug: string; nombre: string }) {
  const [contacto, setContacto] = useState<Contacto | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);

  const mostrar = async () => {
    setCargando(true);
    setError(false);
    try {
      const { data } = await http.get<Contacto>(
        `/v1/paseadores/${slug}`,
        { params: { muestra_contacto: "si" } },
      );
      setContacto(data);
    } catch {
      setError(true);
    } finally {
      setCargando(false);
    }
  };

  if (contacto) {
    return (
      <div role="status" className="rounded-3xl border border-linea p-6">
        <p className="font-display text-xl font-bold">Contacto de {nombre}</p>
        <ul className="mt-3 flex flex-col gap-1.5 text-lg">
          {contacto.telefono && <li>Teléfono: <a className="text-cobalto underline underline-offset-4" href={`tel:${contacto.telefono}`}>{contacto.telefono}</a></li>}
          {contacto.email && <li>Correo: <a className="text-cobalto underline underline-offset-4" href={`mailto:${contacto.email}`}>{contacto.email}</a></li>}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-fondo p-6">
      <p className="max-w-[54ch]">
        Verás el teléfono y el correo de {nombre} al aceptar que coordinas el
        paseo directamente con él. CaniGo no interviene el servicio ni el pago.
      </p>
      <button type="button" onClick={mostrar} disabled={cargando} className="btn btn-primario mt-4">
        {cargando ? "Cargando..." : "Ver formas de contacto"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-error">
          No pudimos cargar el contacto. Inténtalo de nuevo.
        </p>
      )}
    </div>
  );
}
