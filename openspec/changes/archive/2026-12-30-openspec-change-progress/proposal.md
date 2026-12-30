# Proposal

## Why

An OpenSpec change tells you what to do next only if you can see how far along it is. Today the view draws a 48px
meter beside a change's name — in the main panel's list and in the opened change's header — but it is a sliver with
no number next to it, so "how far along is this change?" is answered only if you squint, and the tasks tab (the place
you go to work on the tasks) shows no progress at all. Reading a change's state should be possible at a glance: in
the main panel where all the changes are listed, in the change panel when you open a change, and in its tasks tab.

## What Changes

- **A progress bar people can read** — the change's task progress is shown with a Meter that has room to read
  (a wider track than the current 48px sliver) plus the number, e.g. `3/7`, so the bar and the figure say the same
  thing.
- **The main panel (the change list, what the "+" opens)** — each row keeps its bar, now with the done/total figure
  beside it (and the artifact chips it already has).
- **The change panel (the opened change)** — its header keeps the bar, with the done/total figure beside it and the
  percentage in its accessible name.
- **The tasks tab** — the tab gains a progress bar at its top showing the same done/total for the whole change, so
  the place where tasks are ticked shows the progress without going back to the header (and with the header's bar
  showing the same).
- Nothing else changes: no new CLI calls, no new server read — `change.tasks.done` and `change.tasks.total` are
  already read from `tasks.md` in the tree read. A change whose `tasks.md` is absent (`total` 0) shows no bar, as
  today.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `openspec-view`: the main panel's list, the change panel's header and the tasks tab show the change's task
  progress as a readable bar and figure.

## Impact

- `openspec-plugin/web.tsx`: `ChangeList` (main panel), `ChangeHeader` (change panel), `TasksTab` (a shared progress
  piece drawing `Meter.Root` with a wider track and the figure, `data-openspec-change-progress` kept).
- `openspec-plugin/openspec.module.css`: the meter track's width for the readable bar.
- `openspec-plugin/messages.ts`: the figure's text (if any new key is needed; `progressLabel` exists).
- Its page tests: assertions for the figure in the list row, the header and the tasks tab.
