-- CreateTable
CREATE TABLE "inbound_source" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "inbound_source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inbound_event" (
    "id" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'POST',
    "headers" JSONB NOT NULL,
    "query" JSONB,
    "rawBody" TEXT NOT NULL,
    "contentType" TEXT,
    "sourceIp" TEXT,
    "forwardedCount" INTEGER NOT NULL DEFAULT 0,
    "lastStatusCode" INTEGER,
    "lastForwardedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inbound_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "inbound_source_token_key" ON "inbound_source"("token");

-- CreateIndex
CREATE INDEX "inbound_source_projectId_idx" ON "inbound_source"("projectId");

-- CreateIndex
CREATE INDEX "inbound_event_sourceId_createdAt_idx" ON "inbound_event"("sourceId", "createdAt" DESC);

-- AddForeignKey
ALTER TABLE "inbound_source" ADD CONSTRAINT "inbound_source_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inbound_event" ADD CONSTRAINT "inbound_event_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "inbound_source"("id") ON DELETE CASCADE ON UPDATE CASCADE;
