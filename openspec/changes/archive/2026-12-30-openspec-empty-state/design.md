# Design

## Context

See `proposal.md` — Why. `EmptyState` (`@earendil-works/elanor-react`) renders `Root` (flex column, centred, big top
padding `padding-block-start: xxx-large`, gap `x-large`), an optional `Illustration`, `Body`/`Copy` with `Title`
(`heading-app-4`) and `Description` (`ui-primary`), and `Actions`. The terminals' empty pane styles its illustration:
`color: icon-secondary`, `svg { inline-size/block-size: var(--semantic-dimension-size-large) }`, and the root centred
with small block padding (`plugins/terminals/pane.module.css` `.emptyIcon`, `.emptyState`). Without that, a Material
icon stays 20px inside a large padded column — the "odd" look.

## Decisions

### D1. One `EmptyPane` component, styled like the terminals' empty pane

`EmptyPane({ icon, title, description, action, data })`: `EmptyState.Root` with `className={styles.emptyState}`
(`margin: auto; padding-block: var(--semantic-dimension-space-padding-small); text-align: center; gap:
var(--semantic-dimension-space-gap-medium)`), `EmptyState.Illustration className={styles.emptyIcon}` (muted,
`svg` at `var(--semantic-dimension-size-large)`), `Title level={3}`, `Description`, and `Actions` when an action is
given. Used by every state that reads nothing (the pane and the view): `noChanges`, `noTree` (with the folder and a
Retry), `noFolder`, `forSessions`, `forProjects`, denied.

### D2. Words that say what to do

- `noChanges`: title "No active changes", description "Changes show here while they are being planned and implemented;
  archived ones are in openspec/changes/archive/."
- `noTree`: title "No OpenSpec tree here", description "This project's folder has no openspec/ directory:" + the folder;
  Retry.
- `noFolder`: title "No folder to read", description "This project's session defaults name no folder."
- `forSessions`: title "OpenSpec is for coding projects", description "This pane shows a coding project's OpenSpec
  tree — open a session in a coding project."
- `forProjects`: title "OpenSpec is for coding projects", description "This view shows a coding project's OpenSpec
  tree — open it on a coding project."
- `noPermission`: title "Can't read This device here", description "You can't read This device at this project."

### D3. No behaviour change

The same tree, actions and reach; only the empty states' look and words.

## Risks / Trade-offs

- **Narrow pane**: the description wraps (`text-wrap: pretty`, `max-width-content-small` from EmptyState's Copy);
  `margin: auto` centres the block vertically when the pane is tall.
