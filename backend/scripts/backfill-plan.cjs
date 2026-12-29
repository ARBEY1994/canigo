// Backfill 2026-12: los perfiles publicados antes del plan reciben la promo
// (cupos de los primeros 50). Correr DESPUES de crear las claves de config.
// Uso: cd backend && node scripts/backfill-plan.cjs
require('dotenv/config');
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const cfg = async (clave, def) => {
    const r = await pool.query('SELECT valor FROM configuracion WHERE clave=$1', [clave]);
    return r.rows[0] ? Number(r.rows[0].valor) : def;
  };
  const dias = (await cfg('promo_dias', 90)) || 90;
  const plazas = (await cfg('promo_plazas', 50)) || 50;

  const yaConCupo = (
    await pool.query('SELECT count(*)::int n FROM walkers WHERE cupo_usado = true')
  ).rows[0].n;
  const libres = Math.max(0, plazas - yaConCupo);

  const r = await pool.query(
    `UPDATE walkers
     SET plan_tipo = 'demo',
         plan_desde = COALESCE(plan_desde, now()),
         plan_hasta = now() + ($2::int * interval '1 day'),
         cupo_usado = true
     WHERE id IN (
       SELECT id FROM walkers
       WHERE estado = 'publicada' AND plan_hasta IS NULL
       ORDER BY id
       LIMIT $1
     )
     RETURNING id, nombre`,
    [libres, dias],
  );
  console.log(`cupos promo asignados: ${r.rowCount}`, r.rows.map((x) => x.id));
  const sin = await pool.query(
    `SELECT id, nombre FROM walkers
     WHERE estado='publicada' AND (plan_hasta IS NULL OR plan_hasta < now())`,
  );
  if (sin.rowCount) {
    console.log('publicados SIN plan vigente (quedan ocultos hasta pagar):');
    console.table(sin.rows);
  }
  await pool.end();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
