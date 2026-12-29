// The OpenSpec plugin's contract, data only: the view id (`OpenSpecView`) and the remote the page holds to read the
// tree and tick a task (`OpenSpecProject`). Every facet imports it.
//
// This plugin is its own repository, not a built-in: it imports only the app's API (`@earendil-works/pi-roam/v1`,
// `/v1/server`, `/v1/web`). The folder it reads is the project's own folder (its session defaults' location, read on the
// page with the sessions plugin's `useNearestDefaults`) — nothing of the plugin's own to configure; the reader's reach
// is read from what the workspace gives them for the This device machine thing (the things layer's answers, `givesTo`).

import {
	arr,
	bool,
	int,
	method,
	obj,
	oneOf,
	Server,
	type Static,
	str,
	union,
	WorkspaceId,
	whileFollowed,
} from "@earendil-works/pi-roam/v1";
import { openspecPlugin } from "./plugin.ts";

/** The view's id (`toaster.openspec.openspec`): an all-workspace view shown on a coding project. */
export const OpenSpecView = openspecPlugin.view("openspec");

/** The kind name of a coding project (the coding plugin's workspace kind), matched by name: a non-built-in plugin
 *  imports no other plugin's contract. */
export const PROJECT_KIND = "pi.coding.project";

/** The kind name of This device's machine thing (the environments plugin's), matched by name. */
export const THIS_DEVICE_KIND = "pi.environments.this-device";

/** The kind name of a machine's interface, as an answer's `implements` shows it. */
export const MACHINE_INTERFACE = "pi.environments.machine";

/** A change's delta spec: its capability name and its `spec.md`'s Markdown. */
export const DeltaSpec = obj({
	/** The capability directory name under the change's `specs/` (e.g. `openspec-view`). */
	capability: str({ min: 1, max: 200 }),
	/** The `spec.md`'s Markdown. */
	markdown: str(),
});

/** A change's delta spec (see `DeltaSpec`). */
export type DeltaSpec = Static<typeof DeltaSpec>;

/** A change's tasks: its `tasks.md`'s Markdown (when present) and its progress. */
export const TasksRead = obj({
	/** Whether `tasks.md` is present. */
	present: bool(),
	/** The `tasks.md`'s Markdown ("" when absent). */
	markdown: str(),
	/** Tasks ticked (an uppercase `X` counts as done). */
	done: int({ min: 0 }),
	/** Tasks in all. */
	total: int({ min: 0 }),
});

/** A change's tasks (see `TasksRead`). */
export type TasksRead = Static<typeof TasksRead>;

/** One active change as the view lists it and reads it: its name, when it was created, its artifacts. */
export const ChangeRead = obj({
	/** Its directory name under `openspec/changes/`. */
	name: str({ min: 1, max: 200 }),
	/** Its `.openspec.yaml` `created` ("" when there is none). */
	created: str({ max: 100 }),
	/** Its `proposal.md`'s Markdown ("" when absent). */
	proposal: str(),
	/** Whether `proposal.md` is present. */
	hasProposal: bool(),
	/** Its `design.md`'s Markdown ("" when absent). */
	design: str(),
	/** Whether `design.md` is present. */
	hasDesign: bool(),
	/** Its delta specs, one per capability, by capability name. */
	specs: arr(DeltaSpec),
	/** Its tasks and their progress. */
	tasks: TasksRead,
});

/** One active change (see `ChangeRead`). */
export type ChangeRead = Static<typeof ChangeRead>;

/** The tree read: a folder with a tree, or why not. `canEdit` is whether the caller's ticks on This device at the
 *  project include `use` (they may tick). */
export const TreeRead = union([
	/** The caller's ticks on This device at the project are neither `use` nor `read`: nothing is read. */
	obj({ kind: oneOf("denied"), canEdit: bool() }),
	/** The folder has no `openspec/` directory (or no folder is set). */
	obj({ kind: oneOf("noTree"), canEdit: bool() }),
	/** The tree: its `openspec/changes/`'s active changes, newest first. */
	obj({ kind: oneOf("tree"), canEdit: bool(), changes: arr(ChangeRead) }),
]);

/** The tree read (see `TreeRead`). */
export type TreeRead = Static<typeof TreeRead>;

/** What a CLI action names: a change, and which of validate or archive. */
export const CommandArgs = obj({
	action: oneOf("validate", "archive"),
	change: str({ min: 1, max: 200 }),
});

/** What a CLI action names (see `CommandArgs`). */
export type CommandArgs = Static<typeof CommandArgs>;

/** What a CLI action answers: the CLI's own answer, or why it did not run. */
export const CommandAnswer = union([
	/** `validate`: the change is valid. */
	obj({ kind: oneOf("valid") }),
	/** `validate`: the change has issues (each one's message). */
	obj({ kind: oneOf("issues"), messages: arr(str()) }),
	/** `archive`: the change was archived, with what the CLI did to the specs. */
	obj({
		kind: oneOf("archived"),
		archivedAs: str(),
		added: int({ min: 0 }),
		modified: int({ min: 0 }),
		removed: int({ min: 0 }),
	}),
	/** The CLI refused (its message(s), e.g. an invalid change's archive). */
	obj({ kind: oneOf("refused"), messages: arr(str()) }),
	/** `openspec` could not be run on This device. */
	obj({ kind: oneOf("noCli") }),
	/** The caller's ticks on This device at the project do not include `use`. */
	obj({ kind: oneOf("readOnly") }),
]);

/** What a CLI action answers (see `CommandAnswer`). */
export type CommandAnswer = Static<typeof CommandAnswer>;

/** What a tick names: the change, the task's line (0-based, as read) and the state it was read in. */
export const TickArgs = obj({
	/** The change's directory name. */
	change: str({ min: 1, max: 200 }),
	/** The task's 0-based line number in the change's `tasks.md`, as the view read it. */
	line: int({ min: 0 }),
	/** Whether the task was read as done (true: untick it; false: tick it). */
	wasDone: bool(),
});

/** What a tick names (see `TickArgs`). */
export type TickArgs = Static<typeof TickArgs>;

/** What a tick answers: the new progress, or why it was refused. */
export const TickAnswer = union([
	obj({ kind: oneOf("ticked"), done: int({ min: 0 }), total: int({ min: 0 }) }),
	/** The line no longer holds the expected checkbox: another writer changed the file since it was read. */
	obj({ kind: oneOf("stale") }),
	/** The caller's ticks on This device at the project do not include `use`. */
	obj({ kind: oneOf("readOnly") }),
	/** The change or its tasks file is gone, or no folder is set. */
	obj({ kind: oneOf("missing") }),
]);

/** What a tick answers (see `TickAnswer`). */
export type TickAnswer = Static<typeof TickAnswer>;

/**
 * A coding project's OpenSpec tree, read from the folder its folder thing names on This device: `tree` (the active
 * changes, newest first, and whether the caller may tick) read whole while followed and again when the folder changes
 * on disk or at `refresh`; `tick` flips one task's checkbox in its `tasks.md`. For a person present at the workspace;
 * the reach (the `use` tick on This device there) is read from the workspace's answers at each use.
 */
export const OpenSpecProject = openspecPlugin.remote("project", {
	version: 1,
	params: {
		workspace: WorkspaceId,
		/** The project's folder on This device (its session defaults' location), as the page read it. */
		folder: str({ min: 1, max: 4096 }),
	},
	hostAddress: () => Server(),
	// A present caller's admission carries no data (the reach is read at each use).
	admission: obj({}),
	state: { tree: whileFollowed(TreeRead) },
	methods: {
		/** Reads the tree again (a refresh, or after a refusal). */
		refresh: method(obj({})),
		/** Ticks (or unticks) one task in `change`'s `tasks.md`; refused without `use`, or on a stale line. */
		tick: method(TickArgs, TickAnswer),
		/** Runs the OpenSpec CLI on This device in the project's folder: validate or archive a change. */
		run: method(CommandArgs, CommandAnswer),
	},
});

/** What the page reads of the remote: its tree. */
export const TREE_READ = ["tree"] as const;
