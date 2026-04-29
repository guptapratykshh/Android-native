package ai.revrag.embed.android.ui

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.dp

/**
 * Animated audio waveform — rendered on a Canvas.
 * Mirrors EmbedAudioWave.tsx from the React Native SDK exactly:
 *
 *   - 10 bars with variable max heights [6,10,16,22,25,22,16,10,6,4] dp
 *   - Per-bar phase offsets [0,60,120,180,240,180,120,60,0,30] ms
 *   - Edge bars (index ≤ 1 or index ≥ 8) rendered at 50% opacity
 *   - Inactive: bars animate to minimum height (2 dp)
 *   - Active: bars animate to their respective maxHeight
 */
@Composable
fun AudioWaveform(
    modifier: Modifier = Modifier,
    barColor: Color = Color.White,
    isActive: Boolean = true
) {
    // Gap 5: variable max heights and phase offsets matching EmbedAudioWave.tsx.
    val barMaxHeightsDp = intArrayOf(6, 10, 16, 22, 25, 22, 16, 10, 6, 4)
    val barPhaseOffsetMs = intArrayOf(0, 60, 120, 180, 240, 180, 120, 60, 0, 30)
    val barCount = barMaxHeightsDp.size

    val density = LocalDensity.current
    val barMaxHeightsPx = barMaxHeightsDp.map { with(density) { it.dp.toPx() } }
    val minHeightPx = with(density) { 2.dp.toPx() }

    val infiniteTransition = rememberInfiniteTransition(label = "waveform")

    val animations = (0 until barCount).map { index ->
        val durationMs = 600
        infiniteTransition.animateFloat(
            initialValue = minHeightPx,
            targetValue = if (isActive) barMaxHeightsPx[index] else minHeightPx,
            animationSpec = infiniteRepeatable(
                animation = tween(
                    durationMillis = durationMs,
                    delayMillis = barPhaseOffsetMs[index],
                    easing = FastOutSlowInEasing
                ),
                repeatMode = RepeatMode.Reverse
            ),
            label = "bar_$index"
        )
    }

    Canvas(modifier = modifier.fillMaxSize()) {
        val totalBarWidth = size.width
        val barWidth = totalBarWidth / (barCount * 2f - 1f)
        val spacing = barWidth

        animations.forEachIndexed { index, animatable ->
            val barHeight by animatable
            val x = index * (barWidth + spacing) + barWidth / 2f
            val yStart = (size.height - barHeight) / 2f
            val yEnd = yStart + barHeight

            // Gap 5: edge bars (index ≤ 1 or index ≥ 8) are at 50% opacity.
            val alpha = if (index <= 1 || index >= 8) 0.5f else 1.0f

            drawLine(
                color = barColor.copy(alpha = alpha),
                start = Offset(x, yStart),
                end = Offset(x, yEnd),
                strokeWidth = barWidth,
                cap = StrokeCap.Round
            )
        }
    }
}
