import { ConnectionState, Room } from 'livekit-client';
import { type RefObject } from 'react';
import type { TokenDetails } from '../../index.types';
export type UseVoiceAgentReturn = {
    initializeVoiceAgent: () => Promise<void>;
    isLoading: boolean;
    error: string | null;
    tokenDetails: TokenDetails | null;
    endCall: () => Promise<void>;
    room: Room;
    roomRef: RefObject<Room>;
    isMicMuted: boolean;
    dataTranscription: Record<string, any>;
    muteMic: () => void;
    unmuteMic: () => void;
    connectionState: ConnectionState;
    cleanup: () => void;
    clearDataReceived: () => void;
    getPopupDescription: () => Promise<string>;
};
//# sourceMappingURL=voiceAgent.types.d.ts.map