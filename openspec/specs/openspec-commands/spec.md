# openspec-commands Specification

## Purpose
The OpenSpec workflow on a change, where the person already looks at the change: the CLI's validate and archive in the
OpenSpec pane (and the project view) on This device, and the composer's prompts that ask the session's agent to apply
the change or sync its specs.

## Requirements

### Requirement: The change offers its actions

For the change selected in the pane (or the project view), the OpenSpec actions SHALL be offered beside its artifacts:
**Validate** and **Archive…**. They SHALL be offered only to a reader whose ticks on This device at the project include
`use` (the same reach that lets them tick a task); a reader with `read` alone SHALL see the change and its artifacts
without the actions.

#### Scenario: An editor sees the actions on a change

- **WHEN** a reader with the `use` tick on This device at the project selects a change
- **THEN** Validate and Archive… are offered on it

#### Scenario: A reader with read alone sees no action

- **WHEN** a reader's ticks on This device at the project are `read` only
- **THEN** the change and its artifacts are shown and no Validate or Archive… is offered

### Requirement: Validate runs the OpenSpec CLI in the project's folder

**Validate** SHALL run `openspec validate <change> --json` in the project's folder on This device and SHALL show its
answer: that the change is valid, or the messages of the issues it reported.

#### Scenario: A valid change

- **WHEN** the reader validates a change the CLI reports valid
- **THEN** the pane says the change is valid

#### Scenario: An invalid change

- **WHEN** the CLI reports issues for the change
- **THEN** the pane shows each issue's message

### Requirement: Archive asks first and reports what it did

**Archive…** SHALL ask for confirmation before anything is written, naming the change and, when the change has open
tasks, how many. On confirm it SHALL run `openspec archive <change> -y --json` in the project's folder and SHALL show
what the CLI answered: the archived change's name (`archivedAs`) and the spec changes it made (added / modified /
removed). On cancel it SHALL run nothing. After the archive the change SHALL leave the active list (the folder is
watched).

#### Scenario: Confirming an archive

- **WHEN** the reader confirms Archive… on a change
- **THEN** `openspec archive <change> -y --json` runs and the pane shows the archived name and the specs' totals

#### Scenario: A change with open tasks says so before archiving

- **WHEN** the change has 3 of 7 tasks done
- **THEN** the confirmation says 4 tasks are still open

#### Scenario: Cancelling writes nothing

- **WHEN** the reader cancels the confirmation
- **THEN** nothing is written and the change stays active

### Requirement: The composer offers Apply and Sync specs for the change the pane shows

The pane SHALL record the change it shows as the session's **OpenSpec change**. While a session has one, the session's
composer SHALL offer two chips — **Apply `<change>`** and **Sync specs `<change>`** — which SHALL insert the prompt
that asks the session's agent to do that, at the composer's caret and focused, and SHALL NOT send it: the person
sends it. On the change list (no change shown) the composer SHALL offer no chip.

#### Scenario: Apply inserts the prompt

- **WHEN** the pane shows the change `add-auth` and the person presses **Apply `add-auth`** in the composer
- **THEN** the composer's text holds the prompt naming `add-auth` and the `openspec-apply-change` skill, focused, not sent

#### Scenario: Sync specs inserts the prompt

- **WHEN** the person presses **Sync specs `add-auth`**
- **THEN** the composer's text holds the prompt naming `add-auth` and the `openspec-sync-specs` skill, focused, not sent

#### Scenario: No change shown

- **WHEN** the pane shows the change list
- **THEN** the composer offers no Apply or Sync specs chip

### Requirement: The CLI is run on This device, in the project's folder

The CLI actions SHALL run the `openspec` CLI on This device with the project's folder as the working directory, the
same folder the pane reads. The CLI's own failures SHALL be shown as its output and SHALL NOT be taken for success.
When the CLI is not found on This device, the CLI actions SHALL say so and the read-only tree SHALL keep working.

#### Scenario: The CLI is missing

- **WHEN** `openspec` cannot be run on This device
- **THEN** the actions say the CLI is not found and the tree is still shown

#### Scenario: The CLI answers a refusal

- **WHEN** a command answers a refusal in its output (`archive` on an invalid change, for instance)
- **THEN** its message is shown and the pane does not report success
