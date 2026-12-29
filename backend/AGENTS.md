# Backend rules

Read the [project rules](../AGENTS.md) first.

## Folder structure

```
src/
  main.ts, app.module.ts, setup-app.ts
  common/            helpers with no knowledge of cases or users
  config/            environment, validated at startup
  constants/         prompts/, notifications/, and tunable numbers
  prisma/            database client
  integrations/      one folder per outside service: sms/, email/, storage/
  modules/
    <feature>/
      <feature>.module.ts
      controllers/   HTTP only
      services/      use cases and transactions
      domain/        pure rules, no NestJS and no database
      mappers/       database record to API shape
      decorators/, guards/    only where needed
```

Create a subfolder only when it has a file. `modules/case-core` holds what several case features share: access, locking, assignment and events.

**Allowed imports.** `controllers` → `services` → `domain`. A feature uses another feature only through a service its module exports, its `domain` or `decorators`, or `case-core`. `common`, `constants` and `integrations` never import from `modules`. `domain` imports only types and other pure code.

## What goes where

| Layer | Does | Never does |
|---|---|---|
| Controller | Route, role, schema, one service call | Queries, rules, `try`/`catch` |
| Service | One use case: load, check, change, record | Read the request, build HTML or SMS text |
| Domain | Decide, from plain values. Has unit tests. | Import NestJS, Prisma client or the clock |
| Mapper | List every field that leaves the API | Spread a database record |
| Integration | Speak to one provider behind an abstract class | Know why a message is sent |

- One service per use-case group, such as `drafts`, `submission` and `resolutions`. Not one `cases.service.ts` with everything.
- MCP and agent tools follow the controller rules: check input, call one service.

## Requests and permissions

- Every route needs a session unless marked `@Public()` or `@AllowGuest()`.
- Validate with `@Body({ schema })`, `@Query({ schema })`. A body without a schema is not validated.
- Pass the `Actor` to the service. Never accept a user ID, role or department as proof of identity.
- Filter by `caseScope` in the query. Answer 404, not 403, when someone may not know a record exists.

## Data and transactions

- A change to a case runs in one transaction: policy lock, case lock, reload, check, change, then history, audit and notifications. Use the `changes` services. Do not repeat the steps by hand.
- Nothing slow inside a transaction: no HTTP, model call or file upload.
- Every action that can be retried has a unique key in the database. A check in code alone is not enough.
- Case deadlines use `ClockService`. Sign-in, sessions and tokens use real time.
- Change the schema through a new migration. Never edit an applied one.

## Errors

- Throw NestJS exceptions with a message a person can act on. Do not leak internals.
- Catch only to translate a known error, to clean up, or to keep a background loop alive.

## Tests

- `*.spec.ts` beside pure code. `test/*.e2e-spec.ts` for behaviour through HTTP with a real database.
- Replace only outside providers. Do not mock our own services or Prisma.
- Test the failure too: wrong role, stale version, double click, parallel request.

---

# AGENTS.md

## NestJS

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

Nest has first-party packages for these, so check them before adding another library or writing your own:

- Databases: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md), [`@nestjs/drizzle`](https://docs.nestjs.com/data/drizzle.md), [`@nestjs/mongoose`](https://docs.nestjs.com/data/mongodb.md), [`@nestjs/sequelize`](https://docs.nestjs.com/data/sequelize.md).
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md). GraphQL: [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md). WebSockets: [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md). Microservices: [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md). Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md). Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). Caching: [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md). Health checks: [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md). Events inside the app: [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md).
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md). Files, S3 included: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md). Translations: [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).
- Retries, timeouts and circuit breakers: [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md).
- Idempotency keys: [`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency.md). Transactional outbox: [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox.md). Sending and receiving webhooks: [`@nestjs/webhooks`](https://docs.nestjs.com/http/webhooks.md).
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md). Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md).
- Running a scheduled job on one instance, and locks: [`@nestjs/locks`](https://docs.nestjs.com/reliability/locks.md). Processes that take days: [`@nestjs/workflows`](https://docs.nestjs.com/reliability/workflows.md).
- Language models, tools and agents: [`@nestjs/ai`](https://docs.nestjs.com/ai/overview.md). MCP servers: [`@nestjs/mcp`](https://docs.nestjs.com/mcp/overview.md).

Validation works with Zod, Valibot, ArkType or any other Standard Schema library, with no classes or decorator metadata: `StandardSchemaValidationPipe` with `@Body({ schema })` or `@Param('id', { schema })` (https://docs.nestjs.com/application/validation.md). `class-validator` still works, through `ValidationPipe`.

`NodeAdapter` from `@nestjs/platform-node` is the fastest HTTP adapter, ahead of Fastify (https://docs.nestjs.com/http/performance.md).

A route handler can return a web `Response`, a `ReadableStream` or an async generator, and Nest streams it as it's produced (https://docs.nestjs.com/http/streaming-responses.md).

Nest's packages are ESM only, and this project is ESM too: relative imports end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), and tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

In this project, `src/main.ts` creates the app and listens on `PORT` (3000 by default), `src/app.module.ts` is the root module that imports the others, and `AppController` and `AppService` are samples. Unit tests sit beside the code as `*.spec.ts` and the e2e test is in `test/`; Vitest runs them (`npm test`, `npm run test:e2e`).

When a task says how to test, follow it. When it says nothing, cover the behaviour you change with focused tests rather than adding broad e2e suites.

## Production data: NestJS Observe

This app's production telemetry - traces, errors, logs and metrics - goes to [NestJS Observe](https://observe.nestjs.com). Until `ObserveModule` is registered in `src/app.module.ts`, nothing is sent: `npx @nestjs/observe link` sets it up in one step - it installs `@nestjs/observe`, wires it into the app, and writes the key pair (`OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET`) to `.env`.

When a task depends on how the app behaves in production - an error users hit, a slow endpoint, a failing job, whether a release made things worse - work from that data, not from the code alone:

- The Observe MCP server answers those questions directly: errors with their traces and logs, slow operations, jobs, and what a release changed (`find_regressions`, `diff_release`). It is included on the Pro plan and above. In Claude Code: `claude mcp add observe --transport http https://observe-api.nestjs.com/mcp`, and the client opens a browser to approve. Other clients: https://www.observe.nestjs.com/documentation/mcp
- Without it, the user can open the request or error in the Observe dashboard and click **Copy agent prompt**, which hands over that page's trace, stack and logs as text.
