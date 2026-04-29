import type { ApiResponse, RegisterRequest, TokenDetails, UpdateDataRequest } from './api/types/embed.api.types';
import { EmbedButton } from './components/Embed/EmbedButton';
import type { EmbedButtonInset } from './components/styles/EmbedButton.style';
import type { EmbedButtonContinuity, EmbedButtonDelayPolicy, EmbedButtonGroupConfig, EmbedButtonVisibilityConfig } from './context/EmbedProvider';
import EmbedProvider from './context/EmbedProvider';
import type { AgentConnectedData, AgentDisconnectedData, PopupMessageVisibleData } from './events/embed.event';
import Embed, { AgentEvent, EventKeys } from './events/embed.event';
import { useInitialize } from './hooks/initialize';
import type { UseInitializeProps } from './hooks/types/initialize.types';
import type { UseVoiceAgentReturn } from './hooks/types/voiceAgent.types';
import { checkPermissions } from './utils/permision';
export { AgentEvent, checkPermissions, Embed, EmbedButton, EventKeys as EmbedEventKeys, EmbedProvider, useInitialize, };
export type { AgentConnectedData, AgentDisconnectedData, ApiResponse, EmbedButtonContinuity, EmbedButtonDelayPolicy, EmbedButtonGroupConfig, EmbedButtonInset, EmbedButtonVisibilityConfig, PopupMessageVisibleData, RegisterRequest, TokenDetails, UpdateDataRequest, UseInitializeProps, UseVoiceAgentReturn, };
//# sourceMappingURL=index.d.ts.map