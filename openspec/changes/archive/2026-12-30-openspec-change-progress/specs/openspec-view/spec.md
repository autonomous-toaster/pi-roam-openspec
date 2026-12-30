## ADDED Requirements

### Requirement: Task progress is read as a bar and a figure

A change's task progress SHALL be shown as a bar (a `Meter`, with track long enough to read at a glance) together with
the figure `done/total`, so the bar and the number say the same thing. Its accessible name SHALL read the progress
(`N of M tasks done`). A change whose `tasks.md` has no tasks (`total` 0) SHALL show no bar and no figure.

#### Scenario: A change three of seven done

- **WHEN** a change's `tasks.md` has seven tasks of which three are ticked
- **THEN** its progress shows a bar filled three sevenths and the figure `3/7`

#### Scenario: A change with no tasks

- **WHEN** a change has no `tasks.md`, or a `tasks.md` with no tasks
- **THEN** no progress bar and no figure are shown for it

### Requirement: Progress is shown in the main panel, the change panel and the tasks tab

The main panel's change list (what the "+" opens, where all the changes are listed) SHALL show each listed change's
progress bar and figure. Opening a change SHALL show the same bar and figure in the change panel's header. The
change's tasks tab SHALL show the change's progress bar and figure at its top, so ticking a task moves the bar there
as well as in the header.

#### Scenario: The main panel shows each change's progress

- **WHEN** the tree has a change with three of seven tasks done
- **THEN** its row in the change list shows the bar and `3/7`

#### Scenario: The change panel shows the opened change's progress

- **WHEN** the reader opens that change
- **THEN** its header shows the bar and `3/7`

#### Scenario: The tasks tab shows the change's progress

- **WHEN** the reader opens that change's tasks tab
- **THEN** the tab shows the bar and `3/7` above the sections, and ticking a task there moves the bar
