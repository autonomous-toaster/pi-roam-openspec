# Design

## Context

See `proposal.md` — Why. The page's own pieces this uses (all from the app's API: `@earendil-works/elanor-react`,
`@earendil-works/pi-roam/v1/web`, `/v1/web/transcript`):

- `Menu` (`Menu.Root/Trigger/Portal/Positioner/Popup/Item`) — the `…` actions menu (as the coding app's "+" menu).
- `Notice` (`Notice.Root/Icon/Title/Detail`, `semantic`: `information | warning | negative`, `onClose`) — answers,
  the archive confirmation, the post-archive notice, the no-CLI warning.
- `Meter` (`Meter.Root value`, `Meter.Track`, `Meter.Indicator`) — tasks done of total (as the transcript's figures).
- `Chip` (`Chip.Root variant=soft|outline semantic`, `Chip.Label`, `Chip.Remove`) — status chips, the artifact chips of
  the list, and the dismissible Apply / Sync row.
- `SegmentedControl` (`SegmentedControl.Root/Item`) — tabs (as the Changes pane's layout switch); or `Tabs`.
- `EmptyState` — the no-tree / no-folder / not-a-project / denied states.
- `ComposerButtonProps.insert` — unchanged (the prompt insert).

## Decisions

### D1. The header: name, chip, meter, `…`

`[←] add-auth  (chip)  0/2 [meter]  …`
- Back: `IconButton` (ArrowBackIcon) with `aria-label` "All changes".
- Status chip (`Chip.Root variant="soft"`): `valid` (positive) / `N issues` (negative) / `archived` (neutral) — the last
  answer's state, from the per-change answer state (D2).
- Meter: `Meter.Root value={done/total*100}` with `aria-label` `n/m tasks` (hidden when total is 0).
- `…` (`Menu`): `IconButton` Trigger (`MoreVertIcon`/`MenuIcon`), items **Validate** and **Archive…** (Archive last,
  `semantic="negative"`); only with `canEdit`. When the CLI is missing (`noCli`) the items are disabled and the
  warning notice (D2) says why.
- The `…` menu replaces `ChangeActions`' row of buttons.

### D2. Answers keyed by change; cleared on change/list

`answer: { change: string; answer: CommandAnswer } | undefined` lives in `Tree` (it already owns the state so the
post-archive notice survives the change leaving the list). It is cleared when `route.value.change` changes or is
`undefined` (an effect), and when the reader picks another action. Rendering:
- `valid`: chip in the header turns valid (positive); no separate line.
- `issues`: `Notice.Root semantic="negative"` with `Notice.Title` "N issues" and `Notice.Detail` the messages.
- `refused`: `Notice.Root semantic="negative"`, the messages.
- `noCli`: `Notice.Root semantic="warning"` with the line; the `…` items disabled.
- `archived`: after the archive the change is gone; the list shows a dismissible `Notice.Root semantic="information"`
  (`onClose` clears it) "Archived add-auth as 2026-…: 1 added, 0 modified, 0 removed".

### D3. Archive confirms in a `Notice`

Picking **Archive…** sets `confirming = true`; a `Notice.Root semantic="warning"` shows above the tabs: title
"Archive add-auth?", the detail (where it moves + `N tasks still open` when > 0), and two buttons: Cancel
(`hierarchy="tertiary"`) and Archive (`semantic="negative"`). Cancel clears `confirming`, running nothing. Confirm runs
`run({ action: "archive", change })`, clears `confirming`, sets the answer. No layout push beyond the notice itself.

### D4. The pane's `…` menu is the one place: Apply and Sync specs there too

All of a change's controls live in the pane header's `…` menu: **Apply**, **Sync specs** (a separator), then
**Validate**, **Archive…** (a separator, Archive last). No buttons of their own above the composer.

The composer can only be written into from a `composerPart` (`insert`/`focus`), not from the pane, so the menu asks
for a prompt through a page slot and an invisible composer part does it: `PendingPrompts` (change name -> `{ kind:
"apply" | "sync"; seq }`); the pane's menu item sets it; `PromptInserter` (the `composerPart`, `slot: "below"`, which
renders nothing) reads it for the session's `SelectedChange`, calls `insert(shortPrompt(kind, change)); focus()` and
clears the entry. `seq` makes a second press put the same prompt again. Apply / Sync specs are offered only in a
session pane (the project view has no composer); Validate / Archive are offered everywhere with `use`.

Prompts: "Apply the OpenSpec change `add-auth` (openspec-apply-change)." / "Sync the OpenSpec change `add-auth`'s
specs into the main specs (openspec-sync-specs)."

### D5. Tabs as tabs, list with meter and chips, no Refresh, empty states

- Tabs: `SegmentedControl.Root` with four items (Proposal, Design, Specs, Tasks), `aria-label="Artifact"`, value the
  point's tab, `onValueChange` → `route.go`. (Specs cycles capabilities as today; its sub-tabs stay chips.)
- List rows: a `Chip.Root variant="soft"` per artifact present + `Meter` (done/total) + the name as a link/button.
- No `Refresh` in the list; a `Retry` button only inside the no-tree/`failed` notice.
- Empty/denied: `EmptyState` (icon + title + line) for no tree (with Retry), no folder, not a coding project;
  `Notice semantic="negative"` for denied.

## Risks / Trade-offs

- **The composer's part renders nothing**: the menu is the one visible place; the prompt goes in through
  `PendingPrompts` → `PromptInserter` (no visible chip row).
- **`SegmentedControl` as tabs**: it is a segmented switch, not a tablist; if its semantics don't fit, `Tabs` is the
  fallback (same requirements).
- **Notice layout in a narrow pane**: the notices and the confirmation wrap; the chip row wraps with the pane.
- **No behaviour change**: the same `run`/`tick` methods, answers and reach; this is look and interaction only (plus
  the short prompts).
