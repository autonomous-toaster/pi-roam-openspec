// The plugin's page-only contract: the OpenSpec side pane's token (`OpenSpecPane`, a side entry of `SessionParts`),
// named by `web.tsx` alone (contract.ts is shared with the server facet, which has no page API).

import type { OpenSpecPoint } from "./route.ts";
import { openspecWebPlugin } from "./web-plugin.ts";

/**
 * The side pane of a session's OpenSpec tree (a side entry of `SessionParts`): the OpenSpec tree of the session's
 * coding project, offered in the session area's "+" menu. Its piece is the change and tab shown
 * (`OpenSpecRoute`), so the selection is the address's and survives another tab shown and back, a reload and a link.
 */
export const OpenSpecPane = openspecWebPlugin.sidePart<OpenSpecPoint>("pane");
