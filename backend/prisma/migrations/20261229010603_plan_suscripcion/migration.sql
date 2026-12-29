-- AlterTable
ALTER TABLE "walkers" ADD COLUMN     "cupo_usado" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "plan_desde" TIMESTAMP(3),
ADD COLUMN     "plan_hasta" TIMESTAMP(3),
ADD COLUMN     "plan_tipo" TEXT NOT NULL DEFAULT 'demo';

