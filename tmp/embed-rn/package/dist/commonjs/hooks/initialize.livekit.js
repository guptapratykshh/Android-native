"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.default = void 0;
var _reactNative = require("@livekit/react-native");
// This module imports the `registerGlobals` function from the LiveKit React Native library.
// The `registerGlobals` function is used to register global settings and configurations
// for the LiveKit service, which is essential for managing real-time audio and video
// communication in the application. The `registerAgent` constant is created as an alias
// for `registerGlobals`, allowing for easier reference in other parts of the application.
// Finally, the `registerAgent` is exported as the default export of this module, making
// it available for use in other modules that require the registration of LiveKit globals.

// The registerAgent constant is an alias for the registerGlobals function,
// which is used to set up global configurations for the LiveKit service.
const registerAgent = _reactNative.registerGlobals;
var _default = exports.default = registerAgent;
//# sourceMappingURL=initialize.livekit.js.map