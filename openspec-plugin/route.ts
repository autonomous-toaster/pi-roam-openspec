// The OpenSpec view's piece of the address: the change, the tab (and the capability for the specs tab), so a link, a
// reload or a history step opens the same change and tab. A malformed piece parses to `undefined` (a trust boundary:
// anything may be typed into an address) and the host falls back to the view's start.

import type { RouteShape } from "@earendil-works/pi-roam/v1/web";

/** The tabs a change offers (the index is a change-less value: `change` undefined). */
export type Tab = "index" | "proposal" | "design" | "specs" | "tasks";

/** What the address names: a change (none: the change list), its tab and, for the specs tab, the capability. */
export type OpenSpecPoint = {
	/** The change's directory name; `undefined` is the change list (the view's start). */
	readonly change: string | undefined;
	/** The tab shown for the change; `"index"` when no change is selected. */
	readonly tab: Tab;
	/** The capability shown in the specs tab (`undefined`: the first capability). */
	readonly capability: string | undefined;
};

/** The view's start: the change list. */
export const OPEN_SPEC_START: OpenSpecPoint = { change: undefined, tab: "index", capability: undefined };

/** The tabs a change can select, in the address's spelling. */
const TABS: readonly Tab[] = ["index", "proposal", "design", "specs", "tasks"];

/** Whether `text` is a tab's name. */
function isTab(text: string): text is Tab {
	return (TABS as readonly string[]).includes(text);
}

/**
 * The shape of the view's piece: `[]` is the change list; `[change]` a change's first tab (the proposal); `[change,
 * tab]` that tab; `[change, tab, capability]` that tab's capability (the specs tab's). Anything else is malformed.
 */
export const OpenSpecRoute: RouteShape<OpenSpecPoint> = {
	parse(segments) {
		if (segments.length === 0) return { value: OPEN_SPEC_START, inner: [] };
		const [change, tab, capability, ...rest] = segments;
		if (change === undefined || change === "") return undefined;
		if (rest.length > 0) return undefined;
		if (tab === undefined) return { value: { change, tab: "proposal", capability: undefined }, inner: [] };
		if (!isTab(tab)) return undefined;
		// The capability only belongs to the specs tab.
		if (capability !== undefined && tab !== "specs") return undefined;
		return { value: { change, tab, capability }, inner: [] };
	},
	format(value) {
		if (value.change === undefined || value.tab === "index") return [];
		const segments = [value.change, value.tab];
		if (value.tab === "specs" && value.capability !== undefined) segments.push(value.capability);
		return segments;
	},
};
