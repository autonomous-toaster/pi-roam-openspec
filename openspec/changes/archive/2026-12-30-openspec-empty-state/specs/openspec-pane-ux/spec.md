## MODIFIED Requirements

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
