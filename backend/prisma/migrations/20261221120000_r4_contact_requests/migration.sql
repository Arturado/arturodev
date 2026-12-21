-- R4 fields are nullable so historical contact messages retain their contract.
ALTER TABLE "Contact"
    ADD COLUMN "kind" TEXT,
    ADD COLUMN "schemaVersion" INTEGER,
    ADD COLUMN "categoryId" TEXT,
    ADD COLUMN "locale" TEXT,
    ADD COLUMN "clientRequestId" TEXT,
    ADD COLUMN "contentHash" TEXT,
    ADD COLUMN "requestData" JSONB,
    ADD COLUMN "consentVersion" TEXT,
    ADD COLUMN "consentAcceptedAt" TIMESTAMP(3),
    ADD COLUMN "notificationStatus" TEXT,
    ADD COLUMN "notificationAttempts" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "notificationNextAt" TIMESTAMP(3),
    ADD COLUMN "notificationLeaseId" TEXT,
    ADD COLUMN "notificationLeaseUntil" TIMESTAMP(3),
    ADD COLUMN "notificationProviderId" TEXT,
    ADD COLUMN "notificationLastCode" TEXT,
    ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "Contact_clientRequestId_key" ON "Contact"("clientRequestId");
CREATE INDEX "Contact_notificationStatus_notificationNextAt_idx" ON "Contact"("notificationStatus", "notificationNextAt");

ALTER TABLE "Contact"
    ADD CONSTRAINT "Contact_r4_kind_check" CHECK ("kind" IS NULL OR "kind" IN ('project', 'call')),
    ADD CONSTRAINT "Contact_r4_notification_status_check" CHECK ("notificationStatus" IS NULL OR "notificationStatus" IN ('pending', 'leased', 'retry', 'sent', 'failed', 'cancelled')),
    ADD CONSTRAINT "Contact_r4_attempts_check" CHECK ("notificationAttempts" BETWEEN 0 AND 5);
