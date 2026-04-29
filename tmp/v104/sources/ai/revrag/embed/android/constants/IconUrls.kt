package ai.revrag.embed.android.constants

/**
 * CDN URLs for all control icons and animations used by the SDK.
 * Single source of truth — mirrors ICON_URLS from the React Native SDK.
 * Used by EmbedButton composables and EmbedSDK.prefetchIcons.
 */
internal object IconUrls {
    const val MIC_ON = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/Mute+button.png"
    const val MIC_OFF = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/unmute.png"
    const val END_CALL = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/end+button.png"
    const val CLOSE = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/close.png"
    const val START_CALL = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/start_call.png"
    const val AMPLIFY_ANIMATION = "https://revrag-dev.s3.ap-south-1.amazonaws.com/Avatars/amplify.json"

    /** All static PNG icon URLs — used for prefetching into Coil's cache. */
    val ALL_ICONS = listOf(MIC_ON, MIC_OFF, END_CALL, CLOSE, START_CALL)
}
