// `tasks.ts`: reading a change's tasks.md as sections and tasks, progress, and ticking one line in place.
import assert from "node:assert/strict";
import { it } from "node:test";
import { parseTasks, taskProgress, toggleTaskLine } from "../tasks.ts";

const TASKS = [
	"# Tasks",
	"",
	"## 1. Scaffold",
	"",
	"- [ ] 1.1 Make the plugin folder",
	"- [x] 1.2 Write the messages",
	"- [X] 1.3 An uppercase X is done too",
	"",
	"## 2. View",
	"",
	"- [ ] 2.1 The change index",
	"",
].join("\n");

it("reads open and done tasks, and an uppercase X as done", () => {
	const parsed = parseTasks(TASKS);
	assert.deepEqual(
		parsed.sections[0]?.tasks.map((task) => [task.text, task.done]),
		[
			["1.1 Make the plugin folder", false],
			["1.2 Write the messages", true],
			["1.3 An uppercase X is done too", true],
		],
	);
});

it("shows each section with its tasks, in file order", () => {
	const parsed = parseTasks(TASKS);
	assert.deepEqual(
		parsed.sections.map((section) => [section.title, section.tasks.map((task) => task.text)]),
		[
			["1. Scaffold", ["1.1 Make the plugin folder", "1.2 Write the messages", "1.3 An uppercase X is done too"]],
			["2. View", ["2.1 The change index"]],
		],
	);
});

it("keeps each task's line number in the file", () => {
	const parsed = parseTasks(TASKS);
	assert.equal(parsed.sections[0]?.tasks[0]?.line, 4);
	assert.equal(parsed.sections[1]?.tasks[0]?.line, 10);
});

it("an absent or empty tasks file is 0 of 0", () => {
	assert.deepEqual(taskProgress(""), { done: 0, total: 0 });
	assert.deepEqual(taskProgress("# Tasks\n\nnothing yet\n"), { done: 0, total: 0 });
});

it("counts progress as done of total", () => {
	assert.deepEqual(taskProgress(TASKS), { done: 2, total: 4 });
});

it("ticks an open task on its line, leaving the rest of the file", () => {
	const lines = TASKS.split("\n");
	const result = toggleTaskLine(lines, 4, false);
	assert.equal(result.kind, "done");
	assert.ok(result.kind === "done");
	assert.equal(result.lines[4], "- [x] 1.1 Make the plugin folder");
	// Every other line is untouched.
	for (const [i, line] of lines.entries()) {
		if (i !== 4) assert.equal(result.lines[i], line, `line ${i} unchanged`);
	}
});

it("unticks a done task", () => {
	const lines = TASKS.split("\n");
	const result = toggleTaskLine(lines, 5, true);
	assert.ok(result.kind === "done");
	assert.equal(result.lines[5], "- [ ] 1.2 Write the messages");
});

it("unticks an uppercase X as an open box, for that task only", () => {
	const lines = TASKS.split("\n");
	const result = toggleTaskLine(lines, 6, true);
	assert.ok(result.kind === "done");
	assert.equal(result.lines[6], "- [ ] 1.3 An uppercase X is done too");
	assert.equal(result.lines[5], "- [x] 1.2 Write the messages", "the other done line is untouched");
});

it("refuses a stale line: one no longer holding the expected checkbox", () => {
	const lines = TASKS.split("\n");
	// The task was already ticked on disk since it was read as open: ticking it again is stale.
	assert.deepEqual(toggleTaskLine(lines, 5, false), { kind: "stale" });
	// The line is no checkbox at all.
	assert.deepEqual(toggleTaskLine(lines, 2, false), { kind: "stale" });
	// A line past the end of the file.
	assert.deepEqual(toggleTaskLine(lines, 999, false), { kind: "stale" });
});
