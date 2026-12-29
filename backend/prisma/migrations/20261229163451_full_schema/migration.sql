-- Vector columns below need pgvector.
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('EN', 'HI', 'MR');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CITIZEN', 'OFFICER', 'SUPERVISOR', 'ADMIN');

-- CreateEnum
CREATE TYPE "TokenPurpose" AS ENUM ('VERIFY_EMAIL', 'VERIFY_PHONE', 'RESET_PASSWORD');

-- CreateEnum
CREATE TYPE "Priority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "CommunicationChannel" AS ENUM ('WEB', 'PHONE_CALL', 'WHATSAPP', 'SMS', 'EMAIL');

-- CreateEnum
CREATE TYPE "CallStatus" AS ENUM ('RINGING', 'IN_PROGRESS', 'COMPLETED', 'DISCONNECTED', 'FAILED', 'TRANSFERRED');

-- CreateEnum
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'TRANSCRIPT', 'AUDIO', 'IMAGE', 'VIDEO', 'DOCUMENT', 'LOCATION', 'BUTTON_REPLY', 'KEYPAD');

-- CreateEnum
CREATE TYPE "MessageDirection" AS ENUM ('INBOUND', 'OUTBOUND');

-- CreateEnum
CREATE TYPE "MessageRole" AS ENUM ('CITIZEN', 'ASSISTANT', 'OFFICER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "GrievanceStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'HUMAN_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REOPENED', 'CLOSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ConfirmationPurpose" AS ENUM ('SUBMIT_GRIEVANCE', 'ACCEPT_RESOLUTION');

-- CreateEnum
CREATE TYPE "ConfirmationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'DECLINED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "Actor" AS ENUM ('AI_SYSTEM', 'HUMAN_OFFICER', 'CITIZEN', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AttachmentPurpose" AS ENUM ('COMPLAINT', 'EVIDENCE', 'BEFORE_RESOLUTION', 'AFTER_RESOLUTION');

-- CreateEnum
CREATE TYPE "ExecutionStatus" AS ENUM ('QUEUED', 'RUNNING', 'SUCCEEDED', 'FAILED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "AgentKind" AS ENUM ('INTAKE', 'RETRIEVAL', 'POLICY', 'DUPLICATE_DETECTION', 'SLA_PREDICTION', 'ROUTING', 'RESOLUTION', 'NOTIFICATION');

-- CreateEnum
CREATE TYPE "PolicyOutcome" AS ENUM ('HUMAN_REVIEW', 'AUTO_RESOLUTION_ALLOWED');

-- CreateEnum
CREATE TYPE "ResponseType" AS ENUM ('CONFIRM', 'DISPUTE');

-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('PENDING', 'CONFIRMED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "AlertKind" AS ENUM ('SLA_AT_RISK', 'SLA_BREACHED', 'RECURRENCE');

-- CreateEnum
CREATE TYPE "WorkOrderKind" AS ENUM ('ROUTE', 'TRANSFER', 'ESCALATE', 'RESOLVE');

-- CreateEnum
CREATE TYPE "WorkOrderStatus" AS ENUM ('QUEUED', 'PROCESSING', 'SUCCEEDED', 'FAILED');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('EMAIL', 'WHATSAPP', 'SMS');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('QUEUED', 'PROCESSING', 'SENT', 'DELIVERED', 'READ', 'FAILED', 'SUPPRESSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('SIGN_IN', 'CALL_VERIFICATION');

-- CreateEnum
CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "departmentId" TEXT,
ADD COLUMN     "disabledAt" TIMESTAMPTZ(3),
ADD COLUMN     "emailVerifiedAt" TIMESTAMPTZ(3),
ADD COLUMN     "language" "Language" NOT NULL DEFAULT 'EN',
ADD COLUMN     "passwordHash" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "phoneVerifiedAt" TIMESTAMPTZ(3),
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'CITIZEN',
ADD COLUMN     "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "revokedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuthToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "purpose" "TokenPurpose" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "destinationHash" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "usedAt" TIMESTAMPTZ(3),

    CONSTRAINT "AuthToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department_directory" (
    "department_id" TEXT NOT NULL,
    "department_name" TEXT NOT NULL,
    "service_scope" TEXT NOT NULL,
    "jurisdiction_type" TEXT NOT NULL,
    "jurisdiction_mapping" TEXT[],
    "contact_email_demo" TEXT,
    "contact_channel" TEXT,
    "mock_webhook_id" TEXT,

    CONSTRAINT "department_directory_pkey" PRIMARY KEY ("department_id")
);

-- CreateTable
CREATE TABLE "grievance_category_master" (
    "category_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subcategory" TEXT NOT NULL,
    "responsible_department_id" TEXT NOT NULL,
    "default_assignee" TEXT NOT NULL,
    "sla_days" INTEGER NOT NULL,
    "sensitive" BOOLEAN NOT NULL,
    "identity_hiding" BOOLEAN NOT NULL,
    "default_priority" "Priority" NOT NULL,
    "auto_resolution_allowed" BOOLEAN NOT NULL,
    "confidenceThreshold" DOUBLE PRECISION,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "grievance_category_master_pkey" PRIMARY KEY ("category_id")
);

-- CreateTable
CREATE TABLE "mock_grievance_history" (
    "grievance_id" TEXT NOT NULL,
    "complaint_text" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subcategory" TEXT NOT NULL,
    "department_id" TEXT NOT NULL,
    "broad_location_taluka" TEXT NOT NULL,
    "broad_location_locality" TEXT,
    "submission_date" DATE NOT NULL,
    "resolution_date" DATE,
    "status" TEXT NOT NULL,
    "resolution_text" TEXT,
    "citizen_feedback" TEXT,
    "priority" TEXT NOT NULL,
    "sla_days" INTEGER NOT NULL,
    "sensitive" BOOLEAN NOT NULL,
    "identity_hiding" BOOLEAN NOT NULL,
    "resolution_actor" TEXT,
    "ai_auto_closed" BOOLEAN NOT NULL,
    "embedding" vector(1536),
    "embeddingModel" TEXT,

    CONSTRAINT "mock_grievance_history_pkey" PRIMARY KEY ("grievance_id")
);

-- CreateTable
CREATE TABLE "Conversation" (
    "id" TEXT NOT NULL,
    "citizenId" TEXT,
    "guestTokenHash" TEXT,
    "origin" "CommunicationChannel" NOT NULL DEFAULT 'WEB',
    "language" "Language" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CallSession" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerCallId" TEXT NOT NULL,
    "dialedNumber" TEXT NOT NULL,
    "status" "CallStatus" NOT NULL DEFAULT 'RINGING',
    "language" "Language",
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMPTZ(3),
    "transferredAt" TIMESTAMPTZ(3),
    "recordingConsentAt" TIMESTAMPTZ(3),
    "recordingKey" TEXT,
    "whatsappConsentAt" TIMESTAMPTZ(3),

    CONSTRAINT "CallSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT,
    "role" "MessageRole" NOT NULL,
    "language" "Language" NOT NULL,
    "channel" "CommunicationChannel" NOT NULL DEFAULT 'WEB',
    "direction" "MessageDirection" NOT NULL,
    "type" "MessageType" NOT NULL DEFAULT 'TEXT',
    "provider" TEXT,
    "providerMessageId" TEXT,
    "callSessionId" TEXT,
    "replyToId" TEXT,
    "deliveryId" TEXT,
    "content" TEXT,
    "metadata" JSONB,
    "audioKey" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrievanceIdentity" (
    "grievanceId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,

    CONSTRAINT "GrievanceIdentity_pkey" PRIMARY KEY ("grievanceId")
);

-- CreateTable
CREATE TABLE "Grievance" (
    "id" TEXT NOT NULL,
    "reference" TEXT,
    "status" "GrievanceStatus" NOT NULL DEFAULT 'DRAFT',
    "draftVersion" INTEGER NOT NULL DEFAULT 1,
    "language" "Language" NOT NULL,
    "description" TEXT,
    "categoryId" TEXT,
    "taluka" TEXT,
    "locality" TEXT,
    "urgency" "Priority",
    "missingDetails" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "severity" "Priority",
    "affectedPopulation" INTEGER,
    "priority" "Priority",
    "priorityRationale" TEXT,
    "sensitive" BOOLEAN NOT NULL DEFAULT true,
    "identityHiding" BOOLEAN NOT NULL DEFAULT true,
    "autoResolutionAllowed" BOOLEAN NOT NULL DEFAULT false,
    "slaDays" INTEGER,
    "departmentId" TEXT,
    "assigneeId" TEXT,
    "incidentId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "confirmedAt" TIMESTAMPTZ(3),
    "submittedAt" TIMESTAMPTZ(3),
    "dueAt" TIMESTAMPTZ(3),
    "closedAt" TIMESTAMPTZ(3),
    "embedding" vector(1536),
    "embeddingModel" TEXT,

    CONSTRAINT "Grievance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfirmationRequest" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "channel" "CommunicationChannel" NOT NULL,
    "purpose" "ConfirmationPurpose" NOT NULL,
    "status" "ConfirmationStatus" NOT NULL DEFAULT 'PENDING',
    "tokenHash" TEXT NOT NULL,
    "draftVersion" INTEGER,
    "resolutionId" TEXT,
    "responseMessageId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "respondedAt" TIMESTAMPTZ(3),

    CONSTRAINT "ConfirmationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrievanceHistory" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "status" "GrievanceStatus" NOT NULL,
    "departmentId" TEXT,
    "assigneeId" TEXT,
    "dueAt" TIMESTAMPTZ(3),
    "publicUpdate" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrievanceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Attachment" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "messageId" TEXT,
    "originalName" TEXT,
    "purpose" "AttachmentPurpose" NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" BIGINT NOT NULL,
    "aiAssessment" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentRun" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT,
    "grievanceId" TEXT,
    "trigger" TEXT NOT NULL,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'QUEUED',
    "traceId" TEXT,
    "traceUrl" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP,
    "leaseUntil" TIMESTAMPTZ(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMPTZ(3),
    "finishedAt" TIMESTAMPTZ(3),

    CONSTRAINT "AgentRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AgentStep" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "agent" "AgentKind" NOT NULL,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'QUEUED',
    "spanId" TEXT,
    "parentSpanId" TEXT,
    "model" TEXT,
    "input" JSONB,
    "output" JSONB,
    "toolCalls" JSONB,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "confidence" DOUBLE PRECISION,
    "explanation" TEXT,
    "error" TEXT,
    "startedAt" TIMESTAMPTZ(3),
    "finishedAt" TIMESTAMPTZ(3),
    "aiSummary" TEXT,
    "sentiment" TEXT,
    "categoryId" TEXT,
    "sensitive" BOOLEAN,
    "identityHiding" BOOLEAN,
    "autoResolutionAllowed" BOOLEAN,
    "threshold" DOUBLE PRECISION,
    "policyRule" TEXT,
    "outcome" "PolicyOutcome",
    "breachProbability" DOUBLE PRECISION,
    "recurrenceProbability" DOUBLE PRECISION,
    "predictedResolutionAt" TIMESTAMPTZ(3),

    CONSTRAINT "AgentStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RetrievedCase" (
    "stepId" TEXT NOT NULL,
    "historicalId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "similarity" DOUBLE PRECISION NOT NULL,
    "rationale" TEXT NOT NULL,

    CONSTRAINT "RetrievedCase_pkey" PRIMARY KEY ("stepId","historicalId")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actor" "Actor" NOT NULL,
    "userId" TEXT,
    "stepId" TEXT,
    "grievanceId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Resolution" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "policyStepId" TEXT,
    "actor" "Actor" NOT NULL,
    "officerId" TEXT,
    "description" TEXT NOT NULL,
    "resolvedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "response" "ResponseType",
    "feedback" TEXT,
    "respondedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Resolution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Incident" (
    "id" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "taluka" TEXT NOT NULL,
    "locality" TEXT,
    "startedAt" TIMESTAMPTZ(3) NOT NULL,
    "endedAt" TIMESTAMPTZ(3),

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DuplicateMatch" (
    "sourceId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "semanticScore" DOUBLE PRECISION NOT NULL,
    "locationScore" DOUBLE PRECISION NOT NULL,
    "timeDifferenceMinutes" INTEGER NOT NULL,
    "combinedScore" DOUBLE PRECISION NOT NULL,
    "rationale" TEXT NOT NULL,
    "status" "MatchStatus" NOT NULL DEFAULT 'PENDING',
    "suggestedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewerId" TEXT,
    "reviewedAt" TIMESTAMPTZ(3),

    CONSTRAINT "DuplicateMatch_pkey" PRIMARY KEY ("sourceId","candidateId")
);

-- CreateTable
CREATE TABLE "EscalationAlert" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "stepId" TEXT,
    "kind" "AlertKind" NOT NULL,
    "reason" TEXT NOT NULL,
    "raisedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acknowledgedById" TEXT,
    "acknowledgedAt" TIMESTAMPTZ(3),
    "resolvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "EscalationAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkOrder" (
    "id" TEXT NOT NULL,
    "deduplicationKey" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "alertId" TEXT,
    "kind" "WorkOrderKind" NOT NULL,
    "mockWebhookId" TEXT,
    "payload" JSONB NOT NULL,
    "status" "WorkOrderStatus" NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "leaseUntil" TIMESTAMPTZ(3),
    "externalId" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "WorkOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationPreference" (
    "userId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "destinationHash" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "consentedAt" TIMESTAMPTZ(3),
    "revokedAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("userId","topic","channel")
);

-- CreateTable
CREATE TABLE "NotificationTemplate" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "language" "Language" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "subject" TEXT,
    "body" TEXT NOT NULL,
    "providerTemplateId" TEXT,

    CONSTRAINT "NotificationTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "deduplicationKey" TEXT NOT NULL,
    "grievanceId" TEXT,
    "alertId" TEXT,
    "variables" JSONB NOT NULL,
    "readAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationDelivery" (
    "id" TEXT NOT NULL,
    "notificationId" TEXT NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "templateId" TEXT NOT NULL,
    "destinationEncrypted" TEXT NOT NULL,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'QUEUED',
    "nextAttemptAt" TIMESTAMPTZ(3) DEFAULT CURRENT_TIMESTAMP,
    "leaseUntil" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "provider" TEXT,
    "providerMessageId" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMPTZ(3),
    "deliveredAt" TIMESTAMPTZ(3),
    "readAt" TIMESTAMPTZ(3),
    "failedAt" TIMESTAMPTZ(3),

    CONSTRAINT "NotificationDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OtpChallenge" (
    "id" TEXT NOT NULL,
    "phoneHash" TEXT NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "codeHash" TEXT NOT NULL,
    "conversationId" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3) NOT NULL,
    "consumedAt" TIMESTAMPTZ(3),
    "invalidatedAt" TIMESTAMPTZ(3),

    CONSTRAINT "OtpChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChannelIdentity" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "userId" TEXT,
    "conversationId" TEXT,
    "verifiedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ChannelIdentity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InboundEvent" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "externalEventId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" "ExecutionStatus" NOT NULL DEFAULT 'QUEUED',
    "payload" JSONB,
    "lastError" TEXT,
    "receivedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMPTZ(3),

    CONSTRAINT "InboundEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransferRequest" (
    "id" TEXT NOT NULL,
    "grievanceId" TEXT NOT NULL,
    "fromDepartmentId" TEXT NOT NULL,
    "toDepartmentId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "reason" TEXT NOT NULL,
    "reviewNote" TEXT,
    "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TransferRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderCredential" (
    "provider" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "valueEncrypted" TEXT NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ProviderCredential_pkey" PRIMARY KEY ("provider","key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");

-- CreateIndex
CREATE INDEX "Session_userId_revokedAt_idx" ON "Session"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "AuthToken_tokenHash_key" ON "AuthToken"("tokenHash");

-- CreateIndex
CREATE INDEX "AuthToken_userId_purpose_idx" ON "AuthToken"("userId", "purpose");

-- CreateIndex
CREATE INDEX "AuthToken_expiresAt_idx" ON "AuthToken"("expiresAt");

-- CreateIndex
CREATE INDEX "department_directory_jurisdiction_mapping_idx" ON "department_directory" USING GIN ("jurisdiction_mapping");

-- CreateIndex
CREATE INDEX "grievance_category_master_responsible_department_id_idx" ON "grievance_category_master"("responsible_department_id");

-- CreateIndex
CREATE INDEX "grievance_category_master_category_subcategory_idx" ON "grievance_category_master"("category", "subcategory");

-- CreateIndex
CREATE INDEX "mock_grievance_history_department_id_submission_date_idx" ON "mock_grievance_history"("department_id", "submission_date");

-- CreateIndex
CREATE INDEX "mock_grievance_history_category_id_broad_location_taluka_su_idx" ON "mock_grievance_history"("category_id", "broad_location_taluka", "submission_date");

-- CreateIndex
CREATE UNIQUE INDEX "Conversation_guestTokenHash_key" ON "Conversation"("guestTokenHash");

-- CreateIndex
CREATE INDEX "Conversation_citizenId_updatedAt_idx" ON "Conversation"("citizenId", "updatedAt");

-- CreateIndex
CREATE INDEX "CallSession_conversationId_startedAt_idx" ON "CallSession"("conversationId", "startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CallSession_provider_providerCallId_key" ON "CallSession"("provider", "providerCallId");

-- CreateIndex
CREATE UNIQUE INDEX "CallSession_conversationId_id_key" ON "CallSession"("conversationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Message_deliveryId_key" ON "Message"("deliveryId");

-- CreateIndex
CREATE INDEX "Message_conversationId_callSessionId_idx" ON "Message"("conversationId", "callSessionId");

-- CreateIndex
CREATE INDEX "Message_conversationId_replyToId_idx" ON "Message"("conversationId", "replyToId");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_id_idx" ON "Message"("conversationId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");

-- CreateIndex
CREATE UNIQUE INDEX "Message_provider_providerMessageId_key" ON "Message"("provider", "providerMessageId");

-- CreateIndex
CREATE UNIQUE INDEX "Message_conversationId_id_key" ON "Message"("conversationId", "id");

-- CreateIndex
CREATE INDEX "GrievanceIdentity_conversationId_idx" ON "GrievanceIdentity"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "Grievance_reference_key" ON "Grievance"("reference");

-- CreateIndex
CREATE INDEX "Grievance_departmentId_status_dueAt_idx" ON "Grievance"("departmentId", "status", "dueAt");

-- CreateIndex
CREATE INDEX "Grievance_assigneeId_status_idx" ON "Grievance"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "Grievance_status_dueAt_idx" ON "Grievance"("status", "dueAt");

-- CreateIndex
CREATE INDEX "Grievance_categoryId_taluka_submittedAt_idx" ON "Grievance"("categoryId", "taluka", "submittedAt");

-- CreateIndex
CREATE INDEX "Grievance_incidentId_idx" ON "Grievance"("incidentId");

-- CreateIndex
CREATE UNIQUE INDEX "ConfirmationRequest_tokenHash_key" ON "ConfirmationRequest"("tokenHash");

-- CreateIndex
CREATE UNIQUE INDEX "ConfirmationRequest_responseMessageId_key" ON "ConfirmationRequest"("responseMessageId");

-- CreateIndex
CREATE INDEX "ConfirmationRequest_grievanceId_purpose_status_idx" ON "ConfirmationRequest"("grievanceId", "purpose", "status");

-- CreateIndex
CREATE INDEX "ConfirmationRequest_recipientId_status_expiresAt_idx" ON "ConfirmationRequest"("recipientId", "status", "expiresAt");

-- CreateIndex
CREATE INDEX "GrievanceHistory_grievanceId_createdAt_idx" ON "GrievanceHistory"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "GrievanceHistory_departmentId_createdAt_idx" ON "GrievanceHistory"("departmentId", "createdAt");

-- CreateIndex
CREATE INDEX "GrievanceHistory_assigneeId_idx" ON "GrievanceHistory"("assigneeId");

-- CreateIndex
CREATE UNIQUE INDEX "Attachment_storageKey_key" ON "Attachment"("storageKey");

-- CreateIndex
CREATE INDEX "Attachment_grievanceId_purpose_idx" ON "Attachment"("grievanceId", "purpose");

-- CreateIndex
CREATE INDEX "Attachment_messageId_idx" ON "Attachment"("messageId");

-- CreateIndex
CREATE UNIQUE INDEX "AgentRun_traceId_key" ON "AgentRun"("traceId");

-- CreateIndex
CREATE INDEX "AgentRun_grievanceId_createdAt_idx" ON "AgentRun"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentRun_conversationId_createdAt_idx" ON "AgentRun"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "AgentRun_status_createdAt_idx" ON "AgentRun"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AgentStep_categoryId_idx" ON "AgentStep"("categoryId");

-- CreateIndex
CREATE INDEX "AgentStep_agent_status_idx" ON "AgentStep"("agent", "status");

-- CreateIndex
CREATE UNIQUE INDEX "AgentStep_runId_sequence_key" ON "AgentStep"("runId", "sequence");

-- CreateIndex
CREATE INDEX "RetrievedCase_historicalId_idx" ON "RetrievedCase"("historicalId");

-- CreateIndex
CREATE UNIQUE INDEX "RetrievedCase_stepId_rank_key" ON "RetrievedCase"("stepId", "rank");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_grievanceId_createdAt_idx" ON "AuditLog"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_stepId_idx" ON "AuditLog"("stepId");

-- CreateIndex
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Resolution_grievanceId_resolvedAt_idx" ON "Resolution"("grievanceId", "resolvedAt");

-- CreateIndex
CREATE INDEX "Resolution_officerId_idx" ON "Resolution"("officerId");

-- CreateIndex
CREATE INDEX "Resolution_policyStepId_idx" ON "Resolution"("policyStepId");

-- CreateIndex
CREATE UNIQUE INDEX "Resolution_grievanceId_id_key" ON "Resolution"("grievanceId", "id");

-- CreateIndex
CREATE INDEX "Incident_taluka_startedAt_idx" ON "Incident"("taluka", "startedAt");

-- CreateIndex
CREATE INDEX "DuplicateMatch_candidateId_idx" ON "DuplicateMatch"("candidateId");

-- CreateIndex
CREATE INDEX "DuplicateMatch_status_suggestedAt_idx" ON "DuplicateMatch"("status", "suggestedAt");

-- CreateIndex
CREATE INDEX "DuplicateMatch_reviewerId_idx" ON "DuplicateMatch"("reviewerId");

-- CreateIndex
CREATE INDEX "EscalationAlert_departmentId_resolvedAt_raisedAt_idx" ON "EscalationAlert"("departmentId", "resolvedAt", "raisedAt");

-- CreateIndex
CREATE INDEX "EscalationAlert_grievanceId_raisedAt_idx" ON "EscalationAlert"("grievanceId", "raisedAt");

-- CreateIndex
CREATE INDEX "EscalationAlert_acknowledgedById_idx" ON "EscalationAlert"("acknowledgedById");

-- CreateIndex
CREATE UNIQUE INDEX "EscalationAlert_stepId_kind_key" ON "EscalationAlert"("stepId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "WorkOrder_deduplicationKey_key" ON "WorkOrder"("deduplicationKey");

-- CreateIndex
CREATE INDEX "WorkOrder_status_nextAttemptAt_idx" ON "WorkOrder"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "WorkOrder_grievanceId_createdAt_idx" ON "WorkOrder"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "WorkOrder_departmentId_status_idx" ON "WorkOrder"("departmentId", "status");

-- CreateIndex
CREATE INDEX "WorkOrder_alertId_idx" ON "WorkOrder"("alertId");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationTemplate_key_language_channel_version_key" ON "NotificationTemplate"("key", "language", "channel", "version");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationTemplate_id_channel_key" ON "NotificationTemplate"("id", "channel");

-- CreateIndex
CREATE INDEX "Notification_recipientId_createdAt_idx" ON "Notification"("recipientId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_recipientId_readAt_idx" ON "Notification"("recipientId", "readAt");

-- CreateIndex
CREATE INDEX "Notification_grievanceId_createdAt_idx" ON "Notification"("grievanceId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_alertId_idx" ON "Notification"("alertId");

-- CreateIndex
CREATE UNIQUE INDEX "Notification_recipientId_topic_deduplicationKey_key" ON "Notification"("recipientId", "topic", "deduplicationKey");

-- CreateIndex
CREATE INDEX "NotificationDelivery_status_nextAttemptAt_idx" ON "NotificationDelivery"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "NotificationDelivery_templateId_channel_idx" ON "NotificationDelivery"("templateId", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDelivery_provider_providerMessageId_key" ON "NotificationDelivery"("provider", "providerMessageId");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationDelivery_notificationId_channel_key" ON "NotificationDelivery"("notificationId", "channel");

-- CreateIndex
CREATE INDEX "OtpChallenge_phoneHash_createdAt_idx" ON "OtpChallenge"("phoneHash", "createdAt");

-- CreateIndex
CREATE INDEX "OtpChallenge_expiresAt_idx" ON "OtpChallenge"("expiresAt");

-- CreateIndex
CREATE INDEX "ChannelIdentity_userId_idx" ON "ChannelIdentity"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "ChannelIdentity_provider_externalId_key" ON "ChannelIdentity"("provider", "externalId");

-- CreateIndex
CREATE INDEX "InboundEvent_status_receivedAt_idx" ON "InboundEvent"("status", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "InboundEvent_provider_externalEventId_key" ON "InboundEvent"("provider", "externalEventId");

-- CreateIndex
CREATE INDEX "TransferRequest_status_createdAt_idx" ON "TransferRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "TransferRequest_grievanceId_idx" ON "TransferRequest"("grievanceId");

-- CreateIndex
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");

-- CreateIndex
CREATE INDEX "User_departmentId_role_idx" ON "User"("departmentId", "role");

-- CreateIndex
CREATE UNIQUE INDEX "User_departmentId_id_key" ON "User"("departmentId", "id");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuthToken" ADD CONSTRAINT "AuthToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grievance_category_master" ADD CONSTRAINT "grievance_category_master_responsible_department_id_fkey" FOREIGN KEY ("responsible_department_id") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mock_grievance_history" ADD CONSTRAINT "mock_grievance_history_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mock_grievance_history" ADD CONSTRAINT "mock_grievance_history_department_id_fkey" FOREIGN KEY ("department_id") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_citizenId_fkey" FOREIGN KEY ("citizenId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CallSession" ADD CONSTRAINT "CallSession_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_callSessionId_fkey" FOREIGN KEY ("conversationId", "callSessionId") REFERENCES "CallSession"("conversationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_replyToId_fkey" FOREIGN KEY ("conversationId", "replyToId") REFERENCES "Message"("conversationId", "id") ON DELETE RESTRICT ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_deliveryId_fkey" FOREIGN KEY ("deliveryId") REFERENCES "NotificationDelivery"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceIdentity" ADD CONSTRAINT "GrievanceIdentity_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceIdentity" ADD CONSTRAINT "GrievanceIdentity_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_departmentId_assigneeId_fkey" FOREIGN KEY ("departmentId", "assigneeId") REFERENCES "User"("departmentId", "id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "Grievance" ADD CONSTRAINT "Grievance_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfirmationRequest" ADD CONSTRAINT "ConfirmationRequest_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfirmationRequest" ADD CONSTRAINT "ConfirmationRequest_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfirmationRequest" ADD CONSTRAINT "ConfirmationRequest_grievanceId_resolutionId_fkey" FOREIGN KEY ("grievanceId", "resolutionId") REFERENCES "Resolution"("grievanceId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConfirmationRequest" ADD CONSTRAINT "ConfirmationRequest_responseMessageId_fkey" FOREIGN KEY ("responseMessageId") REFERENCES "Message"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceHistory" ADD CONSTRAINT "GrievanceHistory_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceHistory" ADD CONSTRAINT "GrievanceHistory_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrievanceHistory" ADD CONSTRAINT "GrievanceHistory_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentRun" ADD CONSTRAINT "AgentRun_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentStep" ADD CONSTRAINT "AgentStep_runId_fkey" FOREIGN KEY ("runId") REFERENCES "AgentRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentStep" ADD CONSTRAINT "AgentStep_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "grievance_category_master"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetrievedCase" ADD CONSTRAINT "RetrievedCase_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RetrievedCase" ADD CONSTRAINT "RetrievedCase_historicalId_fkey" FOREIGN KEY ("historicalId") REFERENCES "mock_grievance_history"("grievance_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resolution" ADD CONSTRAINT "Resolution_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resolution" ADD CONSTRAINT "Resolution_policyStepId_fkey" FOREIGN KEY ("policyStepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Resolution" ADD CONSTRAINT "Resolution_officerId_fkey" FOREIGN KEY ("officerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateMatch" ADD CONSTRAINT "DuplicateMatch_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateMatch" ADD CONSTRAINT "DuplicateMatch_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DuplicateMatch" ADD CONSTRAINT "DuplicateMatch_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationAlert" ADD CONSTRAINT "EscalationAlert_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationAlert" ADD CONSTRAINT "EscalationAlert_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationAlert" ADD CONSTRAINT "EscalationAlert_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "AgentStep"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationAlert" ADD CONSTRAINT "EscalationAlert_acknowledgedById_fkey" FOREIGN KEY ("acknowledgedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkOrder" ADD CONSTRAINT "WorkOrder_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "EscalationAlert"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationPreference" ADD CONSTRAINT "NotificationPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_alertId_fkey" FOREIGN KEY ("alertId") REFERENCES "EscalationAlert"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationDelivery" ADD CONSTRAINT "NotificationDelivery_templateId_channel_fkey" FOREIGN KEY ("templateId", "channel") REFERENCES "NotificationTemplate"("id", "channel") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OtpChallenge" ADD CONSTRAINT "OtpChallenge_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChannelIdentity" ADD CONSTRAINT "ChannelIdentity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChannelIdentity" ADD CONSTRAINT "ChannelIdentity_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_grievanceId_fkey" FOREIGN KEY ("grievanceId") REFERENCES "Grievance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_fromDepartmentId_fkey" FOREIGN KEY ("fromDepartmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_toDepartmentId_fkey" FOREIGN KEY ("toDepartmentId") REFERENCES "department_directory"("department_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferRequest" ADD CONSTRAINT "TransferRequest_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Not expressible in schema.prisma.
-- Source of public ticket references such as SAM-2026-000123.
CREATE SEQUENCE "grievance_reference_seq";

-- One open alert per ticket and kind. NULL stepId values bypass the (stepId, kind) constraint.
CREATE UNIQUE INDEX "EscalationAlert_open_key" ON "EscalationAlert"("grievanceId", "kind") WHERE "resolvedAt" IS NULL;
