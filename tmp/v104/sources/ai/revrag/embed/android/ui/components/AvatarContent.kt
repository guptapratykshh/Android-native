package ai.revrag.embed.android.ui.components

import ai.revrag.embed.android.constants.IconUrls
import ai.revrag.embed.core.api.models.WidgetConfig
import coil.compose.SubcomposeAsyncImage
import coil.request.ImageRequest
import com.airbnb.lottie.compose.LottieAnimation
import com.airbnb.lottie.compose.LottieCompositionSpec
import com.airbnb.lottie.compose.LottieConstants
import com.airbnb.lottie.compose.rememberLottieComposition
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext

/**
 * Renders the FAB avatar based on agentAvatar config:
 *   "lottie"  → Lottie JSON animation from avatarUrl
 *   "image"   → SubcomposeAsyncImage (Coil) from avatarImage, with Lottie fallback
 *   default   → AMPLIFY_ANIMATION Lottie (matches React Native fallback)
 *
 * Mirrors iOS AvatarContent: shows lottieAmplify() for the loading and error phases so
 * the button always has visible content (never blank).
 */
@Composable
internal fun AvatarContent(config: WidgetConfig?) {
    val avatarType  = config?.agentAvatar?.avatarType
    val avatarUrl   = config?.agentAvatar?.avatarUrl ?: ""
    val avatarImage = config?.agentAvatar?.avatarImage ?: ""

    when {
        avatarType == "lottie" && avatarUrl.isNotBlank() -> {
            println("[AvatarContent] rendering Lottie url=$avatarUrl")
            LottieAvatar(url = avatarUrl)
        }

        avatarType == "image" && avatarImage.isNotBlank() -> {
            println("[AvatarContent] avatarType=image avatarImage=$avatarImage")
            val context = LocalContext.current
            val imageRequest = ImageRequest.Builder(context)
                .data(avatarImage)
                .crossfade(true)
                .listener(
                    onSuccess = { _, _ -> println("[AvatarContent] image loaded OK: $avatarImage") },
                    onError   = { _, result -> println("[AvatarContent] image FAILED: ${result.throwable}") }
                )
                .build()

            SubcomposeAsyncImage(
                model              = imageRequest,
                contentDescription = "Agent avatar",
                contentScale       = ContentScale.Crop,
                modifier           = Modifier
                    .fillMaxSize()
                    .clip(CircleShape)
                    .background(Color.Transparent),
                loading = { LottieAvatar(url = IconUrls.AMPLIFY_ANIMATION) },
                error   = { LottieAvatar(url = IconUrls.AMPLIFY_ANIMATION) }
            )
        }

        else -> {
            LottieAvatar(url = avatarUrl.ifBlank { IconUrls.AMPLIFY_ANIMATION })
        }
    }
}

/** Shared Lottie animation composable used for avatar and fallback states. */
@Composable
private fun LottieAvatar(url: String) {
    val composition by rememberLottieComposition(LottieCompositionSpec.Url(url))
    LottieAnimation(
        composition = composition,
        iterations  = LottieConstants.IterateForever,
        modifier    = Modifier.fillMaxSize()
    )
}
