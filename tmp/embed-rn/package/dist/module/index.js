"use strict";

import { install as installClickEventTracker } from "./events/clickEventTracker.js";

// Patch touchables as soon as the library loads so all app screens use patched components.
// Handling (logging/sending) is gated by widget visibility in EmbedProvider.
installClickEventTracker();
import { EmbedButton } from "./components/Embed/EmbedButton.js";
import EmbedProvider from "./context/EmbedProvider.js";
import Embed, { AgentEvent, EventKeys } from "./events/embed.event.js";
import { useInitialize } from "./hooks/initialize.js";
import { checkPermissions } from "./utils/permision.js";
export { AgentEvent, checkPermissions, Embed, EmbedButton, EventKeys as EmbedEventKeys, EmbedProvider, useInitialize };
//# sourceMappingURL=index.js.map