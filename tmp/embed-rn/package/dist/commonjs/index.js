"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
Object.defineProperty(exports, "AgentEvent", {
  enumerable: true,
  get: function () {
    return _embedEvent.AgentEvent;
  }
});
Object.defineProperty(exports, "Embed", {
  enumerable: true,
  get: function () {
    return _embedEvent.default;
  }
});
Object.defineProperty(exports, "EmbedButton", {
  enumerable: true,
  get: function () {
    return _EmbedButton.EmbedButton;
  }
});
Object.defineProperty(exports, "EmbedEventKeys", {
  enumerable: true,
  get: function () {
    return _embedEvent.EventKeys;
  }
});
Object.defineProperty(exports, "EmbedProvider", {
  enumerable: true,
  get: function () {
    return _EmbedProvider.default;
  }
});
Object.defineProperty(exports, "checkPermissions", {
  enumerable: true,
  get: function () {
    return _permision.checkPermissions;
  }
});
Object.defineProperty(exports, "useInitialize", {
  enumerable: true,
  get: function () {
    return _initialize.useInitialize;
  }
});
var _clickEventTracker = require("./events/clickEventTracker.js");
var _EmbedButton = require("./components/Embed/EmbedButton.js");
var _EmbedProvider = _interopRequireDefault(require("./context/EmbedProvider.js"));
var _embedEvent = _interopRequireWildcard(require("./events/embed.event.js"));
var _initialize = require("./hooks/initialize.js");
var _permision = require("./utils/permision.js");
function _interopRequireWildcard(e, t) { if ("function" == typeof WeakMap) var r = new WeakMap(), n = new WeakMap(); return (_interopRequireWildcard = function (e, t) { if (!t && e && e.__esModule) return e; var o, i, f = { __proto__: null, default: e }; if (null === e || "object" != typeof e && "function" != typeof e) return f; if (o = t ? n : r) { if (o.has(e)) return o.get(e); o.set(e, f); } for (const t in e) "default" !== t && {}.hasOwnProperty.call(e, t) && ((i = (o = Object.defineProperty) && Object.getOwnPropertyDescriptor(e, t)) && (i.get || i.set) ? o(f, t, i) : f[t] = e[t]); return f; })(e, t); }
function _interopRequireDefault(e) { return e && e.__esModule ? e : { default: e }; }
// Patch touchables as soon as the library loads so all app screens use patched components.
// Handling (logging/sending) is gated by widget visibility in EmbedProvider.
(0, _clickEventTracker.install)();
//# sourceMappingURL=index.js.map