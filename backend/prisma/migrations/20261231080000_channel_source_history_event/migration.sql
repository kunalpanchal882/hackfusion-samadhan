-- Where a complaint was sent from
ALTER TABLE "Grievance" ADD COLUMN "source" "CommunicationChannel" NOT NULL DEFAULT 'WEB';
UPDATE "Grievance" g SET "source" = c."origin"
FROM "GrievanceIdentity" i JOIN "Conversation" c ON c."id" = i."conversationId"
WHERE i."grievanceId" = g."id" AND g."submittedAt" IS NOT NULL;

-- Verification inside WhatsApp
ALTER TYPE "OtpPurpose" ADD VALUE 'WHATSAPP_VERIFICATION';
ALTER TABLE "ChannelIdentity" ADD COLUMN "verification" JSONB;

-- What each history entry is about
CREATE TYPE "HistoryEvent" AS ENUM ('REGISTERED', 'CHECKED', 'IN_REVIEW', 'REVIEWED', 'MOVED', 'DEPARTMENT_ADDED', 'DEPARTMENT_STARTED', 'DEPARTMENT_FINISHED', 'OFFICER_CHANGED', 'PUBLIC_UPDATE', 'DETAILS_ADDED', 'DEADLINE_CHANGED', 'RULES_CHANGED', 'ESCALATED', 'FLAGGED', 'GROUPED', 'UNGROUPED', 'RESOLVED', 'CLOSED', 'REOPENED');
ALTER TABLE "GrievanceHistory" ADD COLUMN "event" "HistoryEvent";
-- Older entries only have the fixed sentence that was written with them.
UPDATE "GrievanceHistory" SET "event" = (CASE
  WHEN "publicUpdate" IS NOT NULL THEN 'PUBLIC_UPDATE'
  WHEN "reason" LIKE 'Submitted by%' THEN 'REGISTERED'
  WHEN "reason" LIKE 'Checked by the assistant%' AND "status" = 'HUMAN_REVIEW' THEN 'IN_REVIEW'
  WHEN "reason" LIKE 'Checked by the assistant%' THEN 'CHECKED'
  WHEN "reason" LIKE 'Reviewed.%' OR "reason" LIKE 'Category %' THEN 'REVIEWED'
  WHEN "reason" LIKE 'Lead task moved%' THEN 'MOVED'
  WHEN "reason" LIKE 'Work started%' THEN 'DEPARTMENT_STARTED'
  WHEN "reason" LIKE 'Assigned to another%' THEN 'OFFICER_CHANGED'
  WHEN "reason" LIKE 'Policy % applied%Department%' THEN 'MOVED'
  WHEN "reason" LIKE 'Policy % applied%' THEN 'RULES_CHANGED'
  WHEN "reason" LIKE 'Grouped with%' THEN 'GROUPED'
  WHEN "reason" LIKE 'Removed from related%' THEN 'UNGROUPED'
  WHEN "reason" LIKE 'The citizen added%' THEN 'DETAILS_ADDED'
  WHEN "status" = 'RESOLVED' THEN 'RESOLVED'
  WHEN "status" = 'CLOSED' THEN 'CLOSED'
  WHEN "status" = 'REOPENED' THEN 'REOPENED'
  WHEN "escalationLevel" <> 'OFFICER' THEN 'ESCALATED'
  ELSE 'CHECKED' END)::"HistoryEvent";
ALTER TABLE "GrievanceHistory" ALTER COLUMN "event" SET NOT NULL;
