package com.example.revragdemo.revrag

import ai.revrag.embed.android.AgentEvent
import ai.revrag.embed.android.AgentEventCallback
import ai.revrag.embed.android.EmbedSDK
import ai.revrag.embed.android.EventKeys
import android.content.Context
import android.util.Log
import com.example.revragdemo.BuildConfig
import java.util.concurrent.atomic.AtomicBoolean

object RevragIntegrationManager {
    private const val tag = "RevragDemo"
    private val initializeCalled = AtomicBoolean(false)
    private val initialized = AtomicBoolean(false)
    private var pendingUserData: Map<String, Any>? = null
    private var connectedCallbackRef: AgentEventCallback? = null
    private var disconnectedCallbackRef: AgentEventCallback? = null

    fun initialize(context: Context) {
        if (!initializeCalled.compareAndSet(false, true)) {
            return
        }

        if (BuildConfig.REVRAG_API_KEY.isBlank()) {
            Log.e(tag, "Missing REVRAG_API_KEY. Add it in ~/.gradle/gradle.properties")
            return
        }

        EmbedSDK.initialize(
            context = context,
            apiKey = BuildConfig.REVRAG_API_KEY,
            onResult = { result ->
                if (result.success) {
                    initialized.set(true)
                    Log.d(tag, "Revrag SDK initialized")
                    sendPendingUserDataIfPresent()
                } else {
                    Log.e(tag, "Revrag SDK init failed: ${result.error}")
                }
            },
        )
    }

    fun identifyUser(
        appUserId: String,
        name: String? = null,
        email: String? = null,
    ) {
        val payload = mutableMapOf<String, Any>("app_user_id" to appUserId)
        name?.let { payload["name"] = it }
        email?.let { payload["email"] = it }
        if (!initialized.get()) {
            pendingUserData = payload
            return
        }

        EmbedSDK.event(EventKeys.USER_DATA, payload)
    }

    fun trackScreenEnter(screen: String) {
        EmbedSDK.event(
            EventKeys.SCREEN_STATE,
            mapOf("screen" to screen, "action" to "enter"),
        )
    }

    fun trackCheckoutStarted() {
        EmbedSDK.event(
            EventKeys.ANALYTICS_DATA,
            mapOf("event_name" to "checkout_started"),
        )
    }

    fun trackProductViewed(productId: String) {
        EmbedSDK.trackEvent(
            "product_viewed",
            mapOf("product_id" to productId),
        )
    }

    fun trackFormSubmission(step: String) {
        EmbedSDK.trackFormEvent(
            formId = "checkout_form",
            eventType = "submit",
            formData = mapOf("step" to step),
        )
    }

    fun trackRageClick(elementId: String, x: Int, y: Int, count: Int) {
        EmbedSDK.trackRageClick(
            elementId = elementId,
            coordinates = Pair(x.toFloat(), y.toFloat()),
            clickCount = count,
            elementType = "Button",
        )
    }

    fun registerAgentEvents(
        onConnected: () -> Unit,
        onDisconnected: () -> Unit,
    ) {
        connectedCallbackRef = { onConnected() }
        disconnectedCallbackRef = { onDisconnected() }
        EmbedSDK.onAgent(AgentEvent.AGENT_CONNECTED, connectedCallbackRef!!)
        EmbedSDK.onAgent(AgentEvent.AGENT_DISCONNECTED, disconnectedCallbackRef!!)
    }

    fun unregisterAgentEvents(
        onConnected: () -> Unit,
        onDisconnected: () -> Unit,
    ) {
        connectedCallbackRef?.let { EmbedSDK.offAgent(AgentEvent.AGENT_CONNECTED, it) }
        disconnectedCallbackRef?.let { EmbedSDK.offAgent(AgentEvent.AGENT_DISCONNECTED, it) }
        connectedCallbackRef = null
        disconnectedCallbackRef = null
    }

    fun clearSessionCache() {
        EmbedSDK.clearStorageCache()
    }

    private fun sendPendingUserDataIfPresent() {
        val payload = pendingUserData ?: return
        pendingUserData = null
        EmbedSDK.event(EventKeys.USER_DATA, payload)
    }
}
