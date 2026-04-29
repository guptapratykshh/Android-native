package ai.revrag.embed.android.ui.components

import ai.revrag.embed.android.constants.IconUrls
import ai.revrag.embed.android.livekit.LiveKitService
import ai.revrag.embed.android.livekit.LiveKitState
import ai.revrag.embed.android.ui.AudioWaveform
import ai.revrag.embed.android.ui.theme.EmbedColors
import ai.revrag.embed.android.ui.theme.EmbedStrings
import ai.revrag.embed.android.utils.formatDuration
import ai.revrag.embed.core.api.models.WidgetConfig
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Horizontal pill matching the expanded state in the React Native SDK.
 *
 * Layout when no transcription data:
 *   [AvatarContent | agentName + statusText | AudioWaveform? | action buttons]
 *
 * Layout when DataTranscription data arrives (vertical expand animation):
 *   ┌──────────────────────────────────┐
 *   │  Agent output               ×   │  ← white bg
 *   │  <typewriter text>               │
 *   ├──────────────────────────────────┤  ← divider
 *   │  [Avatar] Name   Waveform  Btns  │  ← gradient bg
 *   └──────────────────────────────────┘
 */
@Composable
internal fun ExpandedCard(
    agentName: String,
    agentType: String,
    buttonText: String,
    gradient: Brush,
    accentColor: Color,
    cardBorderColor: Color?,
    buttonColor: Color?,
    buttonTextColor: Color,
    cardTextColor: Color,
    viewCloseDelayMs: Long,
    liveKitState: LiveKitState,
    isStarting: Boolean,
    dataTranscription: LiveKitService.DataTranscriptionPayload?,
    callSeconds: Int,
    isSpeaking: Boolean,
    config: WidgetConfig?,
    widthFraction: Float,
    insetBottom: Int,
    onStartCall: () -> Unit,
    onToggleMic: () -> Unit,
    onEndCall: () -> Unit,
    onClose: () -> Unit,
    onClearData: () -> Unit
) {
    val statusText = when {
        liveKitState.isConnected                -> formatDuration(callSeconds)
        isStarting || liveKitState.isConnecting -> EmbedStrings.ConnectingText
        else                                    -> agentType
    }

    val transcription = dataTranscription
    val dividerColor = Color(0xFF000000).copy(alpha = 0.08f)

    // Use borderRadius from the backend config when transcription is NOT visible.
    // Animate down to 20.dp when the DataTranscription panel appears so the taller
    // card still looks natural (matching the React Native SDK behaviour).
    val configRadius = (config?.colorPalette?.borderRadius ?: 20).dp
    val targetRadius = if (transcription != null) 20.dp else configRadius
    val animatedRadius by animateDpAsState(
        targetValue = targetRadius,
        animationSpec = tween(durationMillis = 250),
        label = "cardCornerRadius"
    )
    val cardShape = RoundedCornerShape(animatedRadius)

    Column(
        modifier = Modifier
            .fillMaxWidth(widthFraction)
            .wrapContentHeight()
            .padding(bottom = insetBottom.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        // ── Unified card (transcription section + controls row) ───────────────
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(cardShape)
                .then(
                    if (cardBorderColor != null)
                        Modifier.border(1.dp, cardBorderColor, cardShape)
                    else
                        Modifier
                )
        ) {
            // ── Transcription section (animated vertical expand) ──────────────
            AnimatedVisibility(
                visible = transcription != null,
                enter = expandVertically(
                    animationSpec = tween(300),
                    expandFrom = Alignment.Top
                ) + fadeIn(animationSpec = tween(300)),
                exit = shrinkVertically(
                    animationSpec = tween(250),
                    shrinkTowards = Alignment.Top
                ) + fadeOut(animationSpec = tween(250))
            ) {
                DataTranscriptionPanel(
                    lines = transcription?.list ?: emptyList(),
                    gradient = gradient,
                    accentColor = accentColor,
                    textColor = cardTextColor,
                    viewCloseDelayMs = transcription?.delay ?: viewCloseDelayMs,
                    onClose = onClearData
                )
            }

            // ── Divider (visible only when transcription is showing) ──────────
            // if (transcription != null) {
            //     HorizontalDivider(
            //         color = dividerColor,
            //         thickness = 1.dp
            //     )
            // }

            // ── Controls row (always visible, gradient background) ────────────
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(brush = gradient)
                    .padding(horizontal = 10.dp, vertical = 8.dp)
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(
                        modifier = Modifier
                            .size(52.dp)
                            .clip(CircleShape)
                            .clickable(
                                indication = null,
                                interactionSource = remember { MutableInteractionSource() },
                                onClick = onClose
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        AvatarContent(config = config)
                    }

                    Spacer(Modifier.width(10.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = agentName,
                            color = Color.White,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = statusText,
                            color = Color.White.copy(alpha = 0.65f),
                            fontSize = 11.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                    }

                    if (liveKitState.isConnected) {
                        Spacer(Modifier.width(8.dp))
                        Box(modifier = Modifier.width(52.dp).height(28.dp)) {
                            AudioWaveform(barColor = Color.White, isActive = isSpeaking)
                        }
                    }

                    Spacer(Modifier.width(8.dp))

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        if (liveKitState.isConnected) {
                            SmallCircleButton(
                                iconUrl = if (liveKitState.isMicEnabled) IconUrls.MIC_ON else IconUrls.MIC_OFF,
                                backgroundColor = if (liveKitState.isMicEnabled)
                                    EmbedColors.MicButtonBackground
                                else
                                    EmbedColors.MicActiveBackground,
                                contentDesc = if (liveKitState.isMicEnabled)
                                    EmbedStrings.SemanticMute
                                else
                                    EmbedStrings.SemanticUnmute,
                                onClick = onToggleMic
                            )
                            SmallCircleButton(
                                iconUrl = IconUrls.END_CALL,
                                backgroundColor = EmbedColors.MicActiveBackground,
                                contentDesc = EmbedStrings.SemanticEndCall,
                                onClick = onEndCall
                            )
                        } else {
                            Box(
                                modifier = Modifier
                                    .clip(RoundedCornerShape(20.dp))
                                    .background(buttonColor ?: Color.White.copy(alpha = 0.2f))
                                    .clickable(
                                        indication = null,
                                        interactionSource = remember { MutableInteractionSource() },
                                        onClick = if (!liveKitState.isConnecting) onStartCall else ({})
                                    )
                                    .padding(horizontal = 14.dp, vertical = 10.dp)
                                    .semantics {
                                        contentDescription = EmbedStrings.SemanticStartCall
                                    },
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (liveKitState.isConnecting)
                                        "${EmbedStrings.ConnectingText}\u2026"
                                    else
                                        buttonText,
                                    color = buttonTextColor,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
