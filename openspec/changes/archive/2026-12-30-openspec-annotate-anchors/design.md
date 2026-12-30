# Design

## Context

`web.tsx` renders a change's artifacts in `ArtifactPanel` → `MarkdownPanel` (`<div data-openspec-artifact={data}>` +
Elanor's `Markdown`) and, for the tasks tab, `TasksTab` (`<Stack data-openspec-tasks="">` of `TaskRow`s). Both are
drawn by `Tree`/`ProjectScreen` (the all-workspace view `OpenSpecScreen` and the session pane `OpenSpecPaneView`
share them), so one attribute on each container covers the view and the pane. The Plannotator plugin
(`toaster.plannotator`) reads `data-plannotator-anchor` on a selection's nearest ancestor as the block's name and key
(`page:<route>:anchor:<value>`), and shows the anchor (with `:` → ` ·`) as the annotation's title for the agent.

## Goals / Non-Goals

**Goals:**
- The same artifact in the view and in the pane is the same annotation place; its title names the change and artifact.
- Zero coupling: a plain `data-*` attribute; no import, no contract, no server change.

**Non-Goals:**
- Anchoring individual paragraphs or tasks (the container is the place; the quote locates the words in it).
- Changing the change's tab navigation or the `data-openspec-artifact` attribute (kept: tests and readers use it).

## Decisions

### The anchor's value: `openspec:<change>:<artifact>`

- `<change>` is the change's directory name as the tree reads it (`ChangeRead.name` — the same in the view and the
  pane, the same the folder has).
- `<artifact>`: `proposal`, `design`, `spec:<capability>` (the specs tab shows one capability at a time, as
  `MarkdownPanel`'s `data` already names it), `tasks`.
- The colon-separated form is the Plannotator plugin's convention for an anchor's parts (shown as ` · ` in its
  titles); the OpenSpec plugin does nothing with the value but write it.

### Where the attribute goes

- `MarkdownPanel` (the `<div data-openspec-artifact={data}>`) gains the attribute; it takes the change's name (the
  callers, `ArtifactPanel` and `SpecsTab`, have `change.name`).
- `TasksTab`'s container (`<Stack data-openspec-tasks="">`) gains it; the task rows stay as they are (their checkboxes
  and text are read by the tasks' own behaviour).
- Only the presence of `data-plannotator-anchor` matters to the Plannotator layer; other readers ignore it.

## Risks / Trade-offs

- **The anchor's format is a convention of another plugin** (colon-separated parts): documented here and in the
  Plannotator plugin; a change of either side is a data-attribute rename, no compile-time coupling.
- **An artifact shown twice** (the view and a pane on one page): both carry the same anchor — the same place (as
  intended), the layer's lookup finds the nearest block holding the words.
- **Two changes of the repo's own name** (two changes with the same directory name cannot exist in one folder): the
  anchor includes the change's name, so no collision within a project.
