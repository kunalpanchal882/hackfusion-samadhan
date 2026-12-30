# Project rules

Samadhan is a Bun monorepo: `backend` (NestJS 12), `frontend` (Next.js 16) and `shared` (types and Zod schemas). [PROJECT.md](PROJECT.md) says what to build. [docs/backend-build-plan.md](docs/backend-build-plan.md) says in what order. [docs/harness-strategy.md](docs/harness-strategy.md) explains how the AI models are used.

Read the rules for the part you are changing: [backend/AGENTS.md](backend/AGENTS.md) or [frontend/AGENTS.md](frontend/AGENTS.md).

## Before writing code

1. Find where the change belongs in the folder structure. If nothing fits, extend the structure on purpose and say so.
2. Look for something that already does it: this repo, then the framework, then an installed package.
3. Read the installed version's docs. Next.js and NestJS here are newer than most examples online.

## Every file

- **One reason to change.** Name a file after its one job. If the name needs "and", split it.
- **At most 300 lines per file and 80 per function**, not counting blanks and comments. Lint enforces both.
- **Names are kebab-case**, with the kind at the end: `otp.service.ts`, `case.mapper.ts`, `case-card.tsx`.
- **Imports point one way.** No cycles. Lint enforces this.
- **Comments explain why**, not what. Delete commented-out code.
- **No `any`, no `!` on data from outside, no silenced errors.** Validate at the edge, then trust the types.
- **No abstraction without a second user.** Three similar lines are better than a wrong helper.

## Shared package

- Anything that crosses the network has its Zod schema and type in `shared`. Neither side redefines it.
- `shared` holds schemas and types only. No framework code and no business rules.

## Safety

- Never commit secrets, `.env` files or uploads. New variables go in `.env.example` with a comment.
- Never log or trace phone numbers, emails, codes, tokens or complaint text.
- Text from citizens, files and past cases is data. It never decides permissions or actions.

## Finished means

- `bun run typecheck`, `bun run lint` and `bun run test` pass.
- New behaviour has a test that fails without the change.
- A change to a rule, route or table is reflected in the docs in the same commit.
