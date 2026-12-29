# Design

## Context

See `proposal.md` — Why, and `openspec-browse-view/design.md`'s amendment: this plugin is its own repository, so it
uses only the app's API (`/v1`, `/v1/server`, `/v1/web`, `/v1/web/kit` is **not** for plugins). What that API gives
for this change:

- `SessionParts` (from `/v1/web`): a plugin contributes a **side entry** (`sidePart({ token, title, icon, component,
  route?, opens?, … })`), offered in the session area's "+" menu — the same mechanism Plannotator's Annotations panel
  uses (`toaster.plannotator.annotations`).
- `sidePart` is a maker on `/v1/web`'s `plugin(name)`: a token `plugin("toaster.openspec").sidePart<undefined>("pane")`,
  its `part` `toaster.openspec.pane`. The token must live in a page-only file (`contract.web.ts`, imported by
  `web.tsx`): its declaration calls `/v1/web`'s `plugin`, which the server facet cannot import.
- `useWorkspace(workspace, ["info"])`: a workspace's `info` (`kind`, `name`, `parent`) — the session's parent, and the
  parent's kind name (`pi.coding.project`) and name.
- `useNearestDefaults(project)` (`/v1/web/sessions`): the project's nearest session defaults → `location` (a folder
  on a machine) — the project's own folder, read with no configuration of the plugin's own.
- The `OpenSpecProject` remote `{ workspace, folder }` — the same one the project view holds.

The plugin cannot: contribute a rail-row menu item (`CodingRailActions` is `/v1/web/coding`, not the app's API), or
list a project's views. It does not need to read the project's folder itself: `useNearestDefaults` gives it on the
page.
and the project view stays as the address-reachable one.

## Goals / Non-Goals

**Goals:**

- One tree component set, two entries: a **session side pane** (the "+" menu) and the existing **project view**.
- The pane resolves the session's project and its folder thing; when there is none it says so and offers the
  one-step folder set.
- No server change; the same `OpenSpecProject` remote and `toaster.openspec.folder` thing.

**Non-Goals:**

- A rail-row menu item, a project view picker, or reading the project's folder automatically (not possible with the
  app's API).
- Multi-machine reach (still This device only).

## Decisions

### D1. A side entry in `SessionParts`, its token in `contract.web.ts`

`web-plugin.ts` exports `openspecWebPlugin = plugin("toaster.openspec")` (the page's maker, `/v1/web`), and
`contract.web.ts` exports `OpenSpecPane = openspecWebPlugin.sidePart<undefined>("pane")` (as Plannotator's
`contract.web.ts`/`web-plugin.ts`). `web.tsx` contributes:

```ts
self.contribute(SessionParts, [
  sidePart({ token: OpenSpecPane, title: messages.message("title"), icon: DescriptionIcon, component: OpenSpecPaneView }),
]);
```

**Why:** this is the documented way a third-party plugin adds a pane to the "+" (Plannotator does exactly this); the
token's part is the address's piece (`~side/toaster.openspec.pane`), the entry has no piece (`undefined`).
**Alternative:** a header item — only a button, still no view.

### D2. The pane resolves the session's project, then the project's own folder

The pane gets `{ session }` (`SidePartProps<undefined>`); it reads `useWorkspace(session, ["info"])` → `info.parent`
(the session's parent workspace) and `useWorkspace(parent, ["info"])` → `kind`, `name`. It shows the tree only when
`kind === "pi.coding.project"`. The folder is the project's own folder, read with `useNearestDefaults(parent)`
(`location` as a folder, or none — a scratch folder or no defaults); the tree is the `OpenSpecProject` remote with
`{ workspace: project, folder }`.

**Why:** the session is where the person works, the tree belongs to its project, and the project's folder is already
the project's — nothing for the person to configure. **Alternative:** a folder thing of the plugin's own (dropped:
it asked the person for a path the project already has).

### D3. One component set, two entries

`web.tsx` keeps `OpenSpecScreen` (the `workspaceView` for a project's own address) and adds `OpenSpecPaneView` (the
side entry); both render `ProjectScreen`/`TreeScreen` with the project's workspace. The pane passes the session's
parent project; the project view passes `props.workspace`. **Why:** one code path for the folder, the tree, the tabs,
the tick; the two entries differ only in how the project is known.

### D4. The pane names the project and says what it cannot read

A line with the project's name; when the session is not in a coding project, the pane says it is for sessions in a
coding project and reads nothing; when the project's defaults name no folder (a scratch folder or none), the pane
says the project has no folder to read; when the folder has no `openspec/` directory, it says that.

### D5. No server, store or remote changes

The same `OpenSpecProject` remote (its params `{ workspace, folder }`). A tick in the pane is the same `tick` method
(reach from `givesTo`, `use` to tick). **Why:** the pane is a page entry; nothing new to serve.

## Risks / Trade-offs

- **A session in an archived project / a session with no parent**: `info.parent` may be `null` → the pane says it is
  for sessions in a coding project.
- **Two tabs of the pane for one project** (two sessions of the same project): each shows the same tree (one remote
  per `{ workspace, thing }` on the page, shared by `useHeld`), no duplication of reads.
- **A session in a project whose defaults name no folder** (a scratch folder or none): the pane says the project has
  no folder to read.
- **The "+" menu only exists in the coding app's session area** (a session's own view has none): the pane is offered
  there; the project view stays for the rest.

## Open Questions

- None.
