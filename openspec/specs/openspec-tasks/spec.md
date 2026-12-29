# openspec-tasks Specification

## Purpose
A change's `tasks.md` read as its sections and its tasks, and a task ticked off — the checkbox written back to the
file — with the result that everyone who reads the view sees.

## Requirements

### Requirement: A tasks file is read as sections and tasks

A change's `tasks.md` SHALL be read as an ordered list of its sections (the `## ` headings) and its tasks (the
checkboxes under them). A task SHALL be done when its checkbox is `[x]` or `[X]`, and open when it is `[ ]`. A ticked
task SHALL be shown ticked; the tasks under a section SHALL be shown under it.

#### Scenario: Open and done tasks

- **WHEN** `tasks.md` has `- [ ] write the view` and `- [x] write the spec`
- **THEN** the first is shown open and the second ticked

#### Scenario: An uppercase X is done

- **WHEN** `tasks.md` has `- [X] write the spec`
- **THEN** it is shown ticked (an uppercase `X` is read as done)

#### Scenario: Sections and their tasks

- **WHEN** `tasks.md` has two `## ` sections, each with tasks under it
- **THEN** each section is shown with its tasks under it, in file order

#### Scenario: A tasks file that is absent

- **WHEN** a change has no `tasks.md`
- **THEN** the tasks tab says tasks are absent and shows no tasks

### Requirement: A task is ticked off in place

A reader whose ticks on This device at the project include `use` SHALL be able to tick an open task or untick a done
one. The change SHALL be written back to that task's own line in the change's `tasks.md` on This device, flipping only
that line's checkbox and leaving the rest of the file as it was written. A reader with `read` alone SHALL be shown the
tasks but offered no tick.

#### Scenario: Tick an open task

- **WHEN** an editor ticks `- [ ] write the view` on its line in `tasks.md`
- **THEN** that line becomes `- [x] write the view` and the rest of the file is unchanged

#### Scenario: Untick a done task

- **WHEN** an editor unticks `- [x] write the spec`
- **THEN** that line becomes `- [ ] write the spec`

#### Scenario: An uppercase X is left as it was when unticked

- **WHEN** an editor unticks a task whose box was `[X]`
- **THEN** the line becomes `- [ ] …` for that task only

#### Scenario: A reader who may only read

- **WHEN** a reader may read This device at the project but may not use it there
- **THEN** the tasks are shown and no tick is offered

### Requirement: A tick is seen by every reader of the view

After a task is ticked, the change's progress (tasks done of total) SHALL follow for everyone who reads the view, and
the tasks tab SHALL show the task ticked, without a reload.

#### Scenario: Progress follows a tick

- **WHEN** an editor ticks a task in a change with 2 of 5 tasks done
- **THEN** every reader of the view sees 3 of 5 tasks done

#### Scenario: Another reader sees the tick

- **WHEN** two people have the same change open and one ticks a task
- **THEN** the other sees it ticked without a reload

### Requirement: A tick is refused off the reach and on a stale line

A tick SHALL be refused when the reader's ticks on This device at the project do not include `use`, when the task's
file is no longer reachable inside the folder, or when the line the tick was sent for no longer holds that task's
checkbox (another writer changed the file since it was read). A refusal SHALL say why and SHALL change nothing in the
file.

#### Scenario: A reader who may not edit is refused

- **WHEN** a reader without the `use` tick sends a tick
- **THEN** the tick is refused and `tasks.md` is unchanged

#### Scenario: A stale line is refused

- **WHEN** a tick is sent for a line that no longer holds the task's checkbox
- **THEN** the tick is refused with a message and the file is unchanged

#### Scenario: A path outside the reach is refused

- **WHEN** a tick names a path outside the reader's reach
- **THEN** the tick is refused the same as a read of that path
