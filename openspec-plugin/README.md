# OpenSpec

A coding project's OpenSpec tree in a session's side pane (and in a view on the project): its changes, each change's
proposal, design, delta specs and tasks, and its task progress — read live from the project's own folder on This device,
with its OpenSpec CLI actions (validate, archive) and prompts that ask the session's agent to apply a change or sync
its specs.

- **The pane** (`toaster.openspec.pane`): in a session's "+" menu, the tree of the session's project — the project's
  folder (its session defaults' location), its active changes newest first, with a tasks `Meter` and `Chip`s for the
  artifacts each has. A change opens in tabs: Proposal, Design, Specs (one per capability) and Tasks; an editor ticks a
  task off, written back to `tasks.md`.
- **The view** (`toaster.openspec.openspec`): the same tree as an all-workspace view on a coding project, by its
  address or the project's Opens with.
- **The change's `…` menu**: Validate and Archive… (the `openspec` CLI, run in the project's folder on This device);
  in a session, also Apply and Sync specs, which put a short prompt in the composer for the session's agent
  (`openspec-apply-change` / `openspec-sync-specs`).
- **Live**: the folder is watched; a change on disk shows without a reload. The tree is never copied into Pi.
- **Annotations**: each artifact's container carries `data-plannotator-anchor="openspec:<change>:<artifact>"` (`proposal`,
  `design`, `spec:<capability>`, `tasks`), the same in the view and the pane, so the Plannotator plugin treats an
  artifact as one annotation place wherever it is shown.

Needs the OpenSpec CLI (`openspec`) on This device for Validate and Archive…; without it the tree still works.
This device only for now.
