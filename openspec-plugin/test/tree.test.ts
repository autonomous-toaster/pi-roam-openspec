// `tree.ts`: reading a project's OpenSpec tree from its folder — active changes, artifacts, delta specs, tasks.
import assert from "node:assert/strict";
import { it } from "node:test";
import { readTree, type TreeEnv } from "../tree.ts";

/** A fake machine environment over a plain map of files (path -> text) and directories (path -> entries). */
function fakeEnv(files: Record<string, string>, dirs: Record<string, string[]>): TreeEnv {
	return {
		async listDir(path) {
			const names = dirs[path];
			if (names === undefined) return { ok: false };
			return {
				ok: true,
				value: names.map((name) => ({
					name,
					path: `${path}/${name}`,
					kind:
						files[`${path}/${name}`] === undefined && dirs[`${path}/${name}`] === undefined
							? "file"
							: "directory",
				})),
			};
		},
		async readTextFile(path) {
			const text = files[path];
			return text === undefined ? { ok: false } : { ok: true, value: text };
		},
	};
}

const FOLDER = "/work/project";

const FILES: Record<string, string> = {
	[`${FOLDER}/openspec/changes/add-auth/.openspec.yaml`]: "schema: spec-driven\ncreated: 2026-02-01T10:00:00Z\n",
	[`${FOLDER}/openspec/changes/add-auth/proposal.md`]: "# Proposal\n\nAdd auth.",
	[`${FOLDER}/openspec/changes/add-auth/design.md`]: "# Design\n\nHow.",
	[`${FOLDER}/openspec/changes/add-auth/tasks.md`]: "## 1. Work\n\n- [x] one\n- [ ] two\n- [ ] three\n",
	[`${FOLDER}/openspec/changes/add-auth/specs/auth/spec.md`]: "# Auth\n\n## ADDED Requirements\n",
	[`${FOLDER}/openspec/changes/add-auth/specs/session/spec.md`]: "# Session\n\n## ADDED Requirements\n",
	[`${FOLDER}/openspec/changes/fix-typo/.openspec.yaml`]: "created: 2026-01-01T00:00:00Z\n",
	[`${FOLDER}/openspec/changes/fix-typo/proposal.md`]: "# Proposal\n\nFix a typo.",
};

const DIRS: Record<string, string[]> = {
	[`${FOLDER}/openspec`]: ["changes"],
	[`${FOLDER}/openspec/changes`]: ["add-auth", "fix-typo", "archive"],
	[`${FOLDER}/openspec/changes/archive`]: [],
	[`${FOLDER}/openspec/changes/add-auth`]: ["specs"],
	[`${FOLDER}/openspec/changes/add-auth/specs`]: ["auth", "session"],
	[`${FOLDER}/openspec/changes/add-auth/specs/auth`]: [],
	[`${FOLDER}/openspec/changes/add-auth/specs/session`]: [],
	[`${FOLDER}/openspec/changes/fix-typo`]: [],
};

it("lists the active changes newest first and skips archive", async () => {
	const tree = await readTree(fakeEnv(FILES, DIRS), FOLDER, false);
	assert.equal(tree.kind, "tree");
	assert.ok(tree.kind === "tree");
	assert.deepEqual(
		tree.changes.map((change) => change.name),
		["add-auth", "fix-typo"],
	);
	assert.equal(tree.canEdit, false);
});

it("reads a change's artifacts, delta specs and task progress", async () => {
	const tree = await readTree(fakeEnv(FILES, DIRS), FOLDER, true);
	assert.ok(tree.kind === "tree");
	const auth = tree.changes.find((change) => change.name === "add-auth");
	assert.ok(auth !== undefined);
	assert.equal(auth.hasProposal, true);
	assert.equal(auth.proposal, "# Proposal\n\nAdd auth.");
	assert.equal(auth.hasDesign, true);
	assert.equal(auth.design, "# Design\n\nHow.");
	assert.deepEqual(
		auth.specs.map((spec) => spec.capability),
		["auth", "session"],
	);
	assert.equal(auth.specs[0]?.markdown, "# Auth\n\n## ADDED Requirements\n");
	assert.equal(auth.tasks.present, true);
	assert.equal(auth.tasks.done, 1);
	assert.equal(auth.tasks.total, 3);
	assert.equal(auth.created, "2026-02-01T10:00:00Z");
});

it("a change without design or specs shows them absent", async () => {
	const tree = await readTree(fakeEnv(FILES, DIRS), FOLDER, true);
	assert.ok(tree.kind === "tree");
	const typo = tree.changes.find((change) => change.name === "fix-typo");
	assert.ok(typo !== undefined);
	assert.equal(typo.hasProposal, true);
	assert.equal(typo.hasDesign, false);
	assert.equal(typo.design, "");
	assert.deepEqual(typo.specs, []);
	assert.equal(typo.tasks.present, false);
	assert.equal(typo.tasks.total, 0);
});

it("a folder without an openspec directory answers noTree", async () => {
	const tree = await readTree(fakeEnv({}, {}), FOLDER, false);
	assert.deepEqual(tree, { kind: "noTree", canEdit: false });
});

it("a tree without a changes directory answers a tree with no changes", async () => {
	const tree = await readTree(fakeEnv({}, { [`${FOLDER}/openspec`]: [] }), FOLDER, true);
	assert.deepEqual(tree, { kind: "tree", canEdit: true, changes: [] });
});
