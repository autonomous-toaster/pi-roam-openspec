// `route.ts`: the OpenSpec view's piece of the address — the change, the tab (and the capability for specs).
import assert from "node:assert/strict";
import { it } from "node:test";
import { OPEN_SPEC_START, OpenSpecRoute } from "../route.ts";

it("parses the empty address as the change list", () => {
	assert.deepEqual(OpenSpecRoute.parse([]), { value: OPEN_SPEC_START, inner: [] });
});

it("parses a change alone as its proposal tab", () => {
	assert.deepEqual(OpenSpecRoute.parse(["add-auth"]), {
		value: { change: "add-auth", tab: "proposal", capability: undefined },
		inner: [],
	});
});

it("parses a change and a tab", () => {
	assert.deepEqual(OpenSpecRoute.parse(["add-auth", "tasks"]), {
		value: { change: "add-auth", tab: "tasks", capability: undefined },
		inner: [],
	});
});

it("parses a change, the specs tab and a capability", () => {
	assert.deepEqual(OpenSpecRoute.parse(["add-auth", "specs", "auth"]), {
		value: { change: "add-auth", tab: "specs", capability: "auth" },
		inner: [],
	});
});

it("formats back what it parsed", () => {
	assert.deepEqual(OpenSpecRoute.format(OPEN_SPEC_START), []);
	assert.deepEqual(OpenSpecRoute.format({ change: "add-auth", tab: "proposal", capability: undefined }), [
		"add-auth",
		"proposal",
	]);
	assert.deepEqual(OpenSpecRoute.format({ change: "add-auth", tab: "tasks", capability: undefined }), [
		"add-auth",
		"tasks",
	]);
	assert.deepEqual(OpenSpecRoute.format({ change: "add-auth", tab: "specs", capability: "auth" }), [
		"add-auth",
		"specs",
		"auth",
	]);
});

it("a malformed piece parses to undefined", () => {
	assert.equal(OpenSpecRoute.parse([""]), undefined, "empty change");
	assert.equal(OpenSpecRoute.parse(["add-auth", "nope"]), undefined, "not a tab");
	assert.equal(OpenSpecRoute.parse(["add-auth", "tasks", "auth"]), undefined, "a capability off the specs tab");
	assert.equal(OpenSpecRoute.parse(["add-auth", "tasks", "a", "b"]), undefined, "too many segments");
});
