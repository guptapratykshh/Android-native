package com.example.revragdemo.ui.screens

import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun HomeScreen(
    userId: String,
    onOpenProduct: () -> Unit,
    onOpenProfile: () -> Unit,
) {
    ScreenScaffold(title = "Home") {
        Text(text = "Welcome $userId")
        Text(text = "This screen is part of the allowed Revrag visibility list.")
        Button(onClick = onOpenProduct) {
            Text("View Product")
        }
        OutlinedButton(onClick = onOpenProfile) {
            Text("Open Profile")
        }
    }
}
