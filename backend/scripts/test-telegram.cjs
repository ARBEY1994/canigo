// Prueba de humo de Telegram: valida TELEGRAM_BOT_TOKEN/TELEGRAM_CHAT_ID de
// backend/.env y manda un ping real. Uso: cd backend && npm run test:telegram
require('dotenv/config');

async function main() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.error('Faltan TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID en backend/.env');
    process.exit(1);
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: 'CaniGo: avisos conectados.' }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) {
    console.error('Fallo de Telegram:', res.status, JSON.stringify(data?.description ?? data));
    process.exit(1);
  }
  console.log('Ping enviado. Revisa tu Telegram (mensaje "CaniGo: avisos conectados").');
}
main().catch((e) => {
  console.error('Fallo:', e.message);
  process.exit(1);
});
