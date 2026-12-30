// The component test's Node side (`<name>.node.ts`): the page gets these functions as calls into the test process
// (`bundle.ts`), so the case can make a folder with an OpenSpec tree on This device and clean it up.
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Makes a folder with an openspec tree (two changes: add-auth newer than fix-typo; tasks to tick); answers its path. */
export async function makeTree(): Promise<string> {
	const at = await mkdtemp(join(tmpdir(), "openspec-view-"));
	const change = (name: string) => join(at, "openspec", "changes", name);
	await mkdir(join(change("add-auth"), "specs", "auth"), { recursive: true });
	await mkdir(change("fix-typo"), { recursive: true });
	await writeFile(join(change("add-auth"), ".openspec.yaml"), "created: 2026-02-01T10:00:00Z\n");
	await writeFile(join(change("add-auth"), "proposal.md"), "# Proposal\n\nAdd auth.\n");
	await writeFile(join(change("add-auth"), "tasks.md"), "## 1. Work\n\n- [ ] one\n- [ ] two\n");
	await writeFile(
		join(change("add-auth"), "specs", "auth", "spec.md"),
		"# Auth\n\n## ADDED Requirements\n\n### Requirement: Sign in\n\nA person SHALL sign in.\n\n#### Scenario: Signing in\n\n- **WHEN** asked\n- **THEN** signed in\n",
	);
	await writeFile(join(change("fix-typo"), ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
	await writeFile(join(change("fix-typo"), "proposal.md"), "# Proposal\n\nFix a typo.\n");
	return at;
}

/** Makes an empty folder (no openspec tree); answers its path. */
export async function makeEmpty(): Promise<string> {
	return mkdtemp(join(tmpdir(), "openspec-view-empty-"));
}

/** Makes a folder with an openspec tree and no active change (an empty `openspec/changes/archive/`); answers its path. */
export async function makeNoChanges(): Promise<string> {
	const at = await mkdtemp(join(tmpdir(), "openspec-view-none-"));
	await mkdir(join(at, "openspec", "changes", "archive"), { recursive: true });
	return at;
}

/** Makes a folder with an openspec tree and one change `work` whose `tasks.md` has seven tasks of which three are
 *  ticked (3/7), plus a change `no-tasks` with a proposal and no `tasks.md`; answers the folder's path. */
export async function makeProgress(): Promise<string> {
	const at = await mkdtemp(join(tmpdir(), "openspec-view-progress-"));
	const change = (name: string) => join(at, "openspec", "changes", name);
	await mkdir(change("work"), { recursive: true });
	await mkdir(change("no-tasks"), { recursive: true });
	await writeFile(join(change("work"), ".openspec.yaml"), "created: 2026-02-01T10:00:00Z\n");
	await writeFile(join(change("work"), "proposal.md"), "# Proposal\n\nWork.\n");
	await writeFile(
		join(change("work"), "tasks.md"),
		"## 1. Work\n\n- [x] one\n- [x] two\n- [x] three\n- [ ] four\n- [ ] five\n- [ ] six\n- [ ] seven\n",
	);
	await writeFile(join(change("no-tasks"), ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
	await writeFile(join(change("no-tasks"), "proposal.md"), "# Proposal\n\nNo tasks.\n");
	return at;
}

/** Removes the folder at `at`. */
export async function removeFolder(at: string): Promise<void> {
	await rm(at, { recursive: true, force: true });
}

/** The tasks file's text of change `change` in the tree at `at`. */
export async function tasksText(at: string, change: string): Promise<string> {
	const { readFile } = await import("node:fs/promises");
	return readFile(join(at, "openspec", "changes", change, "tasks.md"), "utf8");
}
