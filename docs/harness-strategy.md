# Agent harness strategy

How Samadhan uses AI models to handle a complaint, and what keeps them under control. The harness is everything around the model: what it reads, which tools it has, what it may decide, and what happens when it fails.

For routes, tables and build order, see the [backend plan](backend-build-plan.md).

## The idea in one paragraph

**The model understands language. Code makes the decisions. People handle what is sensitive or uncertain.** A model turns "nalala pani nahi" into a structured complaint. It cannot submit it, choose its department, relax a policy rule or see another person's case. Those limits are in code, so a clever message or a wrong model answer cannot remove them.

## Overview

```mermaid
flowchart TD
  C["Citizen: website, live voice, phone, WhatsApp"] --> A["Stage 1 · Intake agent<br/>conversation with tools"]
  A --> D["Draft complaint"]
  D --> K{"Citizen confirms"}
  K --> R["Code: reference, department, officer, deadline"]
  R --> P{"Protected case?"}
  P -->|Yes| H["A person reviews it.<br/>Its text goes to no model in stage 2."]
  P -->|No| T["Stage 2 · Triage pipeline<br/>fixed steps in the background"]
  T --> G{"Policy gate, in code"}
  G -->|Every rule met| AUTO["Draft answer from settled cases"]
  G -->|Anything else| H2["Officer works on the case,<br/>with the findings beside it"]
  AUTO --> Q{"Citizen accepts?"}
  H2 --> Q
  Q -->|Yes| X["Closed"]
  Q -->|No| E["Reopened and escalated"]
```

There are two stages because the two jobs differ. A conversation is unpredictable, so stage 1 lets the model choose its next step. Routing and policy must be repeatable, so stage 2 runs the same steps in the same order every time.

## Who decides what

| Decision | Made by |
|---|---|
| What the citizen means, and which question to ask next | Model |
| Whether a complaint is sent | Citizen, by pressing a button, a key or a number |
| Reference, department, officer and deadline | Code, from the active policy |
| Severity, urgency and a short summary | Model. It can raise the priority, never lower it. |
| Whether a case is sensitive | Policy or model. Either can add protection, neither can remove it. |
| Whether an automatic answer is allowed | Code |
| Whether two reports are about the same problem | Code suggests, an officer confirms |
| Whether a repair photo is acceptable | Code and a vision model advise. A person decides on anything doubtful. |
| Whether the problem is solved | Citizen |

## Stage 1: intake agent

One agent serves every channel. The website, live voice, WhatsApp and the phone differ only in how they deliver words, so a complaint can start in one and finish in another.

**The loop.** The model reads the conversation, the current draft and the active category list. It calls a tool, reads the result and continues for at most 8 steps and 60 seconds. The last step must be an answer.

| Tool | What it does |
|---|---|
| `save_details` | Saves what the citizen said, and returns what is still missing |
| `show_review` | Shows the summary to confirm |
| `check_my_complaints` | Reads the citizen's own complaints |
| `answer_open_questions` | Adds requested details to a submitted complaint |
| `offer_whatsapp` | Phone only: offers to continue on WhatsApp |

**Design choices**

- **There is no submit tool.** The model cannot send a complaint, even if it is told to.
- **Tools say what to do next.** `save_details` checks the draft against the policy and returns the open questions, so the model does not have to remember the rules.
- **Mistakes go back to the model as text.** If it picks a category that does not exist, it reads the reason and corrects itself.
- **The draft is the memory.** Only the last 30 messages are sent. Everything important is already in the saved draft.
- **Missing answers block a submission,** except in very urgent categories, which go through at once, even before the phone is checked.

**Voice.** In the browser, a full-duplex model talks and listens, and hands the work to the intake agent. On the phone, Vapi only turns speech into text and back. Our backend writes the answers, so callers get the same assistant and rules.

## Stage 2: triage pipeline

Submitting a complaint also queues its triage in the same database transaction, so a check cannot be lost. By then the case already has a department and deadline. A slow or failed model therefore never delays it.

| Step | Method | Result |
|---|---|---|
| 1. Forecast | Code, from how long past cases took | Early warning to a supervisor if the deadline is at risk |
| 2. Protected? | Code | Protected cases stop here and go to a person |
| 3. Find similar past cases | Embeddings and vector search | Up to 5 past cases |
| 4. Assess | Model, structured output | Problem, summary, severity, urgency, sensitivity, confidence |
| 5. Find duplicates | Embeddings and code | Suggested pairs for an officer |
| 6. Policy gate | Code | Automatic answer or a person, with the reason |
| 7. Draft an answer | Model, only if step 6 allows it | A short reply that the citizen accepts or disputes |

For work of other departments, step 4 also suggests a priority with a reason for each task. Code raises it to at least the priority of the policy. The departments then agree on the order, or a senior officer decides.

A failed run is tried again after 10 seconds, 1 minute and 5 minutes.

### Similar past cases (RAG)

- Past and new complaints are stored as 1,536-number vectors in PostgreSQL with pgvector.
- The search returns the 5 closest past cases with a similarity of at least 0.70.
- **They are evidence, not the decision.** Staff see them with their similarity. The model reads them as examples. The gate needs at least 3 settled ones before an automatic answer, but having them is never enough by itself.
- Protected past cases are never searched or sent to a model.

### Duplicates and grouping

The same problem is reported in different words and languages. Comparing the original texts missed most pairs in different languages. So the model first names each problem in a few English words, such as "No tap water supply", and those phrases are compared.

`score = 60% same problem + 25% same place + 15% close in time`

- Only reports from the same taluka within 14 days are compared, in both directions.
- The problem must match by at least 0.85, and the total must be at least 0.75. Two places known to be different never match.
- An officer confirms a pair before the reports join one incident. Each report keeps its own reference, deadline and updates.

**Trial result.** We used 60 invented reports in English, Hindi, Marathi and Hinglish. The method found all 43 pairs of the same problem and wrongly suggested 4 of 827 other pairs. The limit was chosen on the first 30 reports and checked on the other 30. Real complaints are messier, so this must be measured again.

### Policy gate

An automatic answer needs every one of these. The first rule that fails is saved and shown to staff.

- The category is in the active policy, allows automatic answers and asks for no evidence.
- No local rule requires a review, and the case is not protected.
- The model found nothing sensitive, no hidden instructions, no wrong category, no site visit and no work for another department.
- Its confidence reaches the category's limit (0.85 unless an admin changes it).
- No possible duplicate is waiting.
- At least 3 similar past cases in the same category were settled.

The policy is read again just before this step, in case it changed while the model was working.

## Repair photos

Uploading an "after" photo queues a check. Code looks at the facts first: copies of other photos, capture time and location. A vision model then compares the before and after pictures. It cannot overrule a fact. The result is plausible, suspicious or "needs more evidence", and a supervisor decides on the last two.

## Safety

| Risk | What we do |
|---|---|
| **Hidden instructions** in a complaint, file or past case | Outside text is marked as data. Models that read it in stage 2 have no tools. Permissions are checked in code, not in the prompt. |
| **Personal data reaching a model** | Phone numbers, other long numbers and emails are removed before stage 2. Protected cases skip its models. Names typed in the text are not detected yet. In stage 1 the model reads the conversation as written. |
| **Seeing someone else's case** | Every tool uses the signed-in person's rights. It never accepts a user ID or role. |
| **Invented facts** | The model must not state a result, date or reference unless a tool returned it. Automatic answers may use only earlier official answers. |
| **Wrong decisions** | Fixed rules, human review, and a citizen who can dispute every answer. |

## When something fails

| Failure | What happens |
|---|---|
| Model down during a chat | The message is already saved. The citizen gets a fixed reply and can use the form. |
| Model down during triage | Retried three times. The assigned officer works on the case anyway. |
| No model key at all | The app still runs, and people review every case. |
| Connection drops during a reply | The reply is finished and saved. A retry returns the same one. |
| Same message or event arrives twice | It has an effect once. |
| Message to a citizen cannot be sent | Retried four times, then an admin is told. A copy is always in the app. |

## Nothing happens silently

- **Citizens** get an update when a complaint is registered, checked, moved, started, escalated, linked to others, resolved, closed or reopened, and when its target date changes.
- **Staff** see the model's findings, its confidence and the exact rule that decided.
- **Audit.** Every model step stores the model, prompt version and token counts. Every AI action has an audit entry that points to its step.
- **Tracing.** With Langfuse keys, each complaint is one session: how the agents handed it over, which past cases were found, and every check that approved or rejected an automatic answer. It holds no complaint text.

## Models

| Job | Default | Change with |
|---|---|---|
| Conversation and triage | `gpt-6.2-sol`, medium reasoning | `AGENT_PROVIDER`, `AGENT_MODEL`, `AGENT_REASONING` |
| Embeddings | `gemini-embedding-2` | Fixed, because past and new cases must use the same one |
| Browser voice | `gpt-live-1.2` | `LIVE_MODEL` |
| Voice notes | `gpt-4o-transcribe` | Code |
| Phone voice | Cartesia `sonic-3.6`, with Azure behind it. Sarvam `bulbul:v4-flash` or `gpt-live-1.2` on request | `PHONE_VOICE_SOURCE`, `constants/phone-voices.ts`, `PHONE_VOICE` |

Only `model-registry.ts` knows the provider for conversation, triage and embeddings. OpenAI, Anthropic and Google are supported.

**Outside agents** can use the MCP server at `/api/v1/mcp` with a one-hour token. It offers the same services and rights. No tool can submit, resolve or approve anything.

## Known limits

- Not yet measured with real complaints: category accuracy, the 0.85 confidence limit and Marathi speech on a noisy phone line. The steps are in the [testing checklist](testing-checklist.md).
- Similar complaints about one place can be suggested as duplicates, such as "ration shop is closed" and "ration shop gives too little grain".
- Names inside a complaint text are not removed.
- A phone call cannot be passed to a person.

## Where to find it

All paths are in `backend/src`.

| Part | Path |
|---|---|
| Prompts, with versions | `constants/prompts/` |
| Limits and weights | `constants/agent.ts`, `constants/triage.ts`, `constants/evidence.ts` |
| Intake agent and tools | `modules/agent/services/intake-agent.service.ts`, `intake-tools.service.ts` |
| Triage steps | `modules/agent/services/triage.service.ts` |
| Policy gate, duplicate score | `modules/agent/domain/policy-gate.ts`, `similarity.ts` |
| Queue and retries | `modules/agent/services/agent-worker.service.ts` |
| Choice of model | `integrations/ai/model-registry.ts` |
| MCP tools | `modules/mcp/tools/` |
