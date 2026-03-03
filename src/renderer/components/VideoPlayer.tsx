import { useRef, useState, useEffect, useCallback } from 'react';
import { usePlayback } from '../contexts/PlaybackContext';
import { loadYouTubeAPI } from '../services/YouTubeAPILoader';

interface VideoPlayerProps {
  videoId: string;
  onRemove: () => void;
}

export default function VideoPlayer({ videoId, onRemove }: VideoPlayerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const { registerPlayer, unregisterPlayer, globalPlaying, globalVolume, globalMuted } =
    usePlayback();

  const [hovered, setHovered] = useState(false);
  const [playerState, setPlayerState] = useState(-1); // -1 = unstarted
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Initialize YT.Player on mount
  useEffect(() => {
    const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
    if (!VIDEO_ID_PATTERN.test(videoId)) return;
    if (!wrapperRef.current) return;

    let destroyed = false;

    // Create a disposable div for YT.Player to replace.
    // YT.Player replaces its target element with an iframe, which breaks
    // React's DOM management. Using a wrapper keeps React's div intact.
    const playerEl = document.createElement('div');
    playerEl.style.width = '100%';
    playerEl.style.height = '100%';
    wrapperRef.current.appendChild(playerEl);

    loadYouTubeAPI()
      .then(() => {
        if (destroyed) {
          playerEl.remove();
          return;
        }

        const player = new window.YT.Player(playerEl, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 0,
            modestbranding: 1,
            rel: 0,
          },
          events: {
            onReady: () => {
              if (destroyed) return;
              playerRef.current = player;
              registerPlayer(videoId, player);
              setReady(true);
            },
            onStateChange: (event: any) => {
              if (destroyed) return;
              setPlayerState(event.data);
            },
            onError: (event: any) => {
              if (destroyed) return;
              const codes: Record<number, string> = {
                2: 'Invalid video ID',
                5: 'HTML5 player error',
                100: 'Video not found',
                101: 'Embedding not allowed',
                150: 'Embedding not allowed',
              };
              setError(codes[event.data] ?? 'Unknown player error');
            },
          },
        });
      })
      .catch(() => {
        if (!destroyed) setError('Failed to load YouTube API');
      });

    return () => {
      destroyed = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // player already destroyed
        }
        playerRef.current = null;
      }
      // Clean up any remaining children in the wrapper
      if (wrapperRef.current) {
        wrapperRef.current.innerHTML = '';
      }
      unregisterPlayer(videoId);
    };
  }, [videoId, registerPlayer, unregisterPlayer]);

  // Sync with global playing state
  useEffect(() => {
    if (!ready || !playerRef.current) return;
    try {
      if (globalPlaying) {
        playerRef.current.playVideo();
      } else {
        playerRef.current.pauseVideo();
      }
    } catch {
      // player not ready
    }
  }, [globalPlaying, ready]);

  // Sync with global volume
  useEffect(() => {
    if (!ready || !playerRef.current) return;
    try {
      playerRef.current.setVolume(globalVolume);
      setVolume(globalVolume);
    } catch {
      // player not ready
    }
  }, [globalVolume, ready]);

  // Sync with global muted state
  useEffect(() => {
    if (!ready || !playerRef.current) return;
    try {
      if (globalMuted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
      }
      setMuted(globalMuted);
    } catch {
      // player not ready
    }
  }, [globalMuted, ready]);

  const togglePlay = useCallback(() => {
    if (!playerRef.current) return;
    try {
      const state = playerRef.current.getPlayerState();
      if (state === 1) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } catch {
      // player not ready
    }
  }, []);

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (!playerRef.current) return;
    try {
      playerRef.current.setVolume(val);
      if (val > 0 && muted) {
        playerRef.current.unMute();
        setMuted(false);
      }
    } catch {
      // player not ready
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    if (!playerRef.current) return;
    try {
      if (muted) {
        playerRef.current.unMute();
        setMuted(false);
      } else {
        playerRef.current.mute();
        setMuted(true);
      }
    } catch {
      // player not ready
    }
  }, [muted]);

  if (error) {
    return (
      <div className="relative flex h-full w-full items-center justify-center bg-black">
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-2 top-2 z-10 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
          title="Remove"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
        <p className="px-4 text-center text-sm text-red-400">{error}</p>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-black"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* YouTube player container — wrapper stays in React's tree */}
      <div ref={wrapperRef} className="h-full w-full" />

      {/* Remove button - always visible */}
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-2 top-2 z-20 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
        title="Remove"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {/* Controls overlay - shown on hover */}
      {hovered && ready && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-3 bg-black/60 px-3 py-2">
          {/* Play/Pause */}
          <button
            type="button"
            onClick={togglePlay}
            className="text-white hover:text-blue-400"
            title={playerState === 1 ? 'Pause' : 'Play'}
          >
            {playerState === 1 ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <rect x="6" y="4" width="4" height="16" />
                <rect x="14" y="4" width="4" height="16" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <polygon points="5,3 19,12 5,21" />
              </svg>
            )}
          </button>

          {/* Mute toggle */}
          <button
            type="button"
            onClick={toggleMute}
            className="text-white hover:text-blue-400"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted || volume === 0 ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>

          {/* Volume slider */}
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={handleVolumeChange}
            className="h-1 w-20 cursor-pointer accent-blue-500"
            title={`Volume: ${volume}%`}
          />
        </div>
      )}
    </div>
  );
}
