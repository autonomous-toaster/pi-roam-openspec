# openspec-pane-ux Specification

## Purpose
The OpenSpec pane's and project view's look and interactions, using the page's own idioms: one change header with an
actions menu (Apply, Sync specs, Validate, Archive…), answers and confirmations as notices scoped to the change, a
scannable change list, real tabs, and proper empty and denied states.

## Requirements

### Requirement: One change header with an actions menu

A selected change SHALL show in its header: Back (a link/icon, not a primary button), the change's name, a status chip
(valid / N issues / archived), a meter of tasks done of total, and a `…` menu holding **Validate** and **Archive…**, with
Archive last and styled as destructive. Validate and Archive SHALL NOT be plain buttons beside the navigation. The menu
SHALL be offered only to a reader whose ticks on This device at the project include `use`.

#### Scenario: An editor opens the change's actions menu

- **WHEN** a reader with the `use` tick selects a change
- **THEN** the header shows the name, the status chip, the task meter and a `…` menu holding Validate and Archive…

#### Scenario: A reader with read alone sees no actions menu

- **WHEN** a reader's ticks on This device at the project are `read` only
- **THEN** the header shows the name, chip and meter, and no actions menu

### Requirement: Answers and confirmations are notices, scoped to the change

The CLI's answers SHALL be shown as `Notice`s (valid as the status chip's positive state, issues and refusals as
negative notices, the CLI missing as a warning). An answer SHALL be cleared when another change is selected or the list
shows. **Archive…** SHALL confirm in a warning notice with Cancel and Archive, naming the change, where it moves and
how many tasks are still open; Cancel SHALL run nothing.

#### Scenario: Issues are a negative notice

- **WHEN** Validate answers issues for the change
- **THEN** the pane shows a negative notice listing the messages

#### Scenario: An answer clears when the change changes

- **WHEN** the reader selects another change or goes back to the list after an answer
- **THEN** the notice is gone

#### Scenario: Archive confirms in a notice

- **WHEN** the reader picks Archive… on a change with open tasks
- **THEN** a warning notice names the change, says where it moves and how many tasks are open, with Cancel and Archive

#### Scenario: After archiving, a dismissible notice on the list

- **WHEN** the archive succeeds and the change leaves the list
- **THEN** the list shows a dismissible notice with the archived name and the specs' totals

### Requirement: Apply and Sync specs live in the pane's `…` menu

The pane's `…` menu SHALL carry **Apply** and **Sync specs** beside **Validate** and **Archive…** — the one place a
change's controls are. They SHALL be offered the same way (with `use`); there SHALL be no buttons of their own above
the composer. Applying or syncing SHALL put a short prompt at the composer's caret (naming the change and the skill)
and focus it; the person sends it.

#### Scenario: The menu carries Apply and Sync specs

- **WHEN** the reader opens the pane's `…` menu on a change
- **THEN** Apply, Sync specs, Validate and Archive… are in it

#### Scenario: Apply puts the prompt in the composer

- **WHEN** the reader picks Apply in the menu
- **THEN** the composer's text holds the prompt naming the change and `openspec-apply-change`, focused

#### Scenario: Sync specs puts its prompt in the composer

- **WHEN** the reader picks Sync specs in the menu
- **THEN** the composer's text names the change and `openspec-sync-specs`, focused

#### Scenario: No buttons above the composer

- **WHEN** the pane shows a change
- **THEN** the composer area carries no OpenSpec chip row or buttons

### Requirement: Tabs are tabs

Proposal, Design, Specs and Tasks SHALL be shown as tabs (a tab control with tab semantics), not as buttons.

#### Scenario: Switching tabs

- **WHEN** the reader picks the Tasks tab
- **THEN** the tasks are shown and the tab reads as selected

### Requirement: The change list is scannable

Each change in the list SHALL show its name, a meter of tasks done of total, and small chips naming the artifacts it
has (proposal, design, specs, tasks). There SHALL be no Refresh button in the list (the folder is watched); a Refresh
SHALL be offered only as a retry when the tree could not be read.

#### Scenario: A change with some artifacts

- **WHEN** a change has proposal and tasks but no design
- **THEN** its row shows the meter and chips for proposal and tasks, no design chip

### Requirement: Empty and denied states are notices

The states that read nothing — no active changes, no OpenSpec tree, no folder, not a coding project, denied — SHALL
be shown by one centred empty state: a muted icon at the large icon size, a title, a description saying what to do
(or where the thing is), and an action where one applies (Retry on the states the CLI or the folder can fix). They
SHALL NOT be plain text of the content's weight, and SHALL NOT use the empty state's default large top padding.

#### Scenario: No active changes

- **WHEN** the project's folder has an `openspec/` directory whose `openspec/changes/` has no active change
- **THEN** a centred empty state says there are no active changes, with a line saying where archived changes are

#### Scenario: No OpenSpec tree

- **WHEN** the project's folder has no `openspec/` directory
- **THEN** an empty state says so, names the folder and offers a Retry

#### Scenario: Not a coding project

- **WHEN** the pane is shown for a session that is not in a coding project
- **THEN** an empty state says the pane is for sessions in a coding project

#### Scenario: Denied

- **WHEN** the reader's ticks do not let them read This device at the project
- **THEN** an empty state says so
