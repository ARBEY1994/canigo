// Crea la BD de pruebas y aplica las migraciones. Corre antes de toda la suite.
const { execSync } = require('node:child_process');
const { Pool } = require('pg');
require('dotenv/config');

async function main() {
  const url = new URL(process.env.DATABASE_URL);
  url.pathname = '/canigo_test';
  const testUrl = url.toString();

  const admin = new URL(process.env.DATABASE_URL);
  admin.pathname = '/postgres';
  const pool = new Pool({ connectionString: admin.toString() });
  // BD de test siempre limpia: reproducible y sin historiales de migracion sucios
  await pool.query('DROP DATABASE IF EXISTS canigo_test WITH (FORCE)');
  await pool.query('CREATE DATABASE canigo_test');
  await pool.end();

  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'pipe',
  });
  process.env.TEST_DATABASE_URL = testUrl;
}
module.exports = main;
