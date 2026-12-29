-- CreateEnum
CREATE TYPE "PolicyStatus" AS ENUM ('ACTIVE', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "PolicyImportStatus" AS ENUM ('ACTIVATED', 'UNCHANGED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EvidenceMode" AS ENUM ('BEFORE_AFTER', 'OFFICER_NOTE');

-- CreateEnum
CREATE TYPE "PolicyFieldType" AS ENUM ('TEXT', 'INTEGER', 'BOOLEAN', 'ENUM');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EscalationLevel" AS ENUM ('OFFICER', 'SUPERVISOR', 'SENIOR_OFFICER');

-- CreateEnum
CREATE TYPE "EscalationTrigger" AS ENUM ('CITIZEN_DISPUTE', 'DEADLINE_MISSED');

-- CreateEnum
CREATE TYPE "EvidenceVerdict" AS ENUM ('PLAUSIBLE', 'NEEDS_MORE_EVIDENCE', 'SUSPICIOUS');

-- CreateEnum
CREATE TYPE "ReviewDecision" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "HotspotStatus" AS ENUM ('PROPOSED', 'INSPECTION_APPROVED', 'DISMISSED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AgentKind" ADD VALUE 'TASK_PLANNING';
ALTER TYPE "AgentKind" ADD VALUE 'EVIDENCE_VERIFICATION';
ALTER TYPE "AgentKind" ADD VALUE 'HOTSPOT_DETECTION';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AlertKind" ADD VALUE 'HANDOFF_LOOP';
ALTER TYPE "AlertKind" ADD VALUE 'HUMAN_INTERVENTION';

-- AlterEnum
ALTER TYPE "TransferStatus" ADD VALUE 'STOPPED_LOOP';

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'SENIOR_OFFICER';

-- AlterTable
ALTER TABLE "Attachment" ADD COLUMN     "capturedAt" TIMESTAMPTZ(3),
ADD COLUMN     "latitude" DOUBLE PRECISION,
ADD COLUMN     "longitude" DOUBLE PRECISION,
ADD COLUMN     "perceptualHash" TEXT,
ADD COLUMN     "sha256" TEXT,
ADD COLUMN     "taskId" TEXT,
ADD COLUMN     "uploadedById" TEXT;

-- AlterTable
ALTER TABLE "Grievance" ADD COLUMN     "answers" JSONB NOT NULL DEFAULT '{}',
ADD COLUMN     "attentionFlaggedAt" TIMESTAMPTZ(3),
ADD COLUMN     "attentionReason" TEXT,
ADD COLUMN     "clientSubmissionId" TEXT,
ADD COLUMN     "escalationDueAt" TIMESTAMPTZ(3),
ADD COLUMN     "escalationLevel" "EscalationLevel" NOT NULL DEFAULT 'OFFICER',
ADD COLUMN     "escalationOwnerId" TEXT,
ADD COLUMN     "evidenceMode" "EvidenceMode",
ADD COLUMN     "policyVersionId" TEXT,
ADD COLUMN     "reviewRequired" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "GrievanceHistory" ADD COLUMN     "escalationLevel" "EscalationLevel",
ADD COLUMN     "policyVersionId" TEXT,
ADD COLUMN     "reason" TEXT;

-- AlterTable
ALTER TABLE "Incident" ADD COLUMN     "categoryId" TEXT;

-- AlterTable
ALTER TABLE "TransferRequest" ADD COLUMN     "progressVersion" INTEGER NOT NULL,
ADD COLUMN     "taskId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "WorkOrder" ADD COLUMN     "taskId" TEXT;

-- CreateTable
CREATE TABLE "PolicyVersion" (
    "id" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "status" "PolicyStatus" NOT NULL,
    "contentHash" TEXT NOT NULL,
    "activatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PolicyVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyImport" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "status" "PolicyImportStatus" NOT NULL,
    "errors" JSONB NOT NULL DEFAULT '[]',
    "summary" JSONB NOT NULL DEFAULT '{}',
    "importedById" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyImport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyCategory" (
    "versionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "defaultAssignee" TEXT NOT NULL,
    "slaDays" INTEGER NOT NULL,
    "sensitive" BOOLEAN NOT NULL,
    "identityHiding" BOOLEAN NOT NULL,
    "autoResolutionAllowed" BOOLEAN NOT NULL,
    "defaultPriority" "Priority" NOT NULL,
    "requiredFields" TEXT[],
    "evidenceMode" "EvidenceMode",
    "supervisorHours" INTEGER NOT NULL,
    "seniorOfficerHours" INTEGER NOT NULL,
    "note" TEXT,

    CONSTRAINT "PolicyCategory_pkey" PRIMARY KEY ("versionId","categoryId")
);

-- CreateTable
CREATE TABLE "PolicyLocalRule" (
    "versionId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "taluka" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "slaDays" INTEGER NOT NULL,
    "requireReview" BOOLEAN NOT NULL,

    CONSTRAINT "PolicyLocalRule_pkey" PRIMARY KEY ("versionId","categoryId","taluka")
);

-- CreateTable
CREATE TABLE "PolicyField" (
    "versionId" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "prompt" TEXT NOT NULL,
    "type" "PolicyFieldType" NOT NULL,
    "min" INTEGER,
    "max" INTEGER,
    "options" TEXT[],

    CONSTRAINT "PolicyField_pkey" PRIMARY KEY ("versionId","fieldId")
);

-- CreateTable
CREATE TABLE "DepartmentTask" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "primary" BOOLEAN NOT NULL DEFAULT false,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "status" "TaskStatus" NOT NULL DEFAULT 'PENDING',
    "assigneeId" TEXT,
    "slaDays" INTEGER NOT NULL,
    "dueAt" TIMESTAMPTZ(3) NOT NULL,
    "progressVersion" INTEGER NOT NULL DEFAULT 0,
    "heldAt" TIMESTAMPTZ(3),
    "holderId" TEXT,
    "completionNote" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DepartmentTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskDependency" (
    "grievanceId" TEXT NOT NULL,
    "taskId" TEXT NOT NULL,
    "dependsOnId" TEXT NOT NULL,

    CONSTRAINT "TaskDependency_pkey" PRIMARY KEY ("taskId","dependsOnId")
);

-- CreateTable
CREATE TABLE "Escalation" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "triggerKey" TEXT NOT NULL,
    "trigger" "EscalationTrigger" NOT NULL,
    "fromLevel" "EscalationLevel" NOT NULL,
    "toLevel" "EscalationLevel" NOT NULL,
    "fromOwnerId" TEXT,
    "toOwnerId" TEXT,
    "previousDueAt" TIMESTAMPTZ(3),
    "nextDueAt" TIMESTAMPTZ(3),
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Escalation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvidenceReview" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "taskId" TEXT,
    "resolutionId" TEXT,
    "beforeId" TEXT,
    "afterId" TEXT,
    "stepId" TEXT,
    "verdict" "EvidenceVerdict" NOT NULL,
    "matched" TEXT[],
    "suspicious" TEXT[],
    "uncertain" TEXT[],
    "decision" "ReviewDecision" NOT NULL DEFAULT 'PENDING',
    "reviewerId" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvidenceReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Hotspot" (
    "id" TEXT NOT NULL,
    "taluka" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "categoryId" TEXT,
    "possibleCause" TEXT NOT NULL,
    "uncertainty" TEXT NOT NULL,
    "proposedInspection" TEXT NOT NULL,
    "status" "HotspotStatus" NOT NULL DEFAULT 'PROPOSED',
    "stepId" TEXT,
    "reviewerId" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Hotspot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HotspotCase" (
    "id" TEXT NOT NULL,
    "hotspotId" TEXT NOT NULL,
    "incidentId" TEXT,
    "grievanceId" TEXT,
    "historicalId" TEXT,
    "occurredOn" DATE NOT NULL,

    CONSTRAINT "HotspotCase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemoClock" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "offsetSeconds" INTEGER NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DemoClock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PolicyVersion_sequence_key" ON "PolicyVersion"("sequence");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyVersion_contentHash_key" ON "PolicyVersion"("contentHash");

-- CreateIndex
CREATE INDEX "PolicyImport_createdAt_idx" ON "PolicyImport"("createdAt");

-- CreateIndex
CREATE INDEX "PolicyCategory_categoryId_idx" ON "PolicyCategory"("categoryId");

-- CreateIndex
CREATE INDEX "PolicyCategory_departmentId_idx" ON "PolicyCategory"("departmentId");

-- CreateIndex
CREATE INDEX "PolicyLocalRule_departmentId_idx" ON "PolicyLocalRule"("departmentId");

-- CreateIndex
CREATE INDEX "DepartmentTask_departmentId_status_dueAt_idx" ON "DepartmentTask"("departmentId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "DepartmentTask_assigneeId_status_idx" ON "DepartmentTask"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "DepartmentTask_holderId_idx" ON "DepartmentTask"("holderId");

-- CreateIndex
CREATE UNIQUE INDEX "DepartmentTask_grievanceId_id_key" ON "DepartmentTask"("grievanceId", "id");

-- CreateIndex
CREATE INDEX "TaskDependency_dependsOnId_idx" ON "TaskDependency"("dependsOnId");

-- CreateIndex
CREATE UNIQUE INDEX "Escalation_triggerKey_key" ON "Escalation"("triggerKey");

-- CreateIndex
CREATE INDEX "Escalation_grievanceId_createdAt_idx" ON "Escalation"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "EvidenceReview_grievanceId_createdAt_idx" ON "EvidenceReview"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "EvidenceReview_decision_createdAt_idx" ON "EvidenceReview"("decision", "createdAt");

-- CreateIndex
CREATE INDEX "Hotspot_status_createdAt_idx" ON "Hotspot"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Hotspot_taluka_locality_idx" ON "Hotspot"("taluka", "locality");

-- CreateIndex
CREATE INDEX "HotspotCase_hotspotId_idx" ON "HotspotCase"("hotspotId");

-- CreateIndex
CREATE INDEX "Attachment_sha256_idx" ON "Attachment"("sha256");

-- CreateIndex
CREATE UNIQUE INDEX "Grievance_clientSubmissionId_key" ON "Grievance"("clientSubmissionId");

-- CreateIndex
CREATE INDEX "Grievance_escalationLevel_escalationDueAt_idx" ON "Grievance"("escalationLevel", "escalationDueAt");

-- CreateIndex
CREATE INDEX "Grievance_escalationOwnerId_idx" ON "Grievance"("escalationOwnerId");

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_policyVersionId_fkey" FOREIGN KEY ("policyVersionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_escalationOwnerId_fkey" FOREIGN KEY ("escalationOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceHistory" ADD CONSTRAINT "GrievanceHistory_policyVersionId_fkey" FOREIGN KEY ("policyVersionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_grievanceId_taskId_fkey" FOREIGN KEY ("grievanceId", "taskId") REFERENCES "DepartmentTask"("grievanceId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_grievanceId_taskId_fkey" FOREIGN KEY ("grievanceId", "taskId") REFERENCES "DepartmentTask"("grievanceId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_grievanceId_taskId_fkey" FOREIGN KEY ("grievanceId", "taskId") REFERENCES "DepartmentTask"("grievanceId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "PolicyImport" ADD CONSTRAINT "PolicyImport_importedById_fkey" FOREIGN KEY ("importedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyCategory" ADD CONSTRAINT "PolicyCategory_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyCategory" ADD CONSTRAINT "PolicyCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyCategory" ADD CONSTRAINT "PolicyCategory_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyLocalRule" ADD CONSTRAINT "PolicyLocalRule_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyLocalRule" ADD CONSTRAINT "PolicyLocalRule_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyField" ADD CONSTRAINT "PolicyField_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "PolicyVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_departmentId_assigneeId_fkey" FOREIGN KEY ("departmentId", "assigneeId") REFERENCES "User"("departmentId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "DepartmentTask" ADD CONSTRAINT "DepartmentTask_holderId_fkey" FOREIGN KEY ("holderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskDependency" ADD CONSTRAINT "TaskDependency_grievanceId_taskId_fkey" FOREIGN KEY ("grievanceId", "taskId") REFERENCES "DepartmentTask"("grievanceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskDependency" ADD CONSTRAINT "TaskDependency_grievanceId_dependsOnId_fkey" FOREIGN KEY ("grievanceId", "dependsOnId") REFERENCES "DepartmentTask"("grievanceId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Escalation" ADD CONSTRAINT "Escalation_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Escalation" ADD CONSTRAINT "Escalation_fromOwnerId_fkey" FOREIGN KEY ("fromOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Escalation" ADD CONSTRAINT "Escalation_toOwnerId_fkey" FOREIGN KEY ("toOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "DepartmentTask"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_resolutionId_fkey" FOREIGN KEY ("resolutionId") REFERENCES "Resolution"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_beforeId_fkey" FOREIGN KEY ("beforeId") REFERENCES "Attachment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_afterId_fkey" FOREIGN KEY ("afterId") REFERENCES "Attachment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EvidenceReview" ADD CONSTRAINT "EvidenceReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hotspot" ADD CONSTRAINT "Hotspot_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hotspot" ADD CONSTRAINT "Hotspot_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hotspot" ADD CONSTRAINT "Hotspot_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotspotCase" ADD CONSTRAINT "HotspotCase_hotspotId_fkey" FOREIGN KEY ("hotspotId") REFERENCES "Hotspot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotspotCase" ADD CONSTRAINT "HotspotCase_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotspotCase" ADD CONSTRAINT "HotspotCase_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HotspotCase" ADD CONSTRAINT "HotspotCase_historicalId_fkey" FOREIGN KEY ("historicalId") REFERENCES "mock_grievance_history"("grievance_id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Not expressible in schema.prisma. Exactly one policy version can be active.
CREATE UNIQUE INDEX "PolicyVersion_active_key" ON "PolicyVersion"("status") WHERE "status" = 'ACTIVE';
