package ai.revrag.embed.android.tracking

import ai.revrag.embed.core.events.EmbedEvent
import ai.revrag.embed.core.events.EventKeys
import android.app.Activity
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.Window
import java.util.concurrent.atomic.AtomicInteger

/**
 * Automatically intercepts touch events across the Activity via Window.Callback wrapping.
 * On every ACTION_UP, resolves the touched view and extracts its identifier to
 * fire ANALYTICS_DATA if the widget is currently visible.
 *
 * Mirrors the click-event-tracker.ts from the React Native SDK, which patches
 * Touchable components globally. The native equivalent is wrapping Window.Callback.
 *
 * Install by calling [ClickEventTracker.install(activity)] from EmbedProvider.attach().
 * Gate analytics with [ClickEventTracker.setWidgetVisible(Boolean)].
 */
object ClickEventTracker {

    @Volatile
    private var isWidgetVisible: Boolean = false

    /** Monotonically-increasing counter across the session — mirrors clickCounter in the RN SDK. */
    private val sessionClickCounter = AtomicInteger(0)

    fun setWidgetVisible(visible: Boolean) {
        isWidgetVisible = visible
    }

    /**
     * Installs the click tracker on the given Activity by wrapping its Window.Callback.
     * Safe to call multiple times — subsequent calls on the same Activity are no-ops.
     */
    fun install(activity: Activity) {
        val existing = activity.window.callback
        if (existing is WrappedCallback) return // already installed
        activity.window.callback = WrappedCallback(existing, activity)
    }

    // ─── WrappedCallback ─────────────────────────────────────────────────────

    private class WrappedCallback(
        private val original: Window.Callback,
        private val activity: Activity
    ) : Window.Callback by original {

        override fun dispatchTouchEvent(ev: MotionEvent?): Boolean {
            if (ev != null && ev.action == MotionEvent.ACTION_UP && isWidgetVisible) {
                resolveAndFire(ev.rawX, ev.rawY)
            }
            return original.dispatchTouchEvent(ev)
        }

        private fun resolveAndFire(rawX: Float, rawY: Float) {
            try {
                val decorView = activity.window.decorView as? ViewGroup ?: return
                val target = findViewAt(decorView, rawX.toInt(), rawY.toInt()) ?: return
                val elementId = extractElementId(target) ?: return
                val seq = sessionClickCounter.incrementAndGet()
                val component = target::class.simpleName ?: "View"

                EmbedEvent.getInstance().event(
                    EventKeys.ANALYTICS_DATA,
                    mapOf(
                        "event_name" to "${elementId}_pressed",
                        "element_id" to elementId,
                        "x" to rawX.toString(),
                        "y" to rawY.toString(),
                        "click_sequence" to seq.toString(),
                        "component" to component
                    )
                )
            } catch (e: Exception) {
                // Never crash the host app.
            }
        }

        /** Depth-first search for the deepest visible view at (x, y). */
        private fun findViewAt(root: ViewGroup, x: Int, y: Int): View? {
            for (i in root.childCount - 1 downTo 0) {
                val child = root.getChildAt(i) ?: continue
                val loc = IntArray(2)
                child.getLocationOnScreen(loc)
                val inBounds = x >= loc[0] && x <= loc[0] + child.width &&
                               y >= loc[1] && y <= loc[1] + child.height

                if (inBounds && child.visibility == View.VISIBLE) {
                    if (child is ViewGroup) {
                        val deeper = findViewAt(child, x, y)
                        if (deeper != null) return deeper
                    }
                    if (child.isClickable || child.hasOnClickListeners()) return child
                }
            }
            return null
        }

        /** Returns the best available identifier for a view. */
        private fun extractElementId(view: View): String? {
            val desc = view.contentDescription?.toString()?.trim()?.takeIf { it.isNotBlank() }
            if (desc != null) return desc

            val tagStr = view.tag?.toString()?.trim()?.takeIf { it.isNotBlank() }
            if (tagStr != null) return tagStr

            if (view.id != View.NO_ID) {
                return try {
                    view.resources.getResourceEntryName(view.id)
                } catch (e: Exception) { null }
            }

            return null
        }

        // ── Delegate remaining Window.Callback methods to the original ────────

        override fun dispatchKeyEvent(event: KeyEvent?): Boolean =
            original.dispatchKeyEvent(event)

        override fun onWindowFocusChanged(hasFocus: Boolean) =
            original.onWindowFocusChanged(hasFocus)
    }
}
