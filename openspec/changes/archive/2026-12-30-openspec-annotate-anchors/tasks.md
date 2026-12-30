# Tasks

## 1. The anchors

- [x] 1.1 `openspec-plugin/web.tsx`: `MarkdownPanel` takes the change's name (`change: string`) and sets
  `data-plannotator-anchor={`openspec:${change}:${data}`}` on its `data-openspec-artifact` container; the callers pass
  `change.name` (proposal, design, `spec:<capability>`).
- [x] 1.2 `openspec-plugin/web.tsx`: `TasksTab`'s container (`data-openspec-tasks`) sets
  `data-plannotator-anchor={`openspec:${change}:tasks`}`.

## 2. Tests

- [x] 2.1 `openspec-plugin/test/openspec-view.test.tsx`: the proposal's container carries
  `data-plannotator-anchor="openspec:<change>:proposal"`, a spec's `…:spec:<capability>`, the tasks `…:tasks`; the
  pane's view of the same change carries the same anchor as the view's.

## 3. Verify

- [x] 3.1 With the Plannotator plugin applied in a running Pi: annotate a phrase in the OpenSpec pane and in the
  project's OpenSpec view on the same proposal — one context in the Annotations panel (the same anchor), and the sent
  message names `openspec · <change> · proposal`.
- [x] 3.2 `openspec-plugin/README.md`: the `data-plannotator-anchor` the artifacts carry (if the README lists the
  view's attributes).
