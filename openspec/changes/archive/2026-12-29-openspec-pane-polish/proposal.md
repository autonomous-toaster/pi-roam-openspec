# Proposal

## Why

The OpenSpec pane and project view work but the UX is odd: the CLI actions look like navigation (plain tertiary
buttons beside Back), answers are a floating text line that lingers across changes, the archive confirmation pushes the
layout down, the composer chips are a separate two-step gadget that inserts verbose prompts, tabs are buttons, progress
is bare text, `Refresh` is always there though the folder is watched, and empty/error states are plain text.

This change gives the pane the page's own idioms (Menu, Notice, Meter, Chip, SegmentedControl/Tabs, EmptyState) so it
reads like the rest of Pi Roam, without changing what the plugin does.

## What Changes

- **One change header**: Back as an icon/link, the change's name, a status **Chip** (`valid` / `N issues` / `archived`),
  a **Meter** of tasks done, and a **`…` menu** holding **Validate** and **Archive…** (Archive last, danger-styled).
  Actions no longer sit as buttons beside navigation.
- **Answers as `Notice`s, scoped to the change**: valid → a positive status; issues → a `Notice` (negative) listing
  them; no CLI → a warning `Notice`; a refusal → a negative `Notice`. An answer belongs to the change it was for and is
  cleared when the selected change changes or when the list shows.
- **Archive confirmation as a `Notice` (warning) with Cancel / Archive**, and after success a dismissible `Notice` on
  the list ("Archived add-auth as 2026-…: 1 added, 0 modified, 0 removed").
- **Apply / Sync specs in the pane's `…` menu** (the one place a change's controls are, beside Validate and
  Archive…): a menu item puts a **short** prompt at the composer's caret and focuses it; the person sends it. No chip
  row or buttons above the composer.
- **Tabs as tabs** (`SegmentedControl` or `Tabs`): Proposal, Design, Specs, Tasks with tab semantics.
- **The change list**: each row a name with a `Meter` (done/total) and small `Chip`s for the artifacts present
  (proposal, design, specs, tasks).
- **No `Refresh`** in the list (the folder is watched); kept only as a **Retry** in the no-tree / failed state.
- **Empty and denied states as `Notice`/`EmptyState`** with an icon (noTree, noFolder, forSessions, denied).
- **Pane header**: the project name as a heading.

## Capabilities

### New Capabilities

- `openspec-pane-ux`: the pane's and view's look and interactions — the change header with its `…` menu, the answers and
  confirmations as notices, the composer's dismissible Apply / Sync chip row, the list's meters and chips, tabs, and
  the empty/denied states.

## Impact

- `openspec-plugin/web.tsx`, `openspec.module.css`, `messages.ts`, `web-plugin.ts` (the dismissed-change page slot).
- No server, contract or CLI change: the same `run` / `tick` methods and answers.
