## ADDED Requirements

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
