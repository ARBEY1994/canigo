-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "walkers" (
    "id" SERIAL NOT NULL,
    "nombre" TEXT NOT NULL,
    "telefono" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "zona" TEXT NOT NULL,
    "experiencia_anios" INTEGER NOT NULL DEFAULT 0,
    "tiene_auto" BOOLEAN NOT NULL DEFAULT false,
    "activo" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "walkers_pkey" PRIMARY KEY ("id")
);

