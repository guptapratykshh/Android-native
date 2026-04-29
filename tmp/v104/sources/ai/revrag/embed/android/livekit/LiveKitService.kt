package ai.revrag.embed.android.livekit

import ai.revrag.embed.core.events.AgentEvent
import ai.revrag.embed.core.events.EmbedEvent
import ai.revrag.embed.core.events.EventKeys
import android.content.Context
import io.livekit.android.LiveKit
import io.livekit.android.RoomOptions
import io.livekit.android.events.RoomEvent
import io.livekit.android.events.collect
import io.livekit.android.room.Room
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import org.json.JSONObject

data class LiveKitState(
    val isConnected: Boolean = false,
    val isMicEnabled: Boolean = true,
    val isConnecting: Boolean = false,
    val connectionQuality: String = "unknown",
    val error: String? = null
)

/**
 * Manages the LiveKit Room connection for voice agent calls.
 * Mirrors voiceagent.ts from the React Native SDK.
 *
 * Additions vs initial scaffold:
 *   - MAX_RECONNECT_ATTEMPTS (3) with 1s debounce on unexpected disconnect
 *   - dataReceived channel → _dataTranscription StateFlow
 *   - participantDisconnected, mediaDevicesError, connectionQualityChanged, reconnecting events
 *   - Optimistic mic toggle (reverts on hardware failure)
 *   - cleanup() for full teardown
 *   - clearDataTranscription()
 */
class LiveKitService private constructor(private val context: Context) {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private val roomMutex = Mutex()

    private var room: Room? = null
    private var roomObserverJob: Job? = null

    private var connectionAttempts = 0
    private val MAX_RECONNECT_ATTEMPTS = 3

    // Persisted across reconnects so we can retry the same token.
    private var lastServerUrl: String = ""
    private var lastToken: String = ""

    /**
     * Optional callback that fetches a fresh (serverUrl, token) pair before each reconnect.
     * Set by EmbedButton immediately after calling [connect].
     * If null or the callback returns null, the last known token is reused.
     */
    var tokenProvider: (suspend () -> Pair<String, String>?)? = null

    private val _state = MutableStateFlow(LiveKitState())
    val state: StateFlow<LiveKitState> = _state.asStateFlow()

    /** Structured payload for dataTranscription data-channel messages. */
    data class DataTranscriptionPayload(
        val type: String,
        val list: List<String>,
        val delay: Long
    )

    /** LiveKit data-channel messages decoded from JSON (only type=="calculation" is emitted). */
    private val _dataTranscription = MutableStateFlow<DataTranscriptionPayload?>(null)
    val dataTranscription: StateFlow<DataTranscriptionPayload?> = _dataTranscription.asStateFlow()

    /** True while any remote participant is actively speaking (audio level > 0.05). */
    private val _isSpeaking = MutableStateFlow(false)
    val isSpeaking: StateFlow<Boolean> = _isSpeaking.asStateFlow()

    /** Epoch ms when the current call connected — used for callDuration metadata. */
    private var callStartTimeMs: Long = 0L

    /** Polls remote participants every 500 ms, matching RN's setInterval approach. */

    companion object {
        @Volatile
        private var instance: LiveKitService? = null

        fun getInstance(context: Context): LiveKitService =
            instance ?: synchronized(this) {
                instance ?: LiveKitService(context.applicationContext).also { instance = it }
            }
    }

    // ─── Public API ──────────────────────────────────────────────────────────

    fun connect(serverUrl: String, token: String) {
        if (_state.value.isConnected || _state.value.isConnecting) return

        lastServerUrl = serverUrl
        lastToken = token
        connectionAttempts++

        _state.value = _state.value.copy(isConnecting = true, error = null)

        scope.launch {
            roomMutex.withLock {
                try {
                    // Audio-only session; adaptiveStream + dynacast mirror RN voiceagent.ts.
                    val newRoom = LiveKit.create(
                        appContext = context,
                        options = RoomOptions(
                            adaptiveStream = true,
                            dynacast = true
                        )
                    )
                    // Gap 9: autoSubscribe is true by default in the Android LiveKit SDK;
                    //         no explicit option needed (matches RN autoSubscribe:true).
                    newRoom.connect(url = serverUrl, token = token)
                    room = newRoom
                    callStartTimeMs = System.currentTimeMillis()
                    _state.value = _state.value.copy(isConnected = true, isConnecting = false)

                    // Gap 7: include ISO-8601 timestamp + callDuration:0, matching RN AGENT_CONNECTED emission.
                    EmbedEvent.getInstance().agentEvent.emit(
                        AgentEvent.AGENT_CONNECTED,
                        mapOf(
                            "timestamp"  to java.time.Instant.now().toString(),
                            "metadata"   to mapOf("callDuration" to 0L),
                            "server_url" to serverUrl
                        )
                    )
                    // High-3: emit analytics on first Connected state, matching RN voiceagent.ts
                    EmbedEvent.getInstance().event(
                        EventKeys.ANALYTICS_DATA,
                        mapOf("event_name" to "agent_conversation_started")
                    )

                    roomObserverJob = observeRoomEvents(newRoom)
                } catch (e: Exception) {
                    // SDP negotiation errors are unrecoverable — stop retrying immediately.
                    if (e.message?.contains("SDP", ignoreCase = true) == true) {
                        connectionAttempts = MAX_RECONNECT_ATTEMPTS
                    }
                    _state.value = _state.value.copy(
                        isConnecting = false,
                        error = e.message ?: "Connection failed"
                    )
                }
            }
        }
    }

    fun endCall() {
        scope.launch {
            roomMutex.withLock {
                val wasConnected = _state.value.isConnected
                // High-4: capture duration before clearing callStartTimeMs
                val callDuration = if (callStartTimeMs > 0L)
                    (System.currentTimeMillis() - callStartTimeMs) / 1000L else 0L
                callStartTimeMs = 0L
                cancelRoomObserver()
                room?.disconnect()
                room = null
                connectionAttempts = 0
                _isSpeaking.value = false
                _state.value = LiveKitState()

                if (wasConnected) {
                    // Gap 7: include ISO-8601 timestamp, matching RN AGENT_DISCONNECTED emission.
                    EmbedEvent.getInstance().agentEvent.emit(
                        AgentEvent.AGENT_DISCONNECTED,
                        mapOf(
                            "timestamp" to java.time.Instant.now().toString(),
                            "metadata"  to mapOf("callDuration" to callDuration)
                        )
                    )
                }
            }
        }
    }

    /**
     * Optimistic mic toggle: state updates immediately; reverts if the hardware call fails.
     * Mirrors muteMic/unmuteMic optimistic pattern in voiceagent.ts.
     */
    fun setMicEnabled(enabled: Boolean) {
        val previous = _state.value.isMicEnabled
        _state.value = _state.value.copy(isMicEnabled = enabled)

        scope.launch {
            try {
                room?.localParticipant?.setMicrophoneEnabled(enabled)
            } catch (e: Exception) {
                _state.value = _state.value.copy(
                    isMicEnabled = previous,
                    error = e.message ?: "Mic toggle failed"
                )
            }
        }
    }

    fun toggleMic() = setMicEnabled(!_state.value.isMicEnabled)

    fun clearDataTranscription() {
        _dataTranscription.value = null
    }

    /** Full teardown — call when the app is shutting down. */
    fun cleanup() {
        scope.launch {
            roomMutex.withLock {
                cancelRoomObserver()
                room?.disconnect()
                room = null
                connectionAttempts = 0
                callStartTimeMs = 0L
                _state.value = LiveKitState()
                _dataTranscription.value = null
                _isSpeaking.value = false
            }
        }
    }

    // ─── Private helpers ─────────────────────────────────────────────────────

    private fun cancelRoomObserver() {
        roomObserverJob?.cancel()
        roomObserverJob = null
    }

    // Audio polling replaced by RoomEvent.ActiveSpeakersChanged — see observeRoomEvents()

    private fun observeRoomEvents(room: Room): Job {
        return scope.launch {
            room.events.collect { event ->
                when (event) {
                    is RoomEvent.Disconnected -> handleUnexpectedDisconnect()

                    is RoomEvent.Reconnecting -> {
                        _state.value = _state.value.copy(isConnecting = true)
                    }

                    is RoomEvent.Reconnected -> {
                        _state.value = _state.value.copy(isConnected = true, isConnecting = false)
                        connectionAttempts = 0
                    }

                    is RoomEvent.TrackSubscribed -> {
                        // Audio tracks start automatically on subscription in LiveKit 2.x
                    }

                    is RoomEvent.ActiveSpeakersChanged -> {
                        _isSpeaking.value = event.speakers.any { it.isSpeaking }
                    }

                    is RoomEvent.ParticipantDisconnected -> {
                        println("[LiveKitService] Participant disconnected: ${event.participant.identity}")
                    }

                    is RoomEvent.ConnectionQualityChanged -> {
                        _state.value = _state.value.copy(
                            connectionQuality = event.quality.name
                        )
                    }

                    is RoomEvent.DataReceived -> {
                        decodeDataChannelMessage(event.data)
                    }

                    else -> Unit
                }
            }
        }
    }

    private fun handleUnexpectedDisconnect() {
        scope.launch {
            val callDuration = if (callStartTimeMs > 0L)
                (System.currentTimeMillis() - callStartTimeMs) / 1000L else 0L

            roomMutex.withLock {
                cancelRoomObserver()
                room = null
                callStartTimeMs = 0L
                _isSpeaking.value = false
                _state.value = LiveKitState()
            }

            if (connectionAttempts < MAX_RECONNECT_ATTEMPTS && lastServerUrl.isNotBlank()) {
                println("[LiveKitService] Unexpected disconnect. Reconnecting in 1s (attempt $connectionAttempts/$MAX_RECONNECT_ATTEMPTS)")
                delay(1_000L)
                // Refresh token before retrying so expired tokens don't cause silent failures.
                val fresh = tokenProvider?.invoke()
                if (fresh != null) {
                    lastServerUrl = fresh.first
                    lastToken = fresh.second
                    println("[LiveKitService] Token refreshed before reconnect")
                }
                connect(lastServerUrl, lastToken)
            } else {
                connectionAttempts = 0
                EmbedEvent.getInstance().agentEvent.emit(
                    AgentEvent.AGENT_DISCONNECTED,
                    mapOf(
                        "timestamp" to java.time.Instant.now().toString(),
                        "metadata"  to mapOf("callDuration" to callDuration)
                    )
                )
            }
        }
    }

    private fun decodeDataChannelMessage(data: ByteArray) {
        try {
            val json = JSONObject(data.decodeToString())
            // Gap 1: only emit for type=="calculation" (mirrors RN voiceagent.ts gate).
            if (json.optString("type") != "calculation") return
            val jsonArr = json.optJSONArray("list")
            val list = if (jsonArr != null) {
                (0 until jsonArr.length()).map { jsonArr.getString(it) }
            } else emptyList()
            val delay = json.optLong("delay", 15_000L)
            _dataTranscription.value = DataTranscriptionPayload("calculation", list, delay)
        } catch (_: Exception) {}
    }
}
