/* Ilustraciones del home. No usan datos, precios ni lugares reales. */

/** Cerros, casas y arboles detras del perro, en tonos cercanos al fondo. */
export function BarrioFondo() {
  return (
    <svg
      viewBox="0 0 1440 360"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-64 w-full sm:h-80 lg:h-[25rem]"
      aria-hidden="true"
    >
      <path
        d="M0 210C120 170 200 90 330 110S520 220 660 190 860 40 1010 60s200 130 290 110 100-50 140-60V360H0z"
        fill="#213bd3"
      />
      <g fill="#1d36c5">
        <path d="M60 360V230l55-42 55 42v130zM170 360V256h92v104zM395 360V214h84v146zM479 360V262l50-38 50 38v98zM700 360V240h70v120zM770 360V206l58-44 58 44v154zM1000 360V250l52-40 52 40v110zM1104 360V200h80v160zM1290 360V236l56-42 56 42v124z" />
        <path d="M322 360v-60a36 36 0 1 1 12 0v60zM634 360v-74a42 42 0 1 1 12 0v74zM936 360v-66a38 38 0 1 1 12 0v66zM1232 360v-72a40 40 0 1 1 12 0v72z" />
      </g>
      <path
        d="M100 246h30v30h-30zM414 236h18v24h-18zM444 236h18v24h-18zM726 262h18v24h-18zM812 218h32v32h-32zM1124 224h16v24h-16zM1150 224h16v24h-16zM1332 250h28v28h-28z"
        fill="#2c48e6"
      />
    </svg>
  );
}

/** Ficha de directorio: perfiles con tarifa propia (paso "Busca"). */
export function EjemploBusca() {
  return (
    <div
      role="img"
      aria-label="Ejemplo del directorio: dos paseadores con su zona, tarifa y fecha de revisión de documento."
      className="rounded-3xl bg-pelota p-4 sm:p-10"
    >
      <div className="mx-auto flex max-w-md flex-col gap-2 rounded-2xl bg-white p-4 sm:p-5">
        {[
          { nombre: "Ana · Chapinero", tarifa: "$25.000/h", hasta: "hasta 4 perros" },
          { nombre: "Luis · Usaquén", tarifa: "$20.000/h", hasta: "hasta 2 perros" },
        ].map((p, i) => (
          <div
            key={p.nombre}
            className={`flex items-center justify-between gap-3 rounded-xl p-3 ${i === 0 ? "bg-cobalto text-white" : "bg-fondo"}`}
          >
            <div>
              <p className="font-display font-bold">{p.nombre}</p>
              <p className={`text-xs ${i === 0 ? "text-white/80" : "text-gris"}`}>
                Documento revisado · {p.hasta}
              </p>
            </div>
            <p className="font-display text-lg font-bold">{p.tarifa}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Contacto visible tras el aviso (paso "Contacta"). */
export function EjemploContacta() {
  return (
    <div
      role="img"
      aria-label="Ejemplo del perfil: teléfono y correo del paseador a la vista, con la fecha en que CaniGo revisó su documento."
      className="mapa relative overflow-hidden rounded-3xl bg-cobalto-suave"
    >
      <svg viewBox="0 60 480 370" className="-mb-[16%] block w-full sm:mb-0" aria-hidden="true">
        <g stroke="#fff" strokeWidth="16" fill="none">
          <path d="M-10 90 490 40M-10 205 490 155M-10 320 490 270" />
          <path d="M70-10 120 510M190-10 240 510M310-10 360 510M430-10 480 510" />
        </g>
        <path d="M222 194 332 183 341 279 231 290z" fill="#bfe3c4" stroke="#bfe3c4" strokeWidth="14" strokeLinejoin="round" />
        <g fill="#8fcb9a">
          <circle cx="238" cy="268" r="13" />
          <circle cx="264" cy="275" r="9" />
          <circle cx="309" cy="200" r="11" />
        </g>
      </svg>
      <div className="relative m-3 rounded-2xl bg-white p-4 sm:absolute sm:inset-x-5 sm:bottom-5 sm:m-0">
        <p className="font-display text-lg font-bold">Ana Perrez</p>
            <p className="mt-0.5 text-sm text-gris">Documento revisado el 12/12/2026</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-medium">
          <span className="rounded-xl bg-cobalto px-3 py-2 text-white">300 123 4567</span>
          <span className="rounded-xl bg-fondo px-3 py-2">ana@correo.com</span>
        </div>
      </div>
    </div>
  );
}

/** Acuerdo directo, sin intervención de la plataforma (paso "Acuerdan"). */
export function EjemploAcuerdan() {
  return (
    <div
      role="img"
      aria-label="Ejemplo de acuerdo entre dueño y paseador: horario, tarifa y pago directo entre ellos."
      className="rounded-3xl bg-cobalto p-4 sm:p-10"
    >
      <div className="mx-auto flex max-w-md flex-col gap-2 rounded-2xl bg-white p-4 sm:p-6">
        <p className="font-display text-xl font-bold">Chía, lunes 7:00 a. m.</p>
        <p className="mt-1 max-w-[42ch] text-sm leading-relaxed text-gris">
          Quedan de recoger a Canela. Cienfuegos por hora, pagos directos al
          paseador: CaniGo no cobra los paseos ni administra el acuerdo.
        </p>
        <div className="mt-3 flex flex-col gap-2">
          <p className="max-w-[80%] self-end rounded-2xl rounded-br-md bg-cobalto-suave px-3 py-2 text-sm">
            ¿Te sirve a las 7?
          </p>
          <p className="max-w-[80%] rounded-2xl rounded-bl-md bg-pelota px-3 py-2 text-sm">
            Sí. Son $25.000 la hora, te aviso cuando llegue.
          </p>
        </div>
        <p className="mt-3 flex items-center justify-between border-t border-linea pt-3 text-sm">
          Pago directo al paseador
          <span className="font-semibold text-cobalto">Sin comisión</span>
        </p>
      </div>
    </div>
  );
}
