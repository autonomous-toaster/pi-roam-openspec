# Design

## Context

See `proposal.md` — Why. The constraints that shape this design:

- The OpenSpec plan is **files on a machine**: `openspec/changes/<name>/` with `proposal.md`, `design.md`,
  `tasks.md`, `specs/<capability>/spec.md`, plus `openspec/specs/` (out of this first slice). A coding project
  (`pi.coding.project`) is a workspace whose folder on its machine is its **fixed session-defaults thing**
  (`pi.sessions.defaults`: a `Location` — machine + folder). That is the only link from a project to its folder.
- Reading a machine for a person already has a rule and helpers: `placeAccess` / `placeReachNow` / `reachablePath`
  and `foldersNow` from `@earendil-works/pi-roam/v1/server/files`, and the machine's `ExecutionEnv` (`listDir`,
  `readTextFile`, `writeFile`, `watch`) from `@earendil-works/pi-roam/v1/server` (`reachMachine`). The desk recipe
  (`docs/recipes/rc-desk`) is the worked example of a plugin reading a place's folder.
- A project contributes **no folders source** to `pi.files` (`PlaceFolders`): only a session does. For "Read" reach
  the project's folders therefore have to be supplied by this plugin's own reach check (see Decisions).
- The page's idioms: a `workspaceView` (`kinds: [Project]`) gets `{ workspace, held, route }`; a **remote**
  (`<plugin>Plugin.remote`) held from the page with `useHeld`, params naming the workspace, an `admission` and
  `methods`; `useAction` for calls; `messages.ts` for texts; Elanor components; CSS modules.
- `openspec/changes/archive/` exists and must not be listed; a change is a directory directly under
  `openspec/changes/` (dossier identifies one by its `.openspec.yaml`; OpenSpec's own CLI lists changes by directory).

## Goals / Non-Goals

**Goals:**

- One read path and one write path: a remote object keyed by the project that answers the tree (the change index and a
  change's artifacts) and takes a tick, with the caller's reach enforced on the server, live.
- The view is a thin page over that remote: no file I/O on the page, no stored copy, no polling timer.
- Task parsing and checkbox writing are pure functions, shared by the server (reads) and the write (ticks), tested
  without a server.
- The plugin is small and self-contained: `toaster.openspec`, requires `pi.coding`, no other plugin required.

**Non-Goals (this slice):**

- Archive browsing, the project-specs index (`openspec/specs/`), the git tab, `$EDITOR` launch, themes — dossier's
  later changes.
- Agent tools: no worker facet, no `thingTools`. The human is the user; a session's agent already has `read`, `write`,
  `edit` on the same files.
- Any kind, any store, any migration: nothing is persisted in Pi.
- Writing spec deltas, proposals or designs from the page (only tasks are written back).
- `openspec` CLI integration: the tree is read directly; the CLI's JSON is not called.

## Decisions

### D1. Read the files directly, from the project's folder on its machine (not a copy, not the CLI)

The remote resolves the project's folder from its nearest session defaults (`nearestDefaults(workspace, ctx)` →
`Location` with machine + folder), reaches the machine (`reachMachine`) and reads with the machine's `ExecutionEnv`.
**Why:** the folder is the one source of truth; a session's agent edits it with its ordinary tools and the view sees
it; there is no import/export step and no divergence. **Alternatives:** (a) things in Pi Roam made through the page and
exported to disk — a second copy, a sync problem, and it breaks the agent's flow; (b) shelling out to the `openspec`
CLI — an external dependency, a Node process per read, and its JSON doesn't carry the artifact text the view shows.

### D2. One remote per project, held from the page; live by watching the folder, not polling

`OpenSpecProject = openspecPlugin.remote("project", { version: 1, params: { workspace: WorkspaceId }, … })` with
members that answer the change index and one change's artifacts, and a method to tick a task. The page holds it with
`useHeld` keyed by the workspace. **Live:** the server watches the project's `openspec/` tree (`ExecutionEnv.watch` on
the folder, recursive) and re-reads what changed; the hold's member follows. **Why:** a hold is already the page's
live channel; watching is what the environment offers and is cheaper and more accurate than dossier's 500 ms polling.
**Alternative:** a `whileFollowed` list per change — the tree is small (a handful of Markdown files), one object
answering the whole tree per project is simpler and keeps the address (change + tab) on the page.

### D3. The caller's reach is checked on the server with `placeAccess`/`reachablePath`, and the project's folder counts as a folder for "Read"

The remote's `admit` reads the caller's access to the machine at the project (`placeAccess`), as the desk recipe's
`Note` does; the answer carries the access (`use` | `read`). For `read`, the reach's folders are the project's folder
(the session-defaults location, read at each use). Every path is **resolved through links and checked** with
`reachablePath` before it is read or written. **Why:** the same rule as `pi.files` and `pi.vcs`, no second access
model; and since a project contributes no `PlaceFolders` source, the project's own folder is the one folder a Read
caller reaches here (it is the only folder a project names). **Alternative:** contribute a `PlaceFolders` source for
`Project` to `pi.files` — that would change `pi.files`' behaviour for every project (out of scope, and a change to
another plugin's registry not needed for this view). **Note for later:** if projects should expose their folders to
`pi.files` generally, that is its own change.

### D4. `tasks.md` is parsed as text; a tick rewrites only that line, and refuses a stale line

`parseTasks(markdown)` is a pure function returning sections and tasks with their line numbers and done state, reading
both `[x]` and `[X]` as done. `toggleTaskLine(lines, line, expect)` flips `- [ ]` ↔ `- [x]` on exactly that line and
**refuses** when the line no longer holds the expected checkbox (another writer changed the file since it was read).
**Why:** dossier's own gotchas named the `[X]` gap and the text-matching cursor; checking the line before writing
avoids clobbering a concurrent edit by the session's agent (the common case here) and is what makes the refusal
scenario testable. **Alternative:** rewriting from a parsed model — loses the file's other whitespace and ordering.

### D5. The view's address holds the change and the tab

A `RouteShape<{ change: string; tab: "proposal" | "design" | "specs" | "tasks" | "index" }>` (specs also carrying the
capability) parses/formats the view's segments, so a link, a reload or a history step opens the same change and tab;
a malformed piece falls back to the index (the view's start), as `ViewOf` does for a bad piece. **Why:** the page's
idiom (a view's `route`) and the requirement — a change is linkable. **Alternative:** page-local state — not
linkable, lost on reload.

### D6. Markdown rendered by the page's own renderer

The artifacts render with Pi Roam's Markdown rendering (Elanor's Markdown), not dossier's glamour and not raw text.
**Why:** the page's look, code blocks, checkboxes, and a single renderer for every document on the page.

### D7. Plugin shape and names

`toaster.openspec` in `openspec/` (this repository's plugin folder, beside the sibling plugins), `plugin.ts` making
the names, `contract.ts` (the remote and the view id), `server.ts` (the remote, the tree reader, the watcher),
`web.tsx` (the workspace view and its components), `tasks.ts` (pure parsing/toggling), `messages.ts`, `README.md`,
`test/`. `requires: ["pi.coding"]` (its `Project` workspace kind). **Why:** the established plugin layout (the
`hello` starter, `pi-roam-plannotator`), and the view is registered with `workspaceView(…, { kinds: [Project] })`.

## Risks / Trade-offs

- **A project with no session defaults, or defaults without a folder on this machine** → the remote answers "no
  OpenSpec tree" (no folder) rather than failing; the view says so. Tested.
- **A large or deeply nested `openspec/` tree** → the read is bounded (changes listed one level; artifacts read by the
  paths the change names); the watcher covers `openspec/` recursively. A tree too large for the watcher surfaces as a
  failed watch, and the view falls back to reading on open (still no timer on the page).
- **A concurrent write to `tasks.md`** (the session's agent ticking a task too) → D4's expected-checkbox refusal; the
  view re-reads the file after a refused tick and shows the file's current state.
- **A Read caller's reach** → D3: the project's folder is the Read reach's only folder here; a path outside it or
  through a link out is refused, the same as `pi.files`.
- **The `ExecutionEnv.watch` on a remote machine (SSH/Radius)** → where a machine cannot watch, the watch fails and
  the view reads on open and after its own writes; live updates from outside are then not seen until reopen (a known
  limit, not a failure).

## Amendment (found while applying): a third-party plugin may import only the app's API

A plugin repository that is not a built-in may import only `@earendil-works/pi-roam/v1`, `/v1/server` (server
facet), `/v1/web` (+ `/v1/web/kit`), React/Elanor/Marked (web facet). The built-in plugin contracts are refused by the
build for the **server** facet (`"@earendil-works/pi-roam/v1/environments": outside the plugin's root`):
`/v1/coding` (`Project`), `/v1/environments` (`MachineId`, machine ticks), `/v1/server/environments`
(`reachMachine`, `MachineConnections`), `/v1/server/files` (`placeAccess`, `reachablePath`), `/v1/server/sessions`
(`nearestDefaults`). The **web** facet, however, may import the built-in **web** contracts (`@earendil-works/pi-roam/v1/web/<plugin>`:
`/v1/web/sessions`' `useNearestDefaults`, `/v1/web/transcript`' `SessionParts`/`sidePart`), which the build accepts
(tried and built in a real page).

What the app's API gives: the things layer (`Things`, `givesTo`, `callerOfPrincipal`, `OneThing`, `WorkspaceKindOf`,
`placedFolder`), `ExecutionEnv` and `NodeExecutionEnv` (the server's own environment on This device), `workspaceView` /
`useWorkspace` / `useThing` / `useThings`, and every plugin's own kinds and values (`thing`, `thingValue`,
`thingServer`). It does not give the server a way to read a project's folder (a `pi.sessions.defaults` value) nor to
reach another machine; the page does (`useNearestDefaults`).

The reworked slice:

- **The folder is the project's own folder** (its session defaults' location, read on the page with
  `useNearestDefaults(workspace)`): no setting of the plugin's own, no folder thing, nothing to configure — an
  `openspec/` directory in the project's folder is shown as soon as the view opens. A project whose defaults name a
  scratch folder or none says it has no folder to read.
- **The remote's params are `{ workspace, folder }`** (the folder the page read); the server checks the caller's reach
  and that every path is inside that folder (`canonicalPath`).
- **The view is an all-workspace view**, gated on `useWorkspace(workspace, ["info"])`'s `info.kind ===
  "pi.coding.project"` (a kind name string, no `Project` token). Other workspaces say the view is for coding projects.
- **Reach is re-derived from `givesTo`**: a person may tick when their answer for the This device machine thing
  (`implements === "pi.environments.machine"`, found by `OneThing` of `pi.environments.this-device`) at the workspace
  has the `use` tick; `read` alone reads without tick; no answer is refused.
- **This device only**: `NodeExecutionEnv` reads the folder; no SSH/Radius machine in this slice.

## Open Questions

- Should a project expose its folder to `pi.files` (`PlaceFolders` source) so that Read reach in other plugins covers
  a project's folder too? Deferred: out of this slice; D3 keeps this plugin's check self-contained.
