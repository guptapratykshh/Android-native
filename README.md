# Revrag Android Demo (Compose)

This project is a multi-screen Android app that integrates the Revrag Android SDK end-to-end:

- SDK initialization in `Application.onCreate()`
- User identity via `USER_DATA`
- Floating agent button overlay with per-screen visibility rules
- Screen/navigation flow (`Login`, `Home`, `Product`, `Checkout`, `Profile`)
- Agent lifecycle listeners (`AGENT_CONNECTED`, `AGENT_DISCONNECTED`)
- Analytics events (`trackEvent`, `trackFormEvent`, `trackRageClick`, manual `ANALYTICS_DATA`)
- Logout cleanup (`clearStorageCache()`)

## Setup

1. Install Android Studio (latest stable).
2. Open this folder as a project.
3. Add your API key to `~/.gradle/gradle.properties`:

   ```properties
   REVRAG_API_KEY=your_actual_revrag_api_key
   ```

4. Sync Gradle and run on device/emulator (API 24+).

## What Was Implemented

- `app/build.gradle.kts`:
  - Compose + Navigation setup
  - `ai.revrag:embed-android:latest.release`
  - `BuildConfig.REVRAG_API_KEY` injection from Gradle properties
- `MyApplication`:
  - Calls SDK initialize once at startup
- `MainActivity`:
  - Multi-screen app host
  - Revrag floating button integration via `EmbedProviderComposable`
  - Visibility config with allow/exclude rules and checkout group continuity
  - Agent event registration/unregistration
- `RevragIntegrationManager`:
  - Wrapper for initialization, identity, events, analytics, and logout cache cleanup
- Screens:
  - `Login`, `Home`, `Product`, `Checkout`, `Profile`

## Implementation Plan (Next Steps)

1. **Compile + validate imports**
   - Build the app and confirm exact SDK package imports (SDK APIs can move across versions).
2. **Move auth to real backend**
   - Replace login demo input with your actual authenticated `app_user_id`.
3. **Production telemetry**
   - Map each analytics helper call to your real business events.
4. **Visibility policy tuning**
   - Adjust allowed/excluded screens and delay policy based on UX requirements.
5. **QA pass**
   - Validate runtime permission flow (mic/bluetooth), reconnect behavior, and logout/login account switching.

## Notes

- If API key is missing, the app logs an initialization warning and SDK does not start.
- The SDK already provides required manifest permissions via merge as documented.
