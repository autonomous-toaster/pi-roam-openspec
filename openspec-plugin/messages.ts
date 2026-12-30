// The OpenSpec plugin's texts people read: the view's and pane's title, the tabs, the lines for an empty or absent
// tree, the tick and its refusals, the change actions' notices and the composer's chips. English only (`messages.ts` is
// the plugin's catalog; a translation adds a catalog of its own to `messages.translations`).

import { openspecPlugin } from "./plugin.ts";

export const messages = openspecPlugin.messages({
	en: {
		title: "OpenSpec",
		tabProposal: "Proposal",
		tabDesign: "Design",
		tabSpecs: "Specs",
		tabTasks: "Tasks",
		artifactsLabel: "Artifact",
		back: "All changes",
		progressLabel: (done: number, total: number) => `${done} of ${total} tasks done`,
		progressFigure: (done: number, total: number) => `${done}/${total}`,
		actions: "OpenSpec actions",
		noTreeTitle: "No OpenSpec tree here",
		noTree: "This project's folder has no openspec/ directory:",
		noChangesTitle: "No active changes",
		noChanges:
			"Changes show here while they are being planned and implemented; archived ones are in openspec/changes/archive/.",
		noFolderTitle: "No folder to read",
		noFolder: "This project's session defaults name no folder.",
		forProjectsTitle: "OpenSpec is for coding projects",
		forProjects: "This view shows a coding project's OpenSpec tree — open it on a coding project.",
		forSessionsTitle: "OpenSpec is for coding projects",
		forSessions: "This pane shows a coding project's OpenSpec tree — open a session in a coding project.",
		noPermissionTitle: "Can't read This device here",
		noPermission: "You can't read This device at this project.",
		absent: "This artifact is absent.",
		absentTasks: "Tasks are absent.",
		loading: "Loading…",
		retry: "Retry",
		readOnly: "You can read these tasks but not tick them.",
		stale: "The task changed on disk since it was read.",
		notPresent: "You are not present in this project.",
		validate: "Validate",
		valid: "Valid",
		issuesChip: "Issues",
		issuesTitle: (count: number) => (count === 1 ? "1 issue" : `${count} issues`),
		refusedTitle: "The command was refused",
		noCliChip: "No CLI",
		archivedChip: "Archived",
		archive: "Archive…",
		archiveAsk: (change: string) => `Archive ${change}?`,
		archiveWhere: "It moves to openspec/changes/archive/ and updates openspec/specs/.",
		archiveOpenTasks: (count: number) => (count === 1 ? "1 task is still open." : `${count} tasks are still open.`),
		archiveCancel: "Cancel",
		archiveConfirm: "Archive",
		archived: (name: string, added: number, modified: number, removed: number) =>
			`Archived as ${name}: ${added} added, ${modified} modified, ${removed} removed.`,
		dismiss: "Dismiss",
		noCli: "The OpenSpec CLI (openspec) was not found on This device.",
		apply: "Apply",
		sync: "Sync specs",
		applyPrompt: (change: string) => `Apply the OpenSpec change \`${change}\` (openspec-apply-change).`,
		syncPrompt: (change: string) =>
			`Sync the OpenSpec change \`${change}\`'s specs into the main specs (openspec-sync-specs).`,
	},
});
