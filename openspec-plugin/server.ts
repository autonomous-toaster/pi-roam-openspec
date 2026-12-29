// The OpenSpec plugin on the server: the `OpenSpecProject` remote that reads a project's OpenSpec tree from the
// project's folder on This device, and ticks a task off.
//
// This plugin is its own repository (not a built-in), so it uses only the app's API (`/v1`, `/v1/server`): the things
// layer (`Things`, `givesTo`, `callerOfPrincipal`, `OneThing`), `NodeExecutionEnv` for This device's files. The folder
// is the project's own folder (its session defaults' location, passed by the page, which reads it with the sessions
// plugin's `useNearestDefaults`); the reader's reach is read from what the workspace gives them for the This device
// machine thing (`pi.environments.this-device`): the `use` tick lets them tick, `read` alone reads, neither is refused.

import {
	type Admission,
	type AdmitSelf,
	allow,
	type Context,
	type Ctx,
	constant,
	defineFacet,
	deny,
	type FacetHost,
	type FollowObserver,
	invalid,
	type PiRoamPrincipal,
	type Watchable,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { callerOfPrincipal, givesTo, NodeExecutionEnv, OneThing } from "@earendil-works/pi-roam/v1/server";
import { type Runner, runOpenSpec } from "./commands.ts";
import { type CommandAnswer, OpenSpecProject, THIS_DEVICE_KIND, type TickAnswer, type TreeRead } from "./contract.ts";
import { messages } from "./messages.ts";
import { taskProgress, toggleTaskLine } from "./tasks.ts";
import { readTree, type TreeEnv } from "./tree.ts";

/** Serves the `OpenSpecProject` remote on `host`. */
export function serveOpenSpec(host: FacetHost<PiRoamPrincipal>): void {
	host.serve(
		OpenSpecProject,
		({ workspace, folder: folderPath }, principal, _admitted, self) => {
			const caller = callerOfPrincipal(principal);
			const answers = givesTo(self, workspace, caller);
			const device = self.get(OneThing, { kind: THIS_DEVICE_KIND as never }).thing;
			const access = self.derive([answers, device], ([answers, device]) =>
				accessOf(answers as never, device as string),
			);
			// The project's folder, as the page read it from the project's session defaults (a plain value).
			const folder = constantValue(folderPath);
			const asked = self.writable(0);
			return {
				tree: self.follow(asked, async (_asked, observer, ctx) => followTree(folder, access, observer, ctx)),
				refresh: async () => {
					asked.set(asked.value + 1);
					return null;
				},
				tick: async ({ change, line, wasDone }, ctx) => tickTask(folder, access, change, line, wasDone, ctx),
				run: async ({ action, change }, ctx) => runCommand(folder, access, action, change, ctx),
			};
		},
		{ admit: admitPresent },
	);
}

/** A plain string as the `Watchable<string>` the tree reads (the folder param never changes for one object). */
function constantValue(value: string): Watchable<string> {
	return { value } as Watchable<string>;
}

/**
 * Runs the OpenSpec CLI for `action` on `change` in the project's folder (This device), for a caller who may edit
 * there (`use`): the CLI's own answer, or `readOnly`.
 */
async function runCommand(
	folder: Watchable<string>,
	access: Watchable<Access>,
	action: "validate" | "archive",
	change: string,
	ctx: Ctx<PiRoamPrincipal>,
): Promise<CommandAnswer> {
	if (access.value !== "use") return { kind: "readOnly" };
	const env = deviceEnv();
	const path = await folderResolved(env, folder.value, ctx);
	if (path === undefined) return { kind: "refused", messages: ["no folder to read"] };
	const runner: Runner = async (command, options) => {
		let stdout = "";
		let stderr = "";
		const result = await env.exec(
			command,
			{
				cwd: options.cwd,
				inheritEnv: true,
				onOutput: (text, _context, info) => {
					if (info.stream === "stdout") stdout += text;
					else stderr += text;
				},
			},
			ctx,
		);
		if (!result.ok) return undefined;
		return { exitCode: result.value.exitCode, stdout, stderr };
	};
	return runOpenSpec(runner, path, { action, change });
}

/** This device's environment: the server's own files. */
function deviceEnv(): NodeExecutionEnv {
	return new NodeExecutionEnv({ cwd: "/" });
}

/** Whether `path` (resolved) is `folder` or inside it. */
function insideFolder(folder: string, path: string): boolean {
	return path === folder || path.startsWith(folder.endsWith("/") ? folder : `${folder}/`);
}

/** The reach read from a caller's answers on the This device machine thing: `use`, `read` or `none`. */
type Access = "use" | "read" | "none";

/** A person present at the workspace, and what the workspace gives them on This device there. */
function accessOf(
	answers: Readonly<Record<string, { readonly ticks?: readonly string[]; readonly implements?: string }>>,
	device: string,
): Access {
	if (device === "") return "none";
	const answer = Object.hasOwn(answers, device) ? answers[device] : undefined;
	if (answer === undefined) return "none";
	const ticks = answer.ticks ?? [];
	if (ticks.includes("use")) return "use";
	if (ticks.includes("read")) return "read";
	return "none";
}

/** A present caller's admission: one value, so an unchanged one re-admits nobody. */
const PRESENT: Admission<Record<string, never>> = allow({});

/** The admission of a person present at the workspace (a row of its own in the answers, live). */
function admitPresent(
	{ workspace }: { readonly workspace: WorkspaceId },
	principal: PiRoamPrincipal,
	self: AdmitSelf,
): Watchable<Admission<Record<string, never>>> {
	const caller = callerOfPrincipal(principal);
	// Only a person reads the view: an agent works on the files with its own tools.
	if (caller.kind !== "person") return constant(NOT_A_PERSON);
	const answers = givesTo(self, workspace, caller);
	return self.derive([answers], ([answers]) => (Object.hasOwn(answers, workspace) ? PRESENT : NOT_HERE));
}

/** The denial of anyone but a person: the OpenSpec view is for people. */
const NOT_A_PERSON: Admission<never> = deny("openspec: the OpenSpec view is for people");

/** Not present at the workspace: the denial a caller outside it gets. */
const NOT_HERE: Admission<never> = deny(
	"openspec: the caller is not present in this project",
	messages.message("notPresent"),
);

/** This device's environment as a `TreeEnv` for `ctx`, checking each path is inside `folder` (resolved). */
function treeEnv(env: NodeExecutionEnv, folder: string, ctx: Context): TreeEnv {
	return {
		async listDir(path) {
			const real = await env.canonicalPath(path, ctx);
			if (!real.ok || !insideFolder(folder, real.value)) return { ok: false };
			const listed = await env.listDir(real.value, ctx);
			return listed.ok ? { ok: true, value: listed.value } : { ok: false };
		},
		async readTextFile(path) {
			const real = await env.canonicalPath(path, ctx);
			if (!real.ok || !insideFolder(folder, real.value)) return { ok: false };
			const read = await env.readTextFile(real.value, ctx);
			return read.ok ? { ok: true, value: read.value } : { ok: false };
		},
	};
}

/** The folder resolved on This device, or `undefined` when it is unset or unreadable. */
async function folderResolved(env: NodeExecutionEnv, folder: string, ctx: Context): Promise<string | undefined> {
	if (folder === "") return undefined;
	const real = await env.canonicalPath(folder, ctx);
	if (!real.ok) return undefined;
	return real.value;
}

/**
 * Attaches the tree: read the folder's tree, then watch the folder so a change on disk reads it again.
 */
async function followTree(
	folder: Watchable<string>,
	access: Watchable<Access>,
	observer: FollowObserver<TreeRead>,
	ctx: Context,
): Promise<{ readonly value: TreeRead; readonly detach: () => void }> {
	const env = deviceEnv();
	const reach = access.value;
	const canEdit = reach === "use";
	const path = await folderResolved(env, folder.value, ctx);
	if (reach === "none") return { value: { kind: "denied", canEdit: false }, detach: () => {} };
	if (path === undefined) return { value: { kind: "noTree", canEdit }, detach: () => {} };
	const value = await readTree(treeEnv(env, path, ctx), path, canEdit);
	// Read the tree again and tell the observer (a whole replacement: the tree is one value).
	const reread = async (): Promise<void> => {
		const next = await readTree(treeEnv(env, path, ctx), path, canEdit);
		observer.advance({ kind: "value", value: next, ops: [["r", next]], retired: false }, ctx);
	};
	// Watch the folder (recursive covers openspec/ and everything under it); a change reads the tree again.
	const watched = await env.watch(
		[{ path, recursive: true }],
		() => {
			void reread();
		},
		ctx,
	);
	return {
		value,
		detach: () => {
			if (watched.ok) void watched.value.stop(ctx);
		},
	};
}

/** Ticks (or unticks) one task in `change`'s `tasks.md`, on the line the view read. */
async function tickTask(
	folder: Watchable<string>,
	access: Watchable<Access>,
	change: string,
	line: number,
	wasDone: boolean,
	ctx: Ctx<PiRoamPrincipal>,
): Promise<TickAnswer> {
	if (access.value !== "use") return { kind: "readOnly" };
	const env = deviceEnv();
	const path = await folderResolved(env, folder.value, ctx);
	if (path === undefined) return { kind: "missing" };
	const tasks = await env.canonicalPath(`${path}/openspec/changes/${change}/tasks.md`, ctx);
	if (!tasks.ok || !insideFolder(path, tasks.value)) return { kind: "missing" };
	const read = await env.readTextFile(tasks.value, ctx);
	if (!read.ok) return { kind: "missing" };
	const toggled = toggleTaskLine(read.value.split("\n"), line, wasDone);
	if (toggled.kind === "stale") return { kind: "stale" };
	const next = toggled.lines.join("\n");
	const written = await env.writeFile(tasks.value, next, ctx);
	if (!written.ok) throw invalid("args", `openspec: could not write ${tasks.value}: ${written.error.message}`);
	const progress = taskProgress(next);
	return { kind: "ticked", done: progress.done, total: progress.total };
}

export default defineFacet((host) => {
	serveOpenSpec(host);
});
