# pi-roam-openspec

OpenSpec for Pi Roam: a coding project's OpenSpec tree (its changes, proposals, designs, delta specs and tasks) in a
session's side pane and in a view on the project — read live from the project's folder on This device — with its
OpenSpec CLI actions (validate, archive) and prompts that ask the session's agent to apply a change or sync its specs.

- `openspec-plugin/` — the plugin (`toaster.openspec`, title "OpenSpec"). See its `README.md` (what it does, the files).
- A session side pane **OpenSpec** in the "+" menu (the same tree, per session's project), a view on the project,
  ticking a task off in `tasks.md`, `Validate` / `Archive…` / `Apply` / `Sync specs` in the change's `…` menu.
- The planning artifacts live in `openspec/changes/` (`openspec-browse-view`, `openspec-session-pane`,
  `openspec-pane-commands`, `openspec-pane-polish`).

```sh
cd openspec-plugin
npm install --ignore-scripts                             # the plugin's dev dependencies (Pi Roam as a dev dependency)
npm run check                                            # tsc, Biome, pi-roam plugin check
npm test                                                 # the pure and server tests (the real CLI, a real Pi)
npm run test:page                                        # the component tests (a real Chromium on a real Pi)
pi-roam plugin install "$(pwd)" --yes && pi-roam apply   # load into the running Pi, then reload the page
```
