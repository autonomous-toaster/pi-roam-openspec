// `commands.ts`: the OpenSpec CLI's answers read from its JSON (not its exit code), with the real CLI in a temp
// openspec folder.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, it } from "node:test";
import { promisify } from "node:util";
import { type Runner, runOpenSpec } from "../commands.ts";

const run = promisify(execFile);

let root: string;

/** A temp openspec project: a valid change `good-one` (a proposal, a spec delta, tasks all done). */
async function makeProject(): Promise<string> {
	const at = await mkdtemp(join(tmpdir(), "openspec-cli-"));
	const change = join(at, "openspec", "changes", "good-one");
	await mkdir(join(change, "specs", "thing"), { recursive: true });
	await writeFile(join(change, ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
	await writeFile(join(change, "proposal.md"), "# Proposal\n\nA thing.\n");
	await writeFile(
		join(change, "specs", "thing", "spec.md"),
		"# Thing\n\n## ADDED Requirements\n\n### Requirement: The thing\n\nIt SHALL be.\n\n#### Scenario: It is\n\n- **WHEN** asked\n- **THEN** it is\n",
	);
	await writeFile(join(change, "tasks.md"), "## 1. Work\n\n- [x] one\n");
	return at;
}

/** The real `openspec` CLI as a `Runner` (its output collected). */
const realRunner: Runner = async (command, options) => {
	try {
		const { stdout, stderr } = await run(command[0] ?? "openspec", command.slice(1), { cwd: options.cwd });
		return { exitCode: 0, stdout, stderr };
	} catch (error) {
		const e = error as { code?: number; stdout?: string; stderr?: string };
		if (e.code === undefined) return undefined;
		return { exitCode: typeof e.code === "number" ? e.code : 1, stdout: e.stdout ?? "", stderr: e.stderr ?? "" };
	}
};

before(async () => {
	root = await makeProject();
});

after(async () => {
	await rm(root, { recursive: true, force: true });
});

it("validate answers valid for a valid change", async () => {
	const answer = await runOpenSpec(realRunner, root, { action: "validate", change: "good-one" });
	assert.deepEqual(answer, { kind: "valid" });
});

it("validate answers the issues' messages for an invalid change", async () => {
	const at = await mkdtemp(join(tmpdir(), "openspec-cli-bad-"));
	try {
		const change = join(at, "openspec", "changes", "bad-one");
		await mkdir(join(change, "specs", "x"), { recursive: true });
		await writeFile(join(change, ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
		await writeFile(join(change, "proposal.md"), "# Proposal\n");
		await writeFile(
			join(change, "specs", "x", "spec.md"),
			"## ADDED Requirements\n\n### Requirement: X\n\nNo scenario.\n",
		);
		const answer = await runOpenSpec(realRunner, at, { action: "validate", change: "bad-one" });
		assert.equal(answer.kind, "issues");
		assert.ok(answer.kind === "issues" && answer.messages.length > 0);
	} finally {
		await rm(at, { recursive: true, force: true });
	}
});

it("archive answers the archived name and the specs' totals, and moves the change", async () => {
	const at = await makeProject();
	try {
		const answer = await runOpenSpec(realRunner, at, { action: "archive", change: "good-one" });
		assert.equal(answer.kind, "archived");
		assert.ok(answer.kind === "archived");
		assert.match(answer.archivedAs, /-good-one$/);
		assert.equal(answer.added, 1);
		assert.equal(answer.removed, 0);
		await readFile(join(at, "openspec", "specs", "thing", "spec.md"), "utf8");
	} finally {
		await rm(at, { recursive: true, force: true });
	}
});

it("archive on an invalid change is refused with the CLI's message, and the change stays", async () => {
	const at = await mkdtemp(join(tmpdir(), "openspec-cli-bad-archive-"));
	try {
		const change = join(at, "openspec", "changes", "bad-one");
		await mkdir(join(change, "specs", "x"), { recursive: true });
		await writeFile(join(change, ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
		await writeFile(join(change, "proposal.md"), "# Proposal\n");
		await writeFile(
			join(change, "specs", "x", "spec.md"),
			"## ADDED Requirements\n\n### Requirement: X\n\nNo scenario.\n",
		);
		const answer = await runOpenSpec(realRunner, at, { action: "archive", change: "bad-one" });
		assert.equal(answer.kind, "refused");
		assert.ok(answer.kind === "refused" && answer.messages.length > 0);
		// Nothing moved: the change is still active.
		await readFile(join(at, "openspec", "changes", "bad-one", "proposal.md"), "utf8");
	} finally {
		await rm(at, { recursive: true, force: true });
	}
});

it("no CLI answers noCli", async () => {
	const missing: Runner = async () => undefined;
	const answer = await runOpenSpec(missing, root, { action: "validate", change: "good-one" });
	assert.deepEqual(answer, { kind: "noCli" });
});
