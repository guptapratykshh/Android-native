package ai.revrag.embed.android.ui

import ai.revrag.embed.android.EmbedSDK
import ai.revrag.embed.android.livekit.LiveKitService
import ai.revrag.embed.android.ui.components.AvatarContent
import ai.revrag.embed.android.ui.components.ExpandedCard
import ai.revrag.embed.android.ui.theme.EmbedColors
import ai.revrag.embed.android.ui.theme.EmbedDimensions
import ai.revrag.embed.android.ui.theme.EmbedStrings
import ai.revrag.embed.android.ui.theme.darkenColor
import ai.revrag.embed.android.ui.theme.parseColor
import ai.revrag.embed.android.utils.PermissionHelper
import ai.revrag.embed.core.api.EmbedApiClient
import ai.revrag.embed.core.api.models.WidgetConfig
import ai.revrag.embed.core.events.EmbedEvent
import ai.revrag.embed.core.events.EventKeys
import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

/** Inset from screen edges for positioning the floating button. */
data class EmbedButtonInset(
    val right:  Int = EmbedDimensions.DefaultInsetRight,
    val bottom: Int = EmbedDimensions.DefaultInsetBottom,
    val left:   Int = EmbedDimensions.DefaultInsetRight,
    val top:    Int = EmbedDimensions.DefaultInsetBottom
)

/**
 * Floating action button for the Revrag AI voice agent.
 * Fully driven by [WidgetConfig] returned from the backend.
 *
 * Features (all matching the React Native SDK):
 *   - Config-driven agent name, button text, gradient colours
 *   - Call duration timer (MM:SS)
 *   - Breathing animation when idle
 *   - Inactivity auto-open (show_popup / auto_trigger)
 *   - Tooltip popup bubble
 *   - Real audio waveform from room audio level
 *   - LiveKit data-channel Typewriter panel
 *   - Snap-to-edge on drag release
 *   - Horizontal pill expanded card matching React Native layout
 *   - Accessibility content descriptions on all controls
 */
@Composable
fun EmbedButton(
    modifier: Modifier = Modifier,
    apiClient: EmbedApiClient? = null,
    appUserId: String = "",
    accentColor: Color = EmbedColors.DefaultAccent,
    isVisible: Boolean = true,
    containerInset: EmbedButtonInset = EmbedButtonInset()
) {
    val context = LocalContext.current
    val liveKitService = remember { LiveKitService.getInstance(context) }
    val liveKitState by liveKitService.state.collectAsState()
    val dataTranscription by liveKitService.dataTranscription.collectAsState()
    val isSpeaking by liveKitService.isSpeaking.collectAsState()
    val scope = rememberCoroutineScope()
    val density = LocalDensity.current

    val config by EmbedSDK.widgetConfig.collectAsState()

    val agentName        = config?.agentTextContent?.agentName ?: EmbedStrings.DefaultAgentName
    val agentType        = config?.agentTextContent?.agentType ?: EmbedStrings.DefaultAgentType
    val buttonText       = config?.agentTextContent?.buttonText ?: EmbedStrings.DefaultButtonText
    val tooltipMessage   = config?.collapsedView?.tooltipMessage ?: ""
    val inactivityBehavior = config?.collapsedView?.inactivityBehavior
    val nudgeDelayMs     = (config?.collapsedView?.nudgeDelay ?: 0) * 1_000L

    val grad1 = config?.colorPalette?.grad1?.parseColor() ?: accentColor
    val grad2 = config?.colorPalette?.grad2?.parseColor()
        ?: darkenColor(config?.colorPalette?.grad1)
        ?: accentColor.copy(alpha = 0.8f)
    val gradient = when (config?.colorPalette?.fillType) {
        "horizontal" -> Brush.horizontalGradient(colors = listOf(grad1, grad2))
        "vertical"   -> Brush.verticalGradient(colors = listOf(grad1, grad2))
        else         -> Brush.linearGradient(colors = listOf(grad1, grad2))
    }
    val cardBorderColor  = config?.colorPalette?.borderColor?.parseColor()
    val buttonColor      = config?.colorPalette?.buttonColor?.parseColor()
    val buttonTextColor  = config?.colorPalette?.buttonTextColor?.parseColor() ?: Color.White.copy(alpha = 0.9f)
    val cardTextColor    = config?.colorPalette?.textColor?.parseColor() ?: Color.White
    val tooltipBgBase    = config?.colorPalette?.tooltipBackgroundColor?.parseColor() ?: EmbedColors.TooltipBackground
    val tooltipTextColor = config?.colorPalette?.tooltipTextColor?.parseColor() ?: Color.White
    val tooltipGradient  = Brush.linearGradient(
        colors = listOf(tooltipBgBase, darkenColor(config?.colorPalette?.tooltipBackgroundColor, 0.25f) ?: tooltipBgBase)
    )
    val viewCloseDelayMs = (config?.collapsedView?.viewCloseDelay ?: EmbedDimensions.DefaultCloseDelayMs.toInt()).toLong()

    val effectiveInset = remember(config) {
        val pos = config?.position
        if (pos != null) {
            EmbedButtonInset(
                right  = pos.rightPadding  ?: containerInset.right,
                bottom = pos.bottomPadding ?: containerInset.bottom,
                left   = pos.leftPadding   ?: containerInset.left,
                top    = pos.topPadding    ?: containerInset.top
            )
        } else containerInset
    }

    // Derive FAB anchor + drag direction from widgetPosition.
    // "bottom-right" (default) keeps all existing behaviour unchanged.
    val widgetPos        = config?.position?.widgetPosition ?: "bottom-right"
    val isLeftAnchored   = widgetPos == "bottom-left"   || widgetPos == "top-left"
    val isTopAnchored    = widgetPos == "top-right"     || widgetPos == "top-left" ||
                           widgetPos == "top-center"
    val isCenterAnchored = widgetPos == "bottom-center" || widgetPos == "top-center"

    val fabAlignment = when (widgetPos) {
        "bottom-left"   -> Alignment.BottomStart
        "bottom-center" -> Alignment.BottomCenter
        "top-right"     -> Alignment.TopEnd
        "top-left"      -> Alignment.TopStart
        "top-center"    -> Alignment.TopCenter
        else            -> Alignment.BottomEnd  // bottom-right
    }

    // Edge padding: center positions only need top/bottom padding (no left/right — drag handles sides).
    val fabEdgePadding: Modifier = when (widgetPos) {
        "bottom-left"   -> Modifier.padding(start = effectiveInset.left.dp,  bottom = effectiveInset.bottom.dp)
        "bottom-center" -> Modifier.padding(bottom = effectiveInset.bottom.dp)
        "top-right"     -> Modifier.padding(end   = effectiveInset.right.dp, top    = effectiveInset.top.dp)
        "top-left"      -> Modifier.padding(start = effectiveInset.left.dp,  top    = effectiveInset.top.dp)
        "top-center"    -> Modifier.padding(top   = effectiveInset.top.dp)
        else            -> Modifier.padding(end   = effectiveInset.right.dp, bottom = effectiveInset.bottom.dp)
    }

    var isExpanded by remember { mutableStateOf(false) }
    var isAutoOpen by remember { mutableStateOf(false) }
    var popupText by remember { mutableStateOf(tooltipMessage) }
    var callSeconds by remember { mutableIntStateOf(0) }
    var offsetX by remember { mutableFloatStateOf(0f) }
    var offsetY by remember { mutableFloatStateOf(0f) }
    var buttonIsOnLeft by remember { mutableStateOf(false) }
    var isStarting by remember { mutableStateOf(false) }

    var showMicDeniedDialog by remember { mutableStateOf(false) }
    val pendingCall = remember { mutableStateOf<(() -> Unit)?>(null) }

    // Bluetooth permission launcher (API 31+). Proceeds with the call regardless of result —
    // a denied BLUETOOTH_CONNECT still allows calls over speaker/earpiece.
    val btPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { _ ->
        pendingCall.value?.invoke()
        pendingCall.value = null
    }

    val micPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            EmbedEvent.getInstance().event(
                EventKeys.ANALYTICS_DATA,
                mapOf("event_name" to "microphone_permission_allow", "status" to "newly_granted")
            )
            // After mic is granted, ensure Bluetooth is also available on API 31+.
            if (!PermissionHelper.hasBluetoothPermission(context)) {
                btPermissionLauncher.launch(android.Manifest.permission.BLUETOOTH_CONNECT)
            } else {
                pendingCall.value?.invoke()
                pendingCall.value = null
            }
        } else {
            showMicDeniedDialog = true
            pendingCall.value = null
        }
    }

    if (showMicDeniedDialog) {
        AlertDialog(
            onDismissRequest = { showMicDeniedDialog = false },
            title = { Text(EmbedStrings.MicPermissionTitle) },
            text = { Text(EmbedStrings.MicPermissionMessage) },
            confirmButton = {
                TextButton(onClick = { showMicDeniedDialog = false }) {
                    Text(EmbedStrings.MicPermissionOkButton)
                }
            }
        )
    }

    LaunchedEffect(appUserId) {
        if (popupText.isBlank() && appUserId.isNotBlank() && apiClient != null) {
            val result = apiClient.getPopupDescription(appUserId)
            if (result.success) popupText = result.data ?: ""
        }
    }

    LaunchedEffect(liveKitState.isConnected) {
        if (liveKitState.isConnected) {
            callSeconds = 0
            while (true) { delay(EmbedDimensions.CallTimerIntervalMs); callSeconds++ }
        } else {
            callSeconds = 0
        }
    }

    LaunchedEffect(inactivityBehavior, nudgeDelayMs) {
        if (inactivityBehavior == null || nudgeDelayMs <= 0L) return@LaunchedEffect
        delay(nudgeDelayMs)
        if (!isExpanded && !liveKitState.isConnected) {
            when (inactivityBehavior) {
                "show_popup" -> if (tooltipMessage.isNotBlank()) isAutoOpen = true
                "auto_trigger" -> {
                    if (!liveKitState.isConnecting && appUserId.isNotBlank() && apiClient != null) {
                        val tokenResult = apiClient.getTokenDetails(appUserId)
                        if (tokenResult.success) {
                            tokenResult.data?.let { liveKitService.connect(it.serverUrl, it.token) }
                        }
                    }
                }
            }
        }
    }

    LaunchedEffect(isAutoOpen, isExpanded) {
        if (isAutoOpen && !isExpanded) {
            EmbedEvent.getInstance().event(
                EventKeys.ANALYTICS_DATA,
                mapOf("event_name" to "popup_message_visible", "trigger" to "auto_inactivity")
            )
        }
    }

    // Seed buttonIsOnLeft from the configured widgetPosition so the tooltip appears on the correct
    // side from the very first frame, without requiring the user to drag the FAB first.
    LaunchedEffect(widgetPos) {
        if (offsetX == 0f) {
            buttonIsOnLeft = isLeftAnchored
        }
    }

    var prevHadData by remember { mutableStateOf(false) }
    LaunchedEffect(dataTranscription) {
        val hasData = dataTranscription != null
        if (hasData && !prevHadData) {
            EmbedEvent.getInstance().event(
                EventKeys.ANALYTICS_DATA,
                mapOf("event_name" to "gen_tool_triggered", "source" to "livekit_data")
            )
        }
        prevHadData = hasData
    }

    val breathe = rememberInfiniteTransition(label = "breathe")
    val breatheScale by breathe.animateFloat(
        initialValue = 1f,
        targetValue = EmbedDimensions.BreatheScale,
        animationSpec = infiniteRepeatable(
            animation = tween(EmbedDimensions.BreatheAnimDuration, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "breatheScale"
    )
    val isIdle = !liveKitState.isConnected && !liveKitState.isConnecting && !isExpanded
    val buttonScale = if (isIdle || isAutoOpen) breatheScale else 1f

    if (!isVisible) return

    BoxWithConstraints(modifier = modifier.fillMaxSize()) {
        val maxWidthPx   = with(density) { maxWidth.toPx() }
        val maxHeightPx  = with(density) { maxHeight.toPx() }
        val buttonSizePx = with(density) { (EmbedDimensions.FabSize + EmbedDimensions.FabSnappedExtraPadding).toPx() }
        val snapAnimX    = remember { Animatable(0f) }

        // Offset bounds and midpoints vary by anchor corner.
        // Right-anchored:  offsetX ∈ [-(maxW - size), 0]          (negative = leftward)
        // Left-anchored:   offsetX ∈ [0, maxW - size]             (positive = rightward)
        // Center-anchored: offsetX ∈ [-(maxW-size)/2, (maxW-size)/2] (straddles 0 → snap left or right)
        // Bottom-anchored: offsetY ∈ [-(maxH - size), 0]          (negative = upward)
        // Top-anchored:    offsetY ∈ [0, maxH - size]             (positive = downward)
        val halfX = (maxWidthPx - buttonSizePx) / 2f
        val xMin = when {
            isCenterAnchored -> -halfX
            isLeftAnchored   -> 0f
            else             -> -(maxWidthPx - buttonSizePx)
        }
        val xMax = when {
            isCenterAnchored -> halfX
            isLeftAnchored   -> (maxWidthPx - buttonSizePx)
            else             -> 0f
        }
        val yMin = if (isTopAnchored) 0f else -(maxHeightPx - buttonSizePx)
        val yMax = if (isTopAnchored) (maxHeightPx - buttonSizePx) else 0f
        val xMid = (xMin + xMax) / 2f  // 0 for center-anchored → snap to whichever side user dragged

        // Tooltip bubble — direction is dynamic: above FAB when it is in the bottom half of the
        // screen, below FAB when it is in the top half. Updates live as the user drags.
        if (isAutoOpen && !isExpanded && popupText.isNotBlank()) {
            val bottomInsetPx    = with(density) { effectiveInset.bottom.dp.toPx() }
            val topInsetPx       = with(density) { effectiveInset.top.dp.toPx() }
            // Use only the visual FAB size (60dp) — buttonSizePx includes FabSnappedExtraPadding
            // (32dp drag hitbox buffer) which would otherwise inflate the tooltip gap to ~40dp.
            val fabVisualSizePx  = with(density) { EmbedDimensions.FabSize.toPx() }
            val gapPx            = with(density) { 10.dp.toPx() }
            // Absolute FAB top Y from the top of the screen at the current drag position.
            val fabTopYPx = if (isTopAnchored)
                topInsetPx + offsetY.coerceIn(yMin, yMax)
            else
                maxHeightPx - bottomInsetPx - fabVisualSizePx + offsetY.coerceIn(yMin, yMax)
            val fabIsInTopHalf = fabTopYPx + fabVisualSizePx / 2 < maxHeightPx / 2

            val tooltipAlignment = when {
                fabIsInTopHalf && buttonIsOnLeft  -> Alignment.TopStart
                fabIsInTopHalf && !buttonIsOnLeft -> Alignment.TopEnd
                buttonIsOnLeft                    -> Alignment.BottomStart
                else                              -> Alignment.BottomEnd
            }
            // Y offset is computed from the alignment anchor so the tooltip sits just beside the FAB.
            val tooltipOffsetY = if (fabIsInTopHalf) {
                (fabTopYPx + fabVisualSizePx + gapPx).coerceIn(0f, maxHeightPx).roundToInt()
            } else {
                (-(maxHeightPx - fabTopYPx + gapPx)).coerceIn(-maxHeightPx, 0f).roundToInt()
            }
            Box(
                modifier = Modifier
                    .align(tooltipAlignment)
                    .offset { IntOffset(x = 0, y = tooltipOffsetY) }
                    .then(
                        if (buttonIsOnLeft) Modifier.padding(start = effectiveInset.left.dp)
                        else               Modifier.padding(end   = effectiveInset.right.dp)
                    )
                    .widthIn(max = EmbedDimensions.TooltipMaxWidth)
                    .clip(RoundedCornerShape(EmbedDimensions.TooltipCornerRadius))
                    .background(brush = tooltipGradient)
                    .padding(horizontal = 12.dp, vertical = 8.dp)
            ) {
                Text(
                    text = popupText,
                    color = tooltipTextColor,
                    fontSize = EmbedDimensions.TooltipFontSize
                )
            }
        }

        // Collapsed FAB — draggable, anchored to the corner from widgetPosition.
        Box(
            modifier = Modifier
                .align(fabAlignment)
                .offset {
                    IntOffset(
                        offsetX.coerceIn(xMin, xMax).roundToInt(),
                        offsetY.coerceIn(yMin, yMax).roundToInt()
                    )
                }
                .pointerInput(isExpanded) {
                    if (!isExpanded) {
                        detectDragGestures(
                            onDrag = { change, drag ->
                                change.consume()
                                offsetX = (offsetX + drag.x).coerceIn(xMin, xMax)
                                offsetY = (offsetY + drag.y).coerceIn(yMin, yMax)
                            },
                            onDragEnd = {
                                val targetX = if (offsetX < xMid) xMin else xMax
                                buttonIsOnLeft = targetX < xMid
                                scope.launch {
                                    snapAnimX.snapTo(offsetX)
                                    snapAnimX.animateTo(targetX, animationSpec = tween(EmbedDimensions.SnapAnimDuration))
                                    offsetX = targetX
                                }
                            }
                        )
                    }
                }
                .then(fabEdgePadding)
        ) {
            AnimatedVisibility(
                visible = !isExpanded,
                enter = scaleIn() + fadeIn(),
                exit = scaleOut() + fadeOut()
            ) {
                Surface(
                    onClick = {
                        EmbedEvent.getInstance().event(
                            EventKeys.ANALYTICS_DATA,
                            mapOf("event_name" to "agent_tap_to_open")
                        )
                        isExpanded = true
                        isAutoOpen = false
                    },
                    modifier = Modifier
                        .size(EmbedDimensions.FabSize)
                        .scale(buttonScale)
                        .semantics { contentDescription = "Open $agentName assistant" },
                    shape = CircleShape,
                    shadowElevation = EmbedDimensions.FabShadowElevation
                ) {
                    Box(
                        contentAlignment = Alignment.Center,
                        modifier = Modifier
                            .fillMaxSize()
                            .background(brush = gradient)
                    ) {
                        Box(modifier = Modifier.fillMaxSize().scale(1.1f)) {
                            AvatarContent(config = config)
                        }
                    }
                }
            }
        }

        // Expanded pill width: 90% on phones (<600dp), 60% on tablets (<840dp), 40% on large screens.
        val expandedWidthFraction = when {
            maxWidth < 600.dp -> 0.9f
            maxWidth < 840.dp -> 0.6f
            else              -> 0.4f
        }

        // Expanded pill — centred horizontally, draggable vertically
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .offset {
                    IntOffset(0, offsetY.coerceIn(-(maxHeightPx - buttonSizePx), 0f).roundToInt())
                }
                .pointerInput(isExpanded) {
                    if (isExpanded) {
                        detectDragGestures(
                            onDrag = { change, drag ->
                                change.consume()
                                offsetY = (offsetY + drag.y).coerceIn(-(maxHeightPx - buttonSizePx), 0f)
                            }
                        )
                    }
                }
        ) {
            AnimatedVisibility(
                visible = isExpanded,
                enter = scaleIn(animationSpec = tween(EmbedDimensions.ExpandAnimDuration)) + fadeIn(),
                exit = scaleOut(animationSpec = tween(EmbedDimensions.CollapseAnimDuration)) + fadeOut()
            ) {
                ExpandedCard(
                    agentName = agentName,
                    agentType = agentType,
                    buttonText = buttonText,
                    gradient = gradient,
                    accentColor = grad1,
                    cardBorderColor = cardBorderColor,
                    buttonColor = buttonColor,
                    buttonTextColor = buttonTextColor,
                    cardTextColor = cardTextColor,
                    viewCloseDelayMs = viewCloseDelayMs,
                    liveKitState = liveKitState,
                    isStarting = isStarting,
                    dataTranscription = dataTranscription,
                    callSeconds = callSeconds,
                    isSpeaking = isSpeaking,
                    config = config,
                    widthFraction = expandedWidthFraction,
                    insetBottom = effectiveInset.bottom,
                    onStartCall = {
                        val doCall: () -> Unit = {
                            if (appUserId.isNotBlank() && apiClient != null) {
                                scope.launch {
                                    isStarting = true
                                    try {
                                        val tokenResult = apiClient.getTokenDetails(appUserId)
                                        val d = if (tokenResult.success) tokenResult.data else null
                                        if (d != null) {
                                            liveKitService.connect(d.serverUrl, d.token)
                                            // Provide a fresh-token callback so reconnects don't
                                            // silently fail with an expired token.
                                            liveKitService.tokenProvider = {
                                                val r = apiClient.getTokenDetails(appUserId)
                                                if (r.success) r.data?.let { Pair(it.serverUrl, it.token) } else null
                                            }
                                        }
                                    } finally {
                                        isStarting = false
                                    }
                                }
                            }
                        }
                        if (!PermissionHelper.hasMicPermission(context)) {
                            pendingCall.value = doCall
                            micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                        } else {
                            // Mic already granted — fire analytics on every call start, matching iOS behaviour.
                            EmbedEvent.getInstance().event(
                                EventKeys.ANALYTICS_DATA,
                                mapOf("event_name" to "microphone_permission_allow", "status" to "already_granted")
                            )
                            if (!PermissionHelper.hasBluetoothPermission(context)) {
                                pendingCall.value = doCall
                                btPermissionLauncher.launch(android.Manifest.permission.BLUETOOTH_CONNECT)
                            } else {
                                doCall()
                            }
                        }
                    },
                    onToggleMic = { liveKitService.toggleMic() },
                    onEndCall = { liveKitService.endCall(); isExpanded = false },
                    onClose = {
                        EmbedEvent.getInstance().event(
                            EventKeys.ANALYTICS_DATA,
                            mapOf("event_name" to "agent_tap_to_close")
                        )
                        isExpanded = false
                    },
                    onClearData = { liveKitService.clearDataTranscription() }
                )
            }
        }
    }
}
