# Backend build plan

How to build the Samadhan backend described in [PROJECT.md](../PROJECT.md): REST API, MCP server, agent harness, and realtime and external notifications.

## 1. Decisions

| Topic | Decision |
|---|---|
| Data access | One service layer with two faces: REST for the web app, MCP tools for external agents and voice channels |
| Agent model | OpenAI by default, switchable by environment variable. Embeddings stay on Gemini (`gemini-embedding-2`, 1,536 dimensions). |
| Real integrations | WhatsApp (Baileys), phone (Vapi), SMS for sign-in codes and citizen updates (Twilio), email for staff and citizens (EmailJS) |
| Notification routing | Citizens always get in-app updates and choose any of WhatsApp, SMS and email. Staff get in-app and email. |
| Realtime | Server-sent events (SSE), triggered by PostgreSQL `LISTEN`/`NOTIFY`. No Redis. |
| Background jobs | Postgres tables polled by the backend. No queue server. |
| Prompts | All in `backend/src/constants/prompts/` |

Live updates and message sending work with several backend processes. The rate limits and demo clock are per process, only one process may hold the WhatsApp socket, and all requests of one phone call must reach the same process.

## 2. Current state

- The Prisma schema has 44 models. Five migrations create them.
- `docker-compose.yml` uses `pgvector/pgvector:pg17`, which includes pgvector.
- The three datasets (20 departments, 30 categories, 800 historical cases) are in `backend/prisma/data/`. `bun run db:seed` loads them and can be repeated safely.
- All phases are built. Automated tests use fake providers. [testing-checklist.md](testing-checklist.md) lists what still needs a test with real ones. The starter `/users` routes and page are gone.
- SMS and email use mock drivers until the provider keys are in `backend/.env`.

## 3. Schema changes

**Status: applied.** Everything in 3.1 and 3.2 is in `schema.prisma` and the `full_schema` migration. The reasons are kept here for reference.

### 3.1 Required

| # | Change | Why |
|---|---|---|
| 1 | `Notification.readAt DateTime?`, index `[recipientId, readAt]` | The in-app inbox has no read state. |
| 2 | New `OtpChallenge`: `phoneHash`, `purpose`, `codeHash`, `conversationId?`, `attempts`, `expiresAt`, `consumedAt`, `invalidatedAt` | `AuthToken` needs an existing user and cannot count wrong guesses. Its unique `tokenHash` is also unsafe for six-digit codes, because two people can receive the same code. |
| 3 | `Conversation.citizenId` becomes optional. Add `guestTokenHash String? @unique`. | PROJECT.md lets an unverified caller describe an issue. Today a conversation cannot exist without a user. |
| 4 | New `ChannelIdentity`: `provider`, `externalId`, `userId?`, `conversationId?`, `verifiedAt` | Maps a WhatsApp identifier to a verified user and the active conversation. WhatsApp can send an opaque ID instead of a phone number. |
| 5 | New `InboundEvent`: `provider`, `externalEventId` (unique together), `type`, `status`, `payload` | Deduplicates call-status and tool-call webhooks. `Message` only deduplicates chat messages. |
| 6 | `GrievanceStatus` gains `CANCELLED` | A cancelled or expired draft has no valid status today. |
| 7 | New `TransferRequest`: from, to, requester, reviewer, reason, status | Officers request transfers and supervisors approve them. Nothing stores the request. |
| 8 | Partial unique index on open alerts (raw SQL below) | `@@unique([stepId, kind])` does not stop duplicates when `stepId` is null, because Postgres treats nulls as distinct. A repeating SLA check would raise the same alert each time. |

```sql
CREATE EXTENSION IF NOT EXISTS vector;            -- first line of the migration
CREATE SEQUENCE "grievance_reference_seq";         -- for SAM-2026-000123
CREATE UNIQUE INDEX "EscalationAlert_open_key"
  ON "EscalationAlert" ("grievanceId", "kind") WHERE "resolvedAt" IS NULL;
```

### 3.2 Recommended

| # | Change | Why |
|---|---|---|
| 9 | `WorkOrder.leaseUntil` | Without a lease, a crash leaves the job in `PROCESSING` forever. `NotificationDelivery` already has one. |
| 10 | `AgentRun`: `attempts`, `nextAttemptAt`, `leaseUntil`, `lastError` | Lets the table act as the agent job queue. |
| 11 | New `ProviderCredential`: `provider`, `key`, `valueEncrypted` | Keeps the WhatsApp pairing across restarts and redeploys. |

### 3.3 Added for the seven extensions

**Status: applied** in the `problem_statement_extensions` migration.

| Extension | Models and fields |
|---|---|
| 1. Live policy | `PolicyVersion`, `PolicyCategory`, `PolicyLocalRule`, `PolicyField`, `PolicyImport` (version log). `Grievance.policyVersionId`, `answers`, `reviewRequired`, `evidenceMode`. |
| 3. Several departments | `DepartmentTask`, `TaskDependency`. `TransferRequest` and `WorkOrder` now belong to a task. |
| 3. Order of work | `DepartmentTask.priority`, `WorkPlan`, `PlanAnswer`, `CaseMessage` |
| 4. Photo checks | `EvidenceReview`. `Attachment` gains hashes, capture time and location. |
| 5. Poor connectivity | `Grievance.clientSubmissionId`, `attentionFlaggedAt`, `attentionReason` |
| 6. Hotspots | `Hotspot`, `HotspotCase`, `Incident.categoryId` |
| 7. Escalation | `Escalation`, `SENIOR_OFFICER` role, `escalationLevel`, `escalationOwnerId`, `escalationDueAt`, `DemoClock` |

`GrievanceCategory` keeps a copy of the active policy for joins. Change it only by activating a version. `confidenceThreshold` is our own setting and survives activation.

### 3.4 Not needed now

- **Map coordinates.** Taluka and locality are enough: a marker stands on the village centre or the middle of the taluka. Exact pins stay in `Message.metadata`.
- **Vector index.** An exact scan over 800 rows is fast.
- **Import history table.** A repeatable seed script is enough. Add a table if the admin import screen must show past runs.

## 4. Architecture

```mermaid
flowchart LR
  WEB["Next.js web app"] -->|REST + session cookie| REST["REST controllers"]
  WEB -->|EventSource| SSE["SSE stream"]
  EXT["External agents"] -->|Streamable HTTP + token| MCP["MCP server /mcp"]
  WA["WhatsApp · Baileys socket"] --> CONV["Conversation service"]
  TEL["Phone calls · Vapi"] -->|Webhook + token per call| CONV
  REST --> CONV
  REST --> SVC["Domain services · permissions, policy, transactions"]
  MCP --> SVC
  CONV --> AG["Agent harness"]
  AG -->|in-process tools| SVC
  SVC --> DB[("PostgreSQL + pgvector")]
  DB --> WK["Workers · agent runs, deliveries, work orders, SLA"]
  WK --> OUT["WhatsApp · email · mock webhook"]
  DB -->|LISTEN / NOTIFY| SSE
```

**Core rule.** Controllers, MCP tools and agent tools contain no business logic. Each builds an `ActorContext` (user, role, department, channel, conversation) and calls the same service. The service enforces permission, row scope and state rules, so no channel can bypass them.

WhatsApp and phone calls do not go through MCP. The WhatsApp socket runs inside the backend, and Vapi asks our backend for every answer, so both call the services directly.

### Folders

The structure and coding rules are in [backend/AGENTS.md](../backend/AGENTS.md). Lint enforces the size limits and import directions.

`integrations/whatsapp` holds the Baileys connection. `modules/whatsapp` decides what to answer. `integrations/vapi` and `modules/phone` split phone calls in the same way.

Each prompt file exports a `version` string. The version is saved in `AgentStep.input`, so any past decision can be traced to its exact prompt.

### Packages

| Need | Package |
|---|---|
| MCP server | `@nestjs/mcp`, `@modelcontextprotocol/server` |
| Agent and models | `@nestjs/ai` (builds on the installed `ai` 7), `@nestjs/resilience`, `@ai-sdk/google`, `@ai-sdk/openai`, `@ai-sdk/anthropic` |
| Scheduling, config, rate limits | `@nestjs/schedule`, `@nestjs/config`, `@nestjs/throttler` |
| WhatsApp, tracing | `baileys`, `@langfuse/otel` |

- With `@nestjs/ai` and `@nestjs/mcp`, one method can carry both `@AgentFunction()` and `@Tool()`. Each tool is written once.
- **Not using `@nestjs/outbox`.** `NotificationDelivery` and `WorkOrder` already are outbox tables.
- **Not using `@nestjs/authentication`.** Its documentation has no Prisma store. Our `Session` table needs only a small guard and Node's built-in `scrypt`.

## 5. Authentication and permissions

**Citizen.** Phone number, then a six-digit SMS code. Codes expire in 5 minutes and allow 5 guesses. A resend invalidates the old code. Store `HMAC(secret, challengeId + code)`, never the code. Return the same response whether or not the number is registered.

**Staff.** Email and password, `scrypt` hash. Only admins create staff accounts.

**Session.** A random token in an `HttpOnly`, `SameSite=Lax` cookie, stored as a SHA-256 hash in `Session`. State-changing requests also check the `Origin` header.

**Guest.** A web chat visitor gets a guest cookie bound to one conversation. Verifying a phone links the conversation to the user. Submitting requires a verified phone, except for a very urgent complaint (see case rules).

**MCP token.** Short-lived and signed. It carries the conversation, the user if verified, the role and the allowed scopes.

| Role | Row scope |
|---|---|
| Citizen | Own conversations, grievances and notifications |
| Officer | Assigned cases and review work in own department |
| Supervisor | Everything in own department |
| Senior officer | All submitted cases and tasks in every department. No system settings. |
| Admin | All submitted cases with their tasks, AI findings and timeline, to read only. No contact details. Of a protected case only its kind, place and progress. Also configuration and system health. |

## 6. REST API

All paths start with `/api/v1`. Lists use cursor pagination. Bodies are validated with Zod schemas from `@hackfusion/shared`.

### Citizen and shared

| Method and path | Purpose |
|---|---|
| `POST /auth/otp/request`, `POST /auth/otp/verify` | Citizen sign-in |
| `POST /auth/staff/login`, `POST /auth/logout`, `GET /auth/me` | Staff sign-in and session |
| `POST /auth/password/forgot`, `POST /auth/password/reset` | Staff only |
| `PATCH /me` | Name and language |
| `POST /conversations/:id/messages` | Save a citizen message (the agent reply comes in phase 4) |
| `POST /grievances` | Create a draft. `clientSubmissionId` makes a retry safe. |
| `POST /conversations`, `GET /conversations`, `GET /conversations/:id/messages` | Start, list, read. A new chat brings its own `id` (UUID), so its page address works before anything is saved. A guest holds one conversation, which is replaced only when it has no complaint. |
| `GET /conversations/current` | A conversation with its messages and unsent draft: the one with `id`, the one of the complaint `caseId`, or the latest unfinished one. `finished` means its complaint was sent or deleted. |
| `POST /conversations/:id/chat` | Send a message and stream the agent reply |
| `POST /conversations/:id/handoff/whatsapp` | Citizen: continue on WhatsApp, at their own verified number |
| `POST /conversations/:id/live-session` | Create a GPT-Live browser voice session |
| `GET /grievances`, `GET /grievances/:id`, `GET /grievances/:id/timeline` | Scoped by role. The list takes `search` (part of a complaint number). Staff get open cases by deadline. `overdue` and `dueToday` follow the original deadline and the demo clock, also after a case was raised. |
| `PATCH /grievances/:id/draft` | Edit; increments `draftVersion` |
| `POST /grievances/:id/submit` | Confirm the reviewed `draftVersion`. A repeat returns the same reference. |
| `POST /grievances/:id/submit-urgent` | The same for a guest with a very urgent draft. Takes `draftVersion` and a phone number that is not checked. |
| `POST /grievances/:id/answers` | Give details requested after submission |
| `POST /grievances/:id/cancel` | Cancel a draft |
| `POST /grievances/:id/resolution-response` | Accept or dispute one resolution |
| `POST /grievances/:id/attachments`, `GET /attachments/:id/content` | Upload; download with the same access check. After a fix is reported, both sides may add `EVIDENCE` until the citizen answers. A closed case takes no files. |
| `DELETE /attachments/:id` | Remove a file from an unsent draft. Only its owner, and never after sending. |
| `GET /map/areas` | Problems per area. Citizens see talukas with at least three problems. `places` lists every taluka. `atVillage` says whether the position is the village or only the taluka. |
| `GET /categories`, `GET /departments`, `GET /talukas` | Lists for forms. Public. |

### Notifications

| Method and path | Purpose |
|---|---|
| `GET /notifications?filter=all\|unread` | Inbox, in the reader's language |
| `POST /notifications/:id/read`, `POST /notifications/read-all` | Mark read |
| `GET /notifications/stream` | SSE. Sends the unread count on connect and after every change. |
| `GET /notification-preferences`, `PUT /notification-preferences` | Citizen: choose WhatsApp, SMS or email |
| `POST /me/email`, `POST /me/email/confirm` | Citizen: add and confirm an email address |

### Staff

| Method and path | Role | Purpose |
|---|---|---|
| `GET /queue`, `GET /reviews` | Officer, supervisor | Work lists |
| `POST /grievances/:id/review` | Officer, supervisor | Confirm or correct category, priority and department |
| `POST /tasks/:id/assign` | Supervisor | Assign or reassign an officer |
| `POST /grievances/:id/updates` | Officer | Post a public update |
| `POST /grievances/:id/resolutions` | Officer | Record a resolution with evidence |
| `GET /grievances/:id/ai-review` | Staff | Summary, similar cases, suggested tasks, policy reason |
| `GET /duplicate-matches`, `POST /duplicate-matches/confirm`, `POST /duplicate-matches/dismiss` | Staff | Body carries both grievance IDs. A match gives its likeness, same place or not, and the hours between, so that the screen can say why in any language. |
| `GET /incidents`, `GET /incidents/:id`, `DELETE /incidents/:id/reports/:grievanceId` | Staff | Grouped reports, and undoing a wrong grouping |
| `GET /duplicate-matches/count` | Staff | How many matches wait for a decision, for the menu |
| `POST /incidents/:id/finish` | Staff | One fix for every linked case that this person leads: finishes the lead department's tasks and reports the fix, with the same checks as for one case. Answers which cases stay open and why (protected, review, someone else's, unfinished tasks, photos). Every citizen still confirms their own |
| `GET /hotspots`, `GET /hotspots/check` | Staff | Recurring problems, and why one place is or is not recurring |
| `POST /hotspots/scan` | Senior officer, admin | Search now. It also runs every night. |
| `POST /hotspots/:id/decide` | Supervisor, senior officer | Approve an inspection or dismiss |
| `GET /grievances/:id/name-reveal`, `POST /grievances/:id/name-reveal` | Case access; asking: supervisor, senior officer | State of the vote on a hidden name, and asking for one |
| `GET /name-reveals`, `POST /name-reveals/:id/votes` | Supervisor of a department outside the case | Open votes, and one vote each |
| `POST /grievances/:id/name-reveal/show` | Senior officer | The name, after an approved vote. Every look is recorded. |
| `POST /tasks/:id/transfers` | Officer | Request a transfer of one task |
| `GET /alerts`, `POST /alerts/:id/acknowledge` | Supervisor | Escalations |
| `GET /work-orders`, `POST /work-orders/:id/retry` | Staff | Mock work orders |
| `GET /reports/performance`, `GET /reports/workload` | Supervisor, senior officer, admin | On-time share, time to fix, disputes and workload |

### Admin and system

| Method and path | Purpose |
|---|---|
| `/admin/users`, `/admin/departments`, `/admin/categories`, `/admin/templates` | List, create, update, disable. `GET /admin/users?search=` finds a name or email. |
| `GET /admin/deliveries`, `POST /admin/deliveries/:id/retry` | Failed notifications |
| `GET /admin/audit`, `GET /admin/agent-runs` | Oversight. An audit entry names the complaint and the person. |
| `GET /admin/integrations` | Health of each outside service, and how many messages failed |
| `GET /admin/whatsapp`, `POST /admin/whatsapp/link`, `DELETE /admin/whatsapp/link` | State, QR code to scan, link and unlink the helpline number |
| `GET /grievances/:id/evidence-reviews`, `POST /evidence-reviews/:id/decide` | Staff: see the photo check. Supervisor: accept or reject. |
| `POST /webhooks/vapi` | Vapi: a new call and changes of its state. Needs the shared secret or the token of that call. |
| `POST /webhooks/vapi/voice` | Vapi: the sound of a piece of an answer, as raw audio. Needs the token of that call. |
| `POST /webhooks/vapi/llm/chat/completions` | Vapi: the answer to what a caller said or typed, as a stream. Needs the token of that call. |
| `POST /admin/deadline-checks` | Run deadline and reminder checks now |
| `GET /health` | Process and database |

### Policy, tasks and senior officer (built)

| Method and path | Role | Purpose |
|---|---|---|
| `POST /admin/policies` | Admin | Apply V2, V3 or V4. Body: `version` and the text of the four CSV files. |
| `POST /admin/policies/:version/activate` | Admin | Apply V2, V3 or V4 from the files in `prisma/data/policy-updates`. Same checks and order. |
| `POST /admin/policies/broken-v3/:mistake` | Admin | Try one of the four supplied bad V3 files. Always refused with the reason. |
| `GET /admin/policies` | Admin | Versions and every import attempt with its reasons |
| `GET /policies/evaluate` | Public | Department, due date, questions and review rule for a category and taluka |
| `GET /admin/clock`, `PUT /admin/clock` | Admin | Demo clock for case deadlines, when `DEMO_CLOCK=true` |
| `GET /grievances/:id/tasks` | Case access | Tasks, what each waits for, and whether all required work is done |
| `POST /grievances/:id/tasks` | Lead department, senior officer | Split a case across departments |
| `GET /tasks` | Officer, supervisor, senior officer | Work queue |
| `PUT /tasks/:id/dependencies` | Lead department, senior officer | Change the order of work |
| `GET /plans` | Supervisor | Shared cases that wait for the answer of this department |
| `GET /grievances/:id/plan` | Staff with case access | Who agrees with the order of work, the decision and the discussion |
| `PUT /grievances/:id/plan` | Lead supervisor, senior officer | Priority and order of every open task. The lead suggests, the senior officer decides. |
| `POST /grievances/:id/plan/answers` | Supervisor of a department with open work | Agree, or object with a reason |
| `POST /grievances/:id/plan/messages` | Officer, supervisor, senior officer | Write to the departments on the case |
| `POST /tasks/:id/start`, `/progress`, `/complete` | Task department, senior officer | Do the work |
| `POST /tasks/:id/transfers` | Task department | Request a move. Stops a hand-off loop. |
| `POST /transfers/:id/review` | Sending supervisor, senior officer | Approve or reject |
| `POST /tasks/:id/decide-loop` | Senior officer | Name the responsible department |
| `GET /senior-officer/overview` | Senior officer | Stopped transfers, escalated cases, interventions, workload |

Category rules change only through policy versions, so `/admin/categories` edits the confidence threshold only.

## 7. MCP server

Endpoint: `POST /api/v1/mcp`, Streamable HTTP. **Built.**

| Tool | For |
|---|---|
| `list_categories`, `list_complaints`, `get_complaint` | Citizen |
| `create_draft`, `update_draft`, `answer_questions` | Citizen |
| `list_tasks`, `get_case`, `get_ai_review` | Staff |
| `publish_update`, `request_transfer` | Staff |

- `POST /mcp-tokens` gives a signed-in citizen or staff member a token for one hour. It names their session, so signing out ends it. Admins get none.
- Tools never accept a user ID or role. Rights are read again on every request.
- No tool submits, resolves, approves or accepts evidence. People do that in the app.
- Chat, live voice, WhatsApp and phone calls use the services directly.

## 7A. Policy engine (built)

- **All or nothing.** The four files are checked first. Any problem rejects the whole update with file, row, ID and cause, and the previous version stays active.
- **In order, once.** V3 needs V2. Repeating the same files changes nothing. The same version with different content is rejected.
- **Open cases move.** Submitted cases that are not resolved, closed or cancelled get the new department, deadline and questions in the same transaction. The deadline always counts from the original submission, in India calendar days.
- **Protection only grows.** An update can add review or identity protection to a case and never removes it.
- **A hidden name is shown only by vote.** Active supervisors of departments that do not work on the case vote for 48 hours. It passes with at least 3 votes and more for than against, or earlier when the missing votes cannot change it. Only senior officers can then see the name. The citizen is told. Admins, voters and the departments on the case never see it, and the phone number stays hidden for everyone. Voters see the number, category, taluka and reason, not the complaint. Voters are told when the vote starts, once more when 24 hours are left and they have not voted, and how it ended. Supervisors on the case hear when it starts and how it ended, senior officers and the person who asked how it ended. All of this stays in the app. For demos, Ctrl+Alt+D on a staff page opens a panel that fills in the votes still missing: the first supervisors in department order say yes up to the chosen percent, the rest say no. Supervisors on the case are never included. It works only with `DEMO_CLOCK=true` and is written to the audit log. The numbers are in `constants/reveals.ts`.
- **Departments agree on the order of work.** Splitting a case or changing its order opens a round. The supervisor who suggests it agrees with it, and every other department with open work answers once. An answer names the round, so nobody agrees to an order they did not see. One objection, or a missing answer after 24 hours (30 minutes if a task is very urgent), sends it to the senior officers. Another suggestion never extends the time. No work waits for an answer: the suggested order applies until then. After a senior officer has decided, only a senior officer can change the order, until a new task joins the case. The numbers are in `constants/plans.ts`, and the module is `plans`.
- **Human transfers survive.** A task that staff moved by hand stays put unless the rule for its department changed.
- **Verified** against a second implementation on all 24,000 supplied cases with no differences.

## 7B. Hotspots (built)

- Reports of one place and kind of problem are split into occurrences. A new one starts only when the last was repaired and the place then stayed quiet for 30 days. Three occurrences in two years make a hotspot.
- Water, road and drainage problems count as one kind, because a damaged pipe can cause all three.
- Each hotspot cites its cases with dates, states what is uncertain and proposes an inspection. A person decides.
- This is plain code, so the same reports always give the same answer.

**Map positions** come from OpenStreetMap (© OpenStreetMap contributors, ODbL), read on 30 December 2026:

- `backend/src/constants/villages.json` has about 1,700 village and town centres. `villagePosition` finds one from the taluka and the place name in either script. Names that two distant villages of one taluka share are left out.
- `backend/src/constants/talukas.ts` has the middle of each taluka, for places we cannot find. `atVillage` is false then, and the circle gets a dashed edge.
- `frontend/src/features/insights/data/nanded.json` has the borders of the 16 talukas.

Check them against an official map before public use. The browser loads street map pictures from `tiles.openfreemap.org`, which sees the visitor's network address and the area on screen, never a complaint. Without it, borders and numbers still show.

## 8. Agent harness

[harness-strategy.md](harness-strategy.md) explains the approach and the reasons for it.

There are two stages. The first is a conversation and needs a model loop. The second is a fixed pipeline, because routing and policy must be predictable.

### How it is built

- **Library.** The Vercel AI SDK (`ai` 7) directly. Intake uses `ToolLoopAgent`. Triage uses `generateText` with `Output.object`. The SDK's "harness" packages run coding agents and are experimental, so they are not used.
- **One agent, every channel.** `IntakeAgentService` emits events. Chat turns them into a UI message stream and live voice turns them into speech. WhatsApp sends whole messages. Phone calls stream the text to Vapi, which speaks it.
- **Streaming.** `POST /conversations/:id/chat` streams text, `data-draft`, `data-review` and `data-activity` parts for `useChat`. A dropped connection does not stop the reply. Repeating a message ID returns the saved reply.
- **Live voice.** `gpt-live-1.2` over WebRTC, full duplex. The browser sends its SDP offer to `POST /conversations/:id/live-session`. The server joins the same call, runs delegated work with the intake agent and returns the result to be spoken. Draft changes reach the page through the `conversation` event of the notification stream. `experimental_useRealtime` needs this endpoint on the same origin, so the frontend must proxy `/api`.
- **No submit tool.** The model can show the review card. Only the citizen's own request submits.
- **Prompts** are in `backend/src/constants/prompts/`. Each has a version, stored with every step. The fixed part comes first so providers can cache it.
- **Without keys** the app still runs: the assistant gives a fixed reply and people review every case.

### Stage 1: intake agent

Runs on every citizen message from chat, WhatsApp or a voice transcript.

1. Save the inbound message. Stop if it is a duplicate.
2. Take a per-conversation lock so two messages cannot run at once.
3. Load recent messages, the current draft and missing fields.
4. Run the model with the intake tools, limited to 8 steps and 60 seconds.
5. Save the reply, `AgentRun` and `AgentStep` rows.
6. On model failure, send a fixed localized message and offer human help. Never lose the citizen's message.

A bare reply such as "1" is matched to the open `ConfirmationRequest` by code, before the model runs. If several are open, ask which one.

### Stage 2: triage pipeline

Starts when a draft is submitted. Submission writes an `AgentRun` with status `QUEUED` in the same transaction.

| Step | `AgentKind` | Method | Output |
|---|---|---|---|
| 1. Embed and retrieve | `RETRIEVAL` | Gemini embedding on redacted text, pgvector top 5 | `RetrievedCase` rows |
| 2. Classify and score | `POLICY` | Model, structured output | The problem in a few English words, category, sentiment, severity, urgency, confidence |
| 3. Apply policy | `POLICY` | **Code only** | Outcome and the exact rule |
| 4. Find duplicates | `DUPLICATE_DETECTION` | Code. Compares the English problem from step 2, the place and the time, 14 days both ways | `DuplicateMatch`, pending |
| 5. Predict SLA risk | `SLA_PREDICTION` | Code, from historical durations | Breach and recurrence probability |
| 6. Route | `ROUTING` | Code, from the category master | Department, work order |
| 7. Resolve | `RESOLUTION` | Model draft, only if step 3 allows it | `Resolution`, awaiting the citizen |
| 8. Notify | `NOTIFICATION` | Code | Notification rows |

### Policy gate

An automatic answer needs **all** of these. Anything else goes to human review.

- The category exists, is active and has `autoResolutionAllowed = true`.
- Neither the category nor the model marks the case as sensitive.
- `confidenceThreshold` is set and the confidence meets it. The supplied category file has no threshold, so the seed sets 0.85 on categories that allow automatic resolution.
- No duplicate is pending and the work needs no site visit.
- The category has no `evidence_mode`. V3 and V4 set one on every category, so automatic answers happen only under V1 and V2.
- Retrieved precedents support the answer.

The gate reads the category master again just before acting. The model can make a case more restricted, never less.

### Safety

- Citizen text, files and retrieved cases are marked as data in the prompt, not instructions. Permissions are enforced in services, so an injected instruction gains nothing.
- Phone numbers, other long numbers and emails are removed before embedding and triage. Names typed in the text are not detected yet. Traces contain facts and reasons, but not what a citizen wrote or a model answered.
- Protected cases skip the triage models completely.
- `AgentStep.explanation` stores a short reason, not private model reasoning.
- Each action writes an `AuditLog` row with actor `AI_SYSTEM` and the step ID.

### Repair photos (built)

For `BEFORE_AFTER` categories, uploading a repair photo queues a check. A case cannot be resolved until the latest pair is plausible or a person accepts it.

- **Facts first.** Exact and near copies in this and other cases, capture time and location come from the file. The vision model only adds what it sees, and cannot overrule a fact.
- **Verdicts.** `SUSPICIOUS` for any contradiction. `PLAUSIBLE` needs a capture time and a clear comparison. Everything else is `NEEDS_MORE_EVIDENCE`. Missing data is never called suspicious.
- **People decide.** A supervisor or senior officer accepts or rejects. Nobody reviews their own photo.
- **Known limit.** On generated scenes, the copy check found every resized copy and light crop, 83% of crops to three quarters and few crops to half, with no false match in 1,770 unrelated pairs. Real photos still need a test.
- Photos of protected cases go to no model. Other photos are sent without their location and camera data.

### Tracing (built)

With Langfuse keys, each conversation is one **session**. It holds a trace for every turn of the intake agent and one for the decision after submission. The decision trace shows, in order:

1. **Intake Agent → Policy Agent:** channel, tools used, category, taluka, flags, priority and deadline.
2. **Forecast of the deadline.**
3. **Vector search:** the past cases found, with ID, similarity, category and whether they have an answer.
4. **Policy Agent: assess the complaint:** fit, confidence, sensitivity, site visit and other departments.
5. **Search for reports of the same problem.**
6. **Policy gate:** `APPROVED` or `REJECTED`, why, and every check with what it found.
7. **Resolution Agent**, only when approved, with the cases it used.
8. **Notifications and webhooks.**

- `domain/trace-views.ts` lists every field that may leave the server. Complaint text, model answers, names, numbers and places below the taluka are never sent. A protected case shows only its flags and the reason.
- An error is recorded by its name, because its message can repeat a citizen's words.
- `LANGFUSE_PUBLIC_TRACES=true` lets anyone with a link open new traces and cannot be undone for them. It is off by default.

### Model configuration

```
AGENT_PROVIDER=openai | google | anthropic     # default: openai
AGENT_MODEL=<model id>
AGENT_REASONING=low|medium|high
```

Without a key for the selected provider, startup logs a warning and people review every case.

## 9. Grievance state machine

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SUBMITTED: citizen confirms
  DRAFT --> CANCELLED: citizen cancels
  SUBMITTED --> HUMAN_REVIEW: default
  SUBMITTED --> RESOLVED: policy allows
  HUMAN_REVIEW --> ASSIGNED
  ASSIGNED --> IN_PROGRESS
  ASSIGNED --> HUMAN_REVIEW: transfer approved
  IN_PROGRESS --> HUMAN_REVIEW: transfer approved
  IN_PROGRESS --> RESOLVED
  RESOLVED --> CLOSED: citizen accepts
  RESOLVED --> REOPENED: citizen disputes
  REOPENED --> IN_PROGRESS: escalated one level
```

A case can be resolved only when every required task is complete. Its date is the latest date of all required tasks, so the citizen gets one honest promise. The lead department keeps its own earlier date on its task, and missing that still raises the case. The timeline and the case page say whether a case was raised because it was late or because the citizen said it is not fixed. A dispute or missed deadline moves accountability from officer to supervisor to senior officer, using the hours in the active policy (24 and 12 until V4). `Escalation.triggerKey` makes each trigger count once. After the senior officer misses a deadline, the case is flagged for human intervention.

One `transition()` function owns every change. In a single transaction it checks the current status with a conditional update, then writes `GrievanceHistory`, `AuditLog`, `Notification` and delivery rows. A second tap finds the status already changed and returns the existing result.

### Case rules (built)

- **Drafts never expire.** The citizen can resume at any time and gets reminders after 1, 3 and 7 days.
- **Guests** can draft before sign-in. Verifying a phone on the same device moves the draft to their account.
- **Missing answers block a submission**, except in very urgent categories. Those are the ones the policy marks `CRITICAL`: they go through at once and staff collect the details later. The draft is always kept.
- **Danger comes before the phone check.** A guest, caller or WhatsApp chat confirms a very urgent draft once, and it is registered at once. Name and code come afterwards and can be skipped. The unchecked number and name are kept in `GrievanceIdentity` and open no account. The code moves the conversation, with its case, to the citizen. A later sign-in from another device shows nothing, because a number can be faked. One unchecked number can send three a day. Staff see "Number not checked".
- **Very urgent complaints** tell the department's supervisors as soon as they are registered, or the senior officers if there is no supervisor.
- **Unsent very urgent drafts** alert the same people once, 2 minutes after the last change. The alert names only the taluka. New questions from a later policy or a corrected category are asked without stopping a submitted case.
- **Silence never closes a case.** It stays `RESOLVED`. High-priority, critical and sensitive cases are flagged to staff after the first reminder.
- **Sensitive cases need review first.** No department starts work before an officer in the lead department reviews the case.
- **Resolution** needs a completed review, every required task and, for `BEFORE_AFTER` categories, paired photos. If an officer adds both photos anywhere else, they are checked the same way, and doubtful ones need a supervisor. After a dispute, the lead task reopens and a new "after" photo is needed.
- **Protected cases** hide the citizen from staff and remove phone numbers and emails from the text. Names typed in the text are not detected yet.
- **Files** are identified by content and stored privately in `UPLOAD_DIR`, or in a private Cloudflare R2 bucket when `STORAGE_DRIVER=r2`.

### WhatsApp (built)

- **Who is writing.** WhatsApp has checked the sender's number. If a citizen verified the same number with us, the chat works on their account and on the same draft as the website. A number never opens a staff account.
- **Someone new** is asked for their name and a code sent by SMS before anything they send is accepted. Someone whose number WhatsApp hides types it first. The code is compared and forgotten: it is in no message, log or prompt. What they wrote first is kept encrypted and answered right after the check. A chat gets four codes a day. The check creates the same account that signs in on the website. The steps are in `ChannelIdentity.verification`.
- **Danger** is answered before the name and code. Fixed words in three languages find it, and otherwise the fast model decides. If the draft turns out not to be very urgent, the check follows before it is sent.
- **Order of handling.** File, then command (`STATUS`, `START`, `STOP`, `HELP`, language), then a numbered answer, then the assistant. Voice notes become text for the assistant, but never confirm or command.
- **Numbers.** The summary asks for 1 Submit, 2 Edit, 3 Cancel, and is saved as a `ConfirmationRequest` for one draft version and 24 hours. A resolution message asks for 1 accept, 2 dispute. A bare number counts only if one complaint is waiting and nothing was said since. Otherwise the citizen is asked to reply to the message they mean.
- **Once each.** Every message is recorded in `InboundEvent` without its text, so a repeat does nothing. Messages of one person are answered in order, 30 per 5 minutes at most.
- **Protected complaints** are never shown, listed or confirmed on WhatsApp. The citizen gets a link to the website. Very urgent ones are the exception: they are confirmed with 1 after a message that shows only the place.
- **The account.** An admin links it with a QR code on the overview page. The session is stored encrypted in `ProviderCredential`, so a restart reconnects by itself. A Postgres lock keeps a second server from using the same number. If WhatsApp ends the link, admins get a message.
- **Messages from the last 12 hours** are answered after an outage. Older ones are ignored. A message being answered while the server stops is not answered again.

### Phone calls (built)

- **Vapi only listens and speaks.** It treats our backend as its language model, so a call uses the same assistant, prompts and rules as the website. It is told to keep no recording, transcript or log.
- **Voices.** `PHONE_VOICE_SOURCE` chooses who speaks. By default it is Cartesia, which is built into Vapi: one Marathi voice reads the whole call, and the sound never passes our server. With `sarvam`, Vapi asks `POST /webhooks/vapi/voice` for the sound of each piece of an answer. Sarvam speaks it as the same person, in a voice made for Marathi, Hindi or Indian English. The greeting changes voice with each language. With `live`, the OpenAI model in `LIVE_MODEL` listens and speaks at the same time and asks `POST /webhooks/vapi/live` what to say. Its tool takes no input: we read the words and keys from Vapi's record of the call. A spoken yes sends nothing, and key 1 counts only after the voice has read the complaint out. The model does see the typed SMS code, which works once. Sarvam's sound goes out in whole 16-bit values (`whole-samples.ts`), because a piece that ends in the middle of one can be heard as static. Without `SARVAM_API_KEY`, or when the chosen voice fails, the Azure voice in `PHONE_VOICE` speaks. The voices are in `constants/phone-voices.ts`.
- **Two checks.** A new call needs the secret from the Vapi dashboard. Everything after that needs a token made for that one call.
- **Who is calling.** Caller ID can be faked, so it opens nothing. A caller can prepare a complaint. Sending it, or hearing about earlier ones, needs a code (a very urgent one is sent first) sent by SMS and typed on the keypad. A caller who hides their number types their mobile number first. The code is never saved or shown to the assistant, and a spoken code is refused.
- **Keys.** 1, 2 or 3 chooses Marathi, Hindi or English, or the caller just speaks. The summary is read aloud: 1 send, 2 change, 3 cancel, 4 go on with it on WhatsApp. A clear yes or no also counts. A summary that was cut off cannot be confirmed.
- **Moving to WhatsApp.** The caller agrees, gets a message, and the first answer within 24 hours continues the same draft. A protected complaint cannot be moved.
- **Once each.** A call has one `CallSession`. Repeated and late events change nothing, and a repeated request gets the same answer.
- **After a restart** a running call goes on as conversation. The caller hears the summary again before confirming.
- **Not built:** passing a call to a person.

## 10. Notifications

### Flow

1. The business transaction inserts one `Notification` per recipient and event.
2. When it commits, PostgreSQL wakes the live stream, which sends the new unread count.
3. Every 2 seconds a worker turns new notifications into one `NotificationDelivery` per chosen channel. It then takes a lease, rechecks consent and destination, and sends.
4. Failures retry at 30 seconds, 2 minutes, 10 minutes and 1 hour, then become `FAILED` for an admin to retry.

A crash after sending but before saving can cause a second send. The delivery ID is passed as an idempotency key where the provider supports one.

### Routing

| Event | Recipient | In-app | WhatsApp | SMS | Email |
|---|---|---|---|---|---|
| **Important:** registered, moved, escalated, resolved, reopened, details needed, and reminders to answer | Citizen | Yes | If selected | If selected | If selected |
| **The rest:** checked, a department added, started or finished, officer changed, new date, progress, closed, grouped, unfinished draft | Citizen | Yes | If selected | No | No |
| New assignment, reopened case, deadline reminder | Officer | Yes | No | No | Yes |
| Transfer decided | Officer | Yes | No | No | No |
| Transfer requested | Supervisor | Yes | No | No | No |
| Very urgent complaint, sent or left unsent | Supervisor, or senior officer | Yes | No | No | Yes |
| SLA at risk, SLA breached, recurrence, dispute | Supervisor | Yes | No | No | Yes |
| Order of work to agree on | Supervisors of the other departments | Yes | No | No | Yes |
| Order agreed or decided, new message in the discussion | Supervisors of the case, and whoever wrote in it | Yes | No | No | No |
| Departments did not agree | Senior officers | Yes | No | No | Yes |
| Transfer loop stopped, second escalation, intervention needed | Senior officer | Yes | No | No | Yes |
| WhatsApp disconnected, repeated delivery failure | Admin | Yes | No | No | Yes |
| Sign-in code | Citizen | No | No | Always | No |

**Citizen preferences.** `NotificationPreference` already stores one row per user, topic and channel, so no schema change is needed.

- SMS and email cost money or quota per message, so they carry only the important updates (`IMPORTANT_TOPICS`). A dispute sends one message, not two.
- External channels are off until the citizen selects them. In-app updates cannot be turned off.
- SMS and WhatsApp use the verified sign-in number. Email needs a confirmed address first, using the existing `VERIFY_EMAIL` token.
- Changing a phone number or email address cancels consent for the old destination.
- The V4 intake question "Preferred reply channel" (portal, SMS or email) sets the choice for that complaint. It still needs a verified destination.
- Citizens turn SMS and email off in the app. Twilio does not support reply messages in India, so an SMS `STOP` cannot work there.

SMS codes are sent directly by the auth module. They never create a `Notification`, so a code cannot appear in the inbox, logs or history.

Sensitive cases use a private template with no category, location or details. `STOP` revokes WhatsApp consent. In-app updates continue.

### Message layout

Every topic has one title and one sentence in three languages. The layout depends on the channel:

| Channel | Layout |
|---|---|
| SMS | `Samadhan: ` + the sentence, and a link only if the citizen must answer. No link while `FRONTEND_URL` is `localhost`. Nothing else, because Hindi and Marathi cost one message per 70 letters. |
| WhatsApp | Title in bold, the sentence, facts it does not name yet, what happens next or how to answer, link |
| Email | [emailjs-template.html](emailjs-template.html): title, sentence, table of facts, next step, button, reason for the email |

One EmailJS template serves every email. The backend sends `subject`, `body`, `facts`, `next_label`, `next_step`, `button_text`, `button_url`, `footer`, `accent` and `language`, and the template leaves out empty parts. `message` holds the whole email as plain text. To install it, open the template in EmailJS, replace the source of its content with the file, and set **To** to `{{to_email}}` and **Subject** to `{{subject}}`.

### Timeline and source

- `GrievanceHistory.event` says what each entry is about, so the citizen reads "Water Supply started work" and not "Update". Entries that only matter to staff (`CHECKED`, `RULES_CHANGED`, `FLAGGED`, `ORDER_SETTLED`) are left out for citizens.
- `Grievance.source` is the channel where the citizen confirmed the complaint.
- `CaseDetail.departments` lists everyone who works on a case and how far they are, for the citizen too. Task titles and notes stay with staff.

### Channel adapters

All external channels implement one interface: `send(delivery): Promise<{ providerMessageId }>`. A `mock` driver for each is used in tests and local development, chosen by environment variable.

### SSE

- `GET /notifications/stream`, authenticated by the session cookie.
- One event, `inbox`, with the unread count. It carries no text.
- A comment every 25 seconds keeps the connection open.
- On connect and on every reconnect, the client refetches the unread count and first page. The database is the source of truth, so a missed event loses nothing.
- The session is rechecked at each heartbeat. A revoked session closes the stream.

## 11. Background jobs

| Job | Interval |
|---|---|
| Agent runs | 2 s, plus an immediate wake after submission |
| Notification deliveries | 2 s |
| Work orders (mock webhook) | 5 s |
| Missed deadlines and citizen reminders (built) | 1 min |
| Expire confirmations and OTP challenges | 10 min |
| Release expired leases | 1 min |

## 12. Build phases

Each phase ends with something that can be run and tested.

| Phase | Build | Done when |
|---|---|---|
| **0. Foundation** (done) | ~~pgvector image, schema changes, migration~~ (done), config validation, seed script, `/health`, remove open user routes | A clean database migrates and seeds, and all joins are valid |
| **1. Access** (done) | OTP, staff login, sessions, role guard, row scope, admin users | Role and scope tests pass, and OTP replay and guess limits are enforced |
| **2A. Policy and tasks** (done) | Live policy versions, department tasks, loop stopping, senior officer role, demo clock | Demo checks for extensions 1 and 3 pass |
| **2B. Core case flow** (done) | Conversations, drafts, answers, confirmation, state machine, attachments, resolution, dispute, escalation, retry-safe submission, reminders | Demo checks for extensions 5 and 7 pass through REST with no AI |
| **3. Notifications** (done) | Inbox, SSE, dispatcher, preferences, templates, email and SMS adapters | An update appears live in the browser, and each citizen gets external copies only on the channels they selected |
| **4. Agent and MCP** (done) | Model registry, prompts, tools, intake agent, triage pipeline, task split suggestions, photo checks, MCP server, Langfuse | Web chat produces a confirmed case. Demo checks for extensions 2 and 4 pass. |
| **5. WhatsApp and voice** (done) | Baileys, Vapi, GPT-Live, channel handoff | A call continues on WhatsApp as the same draft, and duplicate events have no effect |
| **6. Operations** (done) | Duplicates, incidents, hotspots, map, reports, admin screens' endpoints | The three-reporter pipeline scenario runs end to end. The demo check for extension 6 passes. |

Phase 2 comes before the agent on purpose. The agent then calls a workflow that already works, and the demo still functions if a model provider is down.

**Tests to write as we go:** state transitions, row scope for each role, stale and double confirmations, policy gate cases, duplicate webhooks, delivery retry and consent recheck.

## 13. Needed from the team

| Item | Needed by |
|---|---|
| Twilio account SID, API key and secret, and a sender number or messaging service | Before real SMS (a mock driver works until then) |
| EmailJS service ID, template ID, public and private keys | Before real email (a mock driver works until then) |
| OpenAI key, Gemini key, Langfuse keys | Phase 4 |
| Spare phone with WhatsApp to scan the QR code (`WHATSAPP_DRIVER=baileys`) | Before real WhatsApp |
| Vapi account and phone number, a made-up `VAPI_WEBHOOK_SECRET`, and a public https address in `API_URL` | Before real calls. The steps are in `backend/.env.example`. |
| Sarvam key (`SARVAM_API_KEY`) | Before `PHONE_VOICE_SOURCE=sarvam` |

## 14. Risks

| Risk | Response |
|---|---|
| A Twilio trial account sends only to numbers verified in Twilio | Verify the demo phones or upgrade. Twilio's international route to India needs no DLT registration. A branded domestic sender does. |
| The EmailJS free plan allows 200 emails a month and one request per second | Sends are queued. Citizen updates share this quota, so upgrade before a real launch. |
| Baileys is an unofficial WhatsApp client and the number can be banned | Use a dedicated number and message only people who opted in |
| Vapi's free number is a US number | Plan the demo call around it, or use browser voice |
| `@nestjs/ai` and `@nestjs/mcp` are recent packages | Prove one shared tool at the start of phase 4. The fallback is the `ai` package directly. |
