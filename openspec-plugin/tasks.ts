// A change's `tasks.md` read as sections and tasks, and a task ticked off in place. Pure: no files, no server.
//
// A task is a GFM checkbox line: `- [ ] text` is open, `- [x] text` and `- [X] text` are done (dossier's own gotcha was
// that an uppercase `X` was not read as done; here it is). A section is a `## ` heading. Ticking flips exactly one
// line's checkbox and refuses when that line no longer holds the expected checkbox, so a concurrent edit by a session's
// agent (the common case) is never clobbered.

/** One task line of a tasks file. */
export type Task = {
	/** The task's text after the checkbox. */
	readonly text: string;
	/** Whether the checkbox is ticked (`[x]` or `[X]`). */
	readonly done: boolean;
	/** The 0-based line number in the file. */
	readonly line: number;
};

/** A `## ` section and the tasks under it, in file order. */
export type Section = {
	/** The heading's text after `## `. */
	readonly title: string;
	/** The 0-based line number of the heading. */
	readonly line: number;
	/** The tasks under the heading, in file order. */
	readonly tasks: readonly Task[];
};

/** A tasks file parsed: its sections (each with its tasks) in file order. */
export type ParsedTasks = {
	readonly sections: readonly Section[];
	readonly done: number;
	readonly total: number;
};

/** The checkbox line's forms: open, done with a lower-case `x`, done with an upper-case `X`. */
const RX_OPEN = /^(\s*)- \[ \] (.*)$/;
const RX_DONE_LOWER = /^(\s*)- \[x\] (.*)$/;
const RX_DONE_UPPER = /^(\s*)- \[X\] (.*)$/;
/** A section heading: `## ` and text. */
const RX_SECTION = /^## (.+)$/;

/** One checkbox line read: its done state and text, or `undefined` when the line is no checkbox. */
function taskLine(line: string): { readonly done: boolean; readonly text: string } | undefined {
	const open = RX_OPEN.exec(line);
	if (open !== null) return { done: false, text: open[2] ?? "" };
	const lower = RX_DONE_LOWER.exec(line);
	if (lower !== null) return { done: true, text: lower[2] ?? "" };
	const upper = RX_DONE_UPPER.exec(line);
	if (upper !== null) return { done: true, text: upper[2] ?? "" };
	return undefined;
}

/** Parses a `tasks.md` text into its sections and tasks (lines without a section sit in a section whose title is ""). */
export function parseTasks(markdown: string): ParsedTasks {
	const lines = markdown.split("\n");
	const sections: { title: string; line: number; tasks: Task[] }[] = [];
	let current: { title: string; line: number; tasks: Task[] } | undefined;
	let done = 0;
	let total = 0;
	for (const [line, text] of lines.entries()) {
		const heading = RX_SECTION.exec(text);
		if (heading !== null) {
			current = { title: heading[1] ?? "", line, tasks: [] };
			sections.push(current);
			continue;
		}
		const task = taskLine(text);
		if (task === undefined) continue;
		if (current === undefined) {
			current = { title: "", line: 0, tasks: [] };
			sections.push(current);
		}
		current.tasks.push({ text: task.text, done: task.done, line });
		total += 1;
		if (task.done) done += 1;
	}
	return { sections, done, total };
}

/** A tasks file's progress: `{ done, total }` (an absent or empty tasks file is 0 of 0). */
export function taskProgress(markdown: string): { readonly done: number; readonly total: number } {
	const { done, total } = parseTasks(markdown);
	return { done, total };
}

/** What a tick answers: the new lines, or why it was refused ("stale": the line no longer holds the expected box). */
export type ToggleResult =
	{ readonly kind: "done"; readonly lines: readonly string[]; readonly done: boolean } | { readonly kind: "stale" };

/**
 * Flips the checkbox on `line` (0-based) of `lines`: from open to done when `expectedDone` is false, from done to open
 * when it is true. Returns the new lines, or `stale` when `line` no longer holds a checkbox in the expected state
 * (another writer changed the file since it was read). Only that line changes; the rest of the file is kept as it was.
 */
export function toggleTaskLine(lines: readonly string[], line: number, expectedDone: boolean): ToggleResult {
	const text = lines[line];
	if (text === undefined) return { kind: "stale" };
	const task = taskLine(text);
	if (task === undefined || task.done !== expectedDone) return { kind: "stale" };
	const next = [...lines];
	if (expectedDone) {
		// done -> open: put `- [ ] ` back, keeping the line's own indentation and text.
		next[line] = text.replace(/^(\s*)- \[[xX]\] /, "$1- [ ] ");
	} else {
		// open -> done: write a lower-case `x`, the form the openspec CLI counts.
		next[line] = text.replace(/^(\s*)- \[ \] /, "$1- [x] ");
	}
	return { kind: "done", lines: next, done: !expectedDone };
}
