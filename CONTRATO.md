# Contrato técnico: CaniGo, portal de contacto de paseadores

- **Versión:** 0.6 (30-12-2026). Decisiones: **no se suben documentos** (la copia de la cédula contiene huellas = dato biométrico/sensible, Decreto 1377/2013, y el registro del art. 53 solo pide los datos) y **pasarela pospuesta al final** (se lanza gratis con `modo_crecimiento=1`). v0.5 (28-12) reemplazó el modelo de mercado con comisión (v0.4).
- **Cambio de enfoque:** CaniGo **no vende, cobra, asigna ni supervisa paseos**. El paseador paga una mensualidad por publicar su perfil; el dueño lo contacta y le paga directamente. Las reglas de operación y el análisis de riesgo están en [ENFOQUE-LEGAL.md](ENFOQUE-LEGAL.md), que manda sobre este documento en caso de conflicto.
- **Alcance confirmado:** Colombia, solo paseos, solo web.
- **Prioridades:** `MVP` = para publicar; `F2` = crecimiento; `F3` = expansiones.

---

## 1. Qué es y qué NO es CaniGo

| Es | No es |
|---|---|
| Directorio publicable de paseadores independientes | Servicio de paseos |
| Portal de contacto (art. 53, Ley 1480) con registro de oferentes | Pasarela de pagos entre dueños y paseadores |
| Suscripción mensual del paseador por su perfil y su facturación | Comisión por paseo ni retención de dinero ajeno |
| Herramienta de perfiles, zonas y reportes | Asignación automática, custodia de perros, GPS en vivo |

El wording público sigue la tabla de reglas de ENFOQUE-LEGAL §2: "Encuentra paseadores en tu zona", nunca "paseos garantizados", "nuestros paseadores" ni "verificado" a secas. La aprobación es manual: el admin revisa los **datos** de identidad (nunca una imagen del documento) y la etiqueta es **"Documento revisado el [fecha]"**.

## 2. Roles y arquitectura

| Rol | Puede |
|---|---|
| `visitante` | Buscar y ver perfiles públicos; postularse; reportar |
| `paseador` | Gestionar su perfil, sus datos de contacto y su suscripción |
| `admin` | Aprobar/rechazar postulaciones, suspender perfiles, ver registro de oferentes, gestionar suscripciones y reportes |

No hay área de dueño con cuenta propia: los dueños son visitantes. La cuenta `dueno` que ya existe en `users` queda deprecada para funciones nuevas.

| Pieza | Propuesta |
|---|---|
| API | NestJS monolito (existe) |
| Datos | PostgreSQL + Prisma (existe) |
| Pagos | Solo la mensualidad del paseador, cobrada por la plataforma con pasarela + suscripción recurrente (**pospuesta al final**: arranque gratis en modo crecimiento). Nunca pagos de paseos. |
| Archivos | **No se construye subida de documentos.** No se reciben ni guardan imágenes/escaneos de documentos de identidad (huellas = biométrico sensible; no lo exige el art. 53). Del documento solo se capturan tipo y número como texto del registro. |
| Web | Next.js: sitio público + área del paseador + administración |
| Correo | Proveedor transaccional para recibos, avisos de cobro y cancelación |

## 3. Requerimientos

### 3.1 Backend

| ID | Requerimiento | Prioridad |
|---|---|---|
| **B-01** | Registro con clave propia del **paseador** (rol `paseador`), login, logout, recuperación | MVP |
| **B-02** | Permisos por rol y propiedad: el paseador solo edita su perfil | MVP |
| **B-05** | Postulación con APROBACIÓN MANUAL del operador: nace `recibida`, notifica por correo a `NOTIFICA_EMAIL`. El admin revisa los datos de identidad y aprueba (o rechaza con motivo). Al aprobar se asigna plan: promo/gratis según `modo_crecimiento` | MVP |
| **B-31** | Registro de oferentes (art. 53): nombre, documento (tipo+número, **sin imagen**), dirección de notificaciones, teléfono, fecha de revisión del documento; exportable como CSV para la SIC | MVP |
| **B-32** | Perfil público editable por el paseador: foto, bio, ciudad, zonas, tarifas propias (texto/números que él fija), máximo de perros (tope duro 8), certificaciones con fechas, contacto visible solo tras el aviso | MVP |
| **B-33** | Suscripción mensual: crear, renovar, vencer, cancelar (efecto al cierre del periodo); sin suscripción activa el perfil se oculta | MVP |
| **B-12** | Cobro de la mensualidad con pasarela (tarjeta o botón local), webhook firmado e idempotente, recibo al paseador | F3 (pospuesta; el arranque es gratis) |
| **B-34** | Suspensión y retiro de perfiles con motivo y derecho a responder; los reportes de dueños alimentan la decisión | MVP |
| **B-35** | Buzón de reportes de dueños (sin cuenta): quién reporta, sobre quién, qué, con fecha | MVP |
| **B-18** | Consentimientos: términos de paseador y autorización de datos con versión, fecha y hora | MVP |
| **B-19** | Cierre de cuenta voluntario: al instante fuera del directorio, sin bio/foto/tarifas ni sesiones; del registro quedan solo los campos del art. 53 hasta la purga física (decisión #5) | MVP |
| **B-20** | Auditoría de acciones administrativas (aprobar, suspender, cambiar precio) | MVP |
| **B-15** | Correos: bienvenida, cobro próximo, vencida, suspensión | MVP |
| **B-36** | Planes/precios de suscripción configurables con 30 días de aviso; historia de precios | F2 |
| **B-37** | Destacados de pago aparte, reseñas moderadas de dueños, multi-sede por paseador | F2 |

**Retirados del v0.4 (no se construyen):** cotización y precios centrales (`comision_pct`, tabla `precios` con vigencia), reservas y estados de paseo, pagos de paseos y reembolsos, GPS en vivo, chat, paquetes, asignación automática, área de dueño.

### 3.2 Modelo de datos

| Grupo | Tablas |
|---|---|
| Identidad | `users`, `sessions`, `consents`, `audit_logs` |
| Paseadores | `walkers` (se amplía: `user_id`, `slug`, `estado`, `tarifa_libre`, `max_perros`, `documento_revisado_en`), `postulaciones` (ya creada), `walker_zones` |
| Geografía | `zonas` (se conserva: 1.100 municipios con departamento) |
| Suscripción | `planes`, `suscripciones`, `payments`, `payment_events` (solo mensualidades) |
| Confianza | `reportes` |

Los datos de identidad (documento, dirección de notificaciones) se guardan aparte del perfil público, cifrados en reposo, visibles solo a admin y exportables para la SIC.

### 3.3 Estados del paseador

```text
postulación ──> recibida ──(admin revisa datos de identidad)──> aprobada ──> publicada
                    │                                        │
                    └─> rechazada (motivo)                   ├──> suspendida ──> publicada | retirada
                                                             └──> vencida (plan sin cobertura) -> oculta
```

- El perfil solo es visible si `publicada` **y** el plan tiene cobertura (`plan_hasta` futura).
- Llegó una `recibida` => correo a `NOTIFICA_EMAIL`; la aprobación es manual del operador.
- `suspendida`/`retirada` exigen motivo registrado; queda en `audit_logs`.
- `suspendida` exige motivo registrado; el paseador puede responder (se guarda en `audit_logs`).

## 4. Frontend

| ID | Pantalla | Contenido | Prioridad |
|---|---|---|---|
| **F-40** | Inicio | "Encuentra paseadores de tu zona". Quitar promesas de GPS/reporte/custodia del copy actual | MVP |
| **F-41** | Directorio | Búsqueda por ciudad/zona del mapa existente, tarjetas con foto, zona, rango de tarifas del paseador | MVP |
| **F-42** | Perfil público | Bio, zonas, tarifas propias, certificaciones ("Documento revisado el X"), aviso visible §7 ENFOQUE-LEGAL, contacto tras aceptar el aviso | MVP |
| **F-43** | Trabaja con nosotros | Requisitos legales resumidos + postulación por pasos; la suscripción se activa al aprobar | MVP |
| **F-44** | Área del paseador (`/paseador`) | Ver y **editar** su perfil (ciudad, zona, contacto, tarifa libre, bio, foto por enlace, auto, máx. perros), cerrar su cuenta; pagar/cancelar cuando llegue la pasarela | MVP |
| **F-45** | Admin | Postulaciones, perfiles (aprobar/suspender con motivo), suscripciones, reporte SIC, buzón de reportes | MVP |
| **F-46** | Legales | Términos paseador, términos dueño/visitante, privacidad, autorización de datos (ENFOQUE-LEGAL §8) | MVP |
| **F-47** | Destacados, reseñas, blog | Activar cuando exista el negocio | F2 |

Lo construido en diciembre que contradice el modelo (**/precios** con tabla central, pasos "Reserva/Paseo/Reporte", copy "reservas y pagas aquí") se reescribe con el nuevo wording; el rediseño visual, salchichas, mapa y catálogo de zonas se conservan.

## 5. API (convenciones vigentes del v0.4)

Base `/api/v1`, snake_case, UUID públicos, dinero COP entero, errores `{codigo, mensaje, campos, id_solicitud}`, paginación `limite/cursor`. Endpoints:

| Método y ruta | Acceso | Función |
|---|---|---|
| `POST /auth/registro` | Público | Cuenta de paseador (correo + clave propia) |
| `POST /auth/login`, `/auth/logout`, `GET /auth/me` | Sesión | Igual que hoy |
| `POST /postulaciones` | Público (rate limit) | Crea la postulación con consentimiento B-18 |
| `GET /paseadores` | Público | Solo `publicada` + suscripción activa; sin datos de contacto |
| `GET /paseadores/:slug` | Público | Perfil completo; contacto tras flag de aviso |
| `POST /reportes` | Público | Reporte de un dueño sobre un paseador |
| `GET, PATCH /paseador/perfil` | Paseador | Su perfil y tarifas |
| `DELETE /paseador/cuenta` | Paseador | B-19: cierre inmediato (retirada + datos limpios + sesiones fuera) |
| `POST /suscripciones/checkout` | Paseador | Iniciar/renovar el pago mensual (F3, con la pasarela) |
| `GET /suscripciones/mi` · `DELETE /suscripciones/mi` | Paseador | Estado y cancelación al cierre del periodo |
| `POST /webhooks/pagos` | Pasarela | Firmado e idempotente; solo mensualidades (F3) |
| `/admin/postulaciones`, `/admin/paseadores`, `/admin/suscripciones`, `/admin/reportes`, `/admin/registro-sic.csv`, `/admin/purga-bajas` | Admin | Operación |

`/v1/zonas` se conserva tal cual (directorio por municipio). Servicios y precios centrales fueron eliminados de la BD con la decisión #6; la tarifa la fija cada paseador en su perfil.

## 6. Fases y criterios de aceptación

| Fase | Contenido | Se acepta cuando |
|---|---|---|
| **0. Base** (hecha) | Auth, roles, CI, migraciones, zonas nacionales, catálogo | Como estaba |
| **1. Directorio** | Postulación → aprobación → perfil público; búsqueda por municipio; legales y aviso visible | Un paseador se postula solo, un admin aprueba, el perfil aparece en el directorio con su tarifa y el aviso; el visitante nunca ve "la plataforma cobra paseos" |
| **2. Suscripción** (pospuesta) | Cron de vencimientos y recibos; ocultar por vencido ya existe y el arranque es gratis (`modo_crecimiento=1`). La pasarela entra solo cuando se active el cobro | Un paseador paga, renueva, cancela con efecto al cierre; el perfil se oculta solo al vencer |
| **3. Confianza** | Buzón de reportes, suspensión con debido proceso, registro SIC exportable | Un reporte grave lleva a suspender un perfil con motivo y descargo en el panel |
| **4. Lanzamiento** | SAS, abogado, póliza, respuesta MinAmbiente, checklist ENFOQUE-LEGAL §10 | Lista §10 completa y firmada por el abogado |

**Casos obligatorios antes de lanzar:**

- [ ] Ningún perfil aprobado sin consentimiento de datos registrado (versión + fecha/hora).
- [ ] Un perfil vencido o suspendido no aparece en `GET /paseadores` ni su contacto es alcanzable.
- [ ] La plataforma no toca dinero de paseos en ningún flujo.
- [ ] El aviso §7 ENFOQUE-LEGAL aparece en cada perfil y antes del contacto.
- [x] El registro de oferentes se exporta en CSV legible por la SIC. (B-31 hecho 30-12: `GET /api/v1/admin/registro-sic.csv` + boton en el panel; descarga auditada)
- [ ] Mismos datos de postulación duplicados no crean dos perfiles activos.
- [ ] Webhook duplicado genera un solo pago de mensualidad.
- [ ] Un visitante puede reportar sin cuenta y el admin lo ve con fecha.

## 7. Decisiones pendientes (eran del v0.4: se anotan las nuevas)

| # | Decisión | Propuesta | Bloquea |
|---|---|---|---|
| 1 | Valor de la mensualidad | **RESUELTA 28-12:** $10.000 COP/mes (ajustable). **Lanzamiento: gratis para TODOS** mientras se gana usuario (`modo_crecimiento=1`). Los primeros **50** guardan cupo promo: al activar la cobranza pagan desde el día 90. Claves: `mensual_monto`, `promo_plazas=50`, `promo_dias=90`, `modo_crecimiento` | Hecho |
| 2 | Pasarela de suscripción | **30-12: pospuesta al final** (arranque gratis). Entonces: Wompi (guarda tarjeta/recurrencia) vs Mercado Pago | Fase 2 (pospuesta) |
| 3 | Razón social, NIT, correo legal | Constituir SAS antes de publicar los términos reales | Fase 1 (textos con placeholder) |
| 4 | Verificación de documentos | **RESUELTA 30-12: NO se suben imágenes de documentos** (huellas de la cédula = biométrico sensible, Decreto 1377/2013; el art. 53 solo pide los datos). El admin revisa tipo+número+coherencia con nombre y edad; etiqueta "Documento revisado el X" | Hecho |
| 5 | Destrucción de datos | **RESUELTA 30-12:** cierre inmediato de cuenta y perfil; los datos mínimos del registro SIC se conservan **2 años** (D.1377 art. 9: hay deber legal de permanecer → la supresión no procede antes; referencial: prescripción ejecutiva) y luego purga física (`POST /admin/purga-bajas`, misma que llamara el cron mensual) | Hecho |
| 6 | Precios del catálogo v0.4 | **RESUELTA 31-12: borrado.** Migración `retirar_catalogo_v04` elimina `servicios` y `precios` (y el `comision_pct` del seed); `zonas` y `configuracion` se conservan. Fuera también el CRUD legacy `/walkers` (creaba perfiles sin postulación ni consentimiento): el panel usa `GET /v1/admin/paseadores` | Hecho |

## 8. Aprobación

| Rol | Nombre | Fecha | Aprobado |
|---|---|---|---|
| Producto | | | ☐ |
| Backend | | | ☐ |
| Frontend | | | ☐ |
| Legal (abogado externo) | | | ☐ |
