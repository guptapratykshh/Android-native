package ai.revrag.embed.android.utils

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat

const val PERMISSION_REQUEST_CODE = 1001

/**
 * Microphone permission helper.
 * Mirrors checkPermissions() from the React Native SDK's utils/permision.ts.
 */
object PermissionHelper {

    fun hasMicPermission(context: Context): Boolean =
        ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED

    /**
     * Simple request via legacy API (for Activities that don't use the result launcher).
     * Use [requestMicPermission(activity, onResult)] when a callback is needed.
     */
    fun requestMicPermission(activity: Activity) {
        ActivityCompat.requestPermissions(
            activity,
            arrayOf(Manifest.permission.RECORD_AUDIO),
            PERMISSION_REQUEST_CODE
        )
    }

    /**
     * Requests mic permission and delivers the result to [onResult].
     * When the permission is already granted, [onResult] is called immediately with true.
     * For AppCompatActivity, uses the Activity Result API launcher;
     * for plain Activity, falls back to the legacy API and returns immediately
     * (the caller must handle onRequestPermissionsResult themselves).
     */
    fun requestMicPermission(activity: Activity, onResult: (Boolean) -> Unit) {
        if (hasMicPermission(activity)) {
            onResult(true)
            return
        }

        if (activity is ComponentActivity) {
            var launcher: ActivityResultLauncher<String>? = null
            launcher = activity.registerForActivityResult(
                ActivityResultContracts.RequestPermission()
            ) { granted ->
                onResult(granted)
            }
            launcher.launch(Manifest.permission.RECORD_AUDIO)
        } else {
            ActivityCompat.requestPermissions(
                activity,
                arrayOf(Manifest.permission.RECORD_AUDIO),
                PERMISSION_REQUEST_CODE
            )
            // Caller must handle onRequestPermissionsResult; return current state immediately.
            onResult(false)
        }
    }

    fun isPermissionGranted(grantResults: IntArray): Boolean =
        grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED

    // ─── Bluetooth permission (API 31+) ──────────────────────────────────────

    /**
     * Returns true if BLUETOOTH_CONNECT is granted (or the device is pre-API-31 where
     * the permission did not exist as a runtime permission).
     */
    fun hasBluetoothPermission(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.BLUETOOTH_CONNECT
        ) == PackageManager.PERMISSION_GRANTED
    }

    /**
     * Requests BLUETOOTH_CONNECT permission on API 31+ and delivers the result via [onResult].
     * On older APIs [onResult] is called immediately with true (permission not needed at runtime).
     */
    fun requestBluetoothPermission(activity: Activity, onResult: (Boolean) -> Unit) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            onResult(true)
            return
        }
        if (hasBluetoothPermission(activity)) {
            onResult(true)
            return
        }
        if (activity is ComponentActivity) {
            activity.registerForActivityResult(
                ActivityResultContracts.RequestPermission()
            ) { granted -> onResult(granted) }
                .launch(Manifest.permission.BLUETOOTH_CONNECT)
        } else {
            ActivityCompat.requestPermissions(
                activity,
                arrayOf(Manifest.permission.BLUETOOTH_CONNECT),
                PERMISSION_REQUEST_CODE
            )
            onResult(false)
        }
    }
}
