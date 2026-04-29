/**
 * EmbedAudioWave — Waveform visualizer for the voice agent.
 *
 * Replaced the original implementation which used two JS-thread setInterval loops
 * and useNativeDriver:false (causing jank on iOS physical devices) with:
 *  - A single 500ms interval that only writes to a Reanimated shared value
 *    (no React state updates, no re-renders from audio polling)
 *  - Per-bar Reanimated useAnimatedStyle running on the UI thread (no JS thread animation)
 */
import { Room } from 'livekit-client';
import { type RefObject } from 'react';
interface WaveformVisualizerProps {
    roomRef: RefObject<Room>;
}
export declare const WaveformVisualizer: ({ roomRef }: WaveformVisualizerProps) => import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=EmbedAudioWave.d.ts.map