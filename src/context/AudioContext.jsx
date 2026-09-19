import { createContext, useContext, useState, useCallback } from 'react';
import { playSound } from '../lib/sounds';

const AudioContext = createContext(null);

export const AudioProvider = ({ children }) => {
  const [muted, setMuted] = useState(false);
  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const play = useCallback((name) => {
    if (!muted) playSound(name);
  }, [muted]);
  return <AudioContext.Provider value={{ muted, toggleMute, play }}>{children}</AudioContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAudio = () => useContext(AudioContext);