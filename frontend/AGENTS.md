# Frontend rules

Read the [project rules](../AGENTS.md) first. Take colours, spacing, type and motion from [the design study](../docs/airbnb-design-study.md), section 12.

## Folder structure

```
src/
  app/                    routes only
    (citizen)/            citizen pages and their layout
    (staff)/              officer, supervisor, senior officer and admin pages
    (auth)/               sign-in pages
  features/
    <feature>/            cases, tasks, notifications, policy, auth ...
      components/         used by this feature only
      hooks/
      queries.ts          reads, for Server Components
      actions.ts          writes, called from the browser
      store.ts            browser-only state, if needed
  components/
    ui/                   shadcn/ui on Base UI. Library code.
    ai-elements/          chat building blocks. Library code.
    layout/               header, sidebar, page frame
  lib/
    api/                  client.ts and server.ts, the only places that call fetch
```

**Allowed imports.** `app` → `features` → `components` → `lib`. A feature does not import another feature. Compose them in the page, or move the shared part to `components`. No `index.ts` barrel files.

## Pages and components

- `page.tsx` reads params, composes features and stops there. Keep it under about 60 lines.
- Server Components by default. Add `'use client'` to the smallest leaf that needs state, events or browser APIs, never to a page or layout.
- Pass a Client Component only the fields it shows. Everything passed is visible in the browser.
- One component per file. Props are typed in the same file. More than about seven props usually means two components.
- Each route with data has loading, error and empty states. Use `notFound()` for a missing case.

## Library components

- `components/ui` and `components/ai-elements` are copied library code. Use them before writing your own. Do not put product text, data or rules in them.
- Change one only to fix a bug or a token, and say why in a comment. The size limits do not apply there.
- This project uses **Base UI**, not Radix. Use `render`, not `asChild`. Menu items use `onClick`, not `onSelect`. Style states with `data-open`, `data-closed` and `data-panel-open`. Hover card delays go on the trigger.
- AI Elements were written for Radix and corrected here. The `ai-elements` command would bring the old versions back. Add new parts with `bunx shadcn@latest add` instead.

## Data

- NestJS owns data, permissions and rules. Next.js never talks to the database and never decides who may see something. Hiding a button is not security.
- Reads happen in Server Components through `queries.ts`. Writes go from the browser to the API through `actions.ts`, because offline retry needs them there. Do not add Server Actions as a second path.
- `cacheComponents` is on. Wrap anything that reads cookies, params or live data in `<Suspense>` with a skeleton the size of the final content.
- Never put `use cache` on personal data. It is for public, shared content only, with a `cacheLife`.
- Use Zustand for browser state such as an unsent draft. Do not copy server data into a store.
- Do not fetch in `useEffect`. The exception is a subscription, such as the notification stream.
- Send a `clientSubmissionId` or `clientMessageId` with every create, and reuse it on retry.

## Interface

- Airbnb is our reference for how a screen helps people, **not** for how it looks. Keep: one clear action per screen, plain words, a little at a time, saved as you go, and at every doubt who has it, by when, and what happens next. Leave out: search pills, photo grids, and empty space for its own sake.
- One frame for everyone (`AppShell`): the menu in a white pill on top, a blue panel with a side menu for the role, and the page on pale sheets that scroll by themselves. A phone has a bottom bar instead of the side menu.
- Pages use `PageFrame` (one sheet, plus an optional `aside`), or `PlainFrame` with `SplitView` for a list beside its open item. They never set their own width, background or title style. A page scrolls as one area. Never put a scrolling box inside it.
- Scrollbars are hidden everywhere (`globals.css`). So let content run visibly past the edge, and never end a sheet exactly where something looks complete.
- Layers from back to front: `bg-frame`, `bg-panel`, `bg-sheet`, cards (`bg-card shadow-soft`, no border). `bg-glow` only where someone writes.
- One accent, blue: `primary` for the main action, `brand` and `brand-tint` for progress and highlights. `ink` marks the open place in the top menu. Buttons are fully round.
- Red (`destructive`) only means late, wrong or cannot be undone. Unread counts and selected items are blue.
- A citizen's complaint always shows the progress tracker, the next step in one sentence, and the deadline.
- A case says first what to do now: the next step or the needed tasks with their button, then facts, then history. One filled button per step, and quiet ones for the rest.
- Linked reports of one problem share a row (`lib/linked.ts`) under the most urgent one. Never leave a report out.
- The site can be installed (`app/manifest.ts`). `public/sw.js` keeps only `/offline.html` on the device. Never cache pages, photos or API answers there: they are private, and phones are shared.
- On a phone a table stacks its cells (`DataTable`). Leave out helper texts and controls that only make sense on a wide screen.
- Updates are grouped by complaint, newest first, and a repeated reminder shows once.
- Filters apply when they are chosen, without a second button, and live in the address.
- Below ten cases show counts ("2 of 2"), not a percentage.
- Ask before anything that stops a person from working or a citizen from getting messages.
- Staff lists sort into overdue, due today and later. The API decides which (`overdue`, `dueToday`), because it knows the demo clock. A wide screen opens the case beside the list.
- Complaint text never goes in an address: keep it in memory between pages.
- Light and dark use the same shadcn token names. Every colour in `globals.css` has a value under `:root` and under `.dark`. Pair a surface with its own text colour (`bg-primary text-primary-foreground`), never `text-white` or `bg-white`, because a dark theme button is light. `dark:` classes belong in `components/ui` only.
- `lib/theme.ts` is the only code that sets the `dark` class. It runs before the first paint.
- Use design tokens through Tailwind classes. No hex values and no arbitrary pixel sizes in components.
- All visible text comes from a language file. English, Hindi and Marathi ship together.
- Use real elements: `button`, `a`, `label`, `dialog`. Every icon-only button has a name.
- Dropdowns use `SelectField`, or `Choice` when there is no visible label. Never a native `<select>`: its open list ignores our theme. Dates use `DateField` for the same reason.
- Touch targets are at least 44px. Focus is visible. Status never depends on colour alone.
- Animate `transform` and `opacity`, and respect reduced motion.

## Tests

- Test what a person sees and does. Do not test class names or component internals.

---

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
