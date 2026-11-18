-- CreateTable
CREATE TABLE "InboundAttempt" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "targetUrl" TEXT,
    "statusCode" INTEGER,
    "durationMs" INTEGER,
    "errorMessage" TEXT,
    "isReplay" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InboundAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InboundAttempt_eventId_createdAt_idx" ON "InboundAttempt"("eventId", "createdAt");

-- AddForeignKey
ALTER TABLE "InboundAttempt" ADD CONSTRAINT "InboundAttempt_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "inbound_event"("id") ON DELETE CASCADE ON UPDATE CASCADE;
