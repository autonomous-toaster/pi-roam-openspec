# Tasks

## 1. The pane's page-only token

- [x] 1.1 `web-plugin.ts`: `export const openspecWebPlugin = plugin("toaster.openspec")` (from `@earendil-works/pi-roam/v1/web`);
      `contract.web.ts`: `export const OpenSpecPane = openspecWebPlugin.sidePart<undefined>("pane")`; `package.json`
      `exports` gains `"./contract.web": "./contract.web.ts"`. Verifies: `npm run check` passes; the token's `part` is
      `toaster.openspec.pane`.
- [x] 1.2 `messages.ts`: the pane's texts (`title` reused; a line naming the project, e.g. `project: "Project"`, a
      `forProjects` line for a session not in a coding project). Verifies: `npm run check` and the messages test pass.

## 2. The pane component and its entry

- [x] 2.1 `web.tsx`: register the side entry in `SessionParts` (`sidePart({ token: OpenSpecPane, title:
      messages.message("title"), icon: <Icon>, component: OpenSpecPaneView })`) and export `OpenSpecPaneView`. Verifies:
      `npm run check`; a component test that the "+" menu of a session's pane tabs offers "OpenSpec" and opening it
      shows the pane.
- [x] 2.2 `OpenSpecPaneView` resolves the session's project: `useWorkspace(session, ["info"]).info.parent`, then
      `useWorkspace(parent, ["info"])` → `kind === "pi.coding.project"` → the same `ProjectScreen`/`FolderScreen`/
      `TreeScreen` flow used by the project view with `workspace = parent`. Not a coding project (or no parent): a line
      saying the pane is for sessions in a coding project, reading nothing. Verifies: component test "a session in a
      coding project shows its project's changes and the project's name"; "a session not in a coding project says so".
- [x] 2.3 `FolderScreen`'s no-folder state in the pane: says no folder is set for the project and offers the one-step
      field (make the folder thing in the project with `useMakeIn`, set the folder), naming the project. Verifies:
      component test "the pane with no folder thing says so and sets the folder".

## 3. The pane's tree and tick

- [x] 3.1 The pane's tree: the change list, the tabs (Proposal, Design, Specs, Tasks), a tick for a reader with `use`
      on This device at the project (the same `OpenSpecProject` remote held for `{ workspace: project, thing }`).
      Verifies: component test "the pane lists the changes and opens a change's tasks".
- [x] 3.2 The project view stays as it is (the address reaches the same tree); both entries share the components.
      Verifies: the existing `openspec-view` component tests still pass.

## 4. Integration check

- [x] 4.1 Run `npm run check`, `npm test`, `npm run test:page` and the whole plugin in a real page: the pane in the "+"
      menu, its tree, a tick. Verifies: all pass and no page errors.
