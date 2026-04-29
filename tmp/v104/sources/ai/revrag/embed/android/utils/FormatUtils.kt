package ai.revrag.embed.android.utils

/**
 * Formats a duration in seconds as "MM:SS".
 * @param seconds Total elapsed seconds (non-negative).
 * @return A string in "MM:SS" format, e.g. "03:45".
 */
internal fun formatDuration(seconds: Int): String {
    val m = seconds / 60
    val s = seconds % 60
    return "%02d:%02d".format(m, s)
}
