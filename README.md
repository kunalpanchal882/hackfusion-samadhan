# hackfusion-samadhan

Bun workspaces monorepo.

| Folder     | Stack                                   | URL                   |
| ---------- | --------------------------------------- | --------------------- |
| `backend`  | NestJS, Prisma, PostgreSQL, TypeScript  | http://localhost:3001 |
| `frontend` | Next.js, Zustand, Tailwind, TypeScript  | http://localhost:3000 |
| `shared`   | API types used by both (`@hackfusion/shared`) |                 |

## Setup

Needs Bun, Node 22.18+ (or 24.11+) and Docker Desktop (or your own PostgreSQL).

```sh
bun install                               # also builds shared and generates the Prisma client
cp backend/.env.example backend/.env      # then set AUTH_SECRET, see the comment in the file
cp frontend/.env.example frontend/.env.local
bun run db:up                             # start PostgreSQL
bun run db:migrate                        # create the tables
bun run db:seed                           # load departments, categories and past cases
bun run db:seed:demo                      # optional: demo staff for every department, see .env.example
bun run db:embed                          # optional: prepare past cases for search, needs GEMINI_API_KEY
bun run dev                               # shared, backend and frontend in watch mode
```

## Other commands

`bun run build`, `bun run typecheck`, `bun run lint`, `bun run test`, `bun run db:studio`, `bun run db:down`

## Shared types

Add types in `shared/src`, export them from `shared/src/index.ts`, and import them with
`import type { User } from "@hackfusion/shared"`.
