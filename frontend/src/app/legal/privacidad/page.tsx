import type { Metadata } from "next";
import { Cl, Intro } from "@/components/legal";
import { CORREO_LEGAL, EMPRESA, NIT, VERSION_LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacidad y datos",
  description: `Qué datos trata ${EMPRESA}, para qué, por cuánto tiempo y cómo ejercer sus derechos.`,
};

export default function PrivacidadPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Privacidad y autorización de datos
      </h1>
      <p className="mt-1 text-sm text-gris">
        Versión {VERSION_LEGAL} · responsable del tratamiento: {EMPRESA}, NIT {NIT},
        correo {CORREO_LEGAL}
      </p>
      <Intro>
        Autorizo a {EMPRESA}, NIT {NIT}, a tratar mis datos para crear mi cuenta,
        gestionar mi publicación o suscripción, facilitar el contacto entre
        usuarios y atender reclamos. Puedo conocer, actualizar, rectificar o
        suprimir mis datos y revocar esta autorización escribiendo a {CORREO_LEGAL}.
      </Intro>

      <Cl n={1} titulo="Qué datos recogemos">
        <ul className="list-disc space-y-1 ps-5">
          <li><strong>Paseadores:</strong> nombre, tipo y número de documento,
            dirección de notificaciones, teléfono, correo, ciudad y zona, bio, foto
            (opcional), experiencia, tarifa que cada uno publica, máximo de perros y
            sus declaraciones; además, la constancia de cuándo aceptó estos textos
            (versión, fecha y hora).</li>
          <li><strong>Dueños y visitantes:</strong> solo lo que usted escriba si
            reporta algo (nombre y correo opcionales, y el mensaje). Navegar el
            directorio no requiere cuenta ni deja expedientes.</li>
        </ul>
        <p>
          <strong>No recogemos ni pedimos:</strong> ubicación GPS, fotos o copias de
          documentos de identidad, antecedentes, contraseñas en texto, ni datos de
          pago de los paseos (ese dinero no pasa por nosotros).
        </p>
      </Cl>

      <Cl n={2} titulo="Para qué los usamos y con qué fundamento">
        <ul className="list-disc space-y-1 ps-5">
          <li>Crear y gestionar la cuenta y el perfil (ejecución del acuerdo).</li>
          <li>Que los dueños encuentren y contacten paseadores (finalidad del portal).</li>
          <li>
            Llevar el registro de oferentes que exige el artículo 53 de la Ley 1480
            de 2011 (portal de contacto) y entregarlo a la SIC o a quien presente un
            reclamo cuando la autoridad lo pida (obligación legal).
          </li>
          <li>Atender reportes, quejas y correos del servicio (interés legítimo y su consentimiento).</li>
        </ul>
      </Cl>

      <Cl n={3} titulo="A quién los entregamos">
        <p>
          A los dueños que lo autoricen mediante el aviso del perfil (teléfono y
          correo de contacto); a las autoridades competentes (SIC, de consumo,
          animales) cuando la ley lo exija; y a nuestros proveedores de hosting,
          correo y respaldo, que tratan los datos por cuenta de la plataforma. No
          vendemos datos ni los usamos para publicidad de terceros.
        </p>
      </Cl>

      <Cl n={4} titulo="Cuánto tiempo los guardamos">
        <ul className="list-disc space-y-1 ps-5">
          <li>Perfil y cuenta: mientras la publicación esté activa.</li>
          <li>
            Si usted cierra su cuenta, eliminamos de inmediato foto, bio, tarifas y
            accesos; los datos mínimos del registro de oferentes (nombre, documento,
            dirección, teléfono) se conservan <strong>2 años</strong> por la
            obligación del art. 53 y para atender reclamos tardíos, y luego se borran
            físicamente.
          </li>
          <li>Constancias de consentimiento y auditoría interna: mientras corran plazos legales.</li>
          <li>Reportes: mientras estén abiertos o bajo investigación.</li>
        </ul>
      </Cl>

      <Cl n={5} titulo="Sus derechos">
        <p>
          Conocer, actualizar, rectificar, suprimir sus datos y revocar esta
          autorización, así como presentar quejas ante la Superintendencia de
          Industria y Comercio. Para ejercerlos, escriba a {CORREO_LEGAL} con su
          identificación: respondemos dentro de los términos de la Ley 1581 de 2012.
          La revocatoria no borra de inmediato lo que la ley obliga a conservar
          (registro de oferentes y constancias), lo cual se elimina a su vencimiento.
        </p>
      </Cl>

      <Cl n={6} titulo="Seguridad y esta página">
        <p>
          Claves cifradas, datos de identidad separados del perfil público, acceso
          interno limitado al personal que revisa postulaciones, y sesión protegida
          con una sola cookie técnica (<code>canigo_sesion</code>). Esta política
          puede actualizarse; la versión vigente siempre estará publicada aquí con
          su fecha.
        </p>
      </Cl>
    </>
  );
}
