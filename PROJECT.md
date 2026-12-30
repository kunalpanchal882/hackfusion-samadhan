# Samadhan · HackFusion grievance helpline

**A citizen can start a complaint by phone in Marathi, Hindi or English, add a photo on WhatsApp, and track the repair without creating a password or visiting the portal.** Staff see the same case, its evidence, the responsible department and the next deadline.

This is the implementation plan. The Bun workspace, shared TypeScript package, starter apps and [44-model Prisma schema](backend/prisma/schema.prisma) exist. The agent workflows, provider connections, dashboards and maps described below still need implementation. See [README](README.md) for workspace setup.

## The experience to demonstrate

Ramesh reports a broken pipe by phone. The assistant asks which locality is affected, how long the water has been off and how many households are affected. It asks permission to continue on WhatsApp. Ramesh sends a photo, corrects the locality and confirms the revised summary. Only then does he get a reference number and a deadline.

Two neighbors report the same outage through web chat and WhatsApp. An officer reviews the proposed match and groups the three tickets into one incident. The map shows **one repair affecting three reporters**. A supervisor receives an early warning if the repair may miss its deadline. After the officer uploads repair evidence, each reporter can accept or dispute the result independently. A dispute reopens that reporter's ticket.

## One end-to-end flow · agent harness

The harness is the NestJS code that supplies context, selects allowed tools, checks permissions and policy, saves results and records a trace. All channels use the same services. A channel can change mid-conversation without creating a second ticket.

```mermaid
flowchart TD
  A["Citizen · Marathi / Hindi / English"] --> B{"Entry channel"}
  B -->|Phone| C["Vapi · voice and keypad"]
  B -->|Browser voice| D["OpenAI GPT-Live · WebRTC"]
  B -->|Web chat| E["Next.js · Vercel AI SDK UI"]
  B -->|WhatsApp| F["Baileys socket · replies, media and location"]
  C & D & E & F --> G["NestJS harness · verify sender, deduplicate events, restore conversation"]
  G --> H["Vercel AI SDK intake · collect missing details, location and optional evidence"]
  H --> I["Save versioned draft · offer review on web, call or WhatsApp"]
  I --> J{"Citizen response"}
  J -->|Edit| H
  J -->|Cancel or expire| K["No submission or SLA"]
  J -->|Confirm current version| L["Issue reference · snapshot category policy and SLA"]
  L --> M["Gemini embeddings + pgvector · retrieve precedents and nearby recent reports"]
  M --> N["Evaluate sensitivity, identity protection, confidence and duplicate candidates"]
  N --> O{"Policy permits a verified automatic answer?"}
  O -->|Yes| P["Record supported routine resolution"]
  O -->|No or uncertain| Q["Human review · route to department, confirm matches and assign officer"]
  Q --> R["Work order · mock webhook and status updates"]
  R --> S["Monitor active cases · predict delay and recurrence"]
  S -->|At risk| T["Alert supervisor · intervene or reassign"]
  T --> R
  S -->|Work complete| U["Officer records resolution and evidence"]
  P & U --> V["Each citizen · in-app inbox and opted-in WhatsApp"]
  V --> W{"Individual response"}
  W -->|Accept| X["Close ticket"]
  W -->|Dispute| Y["Reopen ticket and retain prior resolution"]
  Y --> Q
  W -->|Awaiting reply| Z["Remain resolved pending confirmation"]
  G -.-> DB[("Prisma · PostgreSQL + pgvector")]
  G -.-> TR["Each agent step · redacted Langfuse trace and durable audit log"]
```

The storage and trace links apply throughout the flow. Run deadline checks periodically on all open tickets, including those waiting for review. Send individual updates on submission, routing, escalation, resolution and reopening. Smaller steps go to the app and WhatsApp only, because SMS and email cost money per message.

## Technology decisions

| Layer | Choice | Responsibility |
|---|---|---|
| Frontend | Next.js, React, Tailwind, Zustand, Zod, [Vercel AI SDK UI](https://ai-sdk.dev/docs/reference/ai-sdk-ui/use-chat) | Stream chat and typed UI events. Render a location picker, evidence uploader, editable draft, tracker or dispute card from an allowlist. |
| Backend | NestJS, TypeScript, [Vercel AI SDK Core](https://ai-sdk.dev/docs/agents/building-agents) | Use bounded agent loops and validated tools. NestJS owns authorization, state changes and retries. Share event types through `@hackfusion/shared`. |
| Browser call | [OpenAI GPT-Live](https://developers.openai.com/api/docs/guides/live) | Full-duplex speech over WebRTC. Delegate tasks to the same backend. Use optional camera input only with permission. Save evidence only on explicit capture. |
| Telephone | [Vapi](https://docs.vapi.ai/phone-calling) and [server tools](https://docs.vapi.ai/server-url/) | Receive calls, gather answers and invoke NestJS tools. The free demo number is US inbound. Indian 1800 provisioning is a separate deployment step. |
| WhatsApp | Vapi tool → NestJS → [Baileys](https://baileys.wiki/introduction) | A linked WhatsApp account sends the handoff. A persistent socket receives text, voice notes, media, locations and replies in the same conversation. |
| Authentication | Citizen mobile number and SMS OTP · staff email and password | Separate sign-in paths. Sign-in codes always go by SMS, whatever update channels the citizen chose. |
| Notifications | In-app inbox for all roles · WhatsApp, SMS and email for citizens by preference · email for staff | Store each update once per recipient. Dispatch external copies according to role, consent and topic. SMS uses Twilio and email uses EmailJS. |
| Case memory | [Gemini embeddings](https://ai.google.dev/gemini-api/docs/embeddings), Prisma and PostgreSQL with pgvector | Proposed model `gemini-embedding-2`. Request 1,536 dimensions explicitly for both historical and incoming complaints. Store the model name and re-embed both sets if it changes. |
| Observability | [Langfuse and OpenTelemetry](https://langfuse.com/integrations/frameworks/vercel-ai-sdk) | Correlate Vercel AI SDK calls, tool results, handoffs, failures, latency and usage with the local run and step IDs. |
| Maps and files | [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) with free [OpenFreeMap](https://openfreemap.org/) street maps, and private object storage | Display affected areas. Keep media behind authorized, short-lived access links. The map shows the OpenStreetMap credit. |

The general agent reasoning model is configurable. Gemini is the embedding choice and GPT-Live handles browser speech. Keep provider credentials on the server. Test Marathi, Hindi, English and mixed-language interruptions on both call paths before the demo.

## Sign-in and notification routing

| Role | Sign-in | In-app inbox | External updates |
|---|---|---|---|
| Citizen | Mobile number + SMS one-time password (OTP) | Draft review, reference, status, evidence requests, resolution and dispute results | Any mix of WhatsApp, SMS and email the citizen selects. Each needs consent and a verified destination. |
| Officer | Staff email + password | Assignments, transfers, reviews, deadlines and reopened cases | Email for actionable assignments and urgent reminders |
| Supervisor | Staff email + password | Breach risk, overdue work, recurrence and disputes | Email for escalations and unresolved alerts |
| Senior officer | Staff email + password | Stopped transfer loops, second-level escalations and cases needing intervention | Email for every new responsibility and missed deadline |
| Admin | Staff email + password | Import failures, integration health and access changes | Email for security and operational alerts |

**Citizen sign-in.** Normalize the phone number, send a short-lived code by SMS and verify it before creating a session or linking existing cases. An unverified caller can describe a new issue. For a phone-only journey collect the code through a private keypad step outside the AI transcript. In WhatsApp a new citizen writes their name and the SMS code in the chat, and the backend compares it before anything reaches the assistant. Never send the code to an agent, save it or log it in Langfuse. Limit sends and guesses, expire old challenges on resend and consume a valid code once. OTP verifies phone access. Draft submission still needs a separate confirmation.

**Staff sign-in.** Provision staff accounts with a role and appropriate department scope. Verify the password against its stored hash. Never grant staff privileges through citizen OTP signup. Reserve email recovery for staff.

**Inbox behavior.** Use a bell, unread badge and Updates page with All and Unread filters, mark-as-read and a link to the authorized case or task. Persist the inbox item even if external delivery fails. A WhatsApp read receipt does not mark the app item read. Use one deduplication key per recipient, topic and event. Retry only the failed delivery. If WhatsApp is off or disconnected, retain the in-app update and offer status by verified call. Use only the channels the citizen selected. Never switch to an unselected channel.

**Storage.** `Notification` is the inbox item and its `readAt` holds the in-app read state. `NotificationDelivery` records external attempts. `OtpChallenge` stores expiring sign-in codes, including for phones without an account, and counts guesses. Keep codes out of notification history.

## WhatsApp message playbook

Use a dedicated demo account and private one-to-one chats. Ask permission before a call-to-WhatsApp handoff and verify the linked recipient before showing case details. The examples below are application templates. Localize the whole conversation to Marathi, Hindi or English. Accept numbered text replies and equivalent phrases in the chosen language. [Interactive controls](https://baileys.wiki/messaging/interactive-messages) are optional.

| Trigger | Example outgoing WhatsApp text | Expected response or action |
|---|---|---|
| Call handoff | “Samadhan here. You asked to continue your call on WhatsApp. Reply 1 to continue or 2 to stop.” | Resume the linked draft or stop WhatsApp follow-up. |
| New chat | “Welcome to Samadhan. Before I take a complaint, I check your mobile number. Please write your full name. I will then send you a code by SMS.” | Verify name and code once. Then accept text, voice notes and files, and answer what they wrote first. |
| Missing location | “Where did the problem occur? Send the locality and a landmark, or share the location of the issue.” | Accept text or a pin. Ask the citizen to verify the affected area. |
| Optional evidence | “You can send a photo, video, document or voice note for draft {{draft}}. Reply SKIP to continue without files.” | Validate the file and attach it to the selected draft. |
| Upload result | “Added {{count}} file(s) to draft {{draft}}.” / “That file could not be saved. Please retry or reply SKIP.” | Acknowledge only after storage succeeds. |
| Review draft | “Draft {{draft}} · {{category}} in {{locality}}. {{safeSummary}}. Reply 1 Submit, 2 Edit or 3 Cancel draft.” | Submit the current version, ask what to change or cancel the draft. |
| Registration | “Complaint {{ref}} registered. Department {{department}}. Target date {{dueDate}}. Reply STATUS {{ref}} for updates.” | Send only after the ticket commits. |
| Assignment, transfer or progress | “{{ref}} · {{publicStatus}}. {{publicUpdate}}” | Return only citizen-visible updates. Keep individual references after grouping. |
| Escalation | “{{ref}} has been sent to a supervisor for follow-up. Your reference stays the same.” | Send after escalation occurs. A predicted delay alone does not trigger this message. |
| Resolution | “The department reports {{ref}} resolved. {{safeResolution}}. Reply 1 to accept or 2 if the issue continues.” | Bind the reply to this resolution. Reopen immediately on dispute and ask for optional feedback. |
| Closed or reopened | “{{ref}} closed after your confirmation.” / “{{ref}} reopened. You can send more details here.” | Preserve previous attempts and notify the assigned team in-app. |
| Sensitive or unverified case | “You have a private update from Samadhan. Sign in or call the helpline to review it.” | Override detailed templates. Omit identity, location, category, evidence and allegations. |
| STOP / START / HELP | “WhatsApp updates paused. Your complaints remain active.” | STOP revokes consent. START requests fresh consent. HELP shows the menu and human assistance. |

**Reply handling.** Match the verified sender and quoted message to one active request. If several are pending, ask which draft or ticket they mean. Never guess from a bare “1”. Expired or edited drafts require a fresh summary. Keep cancellation, opt-out and resolution disputes distinct. For a sensitive complaint, collect the decision through an authenticated private channel.

**Baileys adapter.** Pair once and protect [session credentials](https://baileys.wiki/authentication/session-management). Process each new inbound message in [`messages.upsert`](https://baileys.wiki/messaging/receiving-messages). Ignore outgoing echoes, groups and historical sync for action triggers. Deduplicate by account, chat and message ID. Map [WhatsApp identifiers](https://baileys.wiki/concepts/jids) to verified contacts. Track delivery receipts separately from citizen decisions. On disconnect, queue pending sends and alert the admin if re-pairing is needed.

## Six capabilities and their data

| Capability | Implementation rule | Main Prisma records |
|---|---|---|
| Conversational intake | Save the original transcript and optional media. Ask only for missing facts. Require explicit review before submission. | `Conversation`, `CallSession`, `Message`, `Attachment`, `GrievanceIdentity`, `Grievance`, `ConfirmationRequest` |
| Policy and privacy | Use the category master. Missing rules, low confidence, sensitive content or work requiring physical verification go to people. Apply identity hiding independently. A hidden name is shown only to senior officers, and only after supervisors of departments outside the case vote for it. | `GrievanceCategory`, `AgentStep`, `AuditLog` |
| Case memory | Retrieve top-k similar historical cases. Show rank, similarity, outcome and relevance. Precedents cannot override policy. | `HistoricalGrievance`, `RetrievedCase` |
| Duplicate grouping | Score meaning, locality and time. Require human confirmation before grouping. Preserve every reference, status, deadline and response. | `DuplicateMatch`, `Incident`, `GrievanceHistory` |
| Predictive intelligence | Compare elapsed time and remaining SLA with historical durations for similar categories and departments. Surface recurrence, risk factors and an actionable alert. | `AgentStep`, `EscalationAlert` |
| Autonomous actions | Assign, transfer, create mock work orders, notify and reopen disputed cases. Deduplicate external actions and retry failed deliveries independently. | `Department`, `WorkOrder`, `Resolution`, `Notification`, `NotificationDelivery` |

### Rules the backend must enforce

- **Identity and consent.** Require verified mobile access for citizens and staff credentials for administrative users. Caller ID alone cannot unlock prior cases. Ask separately about recording and WhatsApp follow-up. If WhatsApp is unavailable, read the draft aloud, accept voice or keypad confirmation and give the reference on the call. Offer a human handoff.
- **One draft, one submission.** Verify provider webhooks and deduplicate by provider event ID. Bind a one-use confirmation to its recipient, ticket, purpose, channel, expiry and draft version or resolution. Invalidate stale buttons after edits. Commit the transition, history, audit and outgoing jobs together. A second tap returns the existing result.
- **Human oversight.** Never auto-close sensitive cases, automatically reject complaints or determine legal liability. Recheck the current master before automatic action. Flag AI summaries, scores and image assessments as suggestions. Score priority from severity, urgency and people affected. Keep household counts distinct from population.
- **Evidence.** Validate file type and size, accept captionless media against the correct draft and retain the source message. A photo is optional. Keep raw media, contact details and exact locations out of public traces and routine notifications.
- **Accountability.** Record every AI action as `AI_SYSTEM` with model, time, confidence when applicable, concise explanation, policy rule, retrieved IDs and result. Record human overrides separately. Use a sanitized synthetic trace link for judges. Never publish private reasoning, raw transcripts or credentials.

## Role flow and sidebar design

Use one authenticated dashboard shell with role-specific navigation. The selected role determines the default page. The server must enforce the same permissions and row scope on every query, file, map and action.

```mermaid
flowchart TD
  A["Citizen · SMS OTP"] --> B{"Server checks role and scope"}
  S["Staff · email and password"] --> B
  B -->|CITIZEN| C["My complaints"]
  C --> C1["Start or resume draft → review → submit"]
  C --> C2["Track own ticket → add evidence → accept or dispute"]
  B -->|OFFICER| D["My queue"]
  D --> D1["Review assigned case → inspect evidence and policy"]
  D1 --> D2["Confirm incident match → update work order → propose resolution"]
  B -->|SUPERVISOR| E["Department overview"]
  E --> E1["Inspect SLA alerts and map → assign or escalate"]
  E1 --> E2["Review reopened cases and workload"]
  B -->|SENIOR_OFFICER| H["District overview"]
  H --> H1["Decide stopped transfers → name the responsible department"]
  H --> H2["Own second-level escalations → resolve or intervene"]
  B -->|ADMIN| F["Operations overview"]
  F --> F1["Manage departments, staff, category rules and imports"]
  F --> F2["Monitor delivery failures, audit events and traces"]
  C & D & E & H & F --> G["Location map · filtered by role and jurisdiction"]
```

**Sidebar order and actions** · The first item in each row is the landing page. Use badges for actionable counts. Put language, accessibility, profile and sign-out in the shared footer.

| Role and scope | Sidebar in display order | Key actions |
|---|---|---|
| Citizen · own records | My complaints · New complaint · Conversations · Area map · Updates · Preferences | Resume drafts, call or chat, correct a location, attach evidence, track deadlines, dispute a resolution, set language and channel consent. |
| Officer · assigned cases and authorized department review | My queue · Human review · Incident matches · Work orders · Area map · Reopened cases | Filter by due date, read the redacted summary, inspect retrieved evidence, confirm or dismiss matches, post progress, request transfer and upload repair proof. |
| Supervisor · own department | Overview · Department queue · Escalations · Team workload · Incident map · Disputes · Reports | Acknowledge alerts, reassign staff, approve transfers, investigate repeat failures and compare SLA performance by area. |
| Senior officer · all departments, casework only | District overview · Stopped transfers · Escalated to me · Needs intervention · All cases · Department workload · Hotspots · Area map | Name the department that must do a looping task, take over disputed or overdue cases after the supervisor, start or move any task, approve preventive inspections. No access to users, policies or system settings. |
| Admin · system configuration and oversight | Overview · Departments and jurisdictions · Users and roles · Category master and SLA · Data imports · District map · Notifications · Integrations · Audit and traces | Manage staff, validate policy changes, monitor ingestion and indexing, version templates, retry failed jobs and inspect redacted traces. Follow every submitted case and its timeline without changing it. Admin status alone does not reveal protected identities. |

**Shared case page.** Show reference, status, priority, assigned department and deadline first. Below that, use Overview, Timeline, Evidence, Related reports and Resolution tabs. Add a staff-only AI review tab with sentiment, confidence, policy reason, similar cases, risk factors and trace link. Show only actions valid for the current role and state.

### One complaint, several departments

Every submitted complaint has a primary task for its own category. When other teams must act, the lead department adds tasks under the same reference number. Each task has a category, and the active policy picks its department and deadline from that category and the taluka.

- **Order.** A task can wait for others. Road repair waits for the pipe, while the streetlight inspection starts at once. The system rejects tasks that wait for each other.
- **Priority.** Each task has its own. The AI suggests one with a reason and never goes below the policy. A task that others wait for is as urgent as they are. Very urgent tasks come first in every work list.
- **Agreement.** The lead department suggests the order. Each other department agrees or objects through its supervisor within 24 hours, or 30 minutes if a task is very urgent. Work goes on in the suggested order meanwhile. After an objection or missing answer, a senior officer decides, and that is final. The departments and the senior officer can talk on the case. The citizen does not see it.
- **Visibility.** Every department with a task sees the case and works only on its own task. The citizen sees one complaint with the progress of each task.
- **Completion.** The complaint stays open until all required tasks are complete.
- **Transfers.** Only the task moves, after the sending supervisor approves. Its deadline does not change. If it would return to a department that already passed it on without progress, transfers stop and a senior officer becomes responsible.

## Location map · where the problem occurs

Use the **incident location**, which may be far from the reporter's home or current phone location. Let callers name a taluka, locality and landmark. Browser and WhatsApp users can optionally share a pin and correct it before submission.

| Map element | Behavior |
|---|---|
| Filter bar | Date range, taluka, locality, department, category, status, priority and SLA risk. Apply the same filters to map totals and the accessible list. |
| Map layer | Start with locality clusters. Toggle between distinct incidents and individual reports. Count an ungrouped submitted ticket once. Exclude drafts and synthetic history from live totals. |
| Area selection | Open a side panel with area name, issue categories, open incidents, report count, oldest open case and at-risk count. Staff can drill into authorized tickets. |
| Citizen view | Own reports plus coarse, aggregated public issues. Suppress sensitive cases and small groups that could identify a household. |
| Staff view | Officers see permitted work, supervisors see their department and admins see district aggregates. Never send unauthorized coordinates to the browser. |
| Accessibility | Provide a sortable list, keyboard navigation, text risk labels and a separate “Location unknown” group. Never rely on marker color alone. |

**What the schema supports today.** `Grievance` and `Incident` store taluka and locality. Join normalized area names to a vetted local district boundary or centroid dataset for the first map. Label approximate markers as area centers. Never infer a precise address from a locality. For exact field-work pins, later add restricted coordinates, source and accuracy, plus a confirmation timestamp. Until then preserve shared location messages privately.

## Build and demo checklist

1. **Prepare data.** Enable pgvector before migration, update the shared user type for nullable email and verify phone-only onboarding. Import the supplied synthetic departments (20), categories (30) and historical cases (800) in that order. Preserve source IDs, validate joins and index redacted complaints. Keep mock contacts and webhooks isolated from live providers.
2. **Build one working journey.** Web chat → confirmed draft → policy and retrieval → department queue → resolution → citizen response. Add Langfuse at the first tool call. Test that missing policy fails safely.
3. **Connect channels.** Add citizen SMS OTP, staff email/password sign-in, in-app updates, Vapi, Baileys, staff email and GPT-Live. Test OTP replay, staff scope, duplicate socket events, stale replies, WhatsApp opt-out, failed sends and a caller without WhatsApp. Verify that each citizen receives updates only on the channels they selected. Use a labeled simulation if telephony or pairing is unavailable.
4. **Add operational views.** Implement role filters, incident grouping, area map, periodic SLA checks, supervisor alerts and mock work orders. Verify map counts against filtered tickets.
5. **Show three scenarios in 2–5 minutes.** Demonstrate a policy-eligible routine answer with citizen acceptance, a sensitive complaint kept private in human review, and the three-reporter pipeline incident with proactive escalation and one dispute. Include the live redacted trace, repository and setup instructions in the demo handoff.
