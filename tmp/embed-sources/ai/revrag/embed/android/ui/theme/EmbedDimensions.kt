package ai.revrag.embed.android.ui.theme

import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Layout and animation constants for the SDK's UI components.
 * All hardcoded numeric values are centralized here.
 */
internal object EmbedDimensions {
    // FAB / button sizing
    val FabSize = 60.dp
    val FabShadowElevation = 8.dp
    val FabSnappedExtraPadding = 32.dp

    // Default screen insets
    val DefaultInsetRight = 16
    val DefaultInsetBottom = 20

    // Tooltip / popup bubble
    val TooltipMaxWidth = 200.dp
    val TooltipCornerRadius = 12.dp
    val TooltipFontSize = 13.sp
    val TooltipVerticalOffset = 68.dp

    // Expanded card
    val ExpandedCardCornerRadius = 50.dp
    val ExpandedCardMinWidth = 52.dp

    // Animation durations (ms)
    const val SnapAnimDuration = 250
    const val ExpandAnimDuration = 200
    const val CollapseAnimDuration = 150
    const val BreatheAnimDuration = 1000

    // Breathing scale
    const val BreatheScale = 1.08f

    // Inactivity / auto-close
    const val DefaultCloseDelayMs = 15_000L
    const val CallTimerIntervalMs = 1_000L

    // Audio
    const val AudioPollIntervalMs = 500L
    const val AudioLevelThreshold = 0.05f

    // Scroll "near bottom" threshold in pixels
    const val ScrollNearBottomPx = 50
}
