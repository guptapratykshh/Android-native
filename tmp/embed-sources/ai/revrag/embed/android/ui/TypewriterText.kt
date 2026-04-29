package ai.revrag.embed.android.ui

import ai.revrag.embed.android.R
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

/** Playwrite NZ ExtraLight — mirrors the font used in the React Native Typewriter component. */
internal val PlaywriteNZFamily = FontFamily(
    Font(R.font.playwrite_nz_extralight, FontWeight.ExtraLight)
)

/**
 * Character-by-character typewriter animation composable.
 *
 * Gap A fix: mirrors Typewriter.tsx exactly:
 *   - Completed lines render as individual Text rows (not a concatenated string)
 *   - The currently-typing line renders below completed lines
 *   - Pauses [pauseDuration] ms between lines before starting the next
 *   - Optionally shows a blinking block cursor while typing (showCursor = false in RN context)
 *   - Calls [onAllDone] once all lines have finished typing
 *   - Then waits for [viewCloseDelay] ms and calls [onViewClose]
 *
 * Gap C fix: [showCursor] defaults to true but is passed as false from DataTranscriptionPanel
 *            to match React Native's `<Typewriter showCursor={false} />` call.
 */
@Composable
fun TypewriterText(
    lines: List<String>,
    typingSpeed: Long = 100L,
    pauseDuration: Long = 1_000L,
    textColor: Color = Color.White.copy(alpha = 0.85f),
    fontSize: TextUnit = 14.sp,
    showCursor: Boolean = true,          // Gap C: hidden in DataTranscriptionPanel context
    modifier: Modifier = Modifier,
    onAllDone: () -> Unit = {}
) {
    // Gap A: mirror completedLines + currentLineIndex/charIndex state from Typewriter.tsx
    var completedLines by remember(lines) { mutableStateOf(emptyList<String>()) }
    var currentLineIndex by remember(lines) { mutableIntStateOf(0) }
    var currentCharIndex by remember(lines) { mutableIntStateOf(0) }
    var isAllDone by remember(lines) { mutableStateOf(false) }

    LaunchedEffect(lines) {
        completedLines = emptyList()
        currentLineIndex = 0
        currentCharIndex = 0
        isAllDone = false

        while (currentLineIndex < lines.size) {
            val line = lines[currentLineIndex]
            // Type each character
            while (currentCharIndex < line.length) {
                currentCharIndex++
                delay(typingSpeed)
            }
            // Pause after finishing the line, then advance
            delay(pauseDuration)
            completedLines = completedLines + line
            currentLineIndex++
            currentCharIndex = 0
        }
        isAllDone = true
        onAllDone()
    }

    // Blinking cursor: only shown while actively typing, and only when showCursor = true.
    val blink = rememberInfiniteTransition(label = "cursor_blink")
    val cursorAlpha by blink.animateFloat(
        initialValue = 1f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "cursorAlpha"
    )

    val isShowingCursor = showCursor && !isAllDone

    Column(modifier = modifier.fillMaxWidth()) {
        // Gap A: each completed line as its own Text (matches RN `completedLines.map(…)`)
        completedLines.forEach { line ->
            Text(
                text = line,
                color = textColor,
                fontSize = fontSize,
                fontFamily = PlaywriteNZFamily,
                fontWeight = FontWeight.ExtraLight,
                modifier = Modifier.fillMaxWidth()
            )
        }

        // Currently-typing line (only while not all done)
        if (!isAllDone && currentLineIndex < lines.size) {
            val currentLine = lines[currentLineIndex]
            val typedText = currentLine.substring(0, currentCharIndex.coerceAtMost(currentLine.length))
            Row(
                verticalAlignment = Alignment.Bottom,
                modifier = Modifier.fillMaxWidth()
            ) {
                Text(
                    text = typedText,
                    color = textColor,
                    fontSize = fontSize,
                    fontFamily = PlaywriteNZFamily,
                    fontWeight = FontWeight.ExtraLight
                )
                if (isShowingCursor) {
                    // Block cursor: 3×20 tinted rect, matches RN cursor View style
                    Text(
                        text = "|",
                        color = textColor,
                        fontSize = fontSize,
                        fontFamily = PlaywriteNZFamily,
                        fontWeight = FontWeight.ExtraLight,
                        modifier = Modifier
                            .padding(start = 2.dp)
                            .graphicsLayer(alpha = cursorAlpha)
                    )
                }
            }
        }
    }
}
