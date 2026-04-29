package com.example.revragdemo.ui.screens

import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue

@Composable
fun LoginScreen(
    onLogin: (String) -> Unit,
) {
    var userId by rememberSaveable { mutableStateOf("demo_user_001") }

    ScreenScaffold(title = "Login") {
        Text(text = "Enter your app user id. This is sent via USER_DATA event.")
        OutlinedTextField(
            value = userId,
            onValueChange = { userId = it },
            label = { Text("App User ID") },
            singleLine = true,
        )
        Button(
            onClick = { onLogin(userId.ifBlank { "demo_user_001" }) },
        ) {
            Text("Continue")
        }
    }
}
