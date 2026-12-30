import { Injectable } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';

/**
 * Correos transaccionales simples (notificaciones al operador).
 * Config en .env: SMTP_HOST, SMTP_PORT (587), SMTP_USER, SMTP_PASS,
 * NOTIFICA_EMAIL (destinatario de avisos). Si SMTP no esta configurado,
 * el flujo sigue funcionando y el aviso queda en el log (sin credenciales).
 */
@Injectable()
export class NotificarService {
  private transporter: Transporter | null = null;

  constructor() {
    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (host && user && pass) {
      this.transporter = createTransport({
        host,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user, pass },
      });
    }
  }

  get destinatarioAdmin(): string {
    return process.env.NOTIFICA_EMAIL ?? 'arbey221@gmail.com';
  }

  /** true si hay proveedor configurado (los tests no deberian enviar). */
  get activo(): boolean {
    return this.transporter !== null;
  }

  async enviar(para: string, asunto: string, texto: string): Promise<boolean> {
    if (!this.transporter) {
      console.warn(`[notificar] SMTP sin configurar; correo no enviado -> ${asunto}`);
      return false;
    }
    try {
      await this.transporter.sendMail({
        from: process.env.SMTP_USER,
        to: para,
        subject: asunto,
        text: texto,
      });
      return true;
    } catch (e) {
      // Un fallo de correo no puede tumbar la postulacion (BN-08: registrar sin datos personales de mas).
      console.error(`[notificar] fallo al enviar "${asunto}": ${(e as Error).message}`);
      return false;
    }
  }

  recuperarClave(correo: string, enlace: string): Promise<boolean> {
    return this.enviar(
      correo,
      'CaniGo: recupera tu clave',
      [
        'Pediste recuperar tu clave de CaniGo.',
        '',
        `Abre este enlace (vale una hora y una sola vez):`,
        enlace,
        '',
        'Si no fuiste tu, ignora el correo: tu clave no cambia.',
      ].join('\n'),
    );
  }

  nuevaPostulacion(datos: {
    nombre: string;
    ciudad: string;
    zona: string;
    email: string;
    experiencia_anios: number;
    documento_tipo: string;
    max_perros: number;
  }): Promise<boolean> {
    const panel = process.env.PANEL_URL ?? 'http://localhost:3000/admin/postulaciones';
    return this.enviar(
      this.destinatarioAdmin,
      `CaniGo: nueva postulacion de ${datos.nombre}`,
      [
        `Nueva postulacion para revisar:`,
        `Nombre: ${datos.nombre}`,
        `Correo: ${datos.email}`,
        `Ubicacion: ${datos.ciudad} - ${datos.zona}`,
        `Experiencia: ${datos.experiencia_anios} anos`,
        `Documento: ${datos.documento_tipo}, maximo ${datos.max_perros} perros`,
        ``,
        `Revisala y aprueba o rechaza en: ${panel}`,
      ].join('\n'),
    );
  }
}
