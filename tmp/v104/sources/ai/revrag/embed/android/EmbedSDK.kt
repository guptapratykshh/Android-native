package ai.revrag.embed.android

import ai.revrag.embed.android.constants.IconUrls
import ai.revrag.embed.android.utils.PermissionHelper
import ai.revrag.embed.core.api.models.WidgetConfig
import ai.revrag.embed.core.events.AgentEvent
import ai.revrag.embed.core.events.AgentEventCallback
import ai.revrag.embed.core.events.EmbedEvent
import ai.revrag.embed.core.events.EventCallback
import ai.revrag.embed.core.events.EventKeys
import ai.revrag.embed.core.events.EventResult
import ai.revrag.embed.core.init.InitManager
import ai.revrag.embed.core.init.InitResult
import ai.revrag.embed.core.storage.StorageService
import ai.revrag.embed.core.storage.initStorageContext
import android.content.Context
import coil.imageLoader
import coil.request.ImageRequest
import com.airbnb.lottie.LottieCompositionFactory
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/**
 * Public singleton entry point for the Android Embed SDK.
 * Mirrors useInitialize() + the Embed singleton from the React Native SDK.
 *
 * Usage:
 *   EmbedSDK.initialize(context, apiKey = "your-key")
 *   EmbedSDK.event(EventKeys.USER_DATA, mapOf("app_user_id" to "user123"))
 */
object EmbedSDK {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)
    private lateinit var initManager: InitManager
    private lateinit var storageService: StorageService

    /** Direct access to the EmbedEvent dispatcher. */
    val event: EmbedEvent get() = EmbedEvent.getInstance()

    /** Reactive widget config — collectable by EmbedButton so it reacts when initialize() completes. */
    private val _widgetConfig = MutableStateFlow<WidgetConfig?>(null)
    val widgetConfig: StateFlow<WidgetConfig?> = _widgetConfig.asStateFlow()

    /**
     * Reactive initialization state — becomes `true` only after the API call succeeds
     * AND asset pre-fetching (icons + Lottie) finishes.
     * Collect this in any Composable that must not render until the SDK is fully ready.
     */
    private val _isInitialized = MutableStateFlow(false)
    val isInitializedFlow: StateFlow<Boolean> = _isInitialized.asStateFlow()

    /** Gap 10: host-app version string, included in SCREEN_VIEW and other events. */
    var appVersion: String = ""
        private set

    /** Gap 10: set by EmbedProvider during install; also callable directly. */
    fun setAppVersion(version: String) { appVersion = version }

    /** Store the current flow name so events include accurate context.flow in the payload. */
    fun setCurrentFlow(flowName: String) {
        if (::storageService.isInitialized) {
            storageService.set("current_flow", flowName)
        }
        EmbedEvent.getInstance().setCurrentFlow(flowName)
    }

    // ─── Initialisation ───────────────────────────────────────────────────────

    /**
     * Initialise the SDK. Call once in Application.onCreate() or in the first Activity.
     *
     * @param context  Android application context
     * @param apiKey   Your Revrag API key
     * @param embedUrl Optional custom embed backend URL (defaults to https://embed.revrag.ai)
     * @param onResult Callback with success/error result
     */
    fun initialize(
        context: Context,
        apiKey: String,
        embedUrl: String? = null,
        onResult: ((InitResult) -> Unit)? = null
    ) {
        initStorageContext(context)
        storageService = StorageService()
        initManager = InitManager(storageService)
        // Reset so any already-mounted EmbedProvider hides the button
        // while this init call is in flight.
        _isInitialized.value = false

        scope.launch {
            val result = initManager.initialize(apiKey, embedUrl)
            if (result.success) {
                val wc = initManager.getWidgetConfig()
                // Expose config reactively so EmbedButton reacts if initialize() completes
                // after the first composition pass.
                _widgetConfig.value = wc
                // Gap F: warm the Coil disk/memory cache for icon URLs so the
                //        first EmbedButton render avoids visible loading delays.
                prefetchIcons(context)
                // Prefetch avatar asset into the appropriate cache so AvatarContent
                // renders instantly without a visible loading flash.
                prefetchLottieAnimation(context, wc)
                prefetchAvatarImage(context, wc)
                // Signal ready AFTER all prefetching so EmbedProviderComposable never
                // renders the widget until widgetConfig AND assets are fully loaded.
                // Mirrors `await MainActor.run { isInitialized = true }` in iOS EmbedSDK.
                _isInitialized.value = true
            }
            onResult?.invoke(result)
        }
    }

    /**
     * Prefetch all static icon URLs into the app-level Coil singleton cache.
     *
     * Uses [Context.imageLoader] (the singleton shared with AsyncImage / SubcomposeAsyncImage)
     * so the cached bytes are actually reused on first render.  A locally-created
     * `ImageLoader(context)` has its own isolated cache that AsyncImage never reads.
     */
    private fun prefetchIcons(context: Context) {
        val loader = context.imageLoader          // singleton — same instance AsyncImage uses
        IconUrls.ALL_ICONS.forEach { url ->
            val request = ImageRequest.Builder(context)
                .data(url)
                .memoryCacheKey(url)
                .build()
            loader.enqueue(request)
        }
    }

    /**
     * When avatarType is "image", pre-warms the Coil singleton cache with the avatar
     * image URL (avatarImage field) so AvatarContent renders immediately without a flash.
     * No-op for "lottie" or default avatars (handled by [prefetchLottieAnimation]).
     */
    private fun prefetchAvatarImage(context: Context, widgetConfig: WidgetConfig?) {
        val avatar = widgetConfig?.agentAvatar ?: return
        if (avatar.avatarType != "image" || avatar.avatarImage.isNullOrBlank()) return
        val request = ImageRequest.Builder(context)
            .data(avatar.avatarImage)
            .memoryCacheKey(avatar.avatarImage)
            .build()
        context.imageLoader.enqueue(request)
    }

    /**
     * Warm LottieCompositionFactory's in-memory cache with the avatar animation.
     * Mirrors prefetchLottieAnimation() from the iOS SDK.
     * Uses the avatar URL from [widgetConfig] when avatarType is "lottie";
     * falls back to the default orb animation.
     */
    private fun prefetchLottieAnimation(context: Context, widgetConfig: WidgetConfig?) {
        val avatar = widgetConfig?.agentAvatar
        val url = if (avatar?.avatarType == "lottie" && !avatar.avatarUrl.isNullOrBlank()) {
            avatar.avatarUrl!!
        } else {
            IconUrls.AMPLIFY_ANIMATION
        }
        LottieCompositionFactory.fromUrl(context, url)
    }

    // ─── Event API ────────────────────────────────────────────────────────────

    /**
     * Send an event to the backend and notify local listeners.
     *
     * @param onResult Optional confirmation callback — called once the event is processed:
     *   - `USER_DATA` / `SCREEN_STATE` / `CUSTOM_EVENT`: fires after the HTTP round-trip.
     *   - `ANALYTICS_DATA`: fires immediately when the event enters the send queue.
     *
     * Example:
     * ```
     * EmbedSDK.event(EventKeys.USER_DATA, mapOf("app_user_id" to "u123")) { result ->
     *     if (result.success) println("User data confirmed")
     *     else println("Failed: ${result.error}")
     * }
     * ```
     */
    fun event(
        key: EventKeys,
        data: Map<String, Any?> = emptyMap(),
        onResult: ((EventResult) -> Unit)? = null
    ) = EmbedEvent.getInstance().event(key, data, onResult)

    /** Register a listener for a specific event key. */
    fun on(key: EventKeys, callback: EventCallback) =
        EmbedEvent.getInstance().on(key, callback)

    /** Remove a previously registered listener. */
    fun off(key: EventKeys, callback: EventCallback) =
        EmbedEvent.getInstance().off(key, callback)

    // ─── Agent event API ──────────────────────────────────────────────────────

    /** Register a listener for agent lifecycle events (connected / disconnected / popup). */
    fun onAgent(event: AgentEvent, callback: AgentEventCallback) =
        EmbedEvent.getInstance().agentEvent.on(event, callback)

    /** Remove an agent lifecycle listener. */
    fun offAgent(event: AgentEvent, callback: AgentEventCallback) =
        EmbedEvent.getInstance().agentEvent.off(event, callback)

    // ─── Public helper functions (mirror embed-helpers.ts) ────────────────────

    /**
     * Fire a custom analytics event.
     * Mirrors trackEvent() in the React Native SDK's embed-helpers.ts.
     */
    fun trackEvent(eventName: String, properties: Map<String, Any> = emptyMap()) {
        EmbedEvent.getInstance().event(
            EventKeys.ANALYTICS_DATA,
            mapOf("event_name" to eventName) + properties
        )
    }

    /**
     * Record a rage-click pattern.
     * Mirrors trackRageClick() in the React Native SDK.
     *
     * @param elementType  The type/class of the element that was rage-clicked
     *                     (e.g. "Button", "ImageView"). Mirrors the elementType param added in RN.
     */
    fun trackRageClick(
        elementId: String,
        coordinates: Pair<Float, Float>,
        clickCount: Int,
        elementType: String = "View"
    ) {
        EmbedEvent.getInstance().event(
            EventKeys.ANALYTICS_DATA,
            mapOf(
                "event_name" to "rage_click",
                "element_id" to elementId,
                "element_type" to elementType,
                "x" to coordinates.first.toString(),
                "y" to coordinates.second.toString(),
                "click_count" to clickCount.toString()
            )
        )
    }

    /**
     * Record a form-related event (submit, validation-error, field-change).
     * Mirrors trackFormEvent() in the React Native SDK.
     */
    fun trackFormEvent(
        formId: String,
        eventType: String,
        formData: Map<String, Any> = emptyMap()
    ) {
        EmbedEvent.getInstance().event(
            EventKeys.ANALYTICS_DATA,
            mapOf(
                "event_name" to "form_event",
                "form_id" to formId,
                "event_type" to eventType
            ) + formData
        )
    }

    /**
     * Request microphone permission, delivering the result via [onResult].
     * Mirrors checkPermissions() in the React Native SDK.
     * The [context] must be an Activity or a Context that can resolve one.
     */
    fun checkPermissions(context: Context, onResult: (Boolean) -> Unit) {
        if (context is android.app.Activity) {
            PermissionHelper.requestMicPermission(context) { granted ->
                onResult(granted)
            }
        } else {
            onResult(PermissionHelper.hasMicPermission(context))
        }
    }

    /**
     * Clear the in-memory key-value cache without touching persistent storage.
     * Mirrors clearStorageCache() in the React Native SDK.
     * Call on logout or user-switch to prevent stale data leaking across sessions.
     */
    fun clearStorageCache() {
        if (::storageService.isInitialized) storageService.clearCache()
    }

    // ─── Internal access ──────────────────────────────────────────────────────

    fun isInitialized(): Boolean = ::initManager.isInitialized && initManager.isInitialized()

    internal fun getInitManager(): InitManager = initManager
    internal fun getStorageService(): StorageService = storageService
}
