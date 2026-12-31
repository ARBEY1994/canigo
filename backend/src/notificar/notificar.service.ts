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

  /**
   * Aviso directo al operador por Telegram (sin depender de SMTP ni de Google).
   * Config en .env: TELEGRAM_BOT_TOKEN (de @BotFather) y TELEGRAM_CHAT_ID (tu id).
   */
  async enviarTelegram(texto: string): Promise<boolean> {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chat = process.env.TELEGRAM_CHAT_ID;
    if (!token || !chat) {
      console.warn('[notificar] Telegram sin configurar; aviso no enviado');
      return false;
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chat, text: texto }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      return true;
    } catch (e) {
      console.error(`[notificar] fallo al enviar a Telegram: ${(e as Error).message}`);
      return false;
    }
  }

  avisoRecuperacion(correo: string): Promise<boolean> {
    return this.enviarTelegram(
      `CaniGo: ${correo} recupero su clave con un codigo de respaldo.`,
    );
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
    const cuerpo = [
      `Nueva postulacion para revisar:`,
      `Nombre: ${datos.nombre}`,
      `Correo: ${datos.email}`,
      `Ubicacion: ${datos.ciudad} - ${datos.zona}`,
      `Experiencia: ${datos.experiencia_anios} anos`,
      `Documento: ${datos.documento_tipo}, maximo ${datos.max_perros} perros`,
      ``,
      `Revisala y aprueba o rechaza en: ${panel}`,
    ].join('\n');
    // Cada canal que este configurado intenta entregar; basta con que uno llegue.
    return Promise.all([
      this.enviar(this.destinatarioAdmin, `CaniGo: nueva postulacion de ${datos.nombre}`, cuerpo),
      this.enviarTelegram(`CaniGo: nueva postulacion de ${datos.nombre}\n${cuerpo}`),
    ]).then(([correo, telegram]) => correo || telegram);
  }
}
