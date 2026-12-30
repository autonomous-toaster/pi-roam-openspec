// The OpenSpec view and pane on the page: an all-workspace view on a coding project (`pi.coding.project`, matched by
// the workspace's kind name) and a side pane in a session (its parent project). The folder they read is the project's
// own folder (its session defaults' location, read with the sessions plugin's `useNearestDefaults`); the tree comes
// from the `OpenSpecProject` remote held for `{ workspace, folder }`, and an editor ticks a task off through it.

import { Markdown } from "@earendil-works/elanor-markdown/react";
import {
	Button,
	Checkbox,
	Chip,
	EmptyState,
	IconButton,
	Menu,
	Meter,
	Notice,
	SegmentedControl,
	Stack,
	Text,
} from "@earendil-works/elanor-react";
import { defineFacet, Translations, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ArrowBackIcon,
	DescriptionIcon,
	ErrorIcon,
	ErrorLine,
	FolderOpenIcon,
	MoreHorizIcon,
	type PlainAccess,
	TaskAltIcon,
	useAction,
	useHeld,
	useMessages,
	usePageSlot,
	useWorkspace,
	type ViewRoute,
	type WorkspaceViewProps,
	workspaceView,
} from "@earendil-works/pi-roam/v1/web";
import { useNearestDefaults } from "@earendil-works/pi-roam/v1/web/sessions";
import {
	type ComposerButtonProps,
	composerPart,
	SessionParts,
	type SidePartProps,
	sidePart,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { type ComponentType, type ReactNode, useEffect, useId, useMemo, useState } from "react";
import {
	type ChangeRead,
	type CommandAnswer,
	OpenSpecProject,
	OpenSpecView,
	PROJECT_KIND,
	TREE_READ,
	type TreeRead,
} from "./contract.ts";
import { OpenSpecPane } from "./contract.web.ts";
import { messages } from "./messages.ts";
import styles from "./openspec.module.css";
import { type OpenSpecPoint, OpenSpecRoute, type Tab } from "./route.ts";
import { parseTasks } from "./tasks.ts";
import { openspecWebPlugin, PendingPrompts, SelectedChange } from "./web-plugin.ts";

export default defineFacet((_host, self) => {
	workspaceView(self, {
		id: OpenSpecView,
		title: messages.message("title"),
		component: OpenSpecScreen,
		route: OpenSpecRoute,
	});
	// The OpenSpec pane in a session's area: the tree of the session's coding project (the "+" menu's entry).
	self.contribute(SessionParts, [
		sidePart({
			token: OpenSpecPane,
			title: messages.message("title"),
			icon: DescriptionIcon,
			component: OpenSpecPaneView,
			// The change and tab shown are the address's piece: kept when another tab shows and back, a reload, a link.
			route: OpenSpecRoute,
			// Drawing it again re-reads the tree: kept mounted while another view of its group shows.
			keepMounted: true,
		}),
	]);
	// The composer's chips for the change the pane shows: Apply and Sync specs insert the agent's prompt.
	composerPart(self, { slot: "below", part: openspecWebPlugin.id("apply-sync"), component: PromptInserter });
	self.contribute(Translations, messages.translations);
});

/** One state that reads nothing: a centred empty state with a muted icon at the large icon size, a title, a
 *  description and an action where one applies (as the terminals' empty pane). */
function EmptyPane({
	icon: Icon,
	title,
	description,
	action,
	data,
}: {
	readonly icon: ComponentType;
	readonly title: string;
	readonly description: string;
	readonly action?: ReactNode;
	readonly data: string;
}) {
	return (
		<EmptyState.Root className={styles.emptyState} data-openspec-state={data}>
			<EmptyState.Illustration className={styles.emptyIcon}>
				<Icon aria-hidden />
			</EmptyState.Illustration>
			<EmptyState.Body>
				<EmptyState.Copy>
					<EmptyState.Title level={3}>{title}</EmptyState.Title>
					<EmptyState.Description>{description}</EmptyState.Description>
				</EmptyState.Copy>
				{action !== undefined && <EmptyState.Actions>{action}</EmptyState.Actions>}
			</EmptyState.Body>
		</EmptyState.Root>
	);
}

/** The OpenSpec pane in a session: the tree of the session's coding project, or a line saying why not. Its piece is the
 *  change and tab shown (`OpenSpecRoute`), so the selection is the address's. */
export function OpenSpecPaneView({ session, route }: SidePartProps<OpenSpecPoint>) {
	const { t } = useMessages(messages);
	const point = route.value;
	const [, setSelected] = usePageSlot(SelectedChange);
	// The composer's chips read the change this pane shows, for this session ("" on the change list).
	useEffect(() => {
		setSelected((before) => ({ ...before, [session]: point.change ?? "" }));
	}, [session, point.change, setSelected]);
	const here = useWorkspace(session, ["info"]);
	if (here.kind === "loading") return <Text data-openspec-loading="">{t("loading")}</Text>;
	if (here.kind === "failed") return <ErrorLine text={here.error} />;
	if (here.kind === "unavailable")
		return (
			<EmptyPane
				data="denied"
				description={here.why ?? t("noPermission")}
				icon={ErrorIcon}
				title={t("noPermissionTitle")}
			/>
		);
	// A session's workspace is itself; its project is its parent.
	const parent = here.held.data.info.parent;
	if (parent === null) {
		return (
			<EmptyPane
				data="not-project"
				description={t("forSessions")}
				icon={DescriptionIcon}
				title={t("forSessionsTitle")}
			/>
		);
	}
	return <ParentScreen parent={parent} route={route} />;
}

/** The session's project: its kind checked (a coding project), then the tree as the project view shows it. */
function ParentScreen({ parent, route }: { readonly parent: WorkspaceId; readonly route: ViewRoute<OpenSpecPoint> }) {
	const { t } = useMessages(messages);
	const [, setPending] = usePageSlot(PendingPrompts);
	const askPrompt = (kind: "apply" | "sync", change: string) =>
		setPending((before) => ({ ...before, [change]: { kind, seq: (before[change]?.seq ?? 0) + 1 } }));
	const held = useWorkspace(parent, ["info"]);
	if (held.kind === "loading") return <Text data-openspec-loading="">{t("loading")}</Text>;
	if (held.kind === "failed") return <ErrorLine text={held.error} />;
	if (held.kind === "unavailable")
		return (
			<EmptyPane
				data="denied"
				description={held.why ?? t("noPermission")}
				icon={ErrorIcon}
				title={t("noPermissionTitle")}
			/>
		);
	if (held.held.data.info.kind !== PROJECT_KIND) {
		return (
			<EmptyPane
				data="not-project"
				description={t("forSessions")}
				icon={DescriptionIcon}
				title={t("forSessionsTitle")}
			/>
		);
	}
	return (
		<Stack gap="small" data-openspec-pane={parent}>
			<Text data-openspec-project-name="">{held.held.data.info.name}</Text>
			<ProjectScreen workspace={parent} route={route} onPrompt={askPrompt} />
		</Stack>
	);
}

/** The OpenSpec view: for a coding project only, then the folder thing's tree. Exported for its test. */
export function OpenSpecScreen({ workspace, route }: WorkspaceViewProps<readonly [], OpenSpecPoint>) {
	const { t } = useMessages(messages);
	const held = useWorkspace(workspace, ["info"]);
	if (held.kind === "loading") return <Text data-openspec-loading="">{t("loading")}</Text>;
	if (held.kind === "failed") return <ErrorLine text={held.error} />;
	if (held.kind === "unavailable")
		return (
			<EmptyPane
				data="denied"
				description={held.why ?? t("noPermission")}
				icon={ErrorIcon}
				title={t("noPermissionTitle")}
			/>
		);
	// An all-workspace view: only a coding project shows the OpenSpec view.
	if (held.held.data.info.kind !== PROJECT_KIND) {
		return (
			<EmptyPane
				data="not-project"
				description={t("forProjects")}
				icon={DescriptionIcon}
				title={t("forProjectsTitle")}
			/>
		);
	}
	return <ProjectScreen workspace={workspace} route={route} />;
}

/** A coding project's OpenSpec view: reads the project's own folder (its session defaults' location) and its tree. */
function ProjectScreen({
	workspace,
	route,
	onPrompt,
}: {
	readonly workspace: WorkspaceId;
	readonly route: ViewRoute<OpenSpecPoint>;
	readonly onPrompt?: (kind: "apply" | "sync", change: string) => void;
}) {
	const { t } = useMessages(messages);
	// The project's own folder: its session defaults' location, read with the sessions plugin's hook. No configuration
	// of the plugin's own: an `openspec/` directory in the project's folder is shown as soon as the view opens.
	const nearest = useNearestDefaults(workspace);
	if (nearest.kind === "loading") return <Text data-openspec-loading="">{t("loading")}</Text>;
	if (nearest.kind === "failed") return <ErrorLine text={nearest.error} />;
	const choice = nearest.defaults?.location ?? null;
	if (choice === null || choice.kind !== "folder") {
		return (
			<EmptyPane data="no-folder" description={t("noFolder")} icon={FolderOpenIcon} title={t("noFolderTitle")} />
		);
	}
	return <TreeScreen workspace={workspace} folder={choice.location.folder} route={route} onPrompt={onPrompt} />;
}

/** The tree held for the project's folder: the change list, or the selected change's tabs. */
function TreeScreen({
	workspace,
	folder,
	route,
	onPrompt,
}: {
	readonly workspace: WorkspaceId;
	readonly folder: string;
	readonly route: ViewRoute<OpenSpecPoint>;
	readonly onPrompt?: (kind: "apply" | "sync", change: string) => void;
}) {
	const { t } = useMessages(messages);
	const params = useMemo(() => ({ workspace, folder }), [workspace, folder]);
	const hold = useHeld(OpenSpecProject, params as never, TREE_READ);
	if (hold.kind === "loading") return <Text data-openspec-loading="">{t("loading")}</Text>;
	if (hold.kind === "unavailable") return <Text data-openspec-unavailable="">{hold.why ?? t("noPermission")}</Text>;
	if (hold.kind === "failed") return <ErrorLine text={hold.error} />;
	return <Tree tree={hold.held.data.tree} calls={hold.held.plain} route={route} folder={folder} onPrompt={onPrompt} />;
}

/** The answers and confirmations of the CLI, for the selected change; `null` when there are none. */
type AnswerState =
	| { readonly kind: "answer"; readonly change: string; readonly answer: CommandAnswer }
	| { readonly kind: "archived"; readonly answer: Extract<CommandAnswer, { kind: "archived" }> }
	| null;

/** The tree: the change list when no change is selected, else the selected change's header and tabs. */
function Tree({
	tree,
	calls,
	route,
	folder,
	onPrompt,
}: {
	readonly tree: TreeRead;
	readonly calls: PlainAccess<typeof OpenSpecProject>;
	readonly route: ViewRoute<OpenSpecPoint>;
	readonly folder: string;
	readonly onPrompt?: (kind: "apply" | "sync", change: string) => void;
}) {
	const { t } = useMessages(messages);
	const [state, setState] = useState<AnswerState>(null);
	const [confirming, setConfirming] = useState<string | undefined>(undefined);
	const action = useAction(calls as never);
	const point = route.value;
	// An answer or a confirmation belongs to the change it was for: cleared when another change is shown (or the list).
	const shown = point.change;
	useEffect(() => {
		setConfirming(undefined);
		setState((before) => {
			if (before === null) return before;
			if (before.kind === "archived") return before;
			return before.change === shown ? before : null;
		});
	}, [shown]);
	if (tree.kind === "denied") {
		return (
			<EmptyPane data="denied" description={t("noPermission")} icon={ErrorIcon} title={t("noPermissionTitle")} />
		);
	}
	if (tree.kind === "noTree") {
		return (
			<EmptyPane
				action={<RetryButton calls={calls} />}
				data="no-tree"
				description={`${t("noTree")} ${folder}`}
				icon={DescriptionIcon}
				title={t("noTreeTitle")}
			/>
		);
	}
	const selected =
		point.change === undefined ? undefined : tree.changes.find((change) => change.name === point.change);
	if (selected === undefined) {
		return (
			<Stack gap="small">
				{state?.kind === "archived" && <ArchivedNotice answer={state.answer} onClose={() => setState(null)} />}
				<ChangeList changes={tree.changes} route={route} />
			</Stack>
		);
	}
	const answer = state?.kind === "answer" && state.change === selected.name ? state.answer : undefined;
	return (
		<Stack gap="small" data-openspec-tree="tree">
			<ChangeHeader
				change={selected}
				canEdit={tree.canEdit}
				answer={answer}
				confirming={confirming === selected.name}
				onValidate={() => runAction("validate")}
				onAskArchive={() => {
					setState(null);
					setConfirming(selected.name);
				}}
				onPrompt={onPrompt}
				route={route}
			/>
			{confirming === selected.name && (
				<ArchiveConfirm
					change={selected}
					onCancel={() => setConfirming(undefined)}
					onArchive={() => {
						setConfirming(undefined);
						runAction("archive");
					}}
				/>
			)}
			<AnswerNotice answer={answer} />
			<ChangeTabs point={point} change={selected} route={route} />
			<ArtifactPanel point={point} change={selected} calls={calls} canEdit={tree.canEdit} route={route} />
		</Stack>
	);
	/** Runs `validate` or `archive` for the selected change and keeps its answer (an archive's, for the list). */
	function runAction(kind: "validate" | "archive"): void {
		if (selected === undefined) return;
		const name = selected.name;
		void action.run(async (ctx) => {
			const next = (await calls.run({ action: kind, change: name }, ctx as never)) as CommandAnswer;
			if (next.kind === "archived") setState({ kind: "archived", answer: next });
			else setState({ kind: "answer", change: name, answer: next });
		});
	}
}

/** A change's task progress: a readable bar (a `Meter`) and the figure `done/total` beside it, so the bar and the number
 *  say the same thing. The accessible name reads the progress (`N of M tasks done`). No bar, no figure when there are
 *  no tasks (`total` 0). Used in the main panel's list, the change panel's header and the tasks tab. */
function ChangeProgress({ change }: { readonly change: ChangeRead }) {
	const { t } = useMessages(messages);
	const { done, total } = change.tasks;
	if (total === 0) return null;
	return (
		<Stack direction="row" gap="xSmall" align="center" data-openspec-progress="">
			<Meter.Root
				aria-label={t("progressLabel", done, total)}
				data-openspec-change-progress=""
				render={<span />}
				value={(done / total) * 100}
			>
				<Meter.Track className={styles.meterTrack} render={<span />}>
					<Meter.Indicator render={<span />} />
				</Meter.Track>
			</Meter.Root>
			<Text data-openspec-progress-figure="">{t("progressFigure", done, total)}</Text>
		</Stack>
	);
}

/** A change's header: Back, the name, a status chip, the tasks meter, and the `…` menu of CLI actions. */
function ChangeHeader({
	change,
	canEdit,
	answer,
	confirming,
	onValidate,
	onAskArchive,
	onPrompt,
	route,
}: {
	readonly change: ChangeRead;
	readonly canEdit: boolean;
	readonly answer: CommandAnswer | undefined;
	readonly confirming: boolean;
	readonly onValidate: () => void;
	readonly onAskArchive: () => void;
	readonly onPrompt?: (kind: "apply" | "sync", change: string) => void;
	readonly route: ViewRoute<OpenSpecPoint>;
}) {
	const { t } = useMessages(messages);
	const status = statusOf(answer);
	const labelOf = (kind: string): string => {
		switch (kind) {
			case "valid":
				return t("valid");
			case "issues":
				return t("issuesChip");
			case "refused":
				return t("refusedTitle");
			case "noCli":
				return t("noCliChip");
			case "archived":
				return t("archivedChip");
			default:
				return kind;
		}
	};
	return (
		<Stack gap="xSmall" data-openspec-header="">
			<Stack direction="row" gap="small" align="center">
				<IconButton
					aria-label={t("back")}
					data-openspec-back=""
					hierarchy="tertiary"
					onClick={() => route.go({ change: undefined, tab: "index", capability: undefined })}
				>
					<ArrowBackIcon />
				</IconButton>
				<Text data-openspec-change-name="">{change.name}</Text>
				{status !== undefined && (
					<Chip.Root data-openspec-status={status.kind} semantic={status.semantic} variant="soft">
						<Chip.Label>{labelOf(status.kind)}</Chip.Label>
					</Chip.Root>
				)}
				{change.tasks.total > 0 && <ChangeProgress change={change} />}
				{canEdit && (
					<Menu.Root>
						<Menu.Trigger
							render={
								<IconButton aria-label={t("actions")} data-openspec-actions-menu="" hierarchy="tertiary" />
							}
						>
							<MoreHorizIcon />
						</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner align="end" sideOffset={4}>
								<Menu.Popup>
									{onPrompt !== undefined && (
										<>
											<Menu.Item data-openspec-apply="" onClick={() => onPrompt("apply", change.name)}>
												{t("apply")}
											</Menu.Item>
											<Menu.Item data-openspec-sync="" onClick={() => onPrompt("sync", change.name)}>
												{t("sync")}
											</Menu.Item>
											<Menu.Separator />
										</>
									)}
									<Menu.Item
										data-openspec-validate=""
										disabled={answer?.kind === "noCli"}
										onClick={onValidate}
									>
										{t("validate")}
									</Menu.Item>
									<Menu.Separator />
									<Menu.Item
										data-openspec-archive=""
										disabled={answer?.kind === "noCli" || confirming}
										onClick={onAskArchive}
									>
										{t("archive")}
									</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				)}
			</Stack>
		</Stack>
	);
}

/** The status chip's state: the last answer's, if there is one. */
function statusOf(
	answer: CommandAnswer | undefined,
): { readonly kind: string; readonly semantic: "neutral" | "positive" | "warning" | "negative" } | undefined {
	switch (answer?.kind) {
		case "valid":
			return { kind: "valid", semantic: "positive" };
		case "issues":
			return { kind: "issues", semantic: "negative" };
		case "refused":
			return { kind: "refused", semantic: "negative" };
		case "noCli":
			return { kind: "noCli", semantic: "warning" };
		case "archived":
			return { kind: "archived", semantic: "neutral" };
		default:
			break;
	}
	return undefined;
}

/** The CLI's answer as a notice: issues and refusals negative, a missing CLI a warning, a valid change nothing (the
 *  chip says it). */
function AnswerNotice({ answer }: { readonly answer: CommandAnswer | undefined }) {
	const { t } = useMessages(messages);
	if (answer === undefined) return null;
	if (answer.kind === "issues") {
		return (
			<Notice.Root data-openspec-answer="issues" defaultOpen live={false} semantic="negative">
				<Notice.Icon />
				<Notice.Title>{t("issuesTitle", answer.messages.length)}</Notice.Title>
				<Notice.Detail>
					<NoticeLines messages={answer.messages} />
				</Notice.Detail>
			</Notice.Root>
		);
	}
	if (answer.kind === "refused") {
		return (
			<Notice.Root data-openspec-answer="refused" defaultOpen live={false} semantic="negative">
				<Notice.Icon />
				<Notice.Title>{t("refusedTitle")}</Notice.Title>
				<Notice.Detail>
					<NoticeLines messages={answer.messages} />
				</Notice.Detail>
			</Notice.Root>
		);
	}
	if (answer.kind === "noCli") {
		return (
			<Notice.Root data-openspec-answer="noCli" defaultOpen live={false} semantic="warning">
				<Notice.Icon />
				<Notice.Title>{t("noCli")}</Notice.Title>
			</Notice.Root>
		);
	}
	return null;
}

/** The archive confirmation: a warning notice naming the change and its open tasks, with Cancel and Archive. */
function ArchiveConfirm({
	change,
	onCancel,
	onArchive,
}: {
	readonly change: ChangeRead;
	readonly onCancel: () => void;
	readonly onArchive: () => void;
}) {
	const { t } = useMessages(messages);
	const open = change.tasks.total - change.tasks.done;
	return (
		<Notice.Root data-openspec-archive-confirm="" defaultOpen live={false} semantic="warning">
			<Notice.Icon />
			<Notice.Title>{t("archiveAsk", change.name)}</Notice.Title>
			<Notice.Detail>
				<Stack gap="xSmall">
					<Text>{t("archiveWhere")}</Text>
					{open > 0 && <Text data-openspec-open-tasks="">{t("archiveOpenTasks", open)}</Text>}
					<Notice.Actions>
						<Notice.Action data-openspec-archive-cancel="" onClick={onCancel}>
							{t("archiveCancel")}
						</Notice.Action>
						<Notice.Action data-openspec-archive-confirm-button="" onClick={onArchive}>
							{t("archiveConfirm")}
						</Notice.Action>
					</Notice.Actions>
				</Stack>
			</Notice.Detail>
		</Notice.Root>
	);
}

/** The notice after an archive: what was archived and the specs' totals; dismissible. */
function ArchivedNotice({
	answer,
	onClose,
}: {
	readonly answer: Extract<CommandAnswer, { kind: "archived" }>;
	readonly onClose: () => void;
}) {
	const { t } = useMessages(messages);
	return (
		<Notice.Root data-openspec-archived-notice="" defaultOpen live={false} semantic="information" onClose={onClose}>
			<Notice.Icon />
			<Notice.Title>{t("archived", answer.archivedAs, answer.added, answer.modified, answer.removed)}</Notice.Title>
			<Notice.Actions>
				<Notice.Action data-openspec-archived-dismiss="" onClick={onClose}>
					{t("dismiss")}
				</Notice.Action>
			</Notice.Actions>
		</Notice.Root>
	);
}

/** A notice's lines: the messages, each once. */
function NoticeLines({ messages: lines }: { readonly messages: readonly string[] }) {
	const once = [...new Set(lines)];
	return (
		<Stack gap="xSmall">
			{once.map((line) => (
				<Text key={line}>{line}</Text>
			))}
		</Stack>
	);
}

/** The composer's one dismissible chip row for the change the session's pane shows: Apply, Sync specs, dismiss. */
/** The composer's part that puts a prompt in the box when the pane's `…` menu asked for one (Apply / Sync specs): it
 *  draws nothing, inserts the prompt at the caret, focuses the composer and clears the request. Exported for its test. */
export function PromptInserter({ where, insert, focus }: ComposerButtonProps) {
	const { t } = useMessages(messages);
	const [selected] = usePageSlot(SelectedChange);
	const [pending, setPending] = usePageSlot(PendingPrompts);
	const change = where.session === undefined ? "" : (selected[where.session] ?? "");
	const ask = change === "" ? undefined : pending[change];
	const seq = ask?.seq;
	const kind = ask?.kind;
	// The insert runs in the effect that sees the request (not during render); `seq` runs it again for a second ask.
	useEffect(() => {
		if (change === "" || kind === undefined || seq === undefined) return;
		insert(t(kind === "apply" ? "applyPrompt" : "syncPrompt", change));
		focus();
		setPending((before) => {
			const next = { ...before };
			delete next[change];
			return next;
		});
	}, [change, kind, seq, insert, focus, setPending, t]);
	return null;
}

/** The change list: each row a name, a meter of tasks done and chips for the artifacts the change has. */
function ChangeList({
	changes,
	route,
}: {
	readonly changes: readonly ChangeRead[];
	readonly route: ViewRoute<OpenSpecPoint>;
}) {
	const { t } = useMessages(messages);
	if (changes.length === 0) {
		return (
			<EmptyPane data="no-changes" description={t("noChanges")} icon={TaskAltIcon} title={t("noChangesTitle")} />
		);
	}
	return (
		<Stack gap="xSmall" data-openspec-changes="listed">
			{changes.map((change) => (
				<Stack key={change.name} direction="row" gap="small" align="center" data-openspec-change-row={change.name}>
					<Button
						hierarchy="tertiary"
						data-openspec-change={change.name}
						onClick={() => route.go({ change: change.name, tab: "proposal", capability: undefined })}
					>
						{change.name}
					</Button>
					<ChangeProgress change={change} />
					<ArtifactChips change={change} />
				</Stack>
			))}
		</Stack>
	);
}

/** The chips naming the artifacts a change has (proposal, design, specs, tasks). */
function ArtifactChips({ change }: { readonly change: ChangeRead }) {
	const { t } = useMessages(messages);
	const present: readonly { key: string; label: string }[] = [
		...(change.hasProposal ? [{ key: "proposal", label: t("tabProposal") }] : []),
		...(change.hasDesign ? [{ key: "design", label: t("tabDesign") }] : []),
		...(change.specs.length > 0 ? [{ key: "specs", label: t("tabSpecs") }] : []),
		...(change.tasks.present ? [{ key: "tasks", label: t("tabTasks") }] : []),
	];
	if (present.length === 0) return null;
	return (
		<Stack direction="row" gap="xSmall" align="center" data-openspec-artifacts="">
			{present.map((one) => (
				<Chip.Root key={one.key} data-openspec-artifact-chip={one.key} density="compact" variant="soft">
					<Chip.Label>{one.label}</Chip.Label>
				</Chip.Root>
			))}
		</Stack>
	);
}

/** The change's tabs: Proposal, Design, Specs, Tasks — a segmented control with tab semantics. */
function ChangeTabs({
	point,
	change,
	route,
}: {
	readonly point: OpenSpecPoint;
	readonly change: ChangeRead;
	readonly route: ViewRoute<OpenSpecPoint>;
}) {
	const { t } = useMessages(messages);
	const tabs: readonly { tab: Tab; label: string }[] = [
		{ tab: "proposal", label: t("tabProposal") },
		{ tab: "design", label: t("tabDesign") },
		{ tab: "specs", label: t("tabSpecs") },
		{ tab: "tasks", label: t("tabTasks") },
	];
	return (
		<SegmentedControl.Root<Tab>
			aria-label={t("artifactsLabel")}
			data-openspec-tabs=""
			density="compact"
			value={[point.tab]}
			onValueChange={([next]) => {
				if (next !== undefined) route.go({ change: change.name, tab: next, capability: undefined });
			}}
		>
			{tabs.map(({ tab, label }) => (
				<SegmentedControl.Item data-openspec-tab={tab} key={tab} value={tab}>
					{label}
				</SegmentedControl.Item>
			))}
		</SegmentedControl.Root>
	);
}
/** The selected tab's artifact: proposal, design, specs or tasks. */
function ArtifactPanel({
	point,
	change,
	calls,
	canEdit,
	route,
}: {
	readonly point: OpenSpecPoint;
	readonly change: ChangeRead;
	readonly calls: PlainAccess<typeof OpenSpecProject>;
	readonly canEdit: boolean;
	readonly route: ViewRoute<OpenSpecPoint>;
}) {
	const { t } = useMessages(messages);
	switch (point.tab) {
		case "proposal":
			return change.hasProposal ? (
				<MarkdownPanel change={change.name} data="proposal" markdown={change.proposal} />
			) : (
				<Text data-openspec-absent="proposal">{t("absent")}</Text>
			);
		case "design":
			return change.hasDesign ? (
				<MarkdownPanel change={change.name} data="design" markdown={change.design} />
			) : (
				<Text data-openspec-absent="design">{t("absent")}</Text>
			);
		case "specs":
			return <SpecsTab change={change} point={point} route={route} />;
		case "tasks":
			return <TasksTab change={change} calls={calls} canEdit={canEdit} />;
		case "index":
			return null;
	}
}

/** The specs tab: one spec per capability, the selected one (or the first) shown. */
function SpecsTab({
	change,
	point,
	route,
}: {
	readonly change: ChangeRead;
	readonly point: OpenSpecPoint;
	readonly route: ViewRoute<OpenSpecPoint>;
}) {
	const { t } = useMessages(messages);
	if (change.specs.length === 0) return <Text data-openspec-absent="specs">{t("absent")}</Text>;
	const selected = change.specs.find((spec) => spec.capability === point.capability) ?? change.specs[0];
	if (selected === undefined) return <Text data-openspec-absent="specs">{t("absent")}</Text>;
	return (
		<Stack gap="small" data-openspec-specs="">
			{change.specs.length > 1 && (
				<Stack direction="row" gap="small" data-openspec-spec-tabs="">
					{change.specs.map((spec) => (
						<Button
							key={spec.capability}
							hierarchy={spec.capability === selected.capability ? "primary" : "tertiary"}
							data-openspec-spec={spec.capability}
							onClick={() => route.go({ change: change.name, tab: "specs", capability: spec.capability })}
						>
							{spec.capability}
						</Button>
					))}
				</Stack>
			)}
			<MarkdownPanel change={change.name} data={`spec:${selected.capability}`} markdown={selected.markdown} />
		</Stack>
	);
}

/** The tasks tab: sections and their tasks, a tick offered with the `use` tick, a refusal shown. */
function TasksTab({
	change,
	calls,
	canEdit,
}: {
	readonly change: ChangeRead;
	readonly calls: PlainAccess<typeof OpenSpecProject>;
	readonly canEdit: boolean;
}) {
	const { t } = useMessages(messages);
	if (!change.tasks.present) return <Text data-openspec-absent="tasks">{t("absentTasks")}</Text>;
	const parsed = parseTasks(change.tasks.markdown);
	return (
		<Stack gap="small" data-openspec-tasks="" data-plannotator-anchor={`openspec:${change.name}:tasks`}>
			<ChangeProgress change={change} />
			{!canEdit && <Text data-openspec-read-only="">{t("readOnly")}</Text>}
			{parsed.sections.map((section) => (
				<Stack key={`${section.line}:${section.title}`} gap="xSmall" data-openspec-section={section.title}>
					{section.title !== "" && <Text>{section.title}</Text>}
					{section.tasks.map((task) => (
						<TaskRow key={task.line} task={task} change={change.name} calls={calls} canEdit={canEdit} />
					))}
				</Stack>
			))}
			<ErrorLine text={undefined} />
		</Stack>
	);
}

/** One task: a checkbox (labelled by its text) that ticks the task, and the task's text. */
function TaskRow({
	task,
	change,
	calls,
	canEdit,
}: {
	readonly task: { readonly text: string; readonly done: boolean; readonly line: number };
	readonly change: string;
	readonly calls: PlainAccess<typeof OpenSpecProject>;
	readonly canEdit: boolean;
}) {
	const id = useId();
	const action = useAction(calls as never);
	return (
		<Stack gap="xSmall">
			<label className={styles.task} htmlFor={id}>
				<Checkbox.Root
					id={id}
					checked={task.done}
					disabled={!canEdit}
					data-openspec-task={task.line}
					onCheckedChange={() => {
						void action.run((ctx) => calls.tick({ change, line: task.line, wasDone: task.done }, ctx as never));
					}}
				>
					<Checkbox.Indicator />
				</Checkbox.Root>
				<span>{task.text}</span>
			</label>
			<ErrorLine text={action.error} />
		</Stack>
	);
}

/** A Markdown artifact rendered the page's way. Its container is the artifact's annotation anchor
 *  (`data-plannotator-anchor`): the change's name and the artifact, the same in the view and the pane. */
function MarkdownPanel({
	markdown,
	change,
	data,
}: {
	readonly markdown: string;
	readonly change: string;
	readonly data: string;
}) {
	return (
		<div
			className={styles.markdown}
			data-openspec-artifact={data}
			data-plannotator-anchor={`openspec:${change}:${data}`}
		>
			<Markdown text={markdown} />
		</div>
	);
}

/** A button that reads the tree again (a retry when the tree could not be read). */
function RetryButton({ calls }: { readonly calls: PlainAccess<typeof OpenSpecProject> }) {
	const { t } = useMessages(messages);
	const action = useAction(calls as never);
	return (
		<>
			<Button
				data-openspec-refresh=""
				pending={action.pending}
				onClick={() => void action.run((ctx) => calls.refresh({}, ctx as never))}
			>
				{t("retry")}
			</Button>
			<ErrorLine text={action.error} />
		</>
	);
}
