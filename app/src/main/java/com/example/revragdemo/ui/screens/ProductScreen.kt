package com.example.revragdemo.ui.screens

import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun ProductScreen(
    onTrackProductViewed: () -> Unit,
    onOpenCheckout: () -> Unit,
    onBack: () -> Unit,
) {
    ScreenScaffold(title = "Product") {
        Text(text = "Sample product: Noise Cancelling Headphones")
        Text(text = "Tap track event to send ANALYTICS_DATA/product_viewed.")
        Button(onClick = onTrackProductViewed) {
            Text("Track Product Viewed")
        }
        Button(onClick = onOpenCheckout) {
            Text("Go to Checkout")
        }
        OutlinedButton(onClick = onBack) {
            Text("Back")
        }
    }
}
