package com.example.revragdemo.ui.screens

import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun CheckoutScreen(
    onCheckoutStarted: () -> Unit,
    onSubmitForm: () -> Unit,
    onRageClick: () -> Unit,
    onBack: () -> Unit,
) {
    ScreenScaffold(title = "Checkout") {
        Text(text = "Checkout flow demo")
        Button(onClick = onCheckoutStarted) {
            Text("Track checkout_started")
        }
        Button(onClick = onSubmitForm) {
            Text("Track form submit")
        }
        OutlinedButton(onClick = onRageClick) {
            Text("Simulate Rage Click")
        }
        OutlinedButton(onClick = onBack) {
            Text("Back")
        }
    }
}
