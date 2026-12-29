# Proposal

## Why

OpenSpec projects keep their plan on disk (`openspec/changes/<name>/` with `proposal.md`, `design.md`,
`specs/*/spec.md`, `tasks.md`, and the main specs under `openspec/specs/`). A person working in Pi Roam on a coding
project can't see any of it: they have to leave the page and read the files in an editor, while the session's agent is
the one writing them. Dossier (`fselich/dossier`) solves the same problem with a keyboard-driven terminal UI over the
same files; this change brings that idea into Pi Roam properly — a **view on the project**, live, with no second tool
and no second copy of the data.

The first slice is the human's browsing surface: see a project's active changes, read each one's proposal, design,
specs and tasks, and tick a task off (written back to `tasks.md`). Archive browsing, the project-specs index and a
git tab are deliberately left for later changes — dossier itself needed 20+ archived changes to build those.

## What Changes

- A new plugin, `toaster.openspec`, in this repository's `openspec/` folder (the way `pi-roam-plannotator` keeps its
  plugin in `plannotator/`).
- A **view on a coding project** (a workspace view with `kinds: [Project]`) that lists the project's active OpenSpec
  changes from its folder on its machine: `openspec/changes/*/`, sorted the way OpenSpec does (newest first), showing
  each change's artifact presence and its task progress (`n/m`).
- Reading a change: **Proposal**, **Design**, **Specs** (one tab per `specs/<capability>/spec.md`) and **Tasks**
  (the checkbox list), rendered as Markdown, with the selected change and tab in the address (`?view=…` piece /
  route), so a link reaches a change.
- **Ticking a task** flips `- [ ]` ↔ `- [x]` in the change's `tasks.md` on the machine, and every reader of the view
  sees it; also `[X]` is read as done (dossier's own gotcha: it isn't).
- Reading is live: a change made on disk — by a session's agent, by an editor, by `openspec` — appears in the view
  without a reload (the project's folder is watched, not polled every 500 ms as dossier does).
- No agent tools, no new kinds, no data stored in Pi: the project's folder stays the one source of truth.

## Capabilities

### New Capabilities

- `openspec-view`: the OpenSpec tree of a coding project read from its folder on its machine, and the view that shows
  it — the change index, the artifact tabs (proposal, design, specs, tasks), task progress, and the address piece
  that selects a change and a tab.
- `openspec-tasks`: reading a change's `tasks.md` as sections and tasks, and ticking a task off (the checkbox written
  back to the file) with the effect everyone who reads the view sees.

### Modified Capabilities

<!-- None: this project's openspec/specs is empty — the two above are its first capabilities. -->

## Impact

- New plugin repository content: `openspec/` (plugin folder with `plugin.json`, `plugin.ts`, `contract.ts`,
  `server.ts`, `web.tsx`, `messages.ts`, tests, README) beside this repository's own `openspec/` planning root; the
  plugin is named `toaster.openspec` and requires `pi.coding` (its `Project` workspace kind).
- Reads the project's folder the way `pi.files` and `pi.vcs` do: the project's fixed session-defaults give the folder
  and machine; the server checks the caller's reach on that machine at the project (`placeAccess`, then
  `reachablePath` per path, as the desk recipe's note does) and reads with the machine environment (`listDir`,
  `readTextFile`, `writeFile`, `watch`).
- No stored data, no migrations: nothing is kept in Pi's store.
- The plugin's page draws with Elanor components and Pi Roam's page idioms (a workspace view, a remote held with
  `useHeld`, `useAction`, CSS modules, `messages.ts`), not a copy of dossier's TUI.
