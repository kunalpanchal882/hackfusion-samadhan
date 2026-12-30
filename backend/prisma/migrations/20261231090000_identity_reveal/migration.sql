-- Votes on showing a hidden name to senior officers
CREATE TYPE "RevealStatus" AS ENUM ('OPEN', 'APPROVED', 'REJECTED');

CREATE TABLE "RevealRequest" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "RevealStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMPTZ(3) NOT NULL,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "decidedAt" TIMESTAMPTZ(3),
    CONSTRAINT "RevealRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RevealRequest_status_endsAt_idx" ON "RevealRequest"("status", "endsAt");
CREATE INDEX "RevealRequest_grievanceId_createdAt_idx" ON "RevealRequest"("grievanceId", "createdAt");
-- A rejected case can be asked again, but never while a vote is open or already approved.
CREATE UNIQUE INDEX "RevealRequest_current_key" ON "RevealRequest"("grievanceId") WHERE "status" <> 'REJECTED';

CREATE TABLE "RevealVote" (
    "id" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "approve" BOOLEAN NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "RevealVote_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "RevealVote_requestId_voterId_key" ON "RevealVote"("requestId", "voterId");

ALTER TABLE "RevealRequest" ADD CONSTRAINT "RevealRequest_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RevealRequest" ADD CONSTRAINT "RevealRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RevealVote" ADD CONSTRAINT "RevealVote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RevealRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RevealVote" ADD CONSTRAINT "RevealVote_voterId_fkey" FOREIGN KEY ("voterId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
