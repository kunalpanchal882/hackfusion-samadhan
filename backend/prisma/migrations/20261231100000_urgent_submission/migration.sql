-- A very urgent complaint is registered before the phone is checked.
ALTER TABLE "GrievanceIdentity" ADD COLUMN "contactPhone" TEXT,
ADD COLUMN "contactName" TEXT;

CREATE INDEX "GrievanceIdentity_contactPhone_idx" ON "GrievanceIdentity"("contactPhone");

ALTER TABLE "ConfirmationRequest" ALTER COLUMN "recipientId" DROP NOT NULL;
