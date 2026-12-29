# openspec-session-pane Specification

## Purpose
The OpenSpec pane in a session's area: an entry in the session's "+" menu that shows the OpenSpec tree of the
session's coding project, and the same view reachable on the project itself.

## Requirements

### Requirement: The pane is offered in a session's "+" menu

The plugin SHALL contribute a side entry to a session's area (`SessionParts`, as Plannotator's Annotations panel is
contributed) titled "OpenSpec", offered in the "+" menu of the session's pane tabs. Opening it SHALL show the pane
beside the transcript. It SHALL NOT need the address or a link to be reached.

#### Scenario: The entry in the "+" menu

- **WHEN** a person opens the "+" menu of a session's pane tabs
- **THEN** "OpenSpec" is one of the entries

#### Scenario: Opening the pane

- **WHEN** the person picks "OpenSpec" in that menu
- **THEN** the pane opens beside the transcript, showing the OpenSpec tree of the session's project

### Requirement: The pane shows the tree of the session's project

The pane SHALL find the session's coding project (the session's parent workspace, whose kind is `pi.coding.project`)
and show that project's OpenSpec tree: the project's own folder on This device (its session defaults' location),
read live, with nothing to configure, the active changes, a change's artifacts in tabs, and a tick on a task by a
reader with the `use` tick there. The pane SHALL name the project it belongs to.

#### Scenario: A session in a coding project

- **WHEN** the session's parent is a coding project whose folder has an `openspec/` directory
- **THEN** the pane lists that project's changes and the project's name, with nothing to configure

#### Scenario: A change's artifacts in the pane

- **WHEN** the person selects a change in the pane
- **THEN** the pane shows its proposal, design, specs and tasks tabs as the project view does

#### Scenario: A tick in the pane

- **WHEN** a reader with the `use` tick on This device at the project ticks a task in the pane
- **THEN** `tasks.md` is written and the pane shows the task ticked

#### Scenario: A reader with read alone

- **WHEN** a reader's ticks on This device at the project are `read` only
- **THEN** the pane reads the tree and offers no tick

### Requirement: The pane says when there is no project or no folder

The pane SHALL say so, and read nothing, when the session is not in a coding project (no parent project). When the
session's project has no folder to read (its session defaults name a scratch folder or none), the pane SHALL say the
project has no folder to read.

#### Scenario: A session that is not in a coding project

- **WHEN** the session's parent is not a coding project (or there is none)
- **THEN** the pane says it is for sessions in a coding project and reads nothing

#### Scenario: The project's defaults name no folder

- **WHEN** the session's project's session defaults name a scratch folder or no folder
- **THEN** the pane says the project has no folder to read

### Requirement: The project view stays reachable

The plugin SHALL keep its view on a coding project (the same tree, at the project's own address), so a link to the
project's OpenSpec view still opens the tree and the pane and the view render the same content.

#### Scenario: The project view by its address

- **WHEN** a person follows the address of the OpenSpec view of a project
- **THEN** the page shows the project's OpenSpec tree

#### Scenario: The pane and the view show the same tree

- **WHEN** the same project's tree is shown in the pane and in the project view
- **THEN** both show the same changes and the same artifacts
