# Design

## Context

See `proposal.md` — Why. What shapes this design:

- The **OpenSpec CLI** is the source of the workflow's rules: `openspec validate <change> --json`,
  `openspec archive <change> -y --json`. They run on This device, with the project's folder as the working directory
  (`cwd`), and the plugin's server runs them with `NodeExecutionEnv.exec` (`@earendil-works/pi-roam/v1/server`), the
  same environment the tree is read with (`exec` with `{ cwd: folder, inheritEnv: true }`).
- The CLI's **exit code is not a reliable success signal**: `openspec archive` on an invalid change prints `{"archive":
  null, "status": [{code: "archive_validation_failed", …}]}` with exit code 0. So the plugin reads the CLI's **JSON**,
  not the exit code.
- The plugin's **server facet cannot import the sessions plugin** (`/v1/sessions`, `SessionControl` refused as
  "outside the plugin's root"), and the **page** has no API to send a message to the session's agent. The **composer**
  does: a `composerPart` (`/v1/web/transcript`) gets `insert(value)` and `focus()` (and `where`, with the session). So
  Apply / Sync specs insert the prompt in the composer and the person sends it.
- The actions are only for a reader who may edit: the same `use` tick on This device at the project as a tick's
  (`TreeRead.canEdit`), and the server checks it again at each call.

## Decisions

### D1. The CLI commands are a server method on `OpenSpecProject`

`OpenSpecProject` gains a method `run(input: { action: "validate" | "archive"; change: string })` answering what
happened: `{ kind: "valid" }` / `{ kind: "issues", messages }` (validate), `{ kind: "archived", archivedAs, added,
modified, removed }` / `{ kind: "refused", messages }` (archive), `{ kind: "noCli" }` when `openspec` cannot be run,
`{ kind: "readOnly" }` without `use`. The server: `access === "use"` (else `readOnly`), resolves the folder, runs the
CLI with `cwd` = folder, reads the answer.

**Why:** the exec and the reach are the server's (the page cannot run a process); one place for the CLI's parsing,
tested against the real CLI in a server test. **Alternative:** a route (`Http`) — no: it is not a download, and the
method keeps the reach check and the JSON answer in one place.

### D2. Each action's parsing (not the exit code)

- `validate`: read the JSON `{ items: [{ id, valid, issues: [{ message }] }] }` → valid, or the issues' messages.
- `archive`: read the JSON `{ archive: { archivedAs, totals } | null, status?: [{ message, fix }] }` → archived with
  its totals, or refused with the status messages (e.g. `archive_validation_failed`); then the tree is read again
  (the watch does it; the method's answer is enough for the UI).

**Why:** the CLI exits 0 on these refusals; its JSON is what says what happened. Tested with the real CLI in a temp
folder (an invalid change's archive, a valid archive).

### D3. Apply / Sync specs: the composer asks the agent

- **No `SessionControl` from the server** (refused for a third-party server facet) and **no send API on the page**, so
  the prompt goes in through the **composer**: a `composerPart` (`/v1/web/transcript`, `slot: "below"`) whose
  component gets `{ where, insert, focus }` (`ComposerButtonProps`). It is drawn only in a session (`where.session`
  set) and only while that session has an OpenSpec change selected.
- **The selection is a page slot** (`pageSlot<{ session: string; change: string } | null>("selected-change", { initial:
  null })`, page-life, never stored): the pane writes `{ session, change }` when its selected change changes (and
  `{ session, change: "" }` on the change list); the composer part reads it for `where.session`. Two sessions, each
  with its own pane: the slot holds each session's change by session id.
- The chips **Apply `x`** and **Sync specs `x`** call `insert(prompt); focus()`: the prompt is plain words naming the
  change and the skill (`openspec-apply-change` / `openspec-sync-specs`) — the same words a person would type; nothing
  is sent by the chip.

**Why:** the composer is the page's one way into the session's agent; the person stays in control (they can edit the
prompt and press send). **Alternative:** a copy-to-clipboard prompt — not integrated; a separate "agent command" — no
such API.

### D4. What the UI offers, and the confirmation

- On a selected change (the change's header in the pane and the project view): **Validate** and **Archive…**; offered
  only when `canEdit`.
- **Archive…** opens a confirmation inline (not a sheet): "Archive `<change>`? It moves to
  `openspec/changes/archive/<date>-<name>/` and updates `openspec/specs/`." + the open tasks count when > 0 +
  Cancel / Archive. Confirm → the method; the answer's message is shown (with the totals), then the change list
  shows (the change left the active list).
- Validate's answer shows under the change's header (valid, or the issues' messages).
- The actions are disabled (with a line) when the answer was `noCli`.
- The composer chips are offered in every session of a project the person can see the pane in; a person who cannot
  `use` This device there still gets them (they only write text in their own composer).

### D5. No new spec for the read-only tree

`TreeRead` and the tree stay as they are; the actions are their own method and their own result types
(`CommandAnswer`). A change that left the list after an archive is handled by the existing route fallback (a change
not in the tree → the change list).

## Risks / Trade-offs

- **`openspec` not on the server's PATH** (a launched Pi has a different PATH than the shell): run with
  `inheritEnv: true`, which worked in a test run from `NodeExecutionEnv`; if the spawn fails, answer `noCli` and say
  "OpenSpec CLI not found on This device" — the read-only tree keeps working.
- **A long archive** (many spec updates): the CLI is quick (a few hundred ms for this repo); `exec` has a timeout and
  the output is read as JSON; no streaming in this change.
- **A change archived by the CLI while the pane shows it**: the folder watch re-reads the tree; the selected change
  is gone → the change list (existing fallback), and the composer slot is cleared.
- **Two sessions, one project**: the page slot keys the selected change by session; the composer part reads its own
  session's.
- **Not offered**: `new change` (changes come from the agent's explore/propose); a direct send to the agent (the
  composer chip inserts the prompt; the person sends it).
