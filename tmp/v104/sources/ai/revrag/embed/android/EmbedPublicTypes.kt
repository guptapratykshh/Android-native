package ai.revrag.embed.android

/**
 * Public type re-exports for the Revrag Embed Android SDK.
 *
 * Clients import EVERYTHING from [ai.revrag.embed.android] — never from the
 * internal [ai.revrag.embed.core] package.  These type aliases make the core
 * types available under the android package namespace so the import path is
 * always:
 *
 *   import ai.revrag.embed.android.EventKeys
 *   import ai.revrag.embed.android.AgentEvent
 *   import ai.revrag.embed.android.AgentEventCallback
 *   ... etc.
 *
 * Mirrors the pattern used in embed-react-native (index.tsx) and embed-react
 * (index.ts) where all public symbols are re-exported from the package entry
 * point — consumers never import from internal sub-packages.
 */

// ─── Event key enum ───────────────────────────────────────────────────────────

/**
 * Keys for sending structured events to the Revrag backend.
 *
 * Usage:
 * ```kotlin
 * EmbedSDK.event(EventKeys.USER_DATA, mapOf("app_user_id" to "u123"))
 * EmbedSDK.event(EventKeys.ANALYTICS_DATA, mapOf("event_name" to "purchase"))
 * ```
 */
typealias EventKeys = ai.revrag.embed.core.events.EventKeys

// ─── Agent lifecycle enum ─────────────────────────────────────────────────────

/**
 * Agent voice-session lifecycle events.
 *
 * Usage:
 * ```kotlin
 * EmbedSDK.onAgent(AgentEvent.AGENT_CONNECTED) { /* session started */ }
 * EmbedSDK.onAgent(AgentEvent.AGENT_DISCONNECTED) { /* session ended */ }
 * ```
 */
typealias AgentEvent = ai.revrag.embed.core.events.AgentEvent

// ─── Callback types ───────────────────────────────────────────────────────────

/**
 * Callback fired when an agent lifecycle event (connected / disconnected /
 * popup visible) occurs.  Receives an optional data map from the backend.
 *
 * Usage:
 * ```kotlin
 * val cb: AgentEventCallback = { data -> println("Agent event: $data") }
 * EmbedSDK.onAgent(AgentEvent.AGENT_CONNECTED, cb)
 * EmbedSDK.offAgent(AgentEvent.AGENT_CONNECTED, cb)
 * ```
 */
typealias AgentEventCallback = ai.revrag.embed.core.events.AgentEventCallback

/**
 * Callback fired when a data event listener fires.  Receives the event
 * payload as a key-value map.
 *
 * Usage:
 * ```kotlin
 * val cb: EventCallback = { data -> println("Event data: $data") }
 * EmbedSDK.on(EventKeys.USER_DATA, cb)
 * EmbedSDK.off(EventKeys.USER_DATA, cb)
 * ```
 */
typealias EventCallback = ai.revrag.embed.core.events.EventCallback

// ─── Result types ─────────────────────────────────────────────────────────────

/**
 * Result delivered to the [EmbedSDK.event] callback after an event is processed.
 *
 * @property key     The [EventKeys] that was fired.
 * @property success `true` if the backend accepted the event.
 * @property error   Human-readable reason when [success] is `false`.
 */
typealias EventResult = ai.revrag.embed.core.events.EventResult

/**
 * Result delivered to the [EmbedSDK.initialize] callback.
 *
 * @property success `true` if initialization completed successfully.
 * @property error   Human-readable reason when [success] is `false`.
 */
typealias InitResult = ai.revrag.embed.core.init.InitResult
