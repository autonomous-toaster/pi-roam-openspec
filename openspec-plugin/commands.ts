// Running the OpenSpec CLI (`openspec`) on This device in a project's folder, and reading its answer.
//
// The CLI is the source of the workflow's rules: `openspec validate <change> --json`, `openspec archive <change> -y
// --json`. Its exit code is not a reliable success signal (a refusal — an invalid change's archive — exits 0 and says
// so in its JSON), so the answers are read from the JSON itself. Runs over a small `Runner` (a machine's
// `ExecutionEnv.exec`), so the parsing is tested with the real CLI and without a server.

import type { CommandAnswer } from "./contract.ts";

/** What a command runs on: a program and its arguments in a folder, answering its exit code and output. */
export type Runner = (
	command: readonly string[],
	options: { readonly cwd: string },
) => Promise<{ readonly exitCode: number; readonly stdout: string; readonly stderr: string } | undefined>;

/** What the plugin runs: a change validated or archived. */
export type Command = { readonly action: "validate" | "archive"; readonly change: string };

/** The CLI program name. */
const CLI = "openspec";

/** A command-line string from `parts`, quoted where a part needs it (a plain change name never does). */
function argsOf(parts: readonly string[]): string[] {
	return [CLI, ...parts];
}

/** Reads the JSON `text` answers, or `undefined` when it is not JSON. */
function jsonOf(text: string): unknown {
	const trimmed = text.trim();
	if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return undefined;
	try {
		return JSON.parse(trimmed);
	} catch {
		return undefined;
	}
}

/** The messages a `validate --json` answer carries: `{ items: [{ valid, issues: [{ message }] }] }`. */
function validateAnswer(text: string): CommandAnswer {
	const json = jsonOf(text) as { items?: { valid?: boolean; issues?: { message?: string }[] }[] } | undefined;
	const item = json?.items?.[0];
	if (item === undefined) return { kind: "refused", messages: [text.trim()] };
	if (item.valid === true) return { kind: "valid" };
	const messages = (item.issues ?? []).map((issue) => issue.message ?? "").filter((m) => m !== "");
	return { kind: "issues", messages: messages.length === 0 ? ["invalid"] : messages };
}

/** The answer an `archive --json` text carries: `{ archive: { archivedAs, totals } | null, status?: [{ message }] }`. */
function archiveAnswer(text: string): CommandAnswer {
	const json = jsonOf(text) as
		| {
				archive?: { archivedAs?: string; totals?: { added?: number; modified?: number; removed?: number } } | null;
				status?: { message?: string }[];
		  }
		| undefined;
	const archived = json?.archive;
	if (archived !== undefined && archived !== null) {
		return {
			kind: "archived",
			archivedAs: archived.archivedAs ?? "",
			added: archived.totals?.added ?? 0,
			modified: archived.totals?.modified ?? 0,
			removed: archived.totals?.removed ?? 0,
		};
	}
	const messages = (json?.status ?? []).map((one) => one.message ?? "").filter((m) => m !== "");
	return { kind: "refused", messages: messages.length === 0 ? [text.trim() || "archive refused"] : messages };
}

/**
 * Runs `openspec` for `command` in `folder`: `validate <change> --json` or `archive <change> -y --json`, and answers
 * what it said. `undefined` from the runner (the CLI could not be started) answers `noCli`.
 */
export async function runOpenSpec(run: Runner, folder: string, command: Command): Promise<CommandAnswer> {
	const args =
		command.action === "validate"
			? argsOf(["validate", command.change, "--json"])
			: argsOf(["archive", command.change, "-y", "--json"]);
	const result = await run(args, { cwd: folder });
	if (result === undefined) return { kind: "noCli" };
	const text = result.stdout.trim() === "" ? result.stderr : result.stdout;
	if (command.action === "validate") return validateAnswer(text);
	return archiveAnswer(text);
}
