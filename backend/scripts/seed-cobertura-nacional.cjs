// Cobertura nacional (decision de producto 28-12): un zona "Todo el casco
// urbano" por municipio de Colombia (fuente DANE via vafelu, scripts/data/
// municipios.json). Idempotente: ON CONFLICT (ciudad, nombre).
// Uso: cd backend && node scripts/seed-cobertura-nacional.cjs
require('dotenv/config');
const { Pool } = require('pg');
const municipios = require('./data/municipios.json');

// Nombres canonicos (los del antiguo seed-catalogo) frente a los de DANE.
const ALIASES = { 'Bogotá D.C.': 'Bogotá', 'Santiago de Cali': 'Cali' };
// Ciudades con zonas especificas (barrios): no reciben la zona generica.
const CON_BARRIOS = new Set(['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Bucaramanga']);
const DEPARTAMENTO_CIUDAD = {
  Bogotá: 'Bogotá D.C.',
  Medellín: 'Antioquia',
  Cali: 'Valle del Cauca',
  Barranquilla: 'Atlántico',
  Bucaramanga: 'Santander',
};
// Provisional del seed anterior; la cobertura por municipio lo reemplaza.
const ZONA_PROVISIONAL = 'Toda la ciudad';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  await pool.query('DELETE FROM zonas WHERE nombre = $1', [ZONA_PROVISIONAL]);
  for (const [ciudad, departamento] of Object.entries(DEPARTAMENTO_CIUDAD)) {
    await pool.query('UPDATE zonas SET departamento = $1 WHERE ciudad = $2 AND departamento IS NULL', [
      departamento,
      ciudad,
    ]);
  }

  let insertadas = 0;
  for (const { ciudad: bruta, departamento } of municipios) {
    const ciudad = ALIASES[bruta] ?? bruta;
    if (CON_BARRIOS.has(ciudad)) continue;
    const r = await pool.query(
      `INSERT INTO zonas (id, nombre, ciudad, departamento, activo, creado_en)
       VALUES (gen_random_uuid(), 'Todo el casco urbano', $1, $2, true, now())
       ON CONFLICT (ciudad, nombre) DO NOTHING`,
      [ciudad, departamento],
    );
    insertadas += r.rowCount;
  }

  const tot = await pool.query(
    'SELECT count(*) AS zonas, count(DISTINCT ciudad) AS ciudades, count(DISTINCT departamento) AS departamentos, count(*) FILTER (WHERE departamento IS NULL) AS sin_dpto FROM zonas WHERE activo',
  );
  console.log(`nuevas: ${insertadas} |`, tot.rows[0]);
  await pool.end();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
