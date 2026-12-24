# CaniGo 🐕

Plataforma de paseadores de perros para Colombia. MVP en desarrollo: dueños
reservan paseos, paseadores los ejecutan con GPS y reporte, la plataforma
cobra y liquida.

**Stack:** NestJS 11 · PostgreSQL 17 · Prisma 7 · Next.js 16 · React 19 ·
Tailwind 4 · Docker · GitHub Actions

## Estado

- ✅ Fase 0 (base): auth con Argon2id + roles, borrado lógico, paginación,
  CORS, migraciones Prisma, suite de tests e2e, CI
- ⏳ Fase 1 (oferta): sitio público, catálogo, precios, postulaciones
- 📋 Fases 2–3: reservas + pago, paseo con GPS (ver `CONTRATO.md`)

## Correr en local

```bash
# 1. Base de datos (requiere Docker Desktop)
docker run -d --name canigo-db -e POSTGRES_PASSWORD=<tu_clave> \
  -e POSTGRES_DB=canigo -p 5432:5432 postgres:17

# 2. Backend
cp backend/.env.example backend/.env   # y ajusta DATABASE_URL
cd backend && npm i && npm run start:dev

# 3. Frontend (otra terminal)
cd frontend && npm i && npm run dev
```

App: http://localhost:3000 · API: http://localhost:8000/api

## Tests

```bash
cd backend && npm test        # suite e2e (usa BD canigo_test, aislada)
npx prisma migrate deploy     # aplica migraciones a cualquier ambiente
```

## Estructura

```
backend/    NestJS: src/auth (sesiones), src/walkers (CRUD), prisma/ (esquema)
frontend/   Next.js: app/admin (panel protegido), src/lib/api.ts (cliente axios)
CONTRATO.md Contrato técnico de producto/API (la "historia única")
```
