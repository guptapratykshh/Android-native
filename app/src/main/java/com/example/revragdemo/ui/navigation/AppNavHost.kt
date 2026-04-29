package com.example.revragdemo.ui.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.example.revragdemo.revrag.RevragIntegrationManager
import com.example.revragdemo.ui.screens.CheckoutScreen
import com.example.revragdemo.ui.screens.HomeScreen
import com.example.revragdemo.ui.screens.LoginScreen
import com.example.revragdemo.ui.screens.ProductScreen
import com.example.revragdemo.ui.screens.ProfileScreen

@Composable
fun AppNavHost(
    navController: NavHostController,
    userId: String?,
    onUserLogin: (String) -> Unit,
    onLogout: () -> Unit,
) {
    NavHost(
        navController = navController,
        startDestination = if (userId == null) AppDestination.Login.route else AppDestination.Home.route,
    ) {
        composable(route = AppDestination.Login.route) {
            LoginScreen(
                onLogin = { enteredUserId ->
                    onUserLogin(enteredUserId)
                    RevragIntegrationManager.trackScreenEnter("HomeScreen")
                    navController.navigate(AppDestination.Home.route) {
                        popUpTo(AppDestination.Login.route) { inclusive = true }
                    }
                },
            )
        }

        composable(route = AppDestination.Home.route) {
            HomeScreen(
                userId = userId.orEmpty(),
                onOpenProduct = {
                    RevragIntegrationManager.trackScreenEnter("ProductScreen")
                    navController.navigate(AppDestination.Product.route)
                },
                onOpenProfile = {
                    RevragIntegrationManager.trackScreenEnter("ProfileScreen")
                    navController.navigate(AppDestination.Profile.route)
                },
            )
        }

        composable(route = AppDestination.Product.route) {
            ProductScreen(
                onTrackProductViewed = {
                    RevragIntegrationManager.trackProductViewed("SKU-HEADPHONES-001")
                },
                onOpenCheckout = {
                    RevragIntegrationManager.trackScreenEnter("CheckoutScreen")
                    navController.navigate(AppDestination.Checkout.route)
                },
                onBack = { navController.popBackStack() },
            )
        }

        composable(route = AppDestination.Checkout.route) {
            CheckoutScreen(
                onCheckoutStarted = { RevragIntegrationManager.trackCheckoutStarted() },
                onSubmitForm = { RevragIntegrationManager.trackFormSubmission("payment") },
                onRageClick = {
                    RevragIntegrationManager.trackRageClick(
                        elementId = "btn_place_order",
                        x = 120,
                        y = 640,
                        count = 5,
                    )
                },
                onBack = { navController.popBackStack() },
            )
        }

        composable(route = AppDestination.Profile.route) {
            ProfileScreen(
                userId = userId.orEmpty(),
                onLogout = {
                    onLogout()
                    navController.navigate(AppDestination.Login.route) {
                        popUpTo(navController.graph.startDestinationId) { inclusive = true }
                    }
                },
                onBack = { navController.popBackStack() },
            )
        }
    }
}
