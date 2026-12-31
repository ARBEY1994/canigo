# PROGRESO — canigo

## ⚠️ PIVOTE 28-12: de mercado con comisión a PORTAL DE CONTACTO
Nuevo modelo en CONTRATO.md v0.5 + ENFOQUE-LEGAL.md: mensualidad del paseador por publicar; el dueño contacta y paga directo al paseador; la plataforma NO cobra paseos, NO asigna, NO custodia perros, NO guarda GPS.

### 30-12: reorden del plan (decisiones del usuario) — CONTRATO v0.6
- **Hecho 31-12: AVISOS OPERATIVOS POR TELEGRAM (sin Gmail/SMTP).** `NotificarService.enviarTelegram` (fetch a la API de Bot, sin dependencias) y `nuevaPostulacion` dispara correo si hay SMTP **y** Telegram si hay bot; verificado end-to-end con una postulación real: dos mensajes llegando al chat del operador. Config en `backend/.env` (no sube a git): `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. Prueba: `npm run test:telegram`. pendientes: los correos USUARIO-facing (enlace de recuperar clave) siguen necesitando SMTP (Resend cuando se quiera); el panel sigue siendo la fuente de verdad de postulaciones.
- **NO se suben documentos de identidad.** La copia de la cédula trae huellas → dato biométrico/sensible (Ley 1581 art. 5 + Decreto 1377/2013), y el registro del art. 53 solo exige los datos. Se retira `POST /archivos/firma`, `walker_documents` y el requirement S3/R2; del documento solo quedan `documento_tipo`/`documento_numero` como texto. Decisión #4 del contrato cerrada.
- **Pasarela al final.** El arranque es gratis para todos (`modo_crecimiento=1`, ya implementado: los nuevos nacen `gratis` y visibles). Fase 2 queda reducida al cron de vencimientos + recibos, y se activa solo cuando se decida cobrar. B-12 pasa a F3.
- **Nuevo orden de prioridades:** 1) exportación CSV del registro SIC (B-31), 2) SMTP de producción en `backend/.env` para los correos de postulación, 3) SAS/razón social/NIT para los legales (decisión #3), 4) push a GitHub + CI, 5) lo demás (cron/pasarela) al final.
- **Hecho 30-12:** **F-46 páginas legales** (`/legal/terminos-paseador`, `/legal/terminos-dueno`, `/legal/privacidad` — layout compartido, `noindex` hasta revisión del abogado, placeholders en `lib/legal.ts`); el checkbox de la postulación enlaza términos+privacidad y el footer del sitio también. Regla nueva ENFOQUE-LEGAL §2: cero citas legales en diálogos de la app.
- **Hecho 31-12:** **Recuperación sin correo: CÓDIGOS DE RESPALDO (decisión del usuario tras ver que Gmail/Brevo exigen credenciales/dominio).** Migración `codigos_recuperacion` (+tabla `recovery_codes`, hash Argon2, un solo uso). `POST /v1/paseador/codigos` (6 códigos tipo `9PQ5E-RJ3SB`, mostrados una vez; regenerar invalida los viejos), `POST /v1/auth/recuperar-codigo` {correo, codigo, clave} (5 intentos/hora por correo en memoria, clave ≥8, transacción: nueva clave + código quemado + sesiones fuera + auditoría + aviso Telegram al operador), `POST /v1/admin/codigos` {correo} para reponer tras verificación manual (auditado). Front: `/recuperar` es ahora correo+código+clave nueva (sin enlaces), tarjeta "Acceso de respaldo" en `/paseador` (generar/copiar/descargar .txt) y bloque "Emitir códigos" en `/admin/paseadores`. El flujo de enlace por SMTP (`/auth/recuperar`+`/restablecer`) queda intacto para cuando exista dominio. Verde: backend 29/29, build+lint front limpios; probado real end-to-end (generar→recuperar→login→reuso 401) y demo limpiado.
- **Hecho 31-12:** **Recuperación de clave (cierra el pendiente de B-01 de Fase 0).** Migración `recuperar_clave` (+tabla `password_resets`: solo sha256 del token, 1 h, un solo uso). `POST /v1/auth/recuperar` (responde 200 exista o no la cuenta) y `POST /v1/auth/restablecer` (clave ≥8; en transacción: hash Argon2 nuevo, token quemado, **todas** las sesiones del usuario fuera). Correo con enlace vía `NotificarService.recuperarClave` (base `FRONT_URL`, sin SMTP queda loggeado como los avisos de postulación). Front: link "¿Olvidaste tu clave?" en el login, `/recuperar` (aviso genérico) y `/restablecer` (useSearchParams+Suspense, validación de confirmación). Tests e2e: no revela correos, token inventado/vencido/reuso -> 401, clave corta -> 400, flujo real cambia clave y tumba sesiones. Verde: backend 27/27, build+lint front limpios.
- **Hecho 31-12:** **F-44 edición del perfil.** `/paseador` ahora tiene modo editar sobre `PATCH /v1/paseador/perfil`: ciudad, zona, teléfono/correo públicos, tarifa libre (texto), bio (1500), foto por enlace URL, auto y max_perros (1–8, el tope lo sigue frenando el backend). Cancelar/aviso de guardado, lectura con bio incluida, y el bloque de edición desaparece si la cuenta está en trámite de baja. Backend intacto (ya estaba testeado), build+lint front limpios.
- **Hecho 31-12:** **Decisión #6 ejecutada (limpieza v0.4).** Migración `retirar_catalogo_v04`: DROP `servicios`+`precios`; borrados el módulo `walkers` entero (POST/PUT/DELETE `/walkers` creaban perfiles sin postulación/consentimiento) y `GET /v1/servicios|precios`; nuevo `GET /v1/admin/paseadores` (listado admin con identidad y plan) alimenta el panel; fuera `walker-form.tsx`, botones "Registrar/Editar paseador" del panel, `seed-catalogo.cjs` y los helpers muertos de `api.ts` (`createWalker`, `getPrecios`, `formatearCop`…). El admin solo gestiona ciclo de vida + postulaciones + SIC. Tests: auth reescrito contra rutas v1, catalogo reducido a zonas + 404s de lo borrado. Verde: backend 24/24, build+lint front limpios.
- **Hecho 30-12:** fuera **T.I.** de los documentos válidos (backend `postulaciones.service.ts` + select del form): solo mayores de edad, con test e2e que la rechaza (400).
- **Hecho 30-12:** **B-31 registro SIC.** `GET /api/v1/admin/registro-sic.csv` (solo admin): CSV con `;`, BOM y CRLF (Excel es-CO) con nombre, documento tipo/número, dirección de notificaciones, teléfono, correo, ciudad, zona, estado y fecha de revisión — de TODOS los walkers (suspendidas/retiradas también son oferentes con relación). Cada descarga queda auditada (`registro_sic.exportado` + conteo). Botón "Registro SIC (CSV)" en `/admin/paseadores`. Test e2e: 401/403, cabeceras, BOM, columnas del art. 53, auditoría. Verde: backend 25/25, build+lint front limpios.
- **Hecho 30-12:** **B-19 cierre de cuenta** (decisión #5 cerrada: 2 años). Migración `baja_paseador` (+`walkers.baja_solicitada_en`). `DELETE /v1/paseador/cuenta`: retirada al instante, bio/foto/tarifas a null, sesiones borradas, cookie limpiada y auditoría; del registro quedan nombre/documento/dirección/teléfono hasta la purga. `POST /v1/admin/purga-bajas`: borrado físico (perfil, usuario+sesiones, postulaciones, reportes) de bajas >730 días, audita el lote — es lo que llamará el cron mensual. Página `/paseador` (F-44 mínimo: ver mis datos, estado del plan y "Cerrar mi cuenta" con confirmación; el login desvía `rol=paseador` ahí). Test e2e: baja, purga no antes del plazo, purga tras 731 días, cascadas y auditoría. Verde: backend 26/26, build+lint front limpios.
- **Se conserva:** auth/roles, zonas nacionales (mapa de cobertura), panel admin base, rediseño visual, salchichas, `/v1/zonas`.
- **Se retira/reescribe:** catálogo central de precios (`servicios`, `precios`, `comision_pct` deprecados), páginas `/precios` y `/paseos` y el copy de "Reserva→Paseo→Reporte" del home (prometen cobro y GPS de la plataforma).

### Fase 1 v0.5 — Directorio (28-12): DONE ✅
- Migración `directorio_fase1`: `walkers` +campos (user_id, slug, estado, ciudad, bio, tarifa_libre, max_perros≤8, documento_*), y tablas `postulaciones`, `reportes`, `audit_logs`.
- Backend: registro con `rol=paseador`; `POST /v1/postulaciones` (sesión, validación Kiara + consentimiento B-18, anti-spam 409); admin `GET/PATCH /v1/admin/postulaciones` (máquina de estados recibida→en_revision→entrevista→aprobada/rechazada); aprobar crea walker `publicada` en transacción + promociona rol + audita (B-20).
- Directorio público: `GET /v1/paseadores` (solo publicadas, sin contacto) y `/v1/paseadores/:slug` (`?muestra_contacto=si` revela teléfono/correo tras el aviso F-42). Área paseador `GET/PATCH /v1/paseador/perfil`. `POST /v1/reportes` público. Admin `PATCH /v1/admin/paseadores/:id` (suspender/retirar con motivo) y `GET/PATCH /v1/admin/reportes`.
- Frontend: `/trabaja-con-nosotros` (F-43, 2 pasos: cuenta + datos), `/paseadores` (F-41, filtro ciudad/nombre), `/paseadores/[slug]` (F-42 con `ContactoReveal`), `/admin/postulaciones` (F-27). `instant=false` en la ruta por slug (Cache Components).
- Limpieza: borradas `/precios` y `/paseos`; home reescrito a Busca→Contacta→Acuerdan con ilustraciones nuevas; CSS muerto de la ruta GPS eliminado.
- Verde: backend 21/21 (suite nueva `directorio.e2e-spec`), frontend build + lint limpios.
- **Pendiente:** suscripción mensual (Fase 2: pasarela + ocultar por vencimiento), subida de documentos (necesita proveedor S3/R2), correo transaccional, y el registro SIC exportable (Fase 3).

### 28-12 (final): aprobacion MANUAL + plan de suscripcion (decisiones del usuario)
- Revertida la autopublicacion: `POST /v1/postulaciones` deja `recibida` y **notifica por correo** a `NOTIFICA_EMAIL` (arbey221@gmail.com). El usuario revisa y aprueba en `/admin/postulaciones`.
- `NotificarService` (nodemailer) via SMTP de `.env`. Sin credenciales SMTP el correo se OMITE con un log y el flujo sigue (probado: postular → `recibida`, sin `walker_id`, aviso loggeado en stderr).
- **Plan (migracion `plan_suscripcion`)**: `walkers` +`plan_tipo/plan_desde/plan_hasta/cupo_usado`. Al aprobar, `PlanService.reservar`: los primeros `promo_plazas` (50) quedan `demo` (3 meses y luego pago); el resto, en **modo crecimiento** queda `gratis` (visible, sin cobro) mientras ganamos usuarios. Con `modo_crecimiento=0` el que no tiene cupo pasa a `mensual` y no aparece hasta pagar.
- Claves en `configuracion` (seed): `modo_crecimiento=1`, `promo_plazas=50`, `promo_dias=90`, `mensual_monto=10000`, `gratis_dias=3650`.
- **Gating**: `GET /v1/paseadores` y `/v1/paseadores/:slug` exigen `plan_hasta` futura; vencido/sin pagar = oculto (404). Test e2e cubre promo + ocultar al vencer.
- Wording de vuelta a "Documento **revisado** el X" (hay revisor humano otra vez). `npm run backfill:plan` dio demo a los 3 perfiles previos (quedan 47 cupos).
- Panel `/admin/paseadores` con ciclo de vida (Publicar/Suspender/Reactivar/Retirar + motivo y auditoria); toggle `activo` fuera de la UI.
- Verde: 23/23 backend, build+lint front limpios. **Para que salgan los correos reales**: rellenar `SMTP_HOST/USER/PASS` en `backend/.env` (ej. Gmail con "contrasena de app", o SMTP de Resend/Brevo). Falta la pasarela de pago (Fase 2) y el cron que marque `vencida`.

### Fase 1 del CONTRATO v0.4 (catálogo/cobertura, 28-12): hecho pero en parte deprecado
- **Siguiente corte (Fase 1 — Directorio):** migrar `postulaciones` (schema ya agregado, sin migrar), registro del paseador con clave propia, perfil público con tarifas propias, `/trabaja-con-nosotros` (F-43), búsqueda por municipio sobre el mapa existente, legales con placeholders (razón social/NIT pendientes) y el aviso visible del §7.

## Fase 1 del CONTRATO (28-12): en curso — catálogo y cobertura nacional hechos
Decisiones del usuario: **cobertura a nivel nacional** (decisión #1: todos los municipios de Colombia, mapa de cobertura, no lista de Bogotá) y **comisión baja al arranque** (decisión #2: 10 % en `configuracion.comision_pct`, editable en BD).

- ✅ Schema + migración `catalogo`: `zonas`, `servicios`, `precios` (vigencias), `configuracion`.
- ✅ API pública: `GET /api/v1/zonas|servicios|precios` (solo vigentes, dinero `{monto, moneda: COP}`, sin datos internos; filtros `duracion_min`/`cantidad_perros` con 400 en NaN).
- ✅ `npm run seed:catalogo` (idempotente): paseo 30/60 min × 1-3 perros (60/1 = $25.000, coincide con el ejemplo del contrato) + 4 localidades de Bogotá + comision_pct=10.
- ✅ Tests e2e del catálogo (4 nuevos, suite 12/12).
- ✅ Frontend: `/precios` (F-03, tabla desde la API), `/paseos` (F-02), `/cobertura` (F-04) como Partial Prerender con `<Suspense>` (ojo: `cacheComponents` del Next 16 de este proyecto **prohíbe** `export const dynamic`; el patrón es shell estático + datos dentro de Suspense). Header/footer compartidos en `components/site.tsx`; enlaces en el nav del home.
- ✅ Cobertura nacional (F-04): `zonas.departamento`; seed `npm run seed:cobertura` inserta 1 zona "Todo el casco urbano" por municipio (1100 municipios DANE, datos en `backend/scripts/data/municipios.json`). `/cobertura` = mapa SVG de Colombia por departamento (generado de geojson, `frontend/src/components/mapa-colombia.ts`, 33 formas) + buscador de municipios con filtro al tocar un departamento.
- Pendiente Fase 1: F-05 perfil público del paseador, F-06/B-05 postulación con flujo de estados, F-27 panel de postulaciones, B-07 `walker_zones`/disponibilidad, consulta por dirección en cobertura.

## Fase 0 del CONTRATO (24-12): DONE ✅ Prisma, ✅ CORS/env, ✅ id 400, ✅ paginacion, ✅ borrado logico, ✅ git, ✅ auth B-01/B-02 (Argon2id + cookie httpOnly + roles), ✅ login front, ✅ tests e2e (8, `npm test` en backend), ✅ workflow CI (.github listo para cuando se suba a GitHub). Pendiente: recuperacion de clave (email, decide proveedor), push a GitHub (decision del usuario), reemplazar admin temporal (AdminTemporal9 en BD). Rediseño del home (marca, decisión #7) DONE 28-12.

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
