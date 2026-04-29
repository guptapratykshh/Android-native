import { Room } from 'livekit-client';
import { type RefObject } from 'react';
interface VoiceProps {
    url: string;
    token: string;
    onDisconnected: (data: string) => void;
    onConnected: (data: string) => void;
    roomRef: RefObject<Room>;
}
export interface VoiceRef {
    mute: () => void;
    unmute: () => void;
}
declare const Voice: (props: VoiceProps) => import("react/jsx-runtime").JSX.Element | null;
export default Voice;
//# sourceMappingURL=EmbedVoice.d.ts.map