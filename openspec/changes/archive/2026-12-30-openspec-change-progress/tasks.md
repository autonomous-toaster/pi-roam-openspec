# Tasks

## 1. The progress piece

- [x] 1.1 Add a `ChangeProgress` component in `openspec-plugin/web.tsx`: given a change, it draws `Meter.Root`
      (`value` `(done/total)*100`, accessible name `progressLabel(done, total)`, `data-openspec-change-progress`) with
      a `Meter.Track` (readable width class), `Meter.Indicator` and a `Text` with the figure `done/total`
      (`data-openspec-progress-figure`); returns `null` when `total === 0`.
- [x] 1.2 Add the `progressFigure` message (`(done, total) => `${done}/${total}``) to `messages.ts`.
- [x] 1.3 Make `styles.meterTrack` the readable track (e.g. 96px × 6px, radius 3px) in `openspec.module.css`.

## 2. The three places

- [x] 2.1 The main panel's change list (`ChangeList`): replace the inline `Meter.Root` in each row with
      `<ChangeProgress change={change} />`.
- [x] 2.2 The change panel's header (`ChangeHeader`): replace the inline `Meter.Root` with
      `<ChangeProgress change={change} />` in the header's row.
- [x] 2.3 The tasks tab (`TasksTab`): add `<ChangeProgress change={change} />` at the top of the tab (above the
      sections), so the tab shows the change's progress and moves with a tick.

## 3. Tests and check

- [x] 3.1 Page tests (`test/openspec-view.test.tsx`): the main panel's list row shows the bar and `3/7`; the change
      panel's header shows the bar and `3/7`; the tasks tab shows the bar and `3/7`, and ticking a task there changes
      the figure.
- [x] 3.2 A test that a change with no `tasks.md` (or no tasks) shows no progress figure.
- [x] 3.3 `npx biome check --write .`, `npm run check`, `npm test` and the page tests pass.
