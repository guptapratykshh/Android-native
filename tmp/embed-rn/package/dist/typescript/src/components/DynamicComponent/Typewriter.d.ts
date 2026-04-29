import { type TextStyle, type ViewStyle } from 'react-native';
interface TypewriterProps {
    lines: string[];
    typingSpeed?: number;
    pauseDuration?: number;
    containerStyle?: ViewStyle;
    textStyle?: TextStyle;
    cursorStyle?: ViewStyle;
    showCursor?: boolean;
    onViewClose?: (flag: boolean) => void;
    viewCloseDelay?: number;
}
declare const Typewriter: ({ lines: linesProp, typingSpeed, pauseDuration, containerStyle, textStyle, cursorStyle, showCursor, onViewClose, viewCloseDelay, }: TypewriterProps) => import("react/jsx-runtime").JSX.Element;
export default Typewriter;
//# sourceMappingURL=Typewriter.d.ts.map