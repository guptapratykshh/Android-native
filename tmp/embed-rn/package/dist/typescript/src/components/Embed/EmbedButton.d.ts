/**
 * @file EmbedButton.tsx
 * @description A customizable floating action button component for voice agent interactions.
 * Features: draggable, expandable, animated, with call controls and auto-trigger support.
 */
import { type EmbedButtonInset } from '../styles/EmbedButton.style';
export interface EmbedButtonProps {
    /** Optional inset from container edges (e.g. from EmbedProvider group config) */
    containerInset?: EmbedButtonInset;
}
/**
 * EmbedButton - Main voice agent floating action button
 *
 * @example
 * ```tsx
 * <EmbedButton />
 * <EmbedButton containerInset={{ right: 16, bottom: 24 }} />
 * ```
 */
export declare function EmbedButton({ containerInset }?: EmbedButtonProps): import("react/jsx-runtime").JSX.Element | null;
export default EmbedButton;
//# sourceMappingURL=EmbedButton.d.ts.map