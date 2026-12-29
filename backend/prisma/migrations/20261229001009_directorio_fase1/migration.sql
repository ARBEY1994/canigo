-- AlterTable
ALTER TABLE "walkers" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "ciudad" TEXT,
ADD COLUMN     "direccion_notificaciones" TEXT,
ADD COLUMN     "documento_numero" TEXT,
ADD COLUMN     "documento_revisado_en" TIMESTAMP(3),
ADD COLUMN     "documento_tipo" TEXT,
ADD COLUMN     "estado" TEXT NOT NULL DEFAULT 'pendiente',
ADD COLUMN     "foto_url" TEXT,
ADD COLUMN     "max_perros" INTEGER NOT NULL DEFAULT 8,
ADD COLUMN     "motivo_suspension" TEXT,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "tarifa_libre" TEXT,
ADD COLUMN     "user_id" TEXT;

-- CreateTable
CREATE TABLE "postulaciones" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ciudad" TEXT NOT NULL,
    "zona" TEXT NOT NULL,
    "experiencia_anios" INTEGER NOT NULL DEFAULT 0,
    "tiene_auto" BOOLEAN NOT NULL DEFAULT false,
    "bio" TEXT,
    "documento_tipo" TEXT NOT NULL,
    "documento_numero" TEXT NOT NULL,
    "direccion_notificaciones" TEXT NOT NULL,
    "max_perros" INTEGER NOT NULL DEFAULT 8,
    "tiene_primeros_auxilios" BOOLEAN NOT NULL DEFAULT false,
    "declara_sin_sanciones" BOOLEAN NOT NULL DEFAULT false,
    "estado" TEXT NOT NULL DEFAULT 'recibida',
    "notas_admin" TEXT,
    "motivo_rechazo" TEXT,
    "terminos_version" TEXT NOT NULL,
    "terminos_aceptado_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "walker_id" INTEGER,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizada_en" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "postulaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reportes" (
    "id" TEXT NOT NULL,
    "walker_id" INTEGER NOT NULL,
    "nombre_reportante" TEXT,
    "correo_reportante" TEXT,
    "mensaje" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'abierto',
    "resultado" TEXT,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reportes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_user_id" TEXT,
    "accion" TEXT NOT NULL,
    "objetivo" TEXT NOT NULL,
    "detalle" JSONB,
    "creada_en" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "postulaciones_estado_idx" ON "postulaciones"("estado");

-- CreateIndex
CREATE INDEX "postulaciones_user_id_idx" ON "postulaciones"("user_id");

-- CreateIndex
CREATE INDEX "reportes_walker_id_idx" ON "reportes"("walker_id");

-- CreateIndex
CREATE INDEX "reportes_estado_idx" ON "reportes"("estado");

-- CreateIndex
CREATE INDEX "audit_logs_objetivo_idx" ON "audit_logs"("objetivo");

-- CreateIndex
CREATE UNIQUE INDEX "walkers_user_id_key" ON "walkers"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "walkers_slug_key" ON "walkers"("slug");

