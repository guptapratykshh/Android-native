package com.example.revragdemo.ui.navigation

sealed class AppDestination(val route: String) {
    data object Login : AppDestination("login")
    data object Home : AppDestination("home")
    data object Product : AppDestination("product")
    data object Checkout : AppDestination("checkout")
    data object Profile : AppDestination("profile")
}
