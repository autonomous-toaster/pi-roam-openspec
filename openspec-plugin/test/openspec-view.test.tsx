// The OpenSpec view and pane in a page of a real browser on a real Pi (`componentPage`): the view rendered for a coding
// project the case makes, and the side pane rendered for a session in it; the change list, a change's tabs, an editor
// ticking a task.
//
// The view is a workspace view: the case renders it directly (`page.render`) for the project, with a tiny route harness
// that keeps the address's value in state (so a tab press goes through the view's route). The project's folder is the
// folder its session defaults name (its make takes it), read on the page with `useNearestDefaults`; the folder's files
// are made in the test process through `openspec-setup.node.ts` (a `.node.ts` module's functions are calls there).
import assert from "node:assert/strict";
import { it } from "node:test";
import { componentPage } from "@earendil-works/pi-roam/v1/testing/component";
import { usePageSlot } from "@earendil-works/pi-roam/v1/web";
import { waitFor } from "@testing-library/dom";
import { useEffect, useState } from "react";
import { OpenSpecView } from "../contract.ts";
import { OPEN_SPEC_START, type OpenSpecPoint } from "../route.ts";
import { OpenSpecPaneView, OpenSpecScreen, PromptInserter } from "../web.tsx";
import { PendingPrompts, SelectedChange } from "../web-plugin.ts";
import { makeEmpty, makeNoChanges, makeProgress, makeTree, removeFolder, tasksText } from "./openspec-setup.node.ts";

/** A route harness: keeps the point in state and hands the view a ViewRoute of it. */
function Harness({
	workspace,
	start,
}: {
	readonly workspace: Parameters<typeof OpenSpecScreen>[0]["workspace"];
	readonly start: OpenSpecPoint;
}) {
	const [point, setPoint] = useState(start);
	const route = {
		value: point,
		inner: [],
		go: (next: OpenSpecPoint) => setPoint(next),
		replace: (next: OpenSpecPoint) => setPoint(next),
	};
	return (
		<OpenSpecScreen workspace={workspace} held={{ data: {}, can: {}, plain: [] } as never} route={route as never} />
	);
}

/** Makes a coding project whose folder is `at` in the page's world, and gives the page's person `role` there. */
async function projectWith(
	page: Awaited<ReturnType<typeof componentPage>>,
	at: string,
	role: "editor" | "viewer" = "editor",
): Promise<string> {
	const person = { kind: "person", person: page.person } as const;
	// The project is made by hand (no maker's Admin); the page's person gets `role` at Pi and at the project (an
	// editor uses This device, a viewer reads it).
	const project = await page.things.makeWorkspace({
		kind: "pi.coding.project" as never,
		workspace: page.pi,
		name: "shop",
		input: { folder: at },
		by: { kind: "manual" },
	});
	await page.things.setRole({
		workspace: page.pi,
		party: person,
		role,
		source: { kind: "manual" },
		by: person,
	});
	await page.things.setRole({
		workspace: project,
		party: person,
		role,
		source: { kind: "manual" },
		by: person,
	});
	return project;
}

/** A session workspace inside `project`, for the pane's tests; answers its id. */
async function sessionIn(page: Awaited<ReturnType<typeof componentPage>>, project: string): Promise<string> {
	return page.things.makeWorkspace({
		kind: "pi.sessions.session" as never,
		workspace: project as never,
		name: "Session",
		input: {},
		by: { kind: "manual" },
	});
}

/** The pane's route: no piece of the address (`undefined`). */
const PANE_ROUTE = { value: OPEN_SPEC_START, inner: [], go: () => {}, replace: () => {} } as never;

it("the view lists the project's changes with their progress, with nothing to configure", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(<Harness workspace={project as never} start={OPEN_SPEC_START} />);
		// The change list: both changes, newest first, with task progress and the artifacts each has.
		await page.screen.findByRole("button", { name: "add-auth" });
		await page.screen.findByRole("button", { name: "fix-typo" });
		// The progress meter's name says done of total; the chips name the artifacts present.
		await page.screen.findByLabelText("0 of 2 tasks done");
		assert.ok(
			document.querySelector('[data-openspec-change-row="add-auth"] [data-openspec-artifact-chip="proposal"]') !==
				null,
		);
		assert.ok(
			document.querySelector('[data-openspec-change-row="add-auth"] [data-openspec-artifact-chip="tasks"]') !== null,
		);
		assert.ok(
			document.querySelector('[data-openspec-change-row="fix-typo"] [data-openspec-artifact-chip="design"]') ===
				null,
		);
		// Open add-auth: its proposal tab shows the Markdown, in the artifact's annotation anchor.
		await page.user.click(await page.screen.findByRole("button", { name: "add-auth" }));
		await page.screen.findByText("Add auth.");
		assert.ok(
			document.querySelector(
				'[data-openspec-artifact="proposal"][data-plannotator-anchor="openspec:add-auth:proposal"]',
			) !== null,
			"the proposal's anchor",
		);
		// The tasks tab: its tasks as checkboxes, in the tasks' anchor.
		await page.user.click(document.querySelector('[data-openspec-tab="tasks"]') as HTMLElement);
		await page.screen.findByText("one");
		await page.screen.findByText("two");
		assert.ok(
			document.querySelector('[data-openspec-tasks=""][data-plannotator-anchor="openspec:add-auth:tasks"]') !== null,
			"the tasks' anchor",
		);
		// The specs tab: one spec per capability, in its capability's anchor.
		await page.user.click(document.querySelector('[data-openspec-tab="specs"]') as HTMLElement);
		await page.screen.findByText("ADDED Requirements");
		assert.ok(
			document.querySelector('[data-plannotator-anchor="openspec:add-auth:spec:auth"]') !== null,
			"the spec's anchor names its capability",
		);
	} finally {
		await removeFolder(at);
	}
});

it("an editor ticks a task, it is written to tasks.md and stays ticked", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(
			<Harness workspace={project as never} start={{ change: "add-auth", tab: "tasks", capability: undefined }} />,
		);
		const box = await page.screen.findByRole("checkbox", { name: /one/ });
		assert.equal(box.getAttribute("aria-checked"), "false");
		await page.user.click(box);
		await waitFor(() =>
			assert.equal(page.screen.getByRole("checkbox", { name: /one/ }).getAttribute("aria-checked"), "true"),
		);
		// The tick is written back to tasks.md on This device.
		assert.match(await tasksText(at, "add-auth"), /- \[x\] one/);
	} finally {
		await removeFolder(at);
	}
});

it("a change's progress is a bar and a figure, in the main panel's list, the change panel's header and the tasks tab", async () => {
	const at = await makeProgress();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(<Harness workspace={project as never} start={OPEN_SPEC_START} />);
		// The main panel's list: each row shows the bar (named by progressLabel) and the figure 3/7.
		await page.screen.findByRole("button", { name: "work" });
		await page.screen.findByLabelText("3 of 7 tasks done");
		assert.equal(
			document.querySelector('[data-openspec-change-row="work"] [data-openspec-progress-figure]')?.textContent,
			"3/7",
		);
		// A change with no tasks (no tasks.md): no bar and no figure.
		assert.equal(
			document.querySelector('[data-openspec-change-row="no-tasks"] [data-openspec-change-progress]'),
			null,
		);
		assert.equal(
			document.querySelector('[data-openspec-change-row="no-tasks"] [data-openspec-progress-figure]'),
			null,
		);
		// Open the change: the change panel's header shows the bar and 3/7.
		await page.user.click(await page.screen.findByRole("button", { name: "work" }));
		await page.screen.findByText("Work.");
		assert.equal(
			document.querySelector("[data-openspec-header] [data-openspec-progress-figure]")?.textContent,
			"3/7",
		);
		// The tasks tab: the bar and 3/7 at its top, and ticking a task there moves the figure to 4/7.
		await page.user.click(document.querySelector('[data-openspec-tab="tasks"]') as HTMLElement);
		await page.screen.findByText("four");
		assert.equal(document.querySelector("[data-openspec-tasks] [data-openspec-progress-figure]")?.textContent, "3/7");
		await page.user.click(await page.screen.findByRole("checkbox", { name: /four/ }));
		await waitFor(() =>
			assert.equal(
				document.querySelector("[data-openspec-tasks] [data-openspec-progress-figure]")?.textContent,
				"4/7",
			),
		);
		assert.equal(
			document.querySelector("[data-openspec-header] [data-openspec-progress-figure]")?.textContent,
			"4/7",
		);
	} finally {
		await removeFolder(at);
	}
});

it("a viewer is offered no tick (the task's checkbox is disabled)", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "viewer" });
		const project = await projectWith(page, at, "viewer");
		page.render(
			<Harness workspace={project as never} start={{ change: "add-auth", tab: "tasks", capability: undefined }} />,
		);
		const box = await page.screen.findByRole("checkbox", { name: /one/ });
		assert.equal(
			(box.getAttribute("aria-disabled") ?? box.hasAttribute("disabled")) ? "disabled" : "enabled",
			"disabled",
		);
		await page.screen.findByText(/read these tasks but not tick/i);
	} finally {
		await removeFolder(at);
	}
});

it("says a folder without an openspec tree has none", async () => {
	const at = await makeEmpty();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(<Harness workspace={project as never} start={OPEN_SPEC_START} />);
		await page.screen.findByText(/No OpenSpec tree here/i);
		await page.screen.findByText(/has no openspec\/ directory/i);
	} finally {
		await removeFolder(at);
	}
});

it("no active changes shows the empty state with the archived hint", async () => {
	const at = await makeNoChanges();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(<Harness workspace={project as never} start={OPEN_SPEC_START} />);
		await page.screen.findByText("No active changes");
		await page.screen.findByText(/archived ones are in openspec\/changes\/archive\//i);
		assert.ok(document.querySelector('[data-openspec-state="no-changes"]') !== null, "the one empty state");
	} finally {
		await removeFolder(at);
	}
});

it("says the view is for coding projects on a workspace that is no project", async () => {
	const page = await componentPage({ as: "editor" });
	page.render(<Harness workspace={page.team as never} start={OPEN_SPEC_START} />);
	await page.screen.findByText(/OpenSpec is for coding projects/i);
	await page.screen.findByText(/open it on a coding project/i);
});

it("the pane in a session shows the tree of the session's coding project, named", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		const session = await sessionIn(page, project);
		page.render(<OpenSpecPaneView session={session as never} conversation={"c" as never} route={PANE_ROUTE} />);
		await page.screen.findByText("shop");
		await page.screen.findByRole("button", { name: "add-auth" });
		await page.screen.findByRole("button", { name: "fix-typo" });
	} finally {
		await removeFolder(at);
	}
});

it("the pane says it is for sessions in a coding project when the session's parent is none", async () => {
	const page = await componentPage({ as: "editor" });
	// A session in Team (a Place, not a coding project).
	const session = await sessionIn(page, page.team);
	page.render(<OpenSpecPaneView session={session as never} conversation={"c" as never} route={PANE_ROUTE} />);
	await page.screen.findByText(/OpenSpec is for coding projects/i);
	await page.screen.findByText(/open a session in a coding project/i);
});

it("Validate says the change is valid", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(
			<Harness
				workspace={project as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await page.user.click(await page.screen.findByRole("button", { name: "OpenSpec actions" }));
		await page.user.click(await page.screen.findByRole("menuitem", { name: "Validate" }));
		await page.screen.findByText("Valid");
		assert.ok(document.querySelector('[data-openspec-status="valid"]') !== null, "the status chip says valid");
	} finally {
		await removeFolder(at);
	}
});

it("a viewer sees no Validate or Archive… on a change", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "viewer" });
		const project = await projectWith(page, at, "viewer");
		page.render(
			<Harness
				workspace={project as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await page.screen.findByText("add-auth");
		await page.loaded();
		assert.ok(
			page.screen.queryByRole("button", { name: "OpenSpec actions" }) === null,
			"a viewer sees no actions menu",
		);
	} finally {
		await removeFolder(at);
	}
});

it("Archive… asks first (saying open tasks), then archives and the change leaves the list", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(
			<Harness
				workspace={project as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await page.user.click(await page.screen.findByRole("button", { name: "OpenSpec actions" }));
		await page.user.click(await page.screen.findByRole("menuitem", { name: "Archive…" }));
		await page.screen.findByText(/Archive add-auth\?/);
		await page.screen.findByText(/2 tasks are still open\./);
		await page.user.click(await page.screen.findByRole("button", { name: "Archive" }));
		await page.screen.findByText(/Archived as .*-add-auth/);
	} finally {
		await removeFolder(at);
	}
});

it("cancelling the archive confirmation writes nothing", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		page.render(
			<Harness
				workspace={project as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await page.user.click(await page.screen.findByRole("button", { name: "OpenSpec actions" }));
		await page.user.click(await page.screen.findByRole("menuitem", { name: "Archive…" }));
		await page.user.click(await page.screen.findByRole("button", { name: "Cancel" }));
		await page.screen.findByText("add-auth");
		await page.loaded();
		assert.ok(page.screen.queryByText(/Archived as/) === null, "nothing archived");
	} finally {
		await removeFolder(at);
	}
});

// `OpenSpecView` is the view id the facet registers; a sanity check that it is the plugin's own.
assert.match(OpenSpecView, /^toaster\.openspec\./);

/** What the composer's prompt inserter was given: `insert` and `focus` calls, in order. */
const asked = { inserted: [] as string[], focused: 0 };

/** The composer's inserter, with a session's selected change and a pending prompt (as the pane's `…` menu sets them). */
function PromptHarness({
	workspace,
	session,
	change,
	kind,
}: {
	readonly workspace: string;
	readonly session: string;
	readonly change: string;
	readonly kind: "apply" | "sync" | undefined;
}) {
	const [, setSelected] = usePageSlot(SelectedChange);
	const [, setPending] = usePageSlot(PendingPrompts);
	useEffect(() => {
		setSelected((before) => ({ ...before, [session]: change }));
		if (kind !== undefined && change !== "") setPending((before) => ({ ...before, [change]: { kind, seq: 1 } }));
	}, [session, change, kind, setSelected, setPending]);
	return (
		<PromptInserter
			where={{ workspace, session } as never}
			insert={(value) => asked.inserted.push(String(value))}
			focus={() => {
				asked.focused += 1;
			}}
		/>
	);
}

it("Apply asked from the pane's menu puts the short prompt in the composer", async () => {
	asked.inserted = [];
	asked.focused = 0;
	const page = await componentPage({ as: "editor" });
	page.render(
		<PromptHarness workspace={page.team as never} session={page.team as never} change="add-auth" kind="apply" />,
	);
	await waitFor(() => assert.equal(asked.inserted.length, 1));
	assert.match(asked.inserted[0] ?? "", /openspec-apply-change/);
	assert.match(asked.inserted[0] ?? "", /add-auth/);
	assert.equal(asked.focused, 1, "the composer focused after the insert");
});

it("Sync specs asked from the pane's menu puts its prompt in the composer", async () => {
	asked.inserted = [];
	asked.focused = 0;
	const page = await componentPage({ as: "editor" });
	page.render(
		<PromptHarness workspace={page.team as never} session={page.team as never} change="add-auth" kind="sync" />,
	);
	await waitFor(() => assert.equal(asked.inserted.length, 1));
	assert.match(asked.inserted[0] ?? "", /openspec-sync-specs/);
	assert.equal(asked.focused, 1);
});

it("no prompt is put in the composer without a request", async () => {
	asked.inserted = [];
	asked.focused = 0;
	const page = await componentPage({ as: "editor" });
	page.render(
		<PromptHarness workspace={page.team as never} session={page.team as never} change="add-auth" kind={undefined} />,
	);
	await page.loaded();
	assert.equal(asked.inserted.length, 0, "nothing inserted");
});

/** A route harness for the pane: the point is state (what a real host keeps in the address). */
function PaneHarness({
	session,
	start = OPEN_SPEC_START,
}: {
	readonly session: string;
	readonly start?: OpenSpecPoint;
}) {
	const [point, setPoint] = useState<OpenSpecPoint>(start);
	const route = {
		value: point,
		inner: [],
		go: (next: OpenSpecPoint) => setPoint(next),
		replace: (next: OpenSpecPoint) => setPoint(next),
	};
	return <OpenSpecPaneView session={session as never} conversation={"c" as never} route={route as never} />;
}

it("the pane's selection is its piece: opening a change keeps it in the route", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		const session = await sessionIn(page, project);
		page.render(<PaneHarness session={session as never} />);
		await page.user.click(await page.screen.findByRole("button", { name: "add-auth" }));
		// The route's point now names the change and its first tab (the pane goes there through `route.go`).
		await page.screen.findByText("Add auth.");
	} finally {
		await removeFolder(at);
	}
});

/** Shows the pending prompts in a data attribute, so a test can read what the pane's `…` menu asked for. */
function SlotReader() {
	const [pending] = usePageSlot(PendingPrompts);
	return <span data-testid="pending-prompts">{JSON.stringify(pending)}</span>;
}

it("the pane's … menu carries Apply and Sync specs (the same place as Validate and Archive…)", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		const session = await sessionIn(page, project);
		page.render(
			<>
				<PaneHarness session={session as never} />
				<SlotReader />
			</>,
		);
		await page.user.click(await page.screen.findByRole("button", { name: "add-auth" }));
		await page.screen.findByText("Add auth.");
		await page.user.click(await page.screen.findByRole("button", { name: "OpenSpec actions" }));
		await page.screen.findByRole("menuitem", { name: "Apply" });
		await page.screen.findByRole("menuitem", { name: "Sync specs" });
		await page.screen.findByRole("menuitem", { name: "Validate" });
		await page.user.click(await page.screen.findByRole("menuitem", { name: "Apply" }));
		await waitFor(() =>
			assert.match(document.querySelector('[data-testid="pending-prompts"]')?.textContent ?? "", /"kind":"apply"/),
		);
		// No chip row above the composer: the menu is the one place.
		assert.ok(document.querySelector("[data-openspec-apply-sync]") === null, "no extra buttons");
	} finally {
		await removeFolder(at);
	}
});

it("the pane and the view name the same artifact place (the same data-plannotator-anchor)", async () => {
	const at = await makeTree();
	try {
		const page = await componentPage({ as: "editor" });
		const project = await projectWith(page, at);
		const session = await sessionIn(page, project);
		// The pane, at the change's proposal tab.
		page.render(
			<PaneHarness
				session={session as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await page.screen.findByText("Add auth.");
		const inPane = document
			.querySelector('[data-openspec-artifact="proposal"]')
			?.getAttribute("data-plannotator-anchor");
		assert.equal(inPane, "openspec:add-auth:proposal");
		// The view, at the same change and tab: the same anchor (one place).
		page.render(
			<Harness
				workspace={project as never}
				start={{ change: "add-auth", tab: "proposal", capability: undefined }}
			/>,
		);
		await waitFor(() =>
			assert.equal(
				document.querySelector('[data-openspec-artifact="proposal"]')?.getAttribute("data-plannotator-anchor"),
				inPane,
			),
		);
	} finally {
		await removeFolder(at);
	}
});
