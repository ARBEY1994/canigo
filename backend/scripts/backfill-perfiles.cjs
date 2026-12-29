// Backfill: los walkers creados antes del pivote no tienen slug ni estado de
// ciclo de vida, asi que jamas aparecen en el directorio publico.
// Los perfiles vivos pasan a 'publicada'; los desactivados, a 'retirada'.
// Uso: cd backend && node scripts/backfill-perfiles.cjs
require('dotenv/config');
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const r = await pool.query(`
    UPDATE walkers
    SET
      estado = CASE WHEN activo THEN 'publicada' ELSE 'retirada' END,
      slug = lower(
        regexp_replace(
          translate(nombre, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOOUN'),
          '[^a-zA-Z0-9]+', '-', 'g'
        )
      ) || '-' || id
    WHERE slug IS NULL
  `);
  console.log('perfiles actualizados:', r.rowCount);
  const faltantes = await pool.query(
    'SELECT count(*) FROM walkers WHERE slug IS NULL OR estado IS DISTINCT FROM $1',
    ['publicada'],
  );
  console.log('revisar (sin slug o no publicadas):', faltantes.rows[0].count);
  await pool.end();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
