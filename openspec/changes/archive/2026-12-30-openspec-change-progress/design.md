# Design

## Context

`change.tasks.done` and `change.tasks.total` are already in the tree read (`ChangeRead.tasks`, from `tree.ts`'s
`tasks.md` parse). The view draws two `Meter.Root`s today (`openspec-plugin/web.tsx`): one in `ChangeList`'s row and
one in `ChangeHeader`, both with `styles.meterTrack` (48px × 4px), the value `(done / total) * 100`, the accessible
name `progressLabel(done, total)` (`N of M tasks done`), and the `data-openspec-change-progress` marker. Both are
conditional on `change.tasks.total > 0`. The tasks tab (`TasksTab`) shows the sections and their task rows and no
progress at all.

## Goals / Non-Goals

**Goals:**

- One progress piece used in all three places (the main panel's change list, the change panel's header, the tasks
  tab), so the look and the markup stay one thing.
- A bar wide enough to read plus the `done/total` figure beside it.
- The figure and the bar read the same figure and move together when a task is ticked.

**Non-Goals:**

- No per-section progress bars in the tasks tab (the change's own progress is the requirement; per-section is noise).
- No new server read, no change to `ChangeRead` — `done`/`total` already come from the live tree read.
- No change to the `…` menu, the CLI actions or the status chip.

## Decisions

**One `ChangeProgress` component (`{ change, wide }`, or `{ done, total }`).** It draws
`Meter.Root` (value `done/total * 100`, accessible name `progressLabel(done, total)`, `data-openspec-change-progress`)
with a `Meter.Track` class for the width, `Meter.Indicator`, and a `Text` with the figure `done/total`
(`data-openspec-progress-figure`). It returns `null` when `total === 0`. The three callers keep their own outer
layout (main panel's list row: `Stack row`; change panel's header: `Stack row`; tasks tab: a `Stack row` at the top
of the tab). Alternative —
a `width` prop with three values — avoided: one readable bar in every place is simpler and is what was asked.

**The bar's width is a CSS class, not an inline style.** `styles.meterTrack` becomes the readable track
(`width: 96px`, `height: 6px`, radius 3px, as the existing colours), and a `styles.meterTrackWide` for the tasks tab
is not needed: the same 96px track reads in the tab. If the list row gets crowded the track can stay 96px because the
row is a `Stack row` that wraps. Alternative — keep 48px and only add the figure — avoided: a 48px bar can barely be
read and the figure alone would not be a "loading bar".

**The figure's text is `done/total`.** `progressLabel` stays the accessible name (already in `messages.ts`). The
visible figure is `${done}/${total}` — a new message key (`progressFigure`: `(done, total) => \`${done}/${total}\``)
so a translation can word it differently. Alternative — `3 of 7` — avoided: the figure sits next to the bar, it
should be short and scannable.

**The tasks tab's bar reads the same `change.tasks` as the header** (the `ChangeRead` passed down to `TasksTab`), so
after a tick — which re-reads the tree — both show the new figure. The tab does not recompute counts from
`parseTasks(change.tasks.markdown)`: one source (`change.tasks.done/total`), one truth. (Both count the same way —
`tree.ts` and `tasks.ts` parse the same checkbox lines.)

**The header's chip row is unchanged.** The figure is added beside the existing meter inside the change panel's header
row, not in a new row (the header is one line: Back, name, status chip, progress, menu).

## Risks / Trade-offs

- The header row is already busy (Back, name, status chip, progress, `…`). Adding `3/7` makes it slightly wider;
  it is short and on the same line, so the row's `Stack row` wraps if the pane is narrow.
- The list row gains a figure next to a bar; with many changes it is still one short line per change.
- No server change, so nothing to migrate; a wrong figure would be a display bug only, covered by the page tests.
