import type { Metadata } from "next";
import { Cl, Intro } from "@/components/legal";
import { CORREO_LEGAL, EMPRESA, VERSION_LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Términos del dueño",
  description: `Qué puede y qué no puede esperar quien busca paseador en ${EMPRESA}.`,
};

export default function TerminosDuenoPage() {
  return (
    <>
      <h1 className="font-display text-4xl font-bold tracking-tight">
        Términos para dueños
      </h1>
      <p className="mt-1 text-sm text-gris">
        Versión {VERSION_LEGAL} · para quien usa {EMPRESA} (“la plataforma”)
        para buscar paseador
      </p>
      <Intro>
        No necesita cuenta ni pagar nada aquí. Estos términos explican cuál es el
        papel de la plataforma y con quién contrata usted el paseo: con el
        paseador, no con nosotros.
      </Intro>

      <Cl n={1} titulo="La plataforma es un portal de contacto">
        <p>
          La plataforma conecta dueños con paseadores independientes. El paseo lo
          ofrece, presta y cobra cada paseador; el acuerdo —y el pago— se hace
          <strong> directamente con él</strong>. La plataforma no interviene en el
          precio, no recibe ese dinero y no custodia al perro.
        </p>
      </Cl>

      <Cl n={2} titulo="Qué revisamos antes de publicar un perfil">
        <p>
          Antes de publicar, revisamos la identidad del paseador: nombre, tipo y
          número de documento, dirección de notificaciones, teléfono y sus
          declaraciones (mayor de edad, tope de 8 perros, sin sanciones por
          maltrato). Por eso los perfiles muestran “Documento revisado el [fecha]”.
          Esa revisión <strong>no es una garantía de la calidad del servicio</strong>.
        </p>
      </Cl>

      <Cl n={3} titulo="Antes de contratar">
        <p>
          Le recomendamos conocer en persona al paseador, pedirle sus soportes de
          capacitación, firmar el contrato de la Ley Kiara con él y preguntarle si
          tiene póliza. Confíe solo en acuerdos por escrito.
        </p>
      </Cl>

      <Cl n={4} titulo="Quejas y reportes">
        <p>
          Si algo sale mal, puede reportar al paseador desde su perfil y escribir a{" "}
          {CORREO_LEGAL}. La plataforma entrega los datos de identificación del
          paseador a quien los necesite para presentar una queja o reclamo, y puede
          suspender o retirar perfiles con reportes fundados. La plataforma no
          reembolsa paseos ni compensa daños entre particulares.
        </p>
      </Cl>

      <Cl n={5} titulo="Sus derechos siguen intactos">
        <p>
          Nada de estos términos limita los derechos que la ley colombiana le
          reconoce como consumidor frente al paseador que contrató.
        </p>
      </Cl>
    </>
  );
}
