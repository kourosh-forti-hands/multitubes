import { useEffect } from 'react';
import { usePlayback } from '../contexts/PlaybackContext';

export default function useKeyboardShortcuts() {
  const {
    globalPlaying,
    setGlobalPlaying,
    globalVolume,
    setGlobalVolume,
    globalMuted,
    setGlobalMuted,
  } = usePlayback();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName ?? '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          setGlobalPlaying(!globalPlaying);
          break;
        case 'm':
        case 'M':
          setGlobalMuted(!globalMuted);
          break;
        case 'ArrowUp':
          e.preventDefault();
          setGlobalVolume(Math.min(globalVolume + 10, 100));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setGlobalVolume(Math.max(globalVolume - 10, 0));
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [globalPlaying, globalVolume, globalMuted, setGlobalPlaying, setGlobalVolume, setGlobalMuted]);
}
