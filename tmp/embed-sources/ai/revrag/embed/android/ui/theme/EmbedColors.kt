package ai.revrag.embed.android.ui.theme

import androidx.compose.ui.graphics.Color

/**
 * Default color palette for the SDK's UI components.
 * All hardcoded color values are centralized here.
 */
internal object EmbedColors {
    val DefaultAccent = Color(0xFF6C63FF)
    val MicButtonBackground = Color(0xFF2A2A2A)
    val MicActiveBackground = Color(0xFFCC0000)
    val PanelBackground = Color(0xFF1A1A1A)
    val TooltipBackground = Color(0xCC000000)
    val TooltipDarkenFactor = 0.35f
}

/** Parses a hex colour string (#RRGGBB or #AARRGGBB) to Compose Color. Returns null on failure. */
internal fun String.parseColor(): Color? = try {
    val hex = this.trimStart('#')
    when (hex.length) {
        6 -> Color(hex.toLong(16) or 0xFF000000L)
        8 -> Color(hex.toLong(16))
        else -> null
    }
} catch (e: Exception) { null }

/**
 * Returns a darkened version of a hex color string.
 * Mirrors darkenColor() from EmbedButton.helpers.ts in the React Native SDK.
 */
internal fun darkenColor(hex: String?, factor: Float = EmbedColors.TooltipDarkenFactor): Color? {
    val color = hex?.parseColor() ?: return null
    return Color(
        red   = (color.red   * (1f - factor)).coerceIn(0f, 1f),
        green = (color.green * (1f - factor)).coerceIn(0f, 1f),
        blue  = (color.blue  * (1f - factor)).coerceIn(0f, 1f),
        alpha = color.alpha
    )
}
