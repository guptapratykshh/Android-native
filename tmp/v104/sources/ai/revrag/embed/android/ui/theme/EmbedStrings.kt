package ai.revrag.embed.android.ui.theme

/**
 * Default user-facing copy strings for the SDK.
 * Shown when the backend's WidgetConfig does not provide overrides.
 */
internal object EmbedStrings {
    const val DefaultAgentName = "Revrag AI"
    const val DefaultAgentType = "Onboarding Agent"
    const val DefaultButtonText = "Start Call"
    const val ConnectingText = "Connecting..."

    // Microphone permission dialog
    const val MicPermissionTitle = "Microphone Permission Required"
    const val MicPermissionMessage =
        "This feature requires microphone access to enable voice interaction with the AI agent. Please grant microphone permission to continue."
    const val MicPermissionOkButton = "OK"

    // Accessibility / semantic labels
    const val SemanticAgentAvatar = "Agent avatar"
    const val SemanticMute = "Mute microphone"
    const val SemanticUnmute = "Unmute microphone"
    const val SemanticEndCall = "End call"
    const val SemanticStartCall = "Start call"
    const val SemanticClosePanel = "Close agent output"
}
