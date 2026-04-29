package com.example.revragdemo

import ai.revrag.embed.android.EmbedButtonVisibilityConfig
import ai.revrag.embed.android.EmbedProviderComposable
import ai.revrag.embed.android.EmbedSDK
import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.core.content.ContextCompat
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.navigation.compose.rememberNavController
import com.example.revragdemo.revrag.RevragConfig
import com.example.revragdemo.revrag.RevragIntegrationManager
import com.example.revragdemo.ui.navigation.AppNavHost
import com.example.revragdemo.ui.theme.RevragAndroidDemoTheme

class MainActivity : ComponentActivity() {
    private val permissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { result ->
            val micGranted = result[Manifest.permission.RECORD_AUDIO] == true
            if (!micGranted) {
                Log.e("RevragDemo", "Microphone permission denied")
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val btGranted = result[Manifest.permission.BLUETOOTH_CONNECT] == true
                if (!btGranted) {
                    Log.e("RevragDemo", "Bluetooth connect permission denied")
                }
            }
        }

    private val onConnected: () -> Unit = {
        Log.d("RevragDemo", "Agent call started")
    }
    private val onDisconnected: () -> Unit = {
        Log.d("RevragDemo", "Agent call ended")
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        EmbedSDK.setAppVersion(RevragConfig.appVersion)
        ensureVoicePermissions()

        setContent {
            RevragAndroidDemoTheme {
                val navController = rememberNavController()
                var currentUserId by rememberSaveable { mutableStateOf<String?>(null) }
                val visibilityConfig = remember {
                    // Empty allow/exclude lists mean "show everywhere".
                    EmbedButtonVisibilityConfig(showDelay = 0L)
                }

                LaunchedEffect(currentUserId) {
                    currentUserId?.let { userId ->
                        RevragIntegrationManager.identifyUser(
                            appUserId = userId,
                            name = RevragConfig.fallbackUserName,
                            email = RevragConfig.fallbackUserEmail,
                        )
                    }
                }

                Box(modifier = Modifier.fillMaxSize()) {
                    AppNavHost(
                        navController = navController,
                        userId = currentUserId,
                        onUserLogin = { newUserId ->
                            currentUserId = newUserId
                            RevragIntegrationManager.identifyUser(
                                appUserId = newUserId,
                                name = RevragConfig.fallbackUserName,
                                email = RevragConfig.fallbackUserEmail,
                            )
                        },
                        onLogout = {
                            RevragIntegrationManager.clearSessionCache()
                            currentUserId = null
                        },
                    )

                    EmbedProviderComposable(
                        currentScreen = "login",
                        appUserId = currentUserId ?: RevragConfig.fallbackAppUserId,
                        accentColor = RevragConfig.accentColor,
                        visibilityConfig = visibilityConfig,
                        navController = navController,
                    )
                }
            }
        }
    }

    override fun onStart() {
        super.onStart()
        RevragIntegrationManager.registerAgentEvents(onConnected, onDisconnected)
    }

    override fun onStop() {
        RevragIntegrationManager.unregisterAgentEvents(onConnected, onDisconnected)
        super.onStop()
    }

    private fun ensureVoicePermissions() {
        val permissions = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            permissions.add(Manifest.permission.BLUETOOTH_CONNECT)
        }

        val missing = permissions.filter { permission ->
            ContextCompat.checkSelfPermission(this, permission) != PackageManager.PERMISSION_GRANTED
        }

        if (missing.isNotEmpty()) {
            permissionLauncher.launch(missing.toTypedArray())
        }
    }
}
