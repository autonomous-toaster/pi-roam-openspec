# Proposal

## Why

The pane's empty states are ugly and uninformative: "No active changes" is one bare sentence under a small raw icon,
pushed down by the `EmptyState`'s large top padding, and the other states (no tree, no folder, not a coding project,
denied) are plain `Text` of the content's weight. In a narrow side pane they read as broken rather than as a state.

## What Changes

- One **empty state** component (used by the pane and the project view) that follows the page's own idiom (`EmptyState`
  with a muted icon sized like the terminals' empty pane, a title, a description, and an action when there is one),
  centred and with small padding — not the default large top padding of `EmptyState`.
- **Words that say what to do**: "No active changes" gets a line ("Changes show here while they are being planned and
  implemented; archived ones are in openspec/changes/archive/."), "no folder" and "no tree" say whose folder and where to
  fix it, "not a coding project" says the pane is for sessions in a coding project, the denied state says why.
- Every state that reads nothing uses that one component (no plain `Text` states left).

## Capabilities

### Modified Capabilities

- `openspec-pane-ux`: the empty and denied states are one centred empty state with a muted sized icon, a title, a
  description and an action where one applies.

## Impact

- `openspec-plugin/web.tsx`, `openspec.module.css`, `messages.ts`. No server or contract change.
