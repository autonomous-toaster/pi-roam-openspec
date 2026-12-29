# Tasks

## 1. The change header and the actions menu

- [x] 1.1 `web.tsx`: the selected change's header becomes: Back as an `IconButton` (ArrowBackIcon, aria-label "All
      changes"), the name, a status `Chip` (valid / N issues / archived), a `Meter` of tasks done/total (aria-label
      `n/m tasks`), and a `…` `Menu` with **Validate** and **Archive…** (Archive last, negative; only with `canEdit`;
      disabled on `noCli`). Replace `ChangeActions`' row of buttons. Verifies: `npm run check`; component test "the
      change header shows the name, chip, meter and the actions menu", "a viewer sees no actions menu".
- [x] 1.2 `web.tsx`: the answer state is `{ change, answer }` in `Tree`, cleared when the route's change changes or is
      `undefined`; the `valid` answer turns the status chip positive. Verifies: component test "an answer clears when
      the change changes".

## 2. Notices

- [x] 2.1 Answers as notices: issues → `Notice.Root semantic="negative"` (title "N issues", detail the messages);
      refused → negative notice; `noCli` → warning notice. Verifies: component test "Validate shows a negative notice
      with the issues", "a refusal is a negative notice".
- [x] 2.2 Archive confirmation as a `Notice.Root semantic="warning"`: title "Archive `<change>`?", detail (where it
      moves + "N tasks still open" when > 0), Cancel and Archive (`semantic="negative"`); Cancel runs nothing.
      After a successful archive, the list shows a dismissible `Notice.Root semantic="information"` with the archived
      name and totals (`onClose` clears it). Verifies: component tests "Archive… confirms in a notice and Cancel
      writes nothing", "after archiving, a dismissible notice on the list says what was archived".

## 3. Apply and Sync specs in the pane's menu

- [x] 3.1 `web-plugin.ts`: the page slot `PendingPrompts` (change name -> `{ kind, seq }`); the pane's `…` menu carries
      **Apply** and **Sync specs** (beside Validate and Archive…) in a session pane; `web.tsx` `PromptInserter` (the
      `composerPart`, renders nothing) reads it for the session's `SelectedChange`, inserts the short prompt, focuses
      and clears it. Verifies: component tests "the pane's … menu carries Apply and Sync specs", "Apply asked from the
      pane's menu puts the short prompt in the composer", "no prompt is put in the composer without a request".
- [x] 3.2 `messages.ts`: the short prompts (apply, sync), the menu labels, the notice titles, the empty-state titles.
      Verifies: `npm run check`.

## 4. Tabs, the list, empty states

- [x] 4.1 Tabs: `SegmentedControl` (or `Tabs`) for Proposal/Design/Specs/Tasks with an `aria-label`; the specs
      capability sub-tabs stay chips. Verifies: component test "the tabs switch to the tasks tab".
- [x] 4.2 The list: each row shows the name, a `Meter` (done/total) and soft `Chip`s for the artifacts present
      (proposal, design, specs, tasks); no `Refresh` in the list. Verifies: component test "a list row shows the meter
      and the chips of the artifacts the change has".
- [x] 4.3 Empty/denied states as `EmptyState`/`Notice` (no tree with Retry, no folder, not a coding project, denied).
      Verifies: the existing component tests still pass (adjusted to the new text/test-ids).

## 5. Integration check

- [x] 5.1 `npm run check`, `npm test`, `npm run test:page`; apply in the running Pi and open the pane once. Verifies:
      all pass; the plugin applies; no page errors.
