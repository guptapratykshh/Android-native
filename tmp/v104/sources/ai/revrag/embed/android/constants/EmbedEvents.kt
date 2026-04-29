package ai.revrag.embed.android.constants

/**
 * Analytics event name strings fired by the SDK.
 * Single source of truth — replace all inline string literals with these constants.
 */
internal object EmbedEvents {
    const val GEN_TOOL_TRIGGERED = "gen_tool_triggered"
    const val POPUP_MESSAGE_VISIBLE = "popup_message_visible"
    const val AGENT_TAP_TO_OPEN = "agent_tap_to_open"
    const val AGENT_TAP_TO_CLOSE = "agent_tap_to_close"
    const val AGENT_VISIBLE = "agent_visible"
    const val AGENT_CONVERSATION_STARTED = "agent_conversation_started"
    const val RAGE_CLICK = "rage_click"
}
