# PROGRESO — canigo

## Fase 0 del CONTRATO (24-12): DONE ✅ Prisma, ✅ CORS/env, ✅ id 400, ✅ paginacion, ✅ borrado logico, ✅ git, ✅ auth B-01/B-02 (Argon2id + cookie httpOnly + roles), ✅ login front, ✅ tests e2e (8, `npm test` en backend), ✅ workflow CI (.github listo para cuando se suba a GitHub). Pendiente: recuperacion de clave (email, decide proveedor), push a GitHub (decision del usuario), reemplazar admin temporal (AdminTemporal9 en BD).

### Pasos auth implementados
- `POST /api/v1/auth/registro|login|logout`, `GET /me` (cookie `canigo_sesion`, 14d)
- Guard global por ruta: walkers = lectura autenticada, escritura solo rol admin
- Panel: `/admin/login`, 401 redirige, botones solo admin
- Admin local de prueba: admin@canigo.test / AdminTemporal9 (CAMBIAR: poner ADMIN_CLAVE en .env y correr `node scripts/seed-admin.cjs admin@canigo.test`)

---

_Original: Migración SQLite → PostgreSQL (23-12)_

_Última actualización: 2026-12-23_

## Estado del sistema (bloqueo Docker) — ✅ RESUELTO 24-12

El reinicio de la mañana del 24-12 aplicó VirtualMachinePlatform: `wsl --status` ya no
muestra la queja de virtualización, Docker Desktop arrancó y `canigo-db` está corriendo.

El reinicio de las 17:51 **NO aplicó** VirtualMachinePlatform. Pruebas:

- `wsl --status` sigue diciendo "la virtualización no está habilitada / VMP no habilitado".
- Registro: paquetes VMP en `PackagesPending` (11, client `DISM Package Manager Provider`), **cero** en `PackagesCurrent`.
- CBS.log: 17:23 y 17:27 → "Failed to commit CSI transaction… changes will be applied during **shutdown/startup processing**" (reboot reason `DRIVERSPRESENT`).
- CBS.log arranque 17:51:43 → **"Startup: Deferring startup processing at users request" → "Aborted processing startup actions"**. El arranque NO procesó lo pendiente.
- `HypervisorPresent=True` es por **Aislamiento de núcleo (HVCI)**, no por VMP → el diagnóstico anterior (línea 13) era falso positivo.

### Plan de desbloqueo
1. (Opcional, refuerza el desired state) PowerShell **administrador**:
   `dism /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart`
2. **Reiniciar** desde Inicio → "Reiniciar" (NO "Apagar"; no cancelar pantallas de "configurando actualizaciones").
3. Verificar: `wsl --status` → debe dejar de quejarse de virtualización; `docker version` responde.
4. Levantar Postgres:
   ```bash
   docker run -d --name canigo-db -e POSTGRES_PASSWORD=canigo_dev -e POSTGRES_DB=canigo -p 5432:5432 -v canigo_pgdata:/var/lib/postgresql/data postgres:17
   docker exec -it canigo-db psql -U postgres -c "SELECT version();"
   ```

## Estado del CÓDIGO (migración ya aplicada, falta probarla)

Se migraron los pasos 4–6 del plan original. **No requiere Docker para estar escrito**, solo para probar.

- [x] `backend/src/db.ts` → `Pool` de `pg` + `createDb` **async** (Nest espera el `CREATE TABLE` antes de inyectar). `SERIAL`, `BOOLEAN` reales.
- [x] `backend/src/walkers/walkers.service.ts` → métodos **async**, placeholders `$1..$8`, `RETURNING *` en create.
- [x] `backend/src/walkers/walker.schema.ts` → `WalkerRow` acepta `boolean|number`; `toWalker` normaliza.
- [x] `backend/src/walkers/walkers.controller.ts` → `remove` pasa a `return`. (aplicado 23-12 18:00)
- [x] `backend/.env` + `backend/.env.example` (`DATABASE_URL`) y `backend/.gitignore`.
- [x] `backend/scripts/migrate.cjs` → copia las filas de SQLite a Postgres (idempotente, `ON CONFLICT DO NOTHING` + `setval` de la secuencia).
- [x] `npm i pg @types/pg dotenv` en `backend/` (instalo dotenv para leer `.env`).
- [x] `backend/src/main.ts` → `import 'dotenv/config';` añadido. (23-12 18:00)
- [x] `backend/package.json` → script `"migrate:pg": "node scripts/migrate.cjs"`. (23-12 18:00)
- [x] `nest build` pasa limpio con los 3 cambios. ✅
- [x] Limpieza hecha (24-12): borrados `data/`, `scripts/migrate.cjs`, script `migrate:pg`, y desinstalados `better-sqlite3`/`@types/better-sqlite3`. `nest build` limpio y API OK tras la limpieza. El respaldo SQLite se eliminó a petición del usuario (dato verificado en Postgres antes de borrar).

## Pendientes tras el reinicio (orden)

1. ✅ (24-12) Reinicio aplicó VMP; Docker arrancó; `canigo-db` (postgres:17) corriendo con volumen `canigo_pgdata`.
2. ~~Aplicar los pendientes de código~~ ✅ listos.
3. ✅ Nest arrancó limpio y creó `walkers` en Postgres (`BOOLEAN` reales verificados con `\d walkers`).
4. ✅ `npm run migrate:pg` → 1 fila copiada (heiner arevalo, id 2) + `setval`.
5. ✅ End‑to‑end: GET/POST/DELETE via `localhost:8000/api/walkers` OK; Next dev (3000) arriba y apuntando a la API. Footer actualizado a PostgreSQL.
6. ✅ Limpieza completada (24-12). Solo queda el paso 7.
7. ✅ (24-12) Prisma instalado (v7 + adapter-pg): `schema.prisma` con `Walker@@walkers`, migración baseline aplicada (`migrate resolve`), `PrismaService` sustituye al `Pool` de `pg`, service refactorizado a `prisma.walker.*`. `pg` desinstalado, `db.ts` eliminado. CRUD e2e OK, delete inexistente → 404.
8. Pendiente fase 0 del CONTRATO.md: git init, CORS/env fixes (id NaN, paginación, borrado lógico), auth/roles, CI.

## Notas

- Backend: `cd backend && npm run start:dev` (puerto 8000, prefijo `/api`).
- Frontend consume `NEXT_PUBLIC_API_URL ?? http://localhost:8000/api`.
- `DATABASE_URL` por defecto: `postgres://postgres:canigo_dev@localhost:5432/canigo`.
