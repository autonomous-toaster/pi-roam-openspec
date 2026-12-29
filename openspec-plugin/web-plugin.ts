// The plugin's names on the page (`/v1/web`'s `plugin`): its page slots, each `toaster.openspec.<short>`. A module of
// its own, so every page file declaring one imports it without a cycle.

import { plugin } from "@earendil-works/pi-roam/v1/web";

/** The maker of the plugin's page names. */
export const openspecWebPlugin = plugin("toaster.openspec");

/**
 * The OpenSpec change each session's pane shows (session id -> change name; `""` for the change list): the pane writes
 * it, the composer's prompt inserter reads it to know whose change a pending prompt is for. Page-life only.
 */
export const SelectedChange = openspecWebPlugin.pageSlot<Record<string, string>>("selected-change", { initial: {} });

/**
 * A prompt the pane's `…` menu asked the composer to put in the box for a change (change name -> { kind, seq }): the
 * composer's part reads it, inserts the prompt, focuses and clears it; `seq` makes a second ask the same prompt again.
 * Page-life only.
 */
export type PendingPrompt = { readonly kind: "apply" | "sync"; readonly seq: number };

export const PendingPrompts = openspecWebPlugin.pageSlot<Record<string, PendingPrompt>>("pending-prompts", {
	initial: {},
});
