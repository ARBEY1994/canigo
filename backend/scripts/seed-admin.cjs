// Crea el usuario admin inicial. Uso:
//   cd backend && node scripts/seed-admin.cjs <correo>
// Lee la clave de ADMIN_CLAVE en .env (nunca por argumentos: quedan en el historial).
require('dotenv/config');
const { Pool } = require('pg');
const { hash } = require('@node-rs/argon2');
const { randomUUID } = require('node:crypto');

async function main() {
  const correo = (process.argv[2] ?? '').trim().toLowerCase();
  const clave = process.env.ADMIN_CLAVE;
  if (!correo || !clave) {
    console.error('Falta correo (argumento) o ADMIN_CLAVE (en .env)');
    process.exit(1);
  }
  if (clave.length < 8) {
    console.error('ADMIN_CLAVE muy corta (minimo 8)');
    process.exit(1);
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const existente = await pool.query(
    'SELECT id, rol FROM users WHERE correo = $1',
    [correo],
  );
  if (existente.rows[0]) {
    await pool.query('UPDATE users SET rol = $1 WHERE correo = $2', [
      'admin',
      correo,
    ]);
    console.log('Usuario existente promovido a admin:', correo);
  } else {
    await pool.query(
      'INSERT INTO users (id, correo, password_hash, rol, creado_en) VALUES ($1,$2,$3,$4, now())',
      [randomUUID(), correo, await hash(clave), 'admin'],
    );
    console.log('Admin creado:', correo);
  }
  await pool.end();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
