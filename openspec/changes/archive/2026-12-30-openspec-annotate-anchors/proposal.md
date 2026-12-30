# Proposal

## Why

A person annotates the OpenSpec view's text with the Plannotator plugin's page layer: the annotation is a *page place*
whose key is the page's route and the text block's locator. The same artifact opened in the project's OpenSpec view and
in a session's OpenSpec pane is two different routes — two places: the annotation made in the pane is not the one the
view shows (two contexts in the Annotations panel, a reveal that says it is not on this page), and the title the model
reads is the route's name (`coding.app · ~side · toaster.openspec.pane · …`) rather than what was annotated. The
Plannotator plugin already reads an opt-in attribute — `data-plannotator-anchor` — on a block its owner names: a block
that carries it is that named place wherever it shows, and its name is the annotation's title for the agent.

## What Changes

- **The artifact containers are named for annotation**: the Markdown artifact panel and the tasks tab carry
  `data-plannotator-anchor="openspec:<change>:<artifact>"` — `openspec:<change>:proposal`, `…:design`,
  `…:spec:<capability>`, `…:tasks` — on their container: the change's own name (its directory) and the artifact, so the
  same artifact is one place in the view and in the pane.
- Nothing else: no import of the Plannotator plugin (the attribute is a plain `data-*` name; an installation without
  that plugin is unaffected), no protocol, no read of anything new.

## Capabilities

### New Capabilities
- (none)

### Modified Capabilities
- `openspec-view`: the artifact containers of a change (proposal, design, specs — per capability — and tasks) carry
  the `data-plannotator-anchor` name of the artifact (a view and a pane show the same artifact as the same place).

## Impact

- `openspec-plugin/web.tsx`: `MarkdownPanel` takes the change name and its artifact's name (`proposal`, `design`,
  `spec:<capability>`) and sets the attribute on its container; `TasksTab` sets it on its container; the test
  `test/openspec-view.test.tsx` asserts the attribute for the tabs.
