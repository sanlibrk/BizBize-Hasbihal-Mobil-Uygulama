import { createContext } from 'react';

// Only the current chat row supplies a menu; memory/media playback is unchanged elsewhere.
export const ChatMessageHold = createContext<(() => void) | undefined>(undefined);
