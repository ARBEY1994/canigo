# Contrato técnico: llevar CaniGo al nivel de MyWak

- **Versión:** 0.4 (borrador, con decisiones pendientes en la sección 9)
- **Alcance confirmado:** lanzamiento en Colombia, solo con paseos y solo en web
- **Fecha:** 2026-12-24
- **Referencia:** https://mywak.com.co/

Este documento define qué deben entregar el backend y el frontend, y la API que los une. Es un acuerdo técnico, no un contrato legal. Si algo cambia en la API, se cambia primero aquí.

**Prioridades:** `MVP` = necesario para vender y prestar el primer paseo. `F2` = paridad con MyWak. `F3` = expansión.

---

## 1. Qué ofrece MyWak

MyWak conecta dueños de perros con paseadores y entrenadores independientes en Bogotá. Cobra al dueño, retiene una comisión y paga al proveedor. La web informa y vende; el servicio se opera desde una app iOS/Android.

| Área | Lo observado |
|---|---|
| Servicios | Paseos, entrenamiento, guardería en casa, veterinario (virtual y a domicilio) y tienda |
| Proveedores | Wakpal (básico, máx. 2 perros), Wakpro (certificado, máx. 6), Wakpro VIP (paseador y entrenador, 1 perro o varios del mismo dueño) |
| Venta | Paseo suelto o paquetes de 8, 12 y 20, según duración, número de perros y nivel del proveedor |
| Confianza | GPS en tiempo real, reporte con fotos, chat, calificaciones, pruebas y entrevista a proveedores, seguro SURA |
| Pagos | ePayco según la web, Paymentez y Baloto según los términos |
| Fidelización | Puntos por compra, canjeables en la tienda |
| Marketing | Aliados, testimonios, premios, blog, boletín, WhatsApp |
| Legal | Términos separados para dueños y proveedores, y guía para eliminar la cuenta |

**Límites de la revisión:** se leyeron 12 páginas públicas. No se revisaron la app, la pasarela de pago ni los formularios que cargan con JavaScript. Las funciones de la app provienen de lo que describen la web y los términos.

### Debilidades que CaniGo puede aprovechar

1. **Precios contradictorios:** paquetes de paseo y consultas veterinarias aparecen con valores distintos en una misma página. CaniGo tendrá una sola fuente de precios (la API).
2. **Reglas contradictorias:** la anticipación para reservar es de 6 horas en los términos y de 24 en la página de compra. CaniGo mostrará la regla aplicable antes de pagar.
3. **Web sin cuenta visible:** no se encontró registro ni inicio de sesión web. CaniGo permitirá reservar y gestionar desde el navegador.
4. **Tarifas en imágenes:** parte de los precios está en JPEG, lo que perjudica la accesibilidad y el SEO.

No se deben copiar textos, fotos, marca, nombres de niveles ni logos de aliados de MyWak.

---

## 2. Punto de partida de CaniGo

| Existe hoy | Falta o debe corregirse |
|---|---|
| NestJS 11 + PostgreSQL 17 con CRUD de `walkers` | Dueños, perros, reservas, pagos y todo lo demás |
| Next.js 16 + React 19 + Tailwind 4, una sola pantalla | Sitio público, área del dueño, del paseador y administración |
| Formulario con buena base de accesibilidad | Sistema de diseño, marca y textos con tildes |
| `GET /api/health` | Pruebas, CI/CD, observabilidad y despliegue |

**Corregir antes de publicar cualquier cosa:**

- La API no tiene autenticación: cualquiera con acceso puede leer teléfonos y correos, o borrar paseadores.
- CORS acepta cualquier origen ([main.ts](backend/src/main.ts#L8)).
- La tabla se crea al arrancar, sin migraciones ([db.ts](backend/src/db.ts#L5)).
- Un `id` no numérico llega a PostgreSQL como `NaN` y previsiblemente termina en error 500 ([walkers.controller.ts](backend/src/walkers/walkers.controller.ts#L22)).
- El borrado es físico. Con reservas asociadas debe ser una desactivación.
- La lista no tiene paginación.
- El puerto está fijo en el código y hay una credencial de desarrollo como valor por defecto.
- El proyecto no es un repositorio git.

---

## 3. Roles y arquitectura

| Rol | Puede |
|---|---|
| `visitante` | Ver servicios, precios, cobertura y perfiles públicos; postularse |
| `dueno` | Gestionar sus perros, reservar, pagar, seguir el paseo y calificar |
| `paseador` | Definir disponibilidad, aceptar y ejecutar servicios, ver sus ganancias |
| `soporte` | Consultar reservas, atender incidentes y reprogramar |
| `admin` | Todo lo anterior, más aprobar proveedores, precios, reembolsos y liquidaciones |

| Pieza | Propuesta |
|---|---|
| API | NestJS, monolito modular |
| Datos | PostgreSQL con Prisma y migraciones versionadas |
| Tareas en segundo plano | Redis + BullMQ: recordatorios, vencimientos, notificaciones |
| Tiempo real | WebSocket para ubicación, estado y chat |
| Archivos | Almacenamiento compatible con S3, con URLs firmadas |
| Web | Next.js: sitio público, área del dueño y administración |
| Área del paseador | La misma web en Next.js, instalable como PWA y pensada para el celular |

> **Límite del GPS en web:** el navegador solo registra la ubicación de forma fiable con la página abierta y la pantalla encendida. Si el paseador bloquea el celular o cambia de app, el recorrido puede tener huecos. Por eso la web mantiene la pantalla activa cuando el navegador lo permite, avisa al paseador y muestra al dueño la hora de la última ubicación. No se debe prometer seguimiento continuo. Una app nativa se evaluará después, con datos de paseos reales.

### 3.1 Monetización del MVP

**CaniGo gana una comisión fija por cada paseo pagado. No hay otra fuente de ingresos en el MVP.**

1. El dueño ve un precio final y paga en línea al reservar.
2. CaniGo retiene su comisión: 20 % propuesto, por validar.
3. El paseador recibe el resto por transferencia, una vez por semana.

| Ejemplo ilustrativo | Valor |
|---|---|
| Paga el dueño | $25.000 |
| Recibe el paseador (80 %) | $20.000 |
| Queda a CaniGo (20 %), antes de pasarela, impuestos y seguro | $5.000 |

**Reglas:**

- El precio depende solo de la duración y del número de perros. No hay niveles de paseador con tarifas distintas.
- El precio publicado es el que se cobra, sin cargos sorpresa al pagar.
- El paseador ve cuánto gana antes de aceptar. Registrarse es gratis para todos.
- La comisión es la misma para todos los paseadores y se cambia desde la configuración.
- La pasarela se paga de la parte de CaniGo. El cargo por cancelación tardía se reparte con el mismo porcentaje.

**Fuera del MVP:** suscripciones, paquetes, puntos, cupones, niveles con precio distinto y pagos automáticos a paseadores. Lo primero que se agregará, si los dueños repiten, es un paquete único de paseos.

---

## 4. Requerimientos de backend

### 4.1 Funcionales

| ID | Requerimiento | Prioridad |
|---|---|---|
| **B-01** | Registro, verificación de correo o teléfono, inicio y cierre de sesión, recuperación de contraseña | MVP |
| **B-02** | Permisos por rol y por propiedad: un dueño solo accede a sus perros y reservas | MVP |
| **B-03** | Perfil del dueño, direcciones con coordenadas y contacto de emergencia | MVP |
| **B-04** | Perros: raza, edad, peso, comportamiento, vacunas, alergias, veterinario, foto e indicador de manejo especial | MVP |
| **B-05** | Postulación de paseador con documentos y flujo: recibida, en revisión, entrevista, aprobada o rechazada | MVP |
| **B-06** | Capacidad máxima configurable por paseador y certificaciones con fecha de vencimiento | MVP |
| **B-07** | Zonas de cobertura y disponibilidad semanal, con excepciones por fecha | MVP |
| **B-08** | Catálogo y precios por duración y número de perros, y comisión única configurable, con fechas de vigencia | MVP |
| **B-09** | Cotización calculada en el servidor; el cliente nunca envía el precio | MVP |
| **B-10** | Reservas con control de capacidad en transacción, para evitar sobrecupos | MVP |
| **B-11** | Asignación: el dueño elige paseador o el sistema propone uno disponible | MVP |
| **B-12** | Pagos con pasarela, webhook verificado e idempotente, y comprobante | MVP |
| **B-13** | Cancelación, reprogramación y reembolso según una política configurable | MVP |
| **B-14** | Ejecución: inicio, fin, ruta GPS, fotos, novedades y reporte final | MVP |
| **B-15** | Notificaciones por correo y dentro de la web; push web y WhatsApp en F2 | MVP |
| **B-16** | Calificación única por reserva completada, con moderación | MVP |
| **B-17** | Incidentes con prioridad, responsable, evidencias e historial | MVP |
| **B-18** | Registro de aceptación de términos: versión, fecha y usuario | MVP |
| **B-19** | Eliminación de cuenta y exportación de datos, conservando solo lo que la ley exija | MVP |
| **B-20** | Auditoría de acciones administrativas y de dinero | MVP |
| **B-21** | Paquete único de paseos con saldo y vencimiento; más tamaños según la demanda | F2 |
| **B-22** | Chat por reserva, sin exponer teléfonos personales | F2 |
| **B-23** | Comisiones y liquidaciones a paseadores, con retención si hay reclamo abierto | F2 |
| **B-24** | Entrenamiento: evaluación inicial, planes y seguimiento por sesión | F2 |
| **B-25** | Guardería: noches, cupos, visita previa y verificación del hogar | F2 |
| **B-26** | Cupones, referidos y puntos | F2 |
| **B-27** | Blog, testimonios, aliados y boletín administrables | F2 |
| **B-28** | Veterinario: agenda, consulta virtual y a domicilio | F3 |
| **B-29** | Tienda: productos, variantes, inventario, pedidos y envíos | F3 |
| **B-30** | Convenios con empresas y beneficios corporativos | F3 |

**Liquidaciones en el MVP:** se registran la comisión y el valor debido por reserva; el pago al paseador se hace por transferencia manual semanal hasta tener B-23.

### 4.2 Modelo de datos

| Grupo | Tablas |
|---|---|
| Identidad | `users`, `sessions`, `consents`, `audit_logs` |
| Dueños | `owner_profiles`, `addresses`, `pets`, `pet_vaccines` |
| Paseadores | `walkers`, `walker_applications`, `walker_documents`, `walker_zones`, `availability_rules`, `availability_exceptions` |
| Catálogo | `services`, `prices`, `zones`, `cancellation_policies` |
| Operación | `quotes`, `bookings`, `booking_pets`, `booking_events`, `walk_sessions`, `walk_points`, `walk_media`, `incidents`, `reviews` |
| Dinero | `payments`, `payment_events`, `refunds`, `ledger_entries`; en F2 `packages`, `package_credits`, `payouts` |

La tabla `walkers` actual se conserva y se amplía con `user_id`, `capacidad_max`, `estado`, `bio` y `foto_url`. `zona` pasa a `walker_zones`.

### 4.3 Estados de la reserva

```text
pendiente_pago ──> confirmada ──> asignada ──> en_curso ──> completada
      │                │              │            │
      └─> expirada     └──────────────┴─> cancelada└─> con_incidente
```

- Solo el backend cambia estados, y cada cambio crea un registro en `booking_events`.
- `pendiente_pago` expira a los 15 minutos (valor configurable) y libera el cupo.
- Si el dueño eligió paseador, el pago aprobado lleva la reserva de `confirmada` a `asignada`.
- `con_incidente` se cierra como `completada` o `cancelada` por decisión de soporte.
- Una transición inválida responde `409`.
- Un pago aprobado después de expirar se reasigna si hay cupo; si no, se reembolsa.

### 4.4 No funcionales

| ID | Requerimiento |
|---|---|
| **BN-01** | Contraseñas con Argon2id. Sesión web en cookie `HttpOnly`, `Secure`, `SameSite`, con protección CSRF. |
| **BN-02** | CORS con lista permitida, límite de intentos, cabeceras de seguridad y validación de todas las entradas |
| **BN-03** | Nunca guardar ni recibir números de tarjeta: solo el token o la referencia de la pasarela |
| **BN-04** | Documentos de identidad privados, cifrados en reposo, con acceso registrado y URL temporal |
| **BN-05** | Ubicación visible solo para el dueño, el paseador y soporte, y solo durante el servicio. Retención definida |
| **BN-06** | Objetivo: 95 % de las lecturas por debajo de 300 ms y ubicación visible en menos de 10 s con buena conexión y la página del paseador activa |
| **BN-07** | Copias de seguridad diarias y restauración probada |
| **BN-08** | Registros estructurados sin datos personales, seguimiento de errores y alertas de pagos fallidos |
| **BN-09** | Pruebas unitarias de precios y políticas; pruebas de integración de reservas, permisos y webhooks |
| **BN-10** | OpenAPI generado en cada compilación y usado para crear los tipos del frontend |

---

## 5. Requerimientos de frontend

### 5.1 Sitio público

| ID | Pantalla | Contenido | Prioridad |
|---|---|---|---|
| **F-01** | Inicio | Propuesta de valor, cotizador, servicios, cómo funciona, seguridad, opiniones reales, preguntas y llamado a reservar | MVP |
| **F-02** | Paseos | Qué incluye, reglas y precios desde la API | MVP |
| **F-03** | Precios | Tabla por duración y número de perros, como texto y no como imagen | MVP |
| **F-04** | Cobertura | Zonas atendidas y consulta por dirección | MVP |
| **F-05** | Perfil del paseador | Foto, experiencia, certificaciones verificadas y calificaciones; sin teléfono ni correo | MVP |
| **F-06** | Trabaja con nosotros | Requisitos y postulación por pasos con carga de documentos | MVP |
| **F-07** | Ayuda y contacto | Preguntas frecuentes, WhatsApp y correo | MVP |
| **F-08** | Legales | Términos de dueños y de paseadores, privacidad, cancelaciones y eliminación de cuenta | MVP |
| **F-09** | Entrenamiento, guardería, blog y aliados | Páginas propias, activadas cuando exista el servicio | F2 |
| **F-10** | Veterinario y tienda | Agenda, catálogo, carrito y pedidos | F3 |

### 5.2 Área del dueño

| ID | Pantalla | Prioridad |
|---|---|---|
| **F-11** | Registro, inicio de sesión, verificación y recuperación | MVP |
| **F-12** | Alta guiada de perro y dirección | MVP |
| **F-13** | Reserva: servicio, perros, dirección, fecha, paseador, resumen y pago | MVP |
| **F-14** | Resultado del pago: aprobado, pendiente o rechazado, con opción de reintentar | MVP |
| **F-15** | Mis reservas: detalle, reprogramación y cancelación, mostrando el costo antes de confirmar | MVP |
| **F-16** | Paseo en vivo: mapa, estado, tiempo, fotos y botón de ayuda | MVP |
| **F-17** | Reporte final y calificación | MVP |
| **F-18** | Perfil, notificaciones, privacidad y eliminación de cuenta | MVP |
| **F-19** | Paquetes, chat, cupones y puntos | F2 |

### 5.3 Área del paseador (web móvil)

| ID | Pantalla | Prioridad |
|---|---|---|
| **F-20** | Agenda del día y solicitudes para aceptar o rechazar | MVP |
| **F-21** | Ficha del perro e instrucciones de recogida | MVP |
| **F-22** | Paseo: permiso de ubicación, inicio, GPS con pantalla activa, aviso si se interrumpe, fotos, novedades y cierre | MVP |
| **F-23** | Pérdida de señal con la página abierta: guarda puntos y fotos en el navegador, y los envía al reconectar | MVP |
| **F-24** | Disponibilidad, zonas y documentos | MVP |
| **F-25** | Ganancias y liquidaciones | F2 |

### 5.4 Administración

| ID | Pantalla | Prioridad |
|---|---|---|
| **F-26** | Paseadores: evoluciona la tabla y el formulario actuales, movidos a `/admin/paseadores` | MVP |
| **F-27** | Postulaciones: documentos, notas, aprobación y rechazo | MVP |
| **F-28** | Reservas: filtros, asignación manual y detalle | MVP |
| **F-29** | Incidentes y reembolsos | MVP |
| **F-30** | Precios, zonas y políticas | MVP |
| **F-31** | Indicadores: reservas, ingresos, cancelaciones, recompra y calificación | F2 |

### 5.5 No funcionales

| ID | Requerimiento |
|---|---|
| **FN-01** | Diseño propio: colores, tipografía, componentes y fotografía. Partir del ámbar actual o definir una marca nueva |
| **FN-02** | Diseño móvil primero, usable desde 360 px de ancho |
| **FN-03** | Accesibilidad WCAG 2.2 AA; conservar etiquetas, foco y áreas táctiles del formulario actual |
| **FN-04** | Core Web Vitals en rango bueno: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 |
| **FN-05** | SEO: renderizado en servidor, metadatos, Open Graph, sitemap y datos estructurados |
| **FN-06** | Todas las pantallas cubren carga, vacío, error, sin permiso y sin conexión |
| **FN-07** | Textos en español con ortografía correcta, pesos y zona horaria locales. Hoy hay «anios», «Telefono» y «Colonia»; en Colombia se usa «Barrio» o «Localidad» |
| **FN-08** | Analítica del embudo de reserva, con consentimiento cuando corresponda |
| **FN-09** | Pruebas de extremo a extremo: registro, reserva, pago, paseo y cancelación |
| **FN-10** | Consultar la documentación incluida en `node_modules/next/dist/docs/` antes de usar APIs de Next.js, como indica [AGENTS.md](frontend/AGENTS.md) |

---

## 6. Contrato de API

### 6.1 Convenciones

- Base: `/api/v1`. La ruta actual `/api/walkers` se retira cuando el panel use la nueva.
- JSON con campos en español y `snake_case`, igual que el código actual.
- Fechas en ISO 8601 y UTC; se muestran en `America/Bogota`.
- Dinero en pesos enteros: `{ "monto": 25000, "moneda": "COP" }`.
- Identificadores públicos UUID. Los `id` numéricos actuales quedan como internos.
- Listas: `?limite=20&cursor=...` → `{ "datos": [], "siguiente_cursor": null }`.
- `POST` de reservas, pagos y reembolsos exige la cabecera `Idempotency-Key`.

**Formato único de error:**

```json
{
  "codigo": "CUPO_NO_DISPONIBLE",
  "mensaje": "El paseador ya no tiene cupo en ese horario.",
  "campos": {},
  "id_solicitud": "req_01J..."
}
```

| HTTP | Uso |
|---|---|
| `400` | Datos inválidos, con detalle en `campos` |
| `401` / `403` | Sin sesión / sin permiso |
| `404` | No existe o no pertenece al usuario |
| `409` | Sin cupo, estado inválido o cotización vencida |
| `429` | Demasiados intentos |

### 6.2 Endpoints del MVP

| Método y ruta | Acceso | Función |
|---|---|---|
| `POST /auth/registro` | Público | Crear cuenta y registrar consentimientos |
| `POST /auth/login`, `/auth/refresh`, `/auth/logout` | Público / sesión | Gestionar la sesión |
| `POST /auth/verificar`, `/auth/recuperar`, `/auth/restablecer` | Público | Verificar cuenta y recuperar acceso |
| `GET, PATCH, DELETE /me` | Sesión | Ver, editar o eliminar la cuenta |
| `POST /me/exportacion` | Sesión | Solicitar una copia de los datos personales |
| `GET, POST /me/perros` · `GET, PATCH, DELETE /me/perros/:id` | Dueño | Gestionar perros |
| `GET, POST /me/direcciones` · `PATCH, DELETE /me/direcciones/:id` | Dueño | Gestionar direcciones |
| `GET /servicios`, `/precios`, `/zonas` | Público | Catálogo vigente |
| `GET /paseadores` · `GET /paseadores/:id` | Público | Perfiles sin datos de contacto |
| `GET /disponibilidad` | Público | Horarios por servicio, zona y fecha |
| `POST /postulaciones` | Público | Postularse como paseador |
| `POST /archivos/firma` | Sesión o postulación | Obtener una URL temporal de carga |
| `POST /cotizaciones` | Público | Calcular precio y política aplicable |
| `POST /reservas` · `GET /reservas` · `GET /reservas/:id` | Dueño | Crear y consultar reservas |
| `POST /reservas/:id/cancelar`, `/reprogramar` | Dueño, soporte | Aplicar la política vigente |
| `POST /reservas/:id/pagos` | Dueño | Iniciar el pago |
| `POST /webhooks/pagos` | Pasarela, con firma | Confirmar el resultado del pago |
| `GET /paseador/agenda` · `PUT /paseador/disponibilidad` | Paseador | Agenda y horarios |
| `POST /paseador/reservas/:id/aceptar`, `/rechazar` | Paseador | Responder a una solicitud |
| `POST /paseador/reservas/:id/iniciar`, `/finalizar` | Paseador | Ejecutar el servicio |
| `POST /paseador/reservas/:id/puntos` | Paseador | Enviar un lote de puntos GPS |
| `POST /paseador/reservas/:id/fotos` | Paseador | Asociar fotos al reporte |
| `GET /reservas/:id/recorrido` | Participantes, soporte | Ruta y reporte |
| `POST /reservas/:id/incidentes` | Participantes | Reportar una novedad |
| `POST /reservas/:id/calificacion` | Dueño | Calificar una vez |
| `/admin/paseadores`, `/postulaciones`, `/reservas`, `/incidentes`, `/precios`, `/zonas`, `/reembolsos` | Admin; soporte limitado | Operación interna |

### 6.3 Ejemplo: de la cotización a la reserva

`POST /api/v1/cotizaciones` (valores ilustrativos)

```json
{
  "servicio": "paseo",
  "duracion_min": 60,
  "cantidad_perros": 1,
  "zona_id": "7b0c...",
  "inicio": "2027-01-15T14:00:00Z"
}
```

Respuesta `201`:

```json
{
  "id": "c1f2...",
  "total": { "monto": 25000, "moneda": "COP" },
  "expira_en": "2027-01-10T15:15:00Z",
  "politica_cancelacion": {
    "gratis_hasta": "2027-01-15T12:00:00Z",
    "cargo_tardio_pct": 50
  }
}
```

`POST /api/v1/reservas`

```json
{
  "cotizacion_id": "c1f2...",
  "perro_ids": ["a81d..."],
  "direccion_id": "f53e...",
  "paseador_id": null,
  "notas": "Se asusta con las motos"
}
```

Respuesta `201`: la reserva en `pendiente_pago`. Con `paseador_id: null`, el sistema propone uno. El backend comprueba que los perros y la dirección pertenezcan al usuario y coincidan con la cotización.

### 6.4 Eventos en tiempo real

Canal `reserva:{id}`, con autorización al suscribirse.

| Evento | Datos |
|---|---|
| `reserva.estado` | `estado`, `ocurrido_en` |
| `paseo.ubicacion` | `lat`, `lng`, `precision_m`, `capturado_en` |
| `paseo.foto` | `url`, `capturado_en` |
| `incidente.creado` | `id`, `prioridad` |

Al reconectar, el cliente consulta `GET /reservas/:id/recorrido` para recuperar lo perdido. Cada punto GPS lleva un identificador generado en el navegador para descartar duplicados. Si no llegan puntos recientes, la interfaz muestra «Última ubicación hace X min» y no una posición en vivo.

---

## 7. Integraciones, legal y operación

| Necesidad | Opciones | Nota |
|---|---|---|
| Pagos | Wompi, ePayco, Mercado Pago | Comparar comisiones, PSE, reembolsos y dispersión |
| Mapas | Google Maps, Mapbox | Estimar costo por uso antes de elegir |
| Correo | Proveedor transaccional | Necesario en el MVP; push web en F2 |
| Seguro | Aseguradora local | No anunciar cobertura sin póliza firmada |

**Validar con un abogado en Colombia antes de vender:**

- Tratamiento de datos (Ley 1581 de 2012), con autorización específica para ubicación, documentos y fotos.
- Derecho de retracto, reversión de pagos y cláusulas de cancelación (Ley 1480 de 2011).
- Relación con los paseadores, responsabilidad de la plataforma y seguro.
- Facturación electrónica e IVA: quién factura el servicio y quién la comisión.
- Normas sobre perros de manejo especial.

**La plataforma no reemplaza la operación.** Para igualar a MyWak también se necesitan paseadores verificados, un protocolo de emergencias, soporte en el horario de servicio y clínicas aliadas.

---

## 8. Entregas y criterios de aceptación

| Fase | Contenido | Se acepta cuando |
|---|---|---|
| **0. Base** | Git, CI, migraciones, configuración, autenticación, roles y correcciones de la sección 2 | Ningún dato personal es accesible sin permiso y las pruebas corren en CI |
| **1. Oferta** | Sitio público, catálogo, precios, zonas, postulaciones y panel | Un paseador se postula, es aprobado y aparece publicado |
| **2. Reserva y pago** | Perros, direcciones, disponibilidad, cotización, reserva, pago y cancelación | Un dueño reserva y paga sin ayuda; dos compras simultáneas no exceden el cupo |
| **3. Paseo** | Área web del paseador, GPS, fotos, incidentes, reporte y calificación | Un paseo real de 60 min se registra en Chrome para Android y Safari para iPhone con la pantalla encendida, se recupera tras perder señal y señala los huecos si se bloquea el celular |
| **4. Paridad (F2)** | Paquetes, chat, liquidaciones, entrenamiento, guardería y contenido | Los paquetes descuentan saldo correctamente y las liquidaciones cuadran con los pagos |
| **5. Expansión (F3)** | Veterinario, tienda y empresas | Se define según la demanda observada |

El **MVP son las fases 0 a 3**. Se lanza en Colombia solo con paseos; se recomienda empezar en pocas zonas.

**Casos obligatorios antes de lanzar:**

- [ ] Un dueño no puede ver reservas, perros ni ubicaciones de otro.
- [ ] El mismo webhook recibido dos veces genera un solo pago.
- [ ] Un precio alterado en el navegador no cambia el cobro.
- [ ] Cancelar antes y después del límite aplica el cargo correcto.
- [ ] La ubicación deja de compartirse al finalizar el paseo.
- [ ] Un paseador suspendido o con documentos vencidos no recibe reservas.
- [ ] Eliminar la cuenta funciona y conserva solo lo legalmente exigible.
- [ ] Una copia de seguridad se restaura correctamente.

**Una funcionalidad está terminada** cuando cumple este contrato, tiene pruebas, controla permisos y errores, actualiza OpenAPI y fue verificada en un entorno de prueba.

---

## 9. Decisiones

**Confirmadas el 2026-12-24:**

- País de lanzamiento: Colombia.
- Servicio inicial: solo paseos. Los demás servicios quedan en F2 y F3.
- Plataforma: solo web para dueños, paseadores y administración. Sin apps nativas por ahora.
- Monetización: simple y ágil para el MVP. El modelo propuesto está en la sección 3.1.

**Pendientes:**

| # | Decisión | Propuesta | Bloquea |
|---|---|---|---|
| 1 | Ciudad y zonas de lanzamiento | Bogotá, en pocas localidades | Fase 1 |
| 2 | Precios y porcentaje de comisión | Comisión única del 20 %; validar con costos propios y paseadores | Fases 1 y 2 |
| 3 | Pasarela de pago | Elegir tras comparar tarifas y dispersión | Fase 2 |
| 4 | Política de cancelación | Gratis hasta 2 h antes; cargo tardío por definir | Fase 2 |
| 5 | Asignación | Elección del dueño, con propuesta automática | Fase 2 |
| 6 | Seguro y emergencias | Póliza y protocolo antes del primer paseo pagado | Lanzamiento |
| 7 | Marca | Identidad propia antes de construir el sitio público | Fase 1 |

## 10. Aprobación

| Rol | Nombre | Fecha | Aprobado |
|---|---|---|---|
| Producto | | | ☐ |
| Backend | | | ☐ |
| Frontend | | | ☐ |
