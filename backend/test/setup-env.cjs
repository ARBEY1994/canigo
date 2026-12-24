// Redirige la app bajo prueba a la BD de test ANTES de cualquier import de Nest.
require('dotenv/config');
const url = new URL(process.env.DATABASE_URL);
url.pathname = '/canigo_test';
process.env.DATABASE_URL = url.toString();
