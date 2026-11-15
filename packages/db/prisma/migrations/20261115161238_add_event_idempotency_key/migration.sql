/*
  Warnings:

  - A unique constraint covering the columns `[projectId,idempotencyKey]` on the table `event` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "event" ADD COLUMN     "idempotencyKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "event_projectId_idempotencyKey_key" ON "event"("projectId", "idempotencyKey");
