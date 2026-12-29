// Reading a project's OpenSpec tree from its folder on a machine: the active changes under `openspec/changes/`,
// each change's artifacts (proposal, design, delta specs, tasks) and tasks progress. Reads only; a missing folder,
// file or directory is an answer, never an error.
//
// Kept over a small `TreeEnv` (a machine's `ExecutionEnv`, or a fake in a test) so the reading is tested without a
// server or a real folder.

import type { ChangeRead, DeltaSpec, TasksRead, TreeRead } from "./contract.ts";
import { taskProgress } from "./tasks.ts";

/** The reads the tree needs of a machine's environment: list a folder's entries, read a text file. */
export type TreeEnv = {
	/** A folder's entries (name, path, kind), or why not. */
	listDir(
		path: string,
	): Promise<{ ok: true; value: readonly { name: string; path: string; kind: string }[] } | { ok: false }>;
	/** A text file's text, or why not. */
	readTextFile(path: string): Promise<{ ok: true; value: string } | { ok: false }>;
};

/** A path's last component (the tree reader only deals in `/`-separated paths from the machine's own listing). */
function join(base: string, name: string): string {
	return base.endsWith("/") ? `${base}${name}` : `${base}/${name}`;
}

/** Reads a text file, "" when it is missing or unreadable (an artifact absent is an answer, not an error). */
async function readOr(env: TreeEnv, path: string): Promise<string> {
	const read = await env.readTextFile(path);
	return read.ok ? read.value : "";
}

/** A change's `.openspec.yaml` `created` value: a `created: <value>` line's value, "" when there is none. */
function createdOf(yaml: string): string {
	const match = /^\s*created:\s*["']?([^"'\n#]+)["']?\s*$/m.exec(yaml);
	return match?.[1]?.trim() ?? "";
}

/** A change's delta specs: one per capability directory under its `specs/`, each one's `spec.md`. */
async function readSpecs(env: TreeEnv, changePath: string): Promise<DeltaSpec[]> {
	const specsDir = join(changePath, "specs");
	const listed = await env.listDir(specsDir);
	if (!listed.ok) return [];
	const specs: DeltaSpec[] = [];
	for (const entry of listed.value) {
		if (entry.kind !== "directory") continue;
		const markdown = await readOr(env, join(entry.path, "spec.md"));
		specs.push({ capability: entry.name, markdown });
	}
	return specs.sort((a, b) => (a.capability < b.capability ? -1 : a.capability > b.capability ? 1 : 0));
}

/** A change's tasks and their progress, from its `tasks.md` (absent: present false, 0 of 0). */
async function readTasks(env: TreeEnv, changePath: string): Promise<TasksRead> {
	const read = await env.readTextFile(join(changePath, "tasks.md"));
	if (!read.ok) return { present: false, markdown: "", done: 0, total: 0 };
	const { done, total } = taskProgress(read.value);
	return { present: true, markdown: read.value, done, total };
}

/** One change directory read: its name, created, artifacts, delta specs and tasks. */
async function readChange(env: TreeEnv, name: string, changePath: string): Promise<ChangeRead> {
	const [created, proposal, design, specs, tasks] = await Promise.all([
		readOr(env, join(changePath, ".openspec.yaml")).then(createdOf),
		env.readTextFile(join(changePath, "proposal.md")),
		env.readTextFile(join(changePath, "design.md")),
		readSpecs(env, changePath),
		readTasks(env, changePath),
	]);
	return {
		name,
		created,
		proposal: proposal.ok ? proposal.value : "",
		hasProposal: proposal.ok,
		design: design.ok ? design.value : "",
		hasDesign: design.ok,
		specs,
		tasks,
	};
}

/** Sorts changes newest first by created time, then by name (changes with no created come last, by name). */
function byNewest(a: ChangeRead, b: ChangeRead): number {
	if (a.created !== b.created) {
		if (a.created === "") return 1;
		if (b.created === "") return -1;
		return a.created < b.created ? 1 : -1;
	}
	return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

/**
 * The project's OpenSpec tree at `folder` (the project's folder on its machine), read as a `TreeRead` with
 * `canEdit` as given: no `openspec/` directory answers `noTree`; else its `openspec/changes/`'s active changes
 * (skipping `archive`), newest first.
 */
export async function readTree(env: TreeEnv, folder: string, canEdit: boolean): Promise<TreeRead> {
	const openspec = join(folder, "openspec");
	const tree = await env.listDir(openspec);
	if (!tree.ok) return { kind: "noTree", canEdit };
	const changesDir = join(openspec, "changes");
	const listed = await env.listDir(changesDir);
	if (!listed.ok) return { kind: "tree", canEdit, changes: [] };
	const dirs = listed.value.filter((entry) => entry.kind === "directory" && entry.name !== "archive");
	const changes = await Promise.all(dirs.map((entry) => readChange(env, entry.name, entry.path)));
	changes.sort(byNewest);
	return { kind: "tree", canEdit, changes };
}
