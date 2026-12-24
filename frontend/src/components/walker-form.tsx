"use client";

import { useRef, useState, type InputHTMLAttributes } from "react";
import type { Walker, WalkerInput } from "@/lib/api";

type FieldName = "nombre" | "telefono" | "email" | "zona" | "experiencia_anios";

interface Props {
  editing: Walker | null;
  zones: string[];
  onSubmit: (input: WalkerInput, id: number | null) => Promise<boolean>;
  onCancel: () => void;
}

const CAMPOS: ({
  name: FieldName;
  label: string;
  hint?: string;
} & InputHTMLAttributes<HTMLInputElement>)[] = [
  { name: "nombre", label: "Nombre completo", type: "text", maxLength: 80, autoComplete: "off" },
  {
    name: "telefono",
    label: "Teléfono",
    hint: "Por ejemplo, 300 123 4567",
    type: "tel",
    pattern: "[0-9+()\\-\\s]{7,15}",
    autoComplete: "off",
  },
  { name: "email", label: "Correo electrónico", type: "email", autoComplete: "off", spellCheck: false },
  {
    name: "zona",
    label: "Barrio o localidad",
    hint: "Donde pasea habitualmente",
    type: "text",
    maxLength: 60,
    list: "zonas-list",
    autoComplete: "off",
  },
  {
    name: "experiencia_anios",
    label: "Años de experiencia",
    type: "number",
    min: 0,
    max: 60,
    inputMode: "numeric",
  },
];

const messageFor = ({ validity: v, type }: HTMLInputElement): string => {
  if (v.badInput || v.stepMismatch) return "Escribe un número entero.";
  if (v.valueMissing) return "Completa este campo.";
  if (v.typeMismatch) return "Escribe un correo válido, como ana@ejemplo.com.";
  if (v.patternMismatch) return "Usa entre 7 y 15 caracteres: números, espacios, + o -.";
  if (type === "number") return "Escribe un número entre 0 y 60.";
  return "Revisa este campo.";
};

export function WalkerForm({ editing, zones, onSubmit, onCancel }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<FieldName, string>>(() => ({
    nombre: editing?.nombre ?? "",
    telefono: editing?.telefono ?? "",
    email: editing?.email ?? "",
    zona: editing?.zona ?? "",
    experiencia_anios: String(editing?.experiencia_anios ?? 1),
  }));
  const [checks, setChecks] = useState(() => ({
    tiene_auto: editing?.tiene_auto ?? false,
    activo: editing?.activo ?? true,
  }));
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const name = el.name as FieldName;
    setValues((prev) => ({ ...prev, [name]: el.value }));
    if (errors[name] && el.checkValidity()) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const el = e.target;
    // Pasar por un campo vacio no es un error hasta intentar guardar.
    if (el.validity.valueMissing && !el.validity.badInput) return;
    setErrors((prev) => ({
      ...prev,
      [el.name]: el.checkValidity() ? undefined : messageFor(el),
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next: Partial<Record<FieldName, string>> = {};
    let firstBad: HTMLInputElement | null = null;
    for (const { name } of CAMPOS) {
      const el = formRef.current?.elements.namedItem(name) as HTMLInputElement;
      if (!el.checkValidity()) {
        next[name] = messageFor(el);
        firstBad ??= el;
      } else if (!el.value.trim()) {
        next[name] = "Completa este campo.";
        firstBad ??= el;
      }
    }
    setErrors(next);
    if (firstBad) {
      firstBad.focus();
      return;
    }
    setSaving(true);
    setSaveError(false);
    const ok = await onSubmit(
      {
        nombre: values.nombre.trim(),
        telefono: values.telefono.trim(),
        email: values.email.trim(),
        zona: values.zona.trim(),
        experiencia_anios: Number(values.experiencia_anios),
        ...checks,
      },
      editing?.id ?? null,
    );
    setSaving(false);
    setSaveError(!ok);
  };

  return (
    <form
      ref={formRef}
      aria-labelledby="form-title"
      onSubmit={handleSubmit}
      noValidate
      className="flex h-full flex-col"
    >
      <div className="flex items-start justify-between gap-4 px-5 pt-6 pb-4 sm:px-8">
        <h2
          id="form-title"
          className="font-display text-3xl leading-tight font-bold tracking-tight wrap-anywhere"
        >
          {editing ? `Editar a ${editing.nombre}` : "Registrar paseador"}
        </h2>
        <button type="button" onClick={onCancel} aria-label="Cerrar" className="btn-icono flex-none">
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true">
            <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-2 sm:px-8">
        {CAMPOS.map(({ name, label, hint, ...input }) => {
          const error = errors[name];
          return (
            <div key={name} className="flex flex-col gap-1.5">
              <label htmlFor={name} className="font-medium">
                {label}
              </label>
              <input
                {...input}
                id={name}
                name={name}
                required
                className="field-control"
                value={values[name]}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={Boolean(error)}
                aria-describedby={error || hint ? `${name}-ayuda` : undefined}
              />
              {(error || hint) && (
                <p id={`${name}-ayuda`} className={`text-sm ${error ? "text-error" : "text-gris"}`}>
                  {error ?? hint}
                </p>
              )}
            </div>
          );
        })}
        <datalist id="zonas-list">
          {zones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>

        <div className="mb-4 flex flex-col">
          <Interruptor
            label="Tiene carro propio"
            checked={checks.tiene_auto}
            onChange={(tiene_auto) => setChecks((c) => ({ ...c, tiene_auto }))}
          />
          <Interruptor
            label="Disponible para pasear"
            checked={checks.activo}
            onChange={(activo) => setChecks((c) => ({ ...c, activo }))}
          />
        </div>
      </div>

      <div className="border-t border-linea px-5 py-4 sm:px-8">
        {saveError && (
          <p role="alert" className="mb-3 rounded-xl bg-error-suave px-4 py-3 text-sm text-error">
            No pudimos guardar. Tus datos siguen aquí: inténtalo de nuevo.
          </p>
        )}
        <div className="flex gap-3">
          <button type="button" onClick={onCancel} className="btn btn-suave">
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="btn btn-primario flex-1">
            {saving ? "Guardando…" : editing ? "Guardar cambios" : "Registrar paseador"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Interruptor({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="relative flex min-h-13 cursor-pointer items-center justify-between gap-4 font-medium">
      {label}
      <input
        type="checkbox"
        role="switch"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span aria-hidden="true" className="interruptor" />
    </label>
  );
}
