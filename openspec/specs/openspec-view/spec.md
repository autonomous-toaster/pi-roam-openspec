# openspec-view Specification

## Purpose
The OpenSpec tree of a coding project read from the project's own folder on This device, and the view
that shows it: the project's active changes, each change's artifacts (proposal, design, specs, tasks) and its task
progress, with the change and tab the reader picked held in the address.

## Requirements

### Requirement: The view is offered on coding projects

The plugin SHALL register an all-workspace view and SHALL show the OpenSpec view on a workspace whose kind is a coding
project (`pi.coding.project`), by the kind's name. The view SHALL be reachable by its address for a link, beside the
views the workspace kind offers. On a workspace that is not a coding project the view SHALL say it is for coding
projects and SHALL read nothing.

#### Scenario: A project offers the view

- **WHEN** a reader opens the views of a coding project
- **THEN** the OpenSpec view is one of them

#### Scenario: The view opens from a link

- **WHEN** a reader follows a link to the OpenSpec view of a project
- **THEN** the page shows the OpenSpec view for that project

#### Scenario: A workspace that is not a coding project

- **WHEN** a reader opens the OpenSpec view on a workspace that is not a coding project
- **THEN** the view says it is for coding projects and reads nothing

### Requirement: The folder is the project's own folder

The plugin SHALL read the project's OpenSpec tree from the project's **own folder** on This device — the folder the
project's session defaults name — with no setting of the plugin's own and no extra configuration. The tree SHALL NOT
be copied into Pi. A project whose defaults name no folder, or whose folder has no `openspec/` directory, SHALL be
shown as such and SHALL NOT fail.

#### Scenario: The project's folder has an openspec directory

- **WHEN** the project's folder has an `openspec/` directory with changes under `openspec/changes/`
- **THEN** the view lists those changes, with nothing to configure

#### Scenario: A folder without an openspec directory

- **WHEN** the project's folder has no `openspec/` directory
- **THEN** the view says the folder has no OpenSpec tree and offers nothing to open

#### Scenario: A project whose defaults name no folder

- **WHEN** the project's session defaults name a scratch folder or no folder
- **THEN** the view says the project has no folder to read

#### Scenario: The tree is not copied into Pi

- **WHEN** the view reads a change
- **THEN** the answer comes from the files in the project's folder, not from a stored copy

### Requirement: The reader reaches the folder by their ticks on This device

A reader SHALL see the tree as far as their ticks let them reach This device at the project. Every path the view
reads or writes SHALL be resolved through its links and be inside the project's folder.

#### Scenario: A reader with use on This device reads the tree and may tick

- **WHEN** the reader's ticks on the This device machine thing at the project include `use`
- **THEN** the view reads the tree and offers a tick on each task

#### Scenario: A reader with read alone reads the tree and is offered no tick

- **WHEN** the reader's ticks on the This device machine thing at the project are `read` only
- **THEN** the view reads the tree and is offered no tick

#### Scenario: A reader with neither is refused

- **WHEN** the reader has no tick on the This device machine thing at the project
- **THEN** the view says so and reads nothing

#### Scenario: A path outside the folder is refused

- **WHEN** a path resolves through a link to a file outside the project's folder
- **THEN** the view refuses it and does not read it

### Requirement: The view lists the project's active changes

The view SHALL list every active change in the folder's `openspec/changes/`, each identified by its directory name,
newest first by the change's created time (its `.openspec.yaml` `created`) and by name where there is none. The
archive directory SHALL NOT be listed as a change. Each listed change SHALL show how many of its tasks are done out of
its total, and which of its artifacts are present.

#### Scenario: Several active changes

- **WHEN** the tree has three active changes
- **THEN** the view lists all three, the newest by created time first

#### Scenario: The archive is not a change

- **WHEN** `openspec/changes/` also holds an `archive/` directory
- **THEN** `archive` is not listed among the active changes

#### Scenario: A change's task progress

- **WHEN** a change's `tasks.md` has seven tasks of which three are ticked
- **THEN** the listed change shows 3 of 7 tasks done

#### Scenario: A change with only some artifacts

- **WHEN** a change has a `proposal.md` and a `tasks.md` but no `design.md` and no specs
- **THEN** the change is listed and shows proposal and tasks present, design and specs absent

### Requirement: A change's artifacts are read in tabs

Selecting a listed change SHALL show its artifacts: the proposal, the design, one tab per delta spec under the change's
`specs/<capability>/spec.md`, and the tasks. An artifact that is absent SHALL be shown as absent, not as an error. The
selected change and the artifact tab SHALL be in the view's address, so that a link, a history step or a reload opens
the same change and tab.

#### Scenario: The proposal tab

- **WHEN** the reader selects a change that has a `proposal.md`
- **THEN** the view shows the proposal's Markdown

#### Scenario: One tab per delta spec

- **WHEN** a change has specs for two capabilities
- **THEN** the specs tab offers both capability specs, and each shows its own `spec.md`

#### Scenario: An absent artifact

- **WHEN** the reader opens the design tab of a change that has no `design.md`
- **THEN** the view says the design is absent

#### Scenario: Change and tab in the address

- **WHEN** the reader selects a change and its tasks tab, and the address is copied to another tab or the page is
  reloaded
- **THEN** the same change and the tasks tab open

#### Scenario: A malformed address piece

- **WHEN** the address names a change that is not in the tree
- **THEN** the view falls back to its start (the change list) and does not fail

### Requirement: The view is live

The view SHALL follow the folder so that a change to the tree on disk — a new change, an edited artifact, a ticked task
— appears without a reload, by watching the folder rather than by polling on a timer. A change made by a session's
agent, an editor or the `openspec` command SHALL appear the same way.

#### Scenario: A new change appears

- **WHEN** a change directory is added to the folder's `openspec/changes/` while the view is open
- **THEN** the view lists it without a reload

#### Scenario: An edited artifact updates

- **WHEN** an artifact's file is edited while its tab is open
- **THEN** the view shows the new text without a reload

#### Scenario: A ticked task updates

- **WHEN** a task in a change's `tasks.md` is ticked on disk while the view is open
- **THEN** the view shows it ticked without a reload

### Requirement: Markdown is rendered the page's way

Artifacts SHALL be rendered as Markdown by the page's own Markdown rendering (headings, lists, code, task checkboxes),
not shown as raw text.

#### Scenario: The proposal's Markdown

- **WHEN** the reader opens a proposal whose text has headings and a bulleted list
- **THEN** the view renders them as a heading and a list

### Requirement: An artifact is named for annotation

Each artifact's container SHALL carry the annotation anchor `data-plannotator-anchor="openspec:<change>:<artifact>"` —
the change's name (its directory) and the artifact: `proposal`, `design`, `spec:<capability>` or `tasks`. The anchor
SHALL be the same in the project's view and in a session's pane, so an artifact is one annotation place.

#### Scenario: The proposal carries its anchor

- **WHEN** a reader opens a change's proposal tab
- **THEN** the rendered proposal's container carries `data-plannotator-anchor="openspec:<change>:proposal"`

#### Scenario: A spec carries its capability in its anchor

- **WHEN** a reader opens a change's specs tab on the capability `annotations-panel`
- **THEN** its rendered text's container carries
  `data-plannotator-anchor="openspec:<change>:spec:annotations-panel"`

#### Scenario: The tasks carry the tasks anchor

- **WHEN** a reader opens a change's tasks tab
- **THEN** the tasks' container carries `data-plannotator-anchor="openspec:<change>:tasks"`

#### Scenario: The pane and the view name the same place

- **WHEN** the same change's proposal is shown in the project's OpenSpec view and in a session's OpenSpec pane
- **THEN** both containers carry the same `data-plannotator-anchor`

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
