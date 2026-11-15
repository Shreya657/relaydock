-- AlterTable
ALTER TABLE "endpoint" ADD COLUMN     "autoDisabledAt" TIMESTAMP(3),
ADD COLUMN     "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "disabledReason" TEXT,
ADD COLUMN     "lastFailedAt" TIMESTAMP(3);
