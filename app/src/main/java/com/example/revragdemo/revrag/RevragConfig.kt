package com.example.revragdemo.revrag

import androidx.compose.ui.graphics.Color
import com.example.revragdemo.BuildConfig

object RevragConfig {
    const val appVersion: String = BuildConfig.VERSION_NAME
    const val fallbackAppUserId: String = "demo_user_001"
    const val fallbackUserName: String = "Demo User"
    const val fallbackUserEmail: String = "demo.user@example.com"
    val accentColor: Color = Color(0xFF6C63FF)
}
