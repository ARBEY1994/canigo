import type { Metadata } from "next";
import { Cl, Intro } from "@/components/legal";
import { CORREO_LEGAL, EMPRESA, VERSION_LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Términos del paseador",
  description: `Reglas del servicio de publicación de perfiles de ${EMPRESA}.`,
};

export default function TerminosPaseadorPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Términos para paseadores
      </h1>
      <p className="mt-1 text-sm text-gris">
        Versión {VERSION_LEGAL} · entre {EMPRESA} (“la plataforma”) y usted
        (“el Paseador”)
      </p>
      <Intro>
        Léelos antes de postularte: al enviar el formulario aceptas estos términos
        y la autorización de datos, y guardamos tu aceptación con fecha y hora.
      </Intro>

      <Cl n={1} titulo="Qué le damos y qué no">
        <p>
          La plataforma le da un espacio para publicar su perfil de paseador y ser
          contactado por dueños de perros. La plataforma <strong>no presta
          servicios de paseo ni de cuidado de animales</strong>, no asigna clientes,
          no cobra los paseos y nunca tiene la custodia de los perros.
        </p>
      </Cl>

      <Cl n={2} titulo="Usted es independiente">
        <p>
          Trabaja por su cuenta y riesgo: define tarifas, horarios, rutas y
          clientes como quiera, y puede usar otras plataformas o atender por fuera
          de esta. Este acuerdo no crea relación laboral, ni sociedad, ni mandato.
        </p>
      </Cl>

      <Cl n={3} titulo="Publicación y suscripción">
        <p>
          Hoy publicar es gratuito. Si la plataforma activa el cobro, la
          mensualidad será de $[VALOR] COP, se renovará mes a mes y podrá
          cancelarla cuando quiera con efecto al final del periodo pagado. Cualquier
          cambio de precio se anunciará con al menos 30 días de anticipación.
          Pagar (cuando aplique) no garantiza clientes ni ingresos.
        </p>
      </Cl>

      <Cl n={4} titulo="Sus obligaciones como paseador">
        <p>
          Usted declara cumplir —y se compromete a cumplir— la Ley 2480 de 2025
          (Ley Kiara), en particular:
        </p>
        <ul className="list-disc space-y-1 ps-5">
          <li>contar con capacitación y primeros auxilios para perros;</li>
          <li>llevar como máximo ocho (8) perros por persona;</li>
          <li>firmar un contrato con cada dueño antes de prestar el servicio;</li>
          <li>inscribirse en el registro oficial cuando esté habilitado;</li>
          <li>llevar un plan de búsqueda y reportar de inmediato cualquier pérdida,
            lesión o muerte de un perro.</li>
        </ul>
      </Cl>

      <Cl n={5} titulo="Responsabilidad">
        <p>
          El servicio que usted presta es su responsabilidad frente al dueño y
          frente a terceros. Si la plataforma se viera obligada a pagar algo por
          una causa imputable a usted, deberá reembolsarla.
        </p>
      </Cl>

      <Cl n={6} titulo="Información veraz">
        <p>
          Usted garantiza que sus datos e información son auténticos y los mantendrá
          actualizados, y autoriza entregarlos a los dueños que lo contacten y a las
          autoridades, en los términos de la ley. Publicar datos falsos es causal de
          retiro inmediato.
        </p>
      </Cl>

      <Cl n={7} titulo="Suspensión y retiro">
        <p>
          La plataforma puede suspender o retirar perfiles por información falsa,
          reportes fundados de maltrato, incumplimiento legal o falta de pago
          (cuando el servicio sea de pago). Siempre se informará el motivo y usted
          podrá responder; ante un riesgo grave, la suspensión puede ser inmediata.
        </p>
      </Cl>

      <Cl n={8} titulo="Contacto">
        <p>
          Para dudas o reclamos sobre estos términos, escriba a {CORREO_LEGAL}.
        </p>
      </Cl>
    </>
  );
}
