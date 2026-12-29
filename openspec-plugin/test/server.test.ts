// The `OpenSpecProject` remote on the server, against a real Pi (`testServer`): the tree read from the folder thing's
// folder on This device, the reach from the caller's answers on This device (use/read/neither), and a task ticked off.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, it } from "node:test";
import { fileURLToPath } from "node:url";
import { type Context, BACKGROUND_CONTEXT as context, until, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing } from "@earendil-works/pi-roam/v1/server";
import { owner, person, type TestServer, testServer, thingsStore, within } from "@earendil-works/pi-roam/v1/testing";
import { type CommandAnswer, OpenSpecProject, type TickAnswer, type TreeRead } from "../contract.ts";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

let server: TestServer;
let folder: string;
let project: WorkspaceId;
let device: string;

before(async () => {
	server = await testServer({ plugins: [ROOT] }, context);
	folder = await mkdtemp(join(tmpdir(), "openspec-plugin-"));
	await writeTree(folder);
	await server.host.root(async (ctx) => {
		const things = await thingsStore(server.host, ctx);
		const one = await ctx.get(OneThing, { kind: ThisDevice.name });
		device = await until(one.thing, (thing) => thing !== "", within("This device", ctx));
		const boss = await owner(server, ctx);
		const by = { kind: "person", person: boss.person } as const;
		project = await things.makeWorkspace(
			{ kind: Project.name, workspace: things.pi, name: "shop", input: { folder, machine: device }, by },
			ctx,
		);
	}, context);
});

after(async () => {
	await server.close(context);
	await rm(folder, { recursive: true, force: true });
});

/** Writes an openspec tree in `at`: two changes (add-auth newer than fix-typo), tasks to tick. */
async function writeTree(at: string): Promise<void> {
	const change = (name: string) => join(at, "openspec", "changes", name);
	await mkdir(join(change("add-auth"), "specs", "auth"), { recursive: true });
	await mkdir(change("fix-typo"), { recursive: true });
	// A valid change (a delta spec with a requirement and a scenario): validated and archived by the CLI tests.
	await mkdir(join(change("good-one"), "specs", "thing"), { recursive: true });
	await writeFile(join(change("good-one"), ".openspec.yaml"), "created: 2025-12-01T00:00:00Z\n");
	await writeFile(join(change("good-one"), "proposal.md"), "# Proposal\n\nA thing.\n");
	await writeFile(join(change("good-one"), "tasks.md"), "## 1. Work\n\n- [x] one\n");
	await writeFile(
		join(change("good-one"), "specs", "thing", "spec.md"),
		"# Thing\n\n## ADDED Requirements\n\n### Requirement: The thing\n\nIt SHALL be.\n\n#### Scenario: It is\n\n- **WHEN** asked\n- **THEN** it is\n",
	);
	await writeFile(join(change("add-auth"), ".openspec.yaml"), "created: 2026-02-01T10:00:00Z\n");
	await writeFile(join(change("add-auth"), "proposal.md"), "# Proposal\n\nAdd auth.\n");
	await writeFile(join(change("add-auth"), "tasks.md"), "## 1. Work\n\n- [ ] one\n- [ ] two\n- [ ] three\n");
	await writeFile(join(change("add-auth"), "specs", "auth", "spec.md"), "# Auth\n\n## ADDED Requirements\n");
	await writeFile(join(change("fix-typo"), ".openspec.yaml"), "created: 2026-01-01T00:00:00Z\n");
	await writeFile(join(change("fix-typo"), "proposal.md"), "# Proposal\n\nFix a typo.\n");
}

/** A watch of the held remote's `tree` state member: opened while it is held. */
type TreeWatch = {
	readonly value: TreeRead;
	start(listener: (call: { readonly kind: string; readonly value: TreeRead }) => void): void;
	stop(): Promise<unknown>;
};

/** What the client host gives for a held remote: its `tree` state and its methods. */
type Ref = {
	readonly tree: { readonly watch: (ctx: Context) => Promise<TreeWatch> };
	readonly tick: (args: { change: string; line: number; wasDone: boolean }, ctx: Context) => Promise<TickAnswer>;
	readonly refresh: (args: Record<string, never>, ctx: Context) => Promise<null>;
	readonly run: (args: { action: "validate" | "archive"; change: string }, ctx: Context) => Promise<CommandAnswer>;
};

/** Waits until `watch`'s value satisfies `done` (the watch is started by its holder). */
async function waitTree(watch: TreeWatch, done: (tree: TreeRead) => boolean, ctx: Context): Promise<TreeRead> {
	const deadline = Date.now() + 10_000;
	while (!done(watch.value)) {
		if (ctx.abortSignal?.aborted === true) throw new Error("aborted");
		if (Date.now() > deadline) throw new Error("waitTree: timed out");
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	return watch.value;
}

/** Holds the remote as `who` and calls `fn` with it (waits for the tree's first value). */
async function holding(
	who: Awaited<ReturnType<typeof person>>,
	fn: (ref: Ref, watch: TreeWatch, ctx: Context) => Promise<void>,
): Promise<void> {
	const client = await server.client(who, context);
	try {
		await client.root(async (ctx) => {
			const ref = (await ctx.get(OpenSpecProject, { workspace: project, folder })) as unknown as Ref;
			// The tree is a followed member: it has a value while a watch follows it.
			const watch = await ref.tree.watch(ctx);
			watch.start(() => {});
			try {
				await fn(ref, watch, ctx);
			} finally {
				await watch.stop();
			}
		}, context);
	} finally {
		await client.close(context);
	}
}

it("lists the active changes newest first, archive skipped, with task progress (editor: use)", async () => {
	const ann = await person(server, { name: "Ann", in: [project], role: "editor" }, context);
	await holding(ann, async (_ref, watch) => {
		const tree = watch.value;
		assert.equal(tree.kind, "tree");
		assert.ok(tree.kind === "tree");
		assert.equal(tree.canEdit, true);
		assert.deepEqual(
			tree.changes.map((change) => change.name),
			["add-auth", "fix-typo", "good-one"],
		);
		const auth = tree.changes[0];
		assert.ok(auth !== undefined);
		assert.equal(auth.tasks.done, 0);
		assert.equal(auth.tasks.total, 3);
		assert.equal(auth.hasProposal, true);
		assert.deepEqual(
			auth.specs.map((spec) => spec.capability),
			["auth"],
		);
	});
});

it("a viewer (read on This device) reads the tree and is offered no tick", async () => {
	const bob = await person(server, { name: "Bob", in: [project], role: "viewer" }, context);
	await holding(bob, async (ref, watch) => {
		const tree = watch.value;
		assert.ok(tree.kind === "tree");
		assert.equal(tree.canEdit, false);
		const answer = await ref.tick({ change: "add-auth", line: 2, wasDone: false }, context);
		assert.equal(answer.kind, "readOnly");
	});
});

it("a person not present at the project is denied the hold", async () => {
	const cleo = await person(server, { name: "Cleo" }, context);
	const client = await server.client(cleo, context);
	try {
		await assert.rejects(
			() => client.root(async (ctx) => ctx.get(OpenSpecProject, { workspace: project, folder }), context),
			/not present/i,
		);
	} finally {
		await client.close(context);
	}
});

it("an editor ticks an open task and leaves the rest of the file, and the tree follows", async () => {
	const ann = await person(server, { name: "Ann2", in: [project], role: "editor" }, context);
	const tasksPath = join(folder, "openspec", "changes", "add-auth", "tasks.md");
	const before = await readFile(tasksPath, "utf8");
	await holding(ann, async (ref) => {
		const answer = await ref.tick({ change: "add-auth", line: 2, wasDone: false }, context);
		assert.deepEqual(answer, { kind: "ticked", done: 1, total: 3 });
	});
	const after = await readFile(tasksPath, "utf8");
	assert.deepEqual(
		after.split("\n"),
		before.split("\n").map((line, i) => (i === 2 ? "- [x] one" : line)),
	);
	// The tree follows: the ticked task shows ticked (the watch reads the tree again).
	await holding(ann, async (_ref, watch, ctx) => {
		await waitTree(watch, (tree) => tree.kind === "tree" && tree.changes[0]?.tasks.done === 1, ctx);
	});
	await writeFile(tasksPath, before, "utf8");
});

it("a stale line is refused and the file is unchanged", async () => {
	const ann = await person(server, { name: "Ann3", in: [project], role: "editor" }, context);
	const tasksPath = join(folder, "openspec", "changes", "add-auth", "tasks.md");
	const before = await readFile(tasksPath, "utf8");
	await holding(ann, async (ref) => {
		// The line was read as open but is done on disk now: ticking it again is stale.
		await writeFile(tasksPath, before.replace("- [ ] one", "- [x] one"), "utf8");
		const answer = await ref.tick({ change: "add-auth", line: 2, wasDone: false }, context);
		assert.deepEqual(answer, { kind: "stale" });
	});
	assert.equal(await readFile(tasksPath, "utf8"), before.replace("- [ ] one", "- [x] one"));
	await writeFile(tasksPath, before, "utf8");
});

it("a change written on disk shows up without a reload (the folder is watched)", async () => {
	const ann = await person(server, { name: "Ann4", in: [project], role: "editor" }, context);
	await holding(ann, async (_ref, watch, ctx) => {
		await mkdir(join(folder, "openspec", "changes", "brand-new"), { recursive: true });
		await writeFile(join(folder, "openspec", "changes", "brand-new", "proposal.md"), "# Proposal\n");
		await waitTree(
			watch,
			(tree) => tree.kind === "tree" && tree.changes.some((change) => change.name === "brand-new"),
			ctx,
		);
	});
	await rm(join(folder, "openspec", "changes", "brand-new"), { recursive: true, force: true });
});

it("validate answers valid for a valid change and the issues for an invalid one", async () => {
	const ann = await person(server, { name: "Ann5", in: [project], role: "editor" }, context);
	await holding(ann, async (ref) => {
		const good = await ref.run({ action: "validate", change: "good-one" }, context);
		assert.deepEqual(good, { kind: "valid" });
		const bad = await ref.run({ action: "validate", change: "add-auth" }, context);
		assert.equal(bad.kind, "issues");
		assert.ok(bad.kind === "issues" && bad.messages.length > 0);
	});
});

it("a viewer's run is refused readOnly; an editor's archive moves the change and answers its totals", async () => {
	const bob = await person(server, { name: "Bob2", in: [project], role: "viewer" }, context);
	await holding(bob, async (ref) => {
		const refused = await ref.run({ action: "archive", change: "good-one" }, context);
		assert.deepEqual(refused, { kind: "readOnly" });
	});
	const ann = await person(server, { name: "Ann6", in: [project], role: "editor" }, context);
	await holding(ann, async (ref, watch, ctx) => {
		const answer = await ref.run({ action: "archive", change: "good-one" }, context);
		assert.equal(answer.kind, "archived");
		assert.ok(answer.kind === "archived" && /-good-one$/.test(answer.archivedAs));
		assert.equal(answer.kind === "archived" ? answer.added : -1, 1);
		await waitTree(
			watch,
			(tree) => tree.kind === "tree" && !tree.changes.some((change) => change.name === "good-one"),
			ctx,
		);
	});
});
