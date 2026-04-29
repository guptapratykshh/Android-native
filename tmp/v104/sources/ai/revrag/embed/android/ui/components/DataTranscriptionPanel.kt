package ai.revrag.embed.android.ui.components

import ai.revrag.embed.android.ui.TypewriterText
import ai.revrag.embed.android.ui.theme.EmbedStrings
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Panel that shows typewriter-animated data output from the LiveKit data channel.
 * Designed to be embedded inside ExpandedCard's AnimatedVisibility block.
 * Uses the same gradient background as the controls row for visual consistency.
 */
@Composable
internal fun DataTranscriptionPanel(
    lines: List<String>,
    gradient: androidx.compose.ui.graphics.Brush,
    @Suppress("UNUSED_PARAMETER") accentColor: Color,
    @Suppress("UNUSED_PARAMETER") textColor: Color,
    viewCloseDelayMs: Long,
    onClose: () -> Unit
) {
    val scope = rememberCoroutineScope()
    val scrollState = rememberScrollState()

    // Auto-scroll to bottom whenever lines update.
    LaunchedEffect(lines) {
        if (scrollState.maxValue - scrollState.value <= 50) {
            scrollState.animateScrollTo(scrollState.maxValue)
        }
    }

    val panelText  = Color(0xFF1A1A1A)
    val labelColor = Color.White.copy(alpha = 0.5f)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(brush = gradient)
            .padding(horizontal = 10.dp, vertical = 8.dp)
    ) {
        // ── Header: "Agent output" label + close button ────────────────────
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 4.dp),
            horizontalArrangement = Arrangement.End,
            verticalAlignment = Alignment.CenterVertically
        ) {
            
            IconButton(
                onClick = onClose,
                modifier = Modifier
                    .size(28.dp)
                    .semantics { contentDescription = EmbedStrings.SemanticClosePanel }
            ) {
                Text("\u2715", color = labelColor, fontSize = 11.sp)
            }
        }

        // ── Scrollable typewriter content — min 5 lines, max 140 dp ────────
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 240.dp, max = 280.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(Color.White)
        ) {
            Column(
                modifier = Modifier
                    .verticalScroll(scrollState)
                    .padding(12.dp)
            ) {
                TypewriterText(
                    lines = lines,
                    typingSpeed = 50L,
                    textColor = panelText,
                    fontSize = 14.sp,
                    showCursor = false,
                    onAllDone = {
                        scope.launch {
                            delay(viewCloseDelayMs)
                            onClose()
                        }
                    }
                )
            }
        }
    }
}
