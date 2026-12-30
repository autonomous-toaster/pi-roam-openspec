# Tasks

## 1. One empty state for every state that reads nothing

- [x] 1.1 `web.tsx`: `EmptyPane({ icon, title, description, action, data })` — `EmptyState.Root` centred with small
      padding, a muted `Illustration` at the large icon size, `Title` (level 3), `Description`, `Actions` when given.
      Use it for `noChanges`, `noTree` (folder + Retry), `noFolder`, `forSessions`, `forProjects`, denied (`noPermission`).
      Replace the remaining plain-`Text` states. Verifies: `npm run check`; component test "no active changes shows
      the empty state with the archived hint".
- [x] 1.2 `openspec.module.css`: `.emptyState` (`margin: auto`, small block padding, centred, medium gap) and
      `.emptyIcon` (muted, `svg` at `var(--semantic-dimension-size-large)`), as the terminals' empty pane.
      Verifies: `npm run check`.
- [x] 1.3 `messages.ts`: the new titles and descriptions (no changes, no tree, no folder, for sessions, for
      projects, no permission). Verifies: `npm run check`; `npm test` (messages catalog).

## 2. Integration check

- [x] 2.1 `npm run check`, `npm test`, `npm run test:page`; apply in the running Pi and look at the pane with no
      active changes (the repo just archived all four). Verifies: all pass; the plugin applies.
