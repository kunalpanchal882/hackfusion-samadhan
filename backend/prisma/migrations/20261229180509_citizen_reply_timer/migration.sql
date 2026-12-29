-- AlterTable
ALTER TABLE "Grievance" ADD COLUMN     "replyReminders" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "replyRequestedAt" TIMESTAMPTZ(3);

-- CreateIndex
CREATE INDEX "Grievance_replyRequestedAt_idx" ON "Grievance"("replyRequestedAt");

