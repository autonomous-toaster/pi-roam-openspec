# Proposal

## Why

The first slice (`openspec-browse-view`) put the OpenSpec view on the project: a `workspaceView` offered on a coding
project. In the coding app that turned out to be **invisible in practice**:

- A project shows one view, its kind's own `ProjectView` (the start composer); the OpenSpec view is only in the list
  the order falls back to, so **installing the plugin changes nothing a person can see**.
- Nothing in the coding app lists a project's other views: to reach it a person must know the address
  (`/w/<project>?view=toaster.openspec.openspec`) or find **Settings → Opens with** and make it the project's default.
- On first open it asks for a **folder** again (a raw path, two steps: make the folder thing, then set it), though the
  person is usually in a session already working in that folder.
- The rail-row menu (`CodingRailActions`) would be the natural "OpenSpec" entry on a project row, but it is a built-in
  plugin's contract and a third-party plugin cannot contribute to it.

Plannotator's annotations panel shows what a good integration looks like here: a **pane in the session's "+" menu**,
beside the transcript, opened by a click. OpenSpec's tree belongs to the project, but the person's day is in sessions
of that project — so the pane is where they look for it.

## What Changes

- **A session side pane `OpenSpec`**, contributed to `SessionParts` (`sidePart`, as Plannotator's Annotations panel
  does), offered in the "+" menu of a session's area. It shows the OpenSpec tree of the **session's project**: the
  session's parent workspace (a coding project) → that project's `toaster.openspec.folder` thing → its tree.
- The pane says plainly where it is: the project's name, the folder read, and when there is no folder thing yet for
  that project, the same one-step **Set folder** field (making the folder thing and setting the path).
- When the session is not in a coding project (no project parent), the pane says so and reads nothing.
- **The project view stays** (the same component, its own address), so a link to the project's OpenSpec view still
  works; the pane is the discoverable entry point.
- **The folder step is smoother**: a project with no folder thing still gets the one field (the app's API does not let
  a third-party plugin read the project's own folder); the field is shown in the pane with the project's name so it is
  clear which project it belongs to.

## Capabilities

### New Capabilities

- `openspec-session-pane`: the OpenSpec pane in a session's area — its entry in the "+" menu, what it shows for a
  session's project, the no-project and no-folder states, and the folder set from the pane.

## Impact

- `openspec-plugin/contract.ts`: a page-only side part token (`OpenSpecPane`, a `sidePart` in a new `web-plugin.ts`,
  as Plannotator's `contract.web.ts`/`web-plugin.ts`), and a view id unchanged.
- `openspec-plugin/web.tsx`: the pane component and its registration in `SessionParts`; the project view and the pane
  share the tree components; the pane resolves the session's project from `useWorkspace(session, ["info"]).info.parent`.
- `openspec-plugin/package.json`: exports `./contract.web` for the page-only token (as Plannotator's does).
- No server change: the same `OpenSpecProject` remote and folder thing.
