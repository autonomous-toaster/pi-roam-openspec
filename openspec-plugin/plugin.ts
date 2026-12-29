// The maker of the plugin's names: each is `<name>.<short>` (writing-plugins.md). A module of its own that imports
// nothing of the plugin's, so every file declaring a name imports it without a cycle.

import { plugin } from "@earendil-works/pi-roam/v1";

/** The maker of the OpenSpec plugin's names (`toaster.openspec.<short>`). */
export const openspecPlugin = plugin("toaster.openspec");
