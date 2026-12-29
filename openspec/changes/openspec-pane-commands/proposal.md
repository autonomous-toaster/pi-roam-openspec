# Proposal

## Why

The OpenSpec pane (and the project view) can read a change's artifacts and tick a task, but the rest of the OpenSpec
workflow still has to be typed out by hand: validating a change, archiving a finished one, and asking the session's
agent to **apply** a change or **sync** its specs into the main specs. The person is already looking at the change in
the pane; the pane should offer those.

- **Validate**, **Archive…** are the CLI's own operations (`openspec validate`, `openspec archive`): the pane runs the
  CLI the person already has on This device, in the project's folder, and shows its answer — not a re-implementation
  of OpenSpec's rules (validation, merging delta specs into the main specs, the archive's date-prefixed move).
- **Apply** and **Sync specs** are *the agent's* workflows (the `openspec-apply-change` and `openspec-sync-specs`
  skills), not CLI commands. The pane cannot send to the session's agent, but the **composer** can: a composer part
  inserts the prompt at the caret, and the person sends it. So the pane makes the change the "current" one and the
  composer offers **Apply `add-auth`** / **Sync specs `add-auth`**, which put the prompt in the box.
- **No "New change"**: a change is never created from the pane — changes come from iterating with the agent
  (explore/propose).

## What Changes

- **Change actions in the pane and the project view** (the same components):
  - **Validate**: runs `openspec validate <change> --json` in the project's folder; shows valid, or the issues'
    messages.
  - **Archive…**: asks first (naming the change, where it moves, how many tasks are still open), then runs
    `openspec archive <change> -y --json`; shows what it did (`archivedAs`, specs added/modified/removed). The
    change then leaves the active list.
  - **Apply the change** / **Sync specs**: the pane records the change it shows as the session's **OpenSpec
    change** (a page slot); the session's composer then shows two chips — **Apply `add-auth`** and **Sync specs
    `add-auth`** — which insert the prompt for the session's agent (`openspec-apply-change` / `openspec-sync-specs`)
    at the caret, focused, for the person to send.
- **What is not offered**: "new change" (changes come from the agent's explore/propose); a direct send to the agent
  (no page API for it; the composer insert is the way the agent is asked).
- The CLI runs on **This device** in the project's folder (the same folder the pane reads). When `openspec` is not
  found, the CLI actions say so; the tree and the agent prompts keep working.
- **Only a reader with `use`** on This device at the project sees the actions (the same reach that lets them tick).

## Capabilities

### New Capabilities

- `openspec-commands`: validating and archiving a change from the pane (and the project view) by running the OpenSpec
  CLI in the project's folder on This device; the composer's Apply / Sync prompts for the change the pane shows; the
  confirmations and refusals.

## How it maps

| Action | What runs | Writes |
| --- | --- | --- |
| Validate | `openspec validate <change> --json` | nothing |
| Archive… | `openspec archive <change> -y --json` | moves the change to `archive/<date>-<name>/`, updates `openspec/specs/` |
| Apply `x` (composer chip) | inserts the `openspec-apply-change` prompt in the composer | nothing (the agent works when sent) |
| Sync specs `x` (composer chip) | inserts the `openspec-sync-specs` prompt in the composer | nothing (the agent works when sent) |
