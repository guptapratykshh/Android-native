package ai.revrag.embed.android

import ai.revrag.embed.android.ui.EmbedButton
import ai.revrag.embed.android.ui.EmbedButtonInset
import ai.revrag.embed.android.tracking.ClickEventTracker
import ai.revrag.embed.core.events.AgentEvent
import ai.revrag.embed.core.events.EmbedEvent
import ai.revrag.embed.core.events.EventKeys
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.navigation.NavController
import androidx.navigation.NavGraph
import kotlinx.coroutines.delay

// ─── Rich Navigation Route Hierarchy (Gap 4) ─────────────────────────────────

/**
 * Full navigation context for a given moment in time.
 * Mirrors getRouteHierarchy() from the React Native SDK's EmbedProvider.tsx.
 *
 * @property currentScreen  The currently visible destination label/route.
 * @property fullPath       ">" separated path from root to current screen.
 * @property allRoutes      ALL defined routes in the graph (including unmounted ones).
 * @property depth          Stack depth (1 = at root).
 * @property routesByLevel  Map of stack depth index → route name.
 * @property parentRoute    The parent screen name, or null when at root.
 * @property routeParams    Query/path parameters of the current destination, if any.
 */
data class RouteHierarchy(
    val currentScreen: String,
    val fullPath: String,
    val allRoutes: List<String>,
    val depth: Int,
    val routesByLevel: Map<Int, String>,
    val parentRoute: String?,
    val routeParams: Map<String, Any?>?
)

/** Node in a navigable tree returned by [getNavigationTree]. */
data class NavTreeNode(
    val id: String,
    val label: String,
    val level: Int,
    val children: List<NavTreeNode>
)

/**
 * Returns ALL routes defined in the nav graph, including unmounted destinations.
 * Iterates [NavGraph.nodes] which includes the full static graph.
 * Mirrors routeNames from the React Native NavigationContainerRef.
 */
fun getAllRoutes(navController: NavController): List<String> {
    val routes = mutableListOf<String>()
    fun collectDestinations(graph: NavGraph) {
        for (dest in graph) {
            when (dest) {
                is NavGraph -> collectDestinations(dest)
                else -> {
                    val name = dest.label?.toString()
                        ?: dest.route?.substringBefore('/')
                        ?: dest.id.toString()
                    routes.add(name)
                }
            }
        }
    }
    try { collectDestinations(navController.graph) } catch (_: Exception) {}
    return routes.distinct()
}

/**
 * Builds a [RouteHierarchy] from the current destination and nav graph.
 * Persists fullPath and allRoutes to storage for event enrichment.
 */
fun buildRouteHierarchyRich(
    controller: NavController,
    storage: ai.revrag.embed.core.storage.StorageService? = null
): RouteHierarchy {
    val currentEntry = controller.currentBackStackEntry
    val currentDest = currentEntry?.destination
    val currentScreen = currentDest?.label?.toString()
        ?: currentDest?.route?.substringBefore('/') ?: "unknown"

    val allRoutes = getAllRoutes(controller)
    val fullPath = currentScreen

    val routeParams: Map<String, Any?>? = currentEntry?.arguments?.let { bundle ->
        val map = mutableMapOf<String, Any?>()
        for (key in bundle.keySet()) map[key] = bundle.get(key)
        map.ifEmpty { null }
    }

    storage?.set("full_path", fullPath)
    storage?.set("all_routes", allRoutes.joinToString(","))

    return RouteHierarchy(
        currentScreen = currentScreen,
        fullPath = fullPath,
        allRoutes = allRoutes,
        depth = 1,
        routesByLevel = mapOf(0 to currentScreen),
        parentRoute = null,
        routeParams = routeParams
    )
}

/**
 * Returns a nested navigation tree from the NavGraph structure.
 * Mirrors getNavigationTree() from the React Native SDK.
 */
fun getNavigationTree(navController: NavController): List<NavTreeNode> {
    fun buildTree(graph: NavGraph, level: Int): List<NavTreeNode> {
        return buildList {
            for (dest in graph) {
                when (dest) {
                    is NavGraph -> {
                        val children = buildTree(dest, level + 1)
                        add(
                            NavTreeNode(
                                id = dest.id.toString(),
                                label = dest.label?.toString() ?: dest.route ?: dest.id.toString(),
                                level = level,
                                children = children
                            )
                        )
                    }
                    else -> add(
                        NavTreeNode(
                            id = dest.id.toString(),
                            label = dest.label?.toString() ?: dest.route?.substringBefore('/') ?: dest.id.toString(),
                            level = level,
                            children = emptyList()
                        )
                    )
                }
            }
        }
    }
    return try { buildTree(navController.graph, 0) } catch (_: Exception) { emptyList() }
}

// ─── Config types (mirror EmbedProvider.tsx) ──────────────────────────────────

/** Controls when the delay policy resets within a group. */
enum class EmbedButtonDelayPolicy {
    PER_SCREEN,
    ONCE_PER_GROUP_ENTRY,
    ONCE_PER_APP_SESSION
}

/** Whether the button stays visible across screens in the same group. */
enum class EmbedButtonContinuity { PER_SCREEN, CONTINUOUS }

data class EmbedButtonGroupConfig(
    val id: String,
    val screens: List<String>,
    val continuity: EmbedButtonContinuity = EmbedButtonContinuity.PER_SCREEN,
    val inset: EmbedButtonInset? = null,
    val delayMs: Long = 0L,
    val delayPolicy: EmbedButtonDelayPolicy = EmbedButtonDelayPolicy.PER_SCREEN
)

/**
 * Full visibility configuration for the EmbedButton.
 * Mirrors EmbedButtonVisibilityConfig from the React Native SDK.
 */
data class EmbedButtonVisibilityConfig(
    val allowedScreens: List<String> = emptyList(),
    val excludedScreens: List<String> = emptyList(),
    val showDelay: Long = 0L,
    val groups: List<EmbedButtonGroupConfig> = emptyList(),
    val defaultInset: EmbedButtonInset? = null
)

// ─── EmbedProvider object ─────────────────────────────────────────────────────

/**
 * Attaches EmbedButton to a ComponentActivity's Compose content.
 * Mirrors EmbedProvider from the React Native SDK.
 *
 * Additions:
 *   - appVersion stored so events include correct version context
 *   - Optional NavController for Jetpack Navigation deep screen tracking
 *   - Group-based visibility config with delayPolicy + continuity
 *   - Button fade+scale animated show/hide (250ms)
 *   - Auto-fire analytics: agent_visible, agent_conversation_started
 *   - ClickEventTracker installed automatically
 */
object EmbedProvider {

    fun attach(
        activity: ComponentActivity,
        appUserId: String = "",
        appVersion: String = "1.0.0",
        accentColor: Color = Color(0xFF6C63FF),
        visibilityConfig: EmbedButtonVisibilityConfig = EmbedButtonVisibilityConfig(),
        navController: NavController? = null,
        content: @Composable () -> Unit
    ) {
        // Gap 10: store appVersion on the SDK singleton so any event can read it.
        EmbedSDK.setAppVersion(appVersion)
        if (EmbedSDK.isInitialized()) {
            EmbedSDK.getStorageService().set("app_version", appVersion)
        }

        val activityName = activity::class.simpleName ?: "unknown"

        // Install click tracker on this Activity.
        ClickEventTracker.install(activity)

        activity.setContent {
            content()
            EmbedProviderComposable(
                currentScreen = activityName,
                appUserId = appUserId,
                accentColor = accentColor,
                visibilityConfig = visibilityConfig,
                navController = navController
            )
        }

        activity.lifecycle.addObserver(object : DefaultLifecycleObserver {
            override fun onDestroy(owner: LifecycleOwner) {
                trackScreenEvent(activityName, appUserId, "exit")
            }
        })
    }
}

// ─── EmbedProviderComposable ──────────────────────────────────────────────────

/**
 * Composable version for use in existing Compose hierarchies.
 * Accepts an optional [NavController] to track Jetpack Navigation destinations.
 */
@Composable
fun EmbedProviderComposable(
    currentScreen: String,
    appUserId: String = "",
    accentColor: Color = Color(0xFF6C63FF),
    visibilityConfig: EmbedButtonVisibilityConfig = EmbedButtonVisibilityConfig(),
    navController: NavController? = null,
    content: (@Composable () -> Unit)? = null
) {
    // Collect SDK init state reactively — mirrors `sdk.isInitialized` in iOS EmbedProvider.
    // The button must never render until initialize() has fully completed (API call + asset prefetch).
    val sdkReady by EmbedSDK.isInitializedFlow.collectAsState()

    var activeScreen by remember(currentScreen) { mutableStateOf(currentScreen) }
    var currentGroupId by remember { mutableStateOf<String?>(null) }
    val sessionShownGroups = remember { mutableSetOf<String>() }

    // ── Jetpack Navigation deep tracking ─────────────────────────────────────
    DisposableEffect(navController) {
        val listener = NavController.OnDestinationChangedListener { controller, destination, _ ->
            val screenName = destination.label?.toString()
                ?: destination.route?.substringBefore('/')
                ?: "unknown"
            activeScreen = screenName

            // Gap 4: build rich RouteHierarchy and persist to storage.
            val storage = if (EmbedSDK.isInitialized()) EmbedSDK.getStorageService() else null
            buildRouteHierarchyRich(controller, storage)
            EmbedEvent.getInstance().setCurrentScreen(screenName)
        }
        navController?.addOnDestinationChangedListener(listener)
        onDispose { navController?.removeOnDestinationChangedListener(listener) }
    }

    // ── Determine visibility ──────────────────────────────────────────────────
    val shouldShow = remember(activeScreen, visibilityConfig) {
        computeVisibility(activeScreen, visibilityConfig)
    }

    val resolvedGroup = remember(activeScreen, visibilityConfig) {
        visibilityConfig.groups.find { it.screens.contains(activeScreen) }
    }
    val resolvedInset = resolvedGroup?.inset ?: visibilityConfig.defaultInset ?: EmbedButtonInset()

    // ── Show delay + continuity logic ─────────────────────────────────────────
    var isVisible by remember(activeScreen) { mutableStateOf(false) }

    LaunchedEffect(activeScreen, shouldShow) {
        if (!shouldShow) {
            isVisible = false
            currentGroupId = null
            return@LaunchedEffect
        }

        val group = resolvedGroup
        val groupId = group?.id
        val isSameGroup = groupId != null && groupId == currentGroupId
        val continuity = group?.continuity ?: EmbedButtonContinuity.PER_SCREEN

        // For continuous groups already shown, keep visible without re-delay.
        if (continuity == EmbedButtonContinuity.CONTINUOUS && isSameGroup) {
            isVisible = true
            return@LaunchedEffect
        }

        if (groupId != null) currentGroupId = groupId

        val delayMs = group?.delayMs ?: visibilityConfig.showDelay
        val policy = group?.delayPolicy ?: EmbedButtonDelayPolicy.PER_SCREEN

        val shouldDelay = delayMs > 0L && when (policy) {
            EmbedButtonDelayPolicy.PER_SCREEN -> true
            EmbedButtonDelayPolicy.ONCE_PER_GROUP_ENTRY -> !isSameGroup
            EmbedButtonDelayPolicy.ONCE_PER_APP_SESSION ->
                groupId == null || !sessionShownGroups.contains(groupId)
        }

        if (shouldDelay) {
            isVisible = false
            delay(delayMs)
        }

        isVisible = true
        groupId?.let { sessionShownGroups.add(it) }

        // Analytics: agent_visible (mirrors showEmbedButton effect in RN SDK).
        EmbedEvent.getInstance().event(
            EventKeys.ANALYTICS_DATA,
            mapOf("event_name" to "agent_visible")
        )
        trackScreenEvent(activeScreen, appUserId, "enter")
        EmbedEvent.getInstance().setCurrentScreen(activeScreen)
        ClickEventTracker.setWidgetVisible(true)
    }

    // Disable click tracking when button hides.
    LaunchedEffect(isVisible) {
        if (!isVisible) ClickEventTracker.setWidgetVisible(false)
    }

    // ── Agent conversation analytics ─────────────────────────────────────────
    DisposableEffect(Unit) {
        val cb: ai.revrag.embed.core.events.AgentEventCallback = {
            EmbedEvent.getInstance().event(
                EventKeys.ANALYTICS_DATA,
                mapOf("event_name" to "agent_conversation_started")
            )
        }
        EmbedEvent.getInstance().agentEvent.on(AgentEvent.AGENT_CONNECTED, cb)
        onDispose { EmbedEvent.getInstance().agentEvent.off(AgentEvent.AGENT_CONNECTED, cb) }
    }

    DisposableEffect(activeScreen) {
        onDispose { trackScreenEvent(activeScreen, appUserId, "exit") }
    }

    content?.invoke()

    // ── Animated button mount/unmount ─────────────────────────────────────────
    // Gate on sdkReady so the widget never appears before initialize() has finished
    // the API call AND asset pre-fetching (Lottie + icons).
    // Mirrors `if isVisible && sdk.isInitialized` in iOS EmbedProvider.
    AnimatedVisibility(
        visible = isVisible && sdkReady,
        enter = fadeIn(animationSpec = tween(250)) + scaleIn(
            initialScale = 0.96f, animationSpec = tween(250)
        ),
        exit = fadeOut(animationSpec = tween(250)) + scaleOut(
            targetScale = 0.96f, animationSpec = tween(250)
        )
    ) {
        val apiClient = if (EmbedSDK.isInitialized()) EmbedSDK.getInitManager().getApiClient() else null
        EmbedButton(
            apiClient = apiClient,
            appUserId = appUserId,
            accentColor = accentColor,
            containerInset = resolvedInset
        )
    }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

private fun computeVisibility(screen: String, config: EmbedButtonVisibilityConfig): Boolean {
    if (config.excludedScreens.contains(screen)) return false
    val allIncluded = buildList {
        addAll(config.allowedScreens)
        config.groups.forEach { addAll(it.screens) }
    }
    if (allIncluded.isEmpty()) return true
    return allIncluded.contains(screen)
}

internal fun trackScreenEvent(screen: String, appUserId: String, action: String) {
    EmbedEvent.getInstance().event(
        EventKeys.SCREEN_STATE,
        mapOf(
            "app_user_id"   to appUserId,
            "screen"        to screen,
            "action"        to action,
            // Gap 10: include appVersion in screen-view events, matching RN EmbedProvider prop.
            "app_version"   to EmbedSDK.appVersion
        )
    )
}
