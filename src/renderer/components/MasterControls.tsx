import React from 'react';
import { usePlayback } from '../contexts/PlaybackContext';

export default function MasterControls() {
  const {
    videos,
    globalPlaying,
    setGlobalPlaying,
    globalVolume,
    setGlobalVolume,
    globalMuted,
    setGlobalMuted,
    playerRefs,
  } = usePlayback();

  if (videos.length === 0) return null;

  const handlePlayPause = () => {
    playerRefs.current.forEach((player) => {
      try {
        if (globalPlaying) {
          player.pauseVideo();
        } else {
          player.playVideo();
        }
      } catch {
        // player not ready
      }
    });
    setGlobalPlaying(!globalPlaying);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = Number(e.target.value);
    setGlobalVolume(vol);
    playerRefs.current.forEach((player) => {
      try {
        player.setVolume(vol);
      } catch {
        // player not ready
      }
    });
  };

  const handleMuteToggle = () => {
    const shouldMute = !globalMuted;
    setGlobalMuted(shouldMute);
    playerRefs.current.forEach((player) => {
      try {
        if (shouldMute) {
          player.mute();
        } else {
          player.unMute();
        }
      } catch {
        // player not ready
      }
    });
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-14 border-t border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-900">
      <div className="mx-auto flex h-full max-w-4xl items-center justify-center gap-6">
        {/* Play / Pause All */}
        <button
          onClick={handlePlayPause}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white transition-colors hover:bg-blue-700 active:bg-blue-800"
          aria-label={globalPlaying ? 'Pause All' : 'Play All'}
        >
          {globalPlaying ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <rect x="4" y="3" width="4" height="14" rx="1" />
              <rect x="12" y="3" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6 3.5a1 1 0 0 1 1.53-.848l9 5.5a1 1 0 0 1 0 1.696l-9 5.5A1 1 0 0 1 6 14.5v-11z" />
            </svg>
          )}
        </button>

        {/* Master Volume Slider */}
        <div className="flex items-center gap-2">
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="shrink-0 text-gray-500 dark:text-gray-400"
          >
            <path d="M8 1.5a.5.5 0 0 1 .29.09l4 2.87A.5.5 0 0 1 12.5 5v6a.5.5 0 0 1-.21.41l-4 2.87A.5.5 0 0 1 7.5 14V2a.5.5 0 0 1 .5-.5z" />
          </svg>
          <input
            type="range"
            min={0}
            max={100}
            value={globalVolume}
            onChange={handleVolumeChange}
            className="h-1.5 w-28 cursor-pointer appearance-none rounded-full bg-gray-300 accent-blue-600 dark:bg-gray-600"
            aria-label="Master volume"
          />
          <span className="w-8 text-xs tabular-nums text-gray-500 dark:text-gray-400">
            {globalVolume}
          </span>
        </div>

        {/* Mute / Unmute All */}
        <button
          onClick={handleMuteToggle}
          className="flex h-8 w-8 items-center justify-center rounded-md text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-100"
          aria-label={globalMuted ? 'Unmute All' : 'Mute All'}
        >
          {globalMuted ? (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 3a.5.5 0 0 1 .29.09L14 5.87V5.5a.5.5 0 0 1 .21-.41.5.5 0 0 1 .58 0 .5.5 0 0 1 .21.41V14.5a.5.5 0 0 1-.79.41L10.29 12.04A.5.5 0 0 1 10 12V3z" />
              <path d="M9.5 3v14a.5.5 0 0 1-.79.41l-4-2.87A.5.5 0 0 1 4.5 14V6a.5.5 0 0 1 .21-.41l4-2.87A.5.5 0 0 1 9.5 3z" />
              <path d="M15.35 7.65a.5.5 0 0 1 .7 0l1 1a.5.5 0 0 1 0 .7L16.41 10l.64.65a.5.5 0 0 1-.7.7l-1-1a.5.5 0 0 1 0-.7L15.99 10l-.64-.65a.5.5 0 0 1 0-.7z" />
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
              <path d="M9.5 3v14a.5.5 0 0 1-.79.41l-4-2.87A.5.5 0 0 1 4.5 14V6a.5.5 0 0 1 .21-.41l4-2.87A.5.5 0 0 1 9.5 3z" />
              <path d="M12.5 7a3 3 0 0 1 0 6" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M14.5 5a6 6 0 0 1 0 10" stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          )}
        </button>

        {/* Video count badge */}
        <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {videos.length} {videos.length === 1 ? 'video' : 'videos'}
        </span>
      </div>
    </div>
  );
}
