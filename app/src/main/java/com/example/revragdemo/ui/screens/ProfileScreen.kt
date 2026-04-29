package com.example.revragdemo.ui.screens

import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun ProfileScreen(
    userId: String,
    onLogout: () -> Unit,
    onBack: () -> Unit,
) {
    ScreenScaffold(title = "Profile") {
        Text(text = "Logged in as: $userId")
        Text(text = "Logout clears Revrag session cache")
        Button(onClick = onLogout) {
            Text("Logout")
        }
        OutlinedButton(onClick = onBack) {
            Text("Back")
        }
    }
}
