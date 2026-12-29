# Tasks

## 1. The CLI runner (server)

- [x] 1.1 `commands.ts`: `runOpenSpec(env, folder, action)` — runs the `openspec` CLI with `cwd` = folder and
      `inheritEnv: true` via `NodeExecutionEnv.exec`, for `validate <change> --json` and `archive <change> -y
      --json`; parses each answer (the JSON; the exit code is not trusted); answers a `CommandAnswer`; a spawn
      failure (`openspec` not found) answers `noCli`. Verifies: `test/commands.test.ts` with the real CLI in a temp
      openspec folder — valid/invalid validate, archived/totals, archive refused on an invalid change (`archive:
      null` with `archive_validation_failed`), no CLI (a `PATH` without `openspec`).
- [x] 1.2 `contract.ts`: the remote method `run(input: { action: "validate" | "archive"; change: string })` and the
      answer types (`CommandAnswer`: `valid` | `issues` | `archived` | `refused` | `noCli` | `readOnly`). Verifies:
      `npm run check` (types) passes.
- [x] 1.3 `server.ts`: the `run` method in the remote factory: `access === "use"` (else `readOnly`), the folder, the
      CLI run, the answer. Verifies: `test/server.test.ts` "validate answers valid", "archive moves the change and
      answers its totals", "a viewer's run is refused readOnly".

## 2. The actions in the pane and view

- [x] 2.1 `web.tsx`: on a selected change (header), **Validate** and **Archive…**; offered only when `canEdit`; an
      answer shown (validate: valid or the issues; archive: the archived name and the specs' totals; a refusal shown;
      `noCli` says the CLI is not found and disables the actions). Verifies: component tests "Validate says valid /
      shows the issues", "Archive… asks, then archives and the change leaves the list", "a viewer sees no action".
- [x] 2.2 The archive confirmation: inline, names the change, says where it moves and that the specs are updated,
      says how many tasks are open when > 0; Cancel runs nothing; Archive runs the method. Verifies: component test
      "the confirmation names the open tasks and Cancel writes nothing".

## 3. Apply and Sync specs in the composer

- [x] 3.1 `web-plugin.ts` / `contract.web.ts`: the page slot `SelectedChange = pageSlot<Record<string, string>>`
      (session id -> the change that session's pane shows; `""` for the change list). `web.tsx`: the pane writes it
      when its selected change changes (and clears the session's entry on the change list). Verifies: `npm run check`;
      component test "the pane records its selected change".
- [x] 3.2 `web.tsx`: a `composerPart` (`slot: "below"`, part `toaster.openspec.apply-sync`) drawn only in a session
      (`where.session`) whose `SelectedChange` names a change: two chips **Apply `<change>`** and **Sync specs
      `<change>`** calling `insert(prompt); focus()` with the prompt naming the change and the skill
      (`openspec-apply-change` / `openspec-sync-specs`); no chip on the change list. Verifies: component test "Apply
      inserts the prompt, not sent", "Sync specs inserts the prompt", "no chip with the change list shown".
- [x] 3.3 `messages.ts`: the chips' labels and the two prompts. Verifies: `npm run check`; the composer test.

## 4. Integration check

- [x] 4.1 Run `npm run check`, `npm test`, `npm run test:page`; apply in a running Pi, do validate -> archive and an
      Apply chip once from a real page with the real CLI. Verifies: all pass, the plugin applies and answers.
