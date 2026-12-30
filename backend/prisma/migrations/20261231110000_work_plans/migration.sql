-- Each task has its own priority, and the departments agree on the order of work.
ALTER TYPE "HistoryEvent" ADD VALUE 'ORDER_SETTLED';
CREATE TYPE "PlanStatus" AS ENUM ('OPEN', 'AGREED', 'DISPUTED', 'DECIDED');

ALTER TABLE "DepartmentTask" ADD COLUMN "priority" "Priority" NOT NULL DEFAULT 'MEDIUM';
-- The main task keeps the priority of its case. The others get the usual one of their category.
UPDATE "DepartmentTask" t
SET "priority" = CASE WHEN t."primary" THEN COALESCE(g."priority", c."default_priority") ELSE c."default_priority" END
FROM "Grievance" g, grievance_category_master c
WHERE g."id" = t."grievanceId" AND c."category_id" = t."categoryId";

CREATE TABLE "WorkPlan" (
    "grievanceId" TEXT NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'OPEN',
    "round" INTEGER NOT NULL DEFAULT 1,
    "endsAt" TIMESTAMPTZ(3) NOT NULL,
    "settledAt" TIMESTAMPTZ(3),
    "decidedById" TEXT,
    "decisionReason" TEXT,
    CONSTRAINT "WorkPlan_pkey" PRIMARY KEY ("grievanceId")
);
CREATE INDEX "WorkPlan_status_endsAt_idx" ON "WorkPlan"("status", "endsAt");

-- Cases that were split before keep their order. Nobody is asked about it now.
INSERT INTO "WorkPlan" ("grievanceId", "status", "endsAt", "settledAt")
SELECT "grievanceId", 'AGREED', now(), now()
FROM "DepartmentTask"
WHERE "status" <> 'CANCELLED'
GROUP BY "grievanceId"
HAVING COUNT(DISTINCT "departmentId") > 1;

CREATE TABLE "PlanAnswer" (
    "grievanceId" TEXT NOT NULL,
    "round" INTEGER NOT NULL,
    "departmentId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "agree" BOOLEAN NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "PlanAnswer_pkey" PRIMARY KEY ("grievanceId", "round", "departmentId")
);

CREATE TABLE "CaseMessage" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "clientMessageId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "CaseMessage_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CaseMessage_authorId_clientMessageId_key" ON "CaseMessage"("authorId", "clientMessageId");
CREATE INDEX "CaseMessage_grievanceId_createdAt_idx" ON "CaseMessage"("grievanceId", "createdAt");

ALTER TABLE "WorkPlan" ADD CONSTRAINT "WorkPlan_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "WorkPlan" ADD CONSTRAINT "WorkPlan_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PlanAnswer" ADD CONSTRAINT "PlanAnswer_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "WorkPlan"("grievanceId") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PlanAnswer" ADD CONSTRAINT "PlanAnswer_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PlanAnswer" ADD CONSTRAINT "PlanAnswer_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CaseMessage" ADD CONSTRAINT "CaseMessage_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CaseMessage" ADD CONSTRAINT "CaseMessage_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
