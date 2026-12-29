# Tasks

## 1. Plugin scaffold

- [x] 1.1 Make the plugin folder `openspec/` in this repository: `plugin.json` (`name: "toaster.openspec"`, title,
      description, `requires: ["pi.coding"]`), `package.json` (`type: module`, `@earendil-works/pi-roam` as peer and
      dev dependency, the `format`/`check`/`test`/`test:page` scripts as the `hello` starter has), `tsconfig.json`
      extending `@earendil-works/pi-roam/tsconfig.plugin.json`, `biome.json` extending its Biome config, `.gitignore`.
      Verifies: `npm install --ignore-scripts && npm run check` passes on the empty scaffold and `pi-roam plugin check .`
      reports no finding.
- [x] 1.2 `plugin.ts` exporting `openspecPlugin = plugin("toaster.openspec")` and `messages.ts` with the plugin's
      texts (view title, tabs, empty/absent lines, tick, refusals). Verifies: `npm run check` passes;
      `checkCatalog(messages)` test in `test/messages.test.ts` passes.
- [x] 1.3 `README.md` (a `# Title` and a paragraph: what the plugin does, that it reads a project's `openspec/` tree
      from its folder), and `CHANGELOG.md` with `## [0.1.0]`. Verifies: the files exist and `README.md` starts with a
      `# ` line.

## 2. Tasks parsing and toggling (pure)

- [x] 2.1 `tasks.ts`: `parseTasks(markdown)` → ordered sections (`## ` headings) and tasks (`- [ ]` open, `- [x]` and
      `- [X]` done) with their line numbers; `toggleTaskLine(lines, line, expectedDone)` flipping one line's checkbox
      and returning the new lines, or a refusal when the line does not hold the expected checkbox. Verifies:
      `test/tasks.test.ts` covers open/done, uppercase `X` done, sections with their tasks, an absent file, tick,
      untick, uppercase `X` untick, and a stale line refused.
- [x] 2.2 `taskProgress(markdown)` → `{ done, total }` for the change index, from `parseTasks`. Verifies: covered in
      `test/tasks.test.ts` (an empty or absent tasks file is 0 of 0).

## 3. The project remote (server)

- [x] 3.1 `contract.ts`: `OpenSpecView = openspecPlugin.view("openspec")` and the remote
      `OpenSpecProject = openspecPlugin.remote("project", { version: 1, params: { workspace: WorkspaceId },
      hostAddress: () => Server(), admission: obj({ access: oneOf("use", "read") }), state: {}, methods: { … } })`
      with members answering the change index (`index`) and one change's artifacts (`change`) and the method
      `tick(input: { change, line, done })`. Verifies: `npm run check` (types) passes.
- [x] 3.2 `reach.ts` / `server.ts`: resolve the project's folder and machine from its nearest session defaults
      (`nearestDefaults`); `admit` with `placeAccess` at the project (person only, `use`/`read`/deny with the machine
      rule's words); `reachablePath` on every path with the project's folder as the folders for `read`. Verifies:
      `test/server.test.ts` "a reader with no reach is refused" and "a path outside the reach (and a link out) is
      refused".
- [x] 3.3 `server.ts`: read the tree from the folder — list `openspec/changes/` one level (skipping `archive`), read
      each change's `.openspec.yaml` (`created`) and its artifacts, sort newest first by `created` then name; a
      folder with no `openspec/` answers "no tree" rather than failing. Verifies: `test/server.test.ts` "lists the
      active changes newest first", "archive is not a change", "a project without openspec answers no tree".
- [x] 3.4 `server.ts`: the tick method — read `tasks.md`, apply `toggleTaskLine` on the line sent, write back with
      `writeFile`, refuse off-reach / a stale line / an unreachable path with a message, changing nothing. Verifies:
      `test/server.test.ts` "ticks an open task and leaves the rest of the file", "refuses a stale line", "a reader
      who may not edit is refused".
- [x] 3.5 `server.ts`: watch the project's `openspec/` folder (recursive, `ExecutionEnv.watch`) and re-read what
      changed so the held members follow; a watch the machine cannot do falls back to reading on open and after
      writes. Verifies: `test/server.test.ts` "a new change appears and an edited artifact updates without a poll".

## 4. The workspace view (page)

- [x] 4.1 `web.tsx`: register the view with `workspaceView(self, { id: OpenSpecView, title, component, kinds:
      [Project], route: OpenSpecRoute })`; a `RouteShape` for the change and the tab (and the capability for specs),
      a malformed piece falling back to the index. Verifies: `test/route.test.ts` parses/formats round-trip and the
      fallback.
- [x] 4.2 The change index: hold `OpenSpecProject` with `useHeld` for the workspace, list the changes with their
      `n/m` task progress and which artifacts are present, select a change into the route; say "no OpenSpec tree"
      when there is none. Verifies: `test/openspec-view.test.tsx` (a component test: a project with two changes
      lists them with their progress; a project without `openspec/` says so).
- [x] 4.3 The artifact tabs: Proposal, Design, one tab per delta spec, Tasks; render Markdown the page's way; say an
      absent artifact is absent. Verifies: `test/openspec-view.test.tsx` "the proposal tab shows its Markdown", "one
      tab per delta spec", "an absent artifact says so", and a reload on the change+tab address opens the same.
- [x] 4.4 Ticking a task: a checkbox per task through `useAction` on the held member; shown only with edit reach; a
      refusal shows the message and re-reads the file. Verifies: `test/openspec-view.test.tsx` "an editor ticks a
      task and it stays ticked", "a read-only reader is offered no tick".

## 5. Integration check

- [x] 5.1 Run the whole plugin against a real server (`testServer({ plugins: [dir] })` with a project whose folder
      holds an `openspec/` tree): index, read a change, tick a task, and a change written on disk shows up — the
      specs' scenarios end to end. Verifies: `npm test` and `npm run test:page` pass, `npm run check` passes.
