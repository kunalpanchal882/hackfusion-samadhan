-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "dispatchedAt" TIMESTAMPTZ(3);


-- Older notifications were never meant to leave the app.
UPDATE "Notification" SET "dispatchedAt" = CURRENT_TIMESTAMP;

-- Not expressible in schema.prisma. Keeps the search for new notifications small.
CREATE INDEX "Notification_undispatched_idx" ON "Notification"("createdAt") WHERE "dispatchedAt" IS NULL;
