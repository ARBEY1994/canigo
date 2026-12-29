// Datos semilla de la Fase 1: oferta de paseos en Bogota y comision inicial.
// Idempotente: ids fijos + ON CONFLICT DO NOTHING; no pisa cambios del panel.
// Uso: cd backend && node scripts/seed-catalogo.cjs
require('dotenv/config');
const { Pool } = require('pg');

const ID_SERVICIO = '8f4a7f60-0000-4000-8000-000000000001';
const DEPARTAMENTOS = {
  Bogotá: 'Bogotá D.C.',
  Medellín: 'Antioquia',
  Cali: 'Valle del Cauca',
  Barranquilla: 'Atlántico',
  Bucaramanga: 'Santander',
};
const ZONAS = [
  ['Bogotá', 'Usaquén'],
  ['Bogotá', 'Chapinero'],
  ['Bogotá', 'Teusaquillo'],
  ['Bogotá', 'Engativá'],
  ['Medellín', 'El Poblado'],
  ['Medellín', 'Laureles'],
  ['Medellín', 'Envigado'],
  ['Cali', 'Ciudad Jardín'],
  ['Cali', 'Granada'],
  ['Barranquilla', 'El Norte'],
  ['Barranquilla', 'Alto Prado'],
  ['Bucaramanga', 'Cabecera'],
];
// Duracion y cantidad de perros son unicas variables de precio (contrato 3.1).
// ids fijos: re-ejecutar el seed no duplica filas.
const PRECIOS = [
  ['00000000-0000-4000-8000-000000000031', 30, 1, 18000],
  ['00000000-0000-4000-8000-000000000032', 30, 2, 25000],
  ['00000000-0000-4000-8000-000000000033', 30, 3, 32000],
  ['00000000-0000-4000-8000-000000000061', 60, 1, 25000],
  ['00000000-0000-4000-8000-000000000062', 60, 2, 34000],
  ['00000000-0000-4000-8000-000000000063', 60, 3, 43000],
];

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  await pool.query(
    `INSERT INTO servicios (id, nombre, descripcion, activo, vigencia_desde)
     VALUES ($1, 'paseo',
             'Paseo a solas con el perro: sin grupos, con GPS y reporte con fotos al terminar.',
             true, now())
     ON CONFLICT (id) DO NOTHING`,
    [ID_SERVICIO],
  );

  for (const [ciudad, nombre] of ZONAS) {
    await pool.query(
      `INSERT INTO zonas (id, nombre, ciudad, departamento, activo, creado_en)
       VALUES (gen_random_uuid(), $1, $2, $3, true, now())
       ON CONFLICT (ciudad, nombre) DO NOTHING`,
      [nombre, ciudad, DEPARTAMENTOS[ciudad]],
    );
  }

  for (const [id, duracion, perros, monto] of PRECIOS) {
    await pool.query(
      `INSERT INTO precios (id, servicio_id, duracion_min, cantidad_perros, monto, vigencia_desde)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (id) DO NOTHING`,
      [id, ID_SERVICIO, duracion, perros, monto],
    );
  }

  // Unica fuente del porcentaje (contrato 3.1); 10 % mientras se valida el arranque.
  await pool.query(
    `INSERT INTO configuracion (clave, valor, "actualizado")
     VALUES ('comision_pct', '10', now())
     ON CONFLICT (clave) DO NOTHING`,
  );

  // Plan de suscripcion (decision 28-12): al arrancar, GRATIS para todos mientras
  // crecemos; los primeros 50 guardan 3 meses demo y luego $10.000/mes.
  const PLAN = [
    ['modo_crecimiento', '1'], // 0 = activa cobranza (promo a los 50, el resto paga)
    ['promo_plazas', '50'],
    ['promo_dias', '90'],
    ['mensual_monto', '10000'],
    ['gratis_dias', '3650'],
  ];
  for (const [k, v] of PLAN) {
    await pool.query(
      `INSERT INTO configuracion (clave, valor, "actualizado") VALUES ($1,$2,now())
       ON CONFLICT (clave) DO UPDATE SET valor=$2, "actualizado"=now()`,
      [k, v],
    );
  }

  const total = await pool.query('SELECT (SELECT count(*) FROM zonas) AS zonas, (SELECT count(*) FROM precios) AS precios');
  console.log('Catalogo sembrado:', total.rows[0]);
  await pool.end();
}
main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
