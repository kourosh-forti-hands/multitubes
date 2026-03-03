import React, { createContext, useContext, useState, useRef, useCallback } from 'react';
import type { VideoInfo } from '../types';

interface PlaybackContextValue {
  videos: VideoInfo[];
  addVideo: (video: VideoInfo) => void;
  removeVideo: (videoId: string) => void;
  clearVideos: () => void;
  globalPlaying: boolean;
  setGlobalPlaying: (playing: boolean) => void;
  globalVolume: number;
  setGlobalVolume: (vol: number) => void;
  globalMuted: boolean;
  setGlobalMuted: (muted: boolean) => void;
  playerRefs: React.MutableRefObject<Map<string, any>>;
  registerPlayer: (videoId: string, player: any) => void;
  unregisterPlayer: (videoId: string) => void;
}

const PlaybackContext = createContext<PlaybackContextValue | null>(null);

export function PlaybackProvider({ children }: { children: React.ReactNode }) {
  const [videos, setVideos] = useState<VideoInfo[]>([]);
  const [globalPlaying, setGlobalPlaying] = useState(false);
  const [globalVolume, setGlobalVolume] = useState(100);
  const [globalMuted, setGlobalMuted] = useState(false);
  const playerRefs = useRef<Map<string, any>>(new Map());

  const addVideo = useCallback((video: VideoInfo) => {
    setVideos((prev) => {
      if (prev.some((v) => v.videoId === video.videoId)) return prev;
      return [...prev, video];
    });
  }, []);

  const removeVideo = useCallback((videoId: string) => {
    setVideos((prev) => prev.filter((v) => v.videoId !== videoId));
    playerRefs.current.delete(videoId);
  }, []);

  const clearVideos = useCallback(() => {
    setVideos([]);
    playerRefs.current.clear();
  }, []);

  const registerPlayer = useCallback((videoId: string, player: any) => {
    playerRefs.current.set(videoId, player);
  }, []);

  const unregisterPlayer = useCallback((videoId: string) => {
    playerRefs.current.delete(videoId);
  }, []);

  const value: PlaybackContextValue = {
    videos,
    addVideo,
    removeVideo,
    clearVideos,
    globalPlaying,
    setGlobalPlaying,
    globalVolume,
    setGlobalVolume,
    globalMuted,
    setGlobalMuted,
    playerRefs,
    registerPlayer,
    unregisterPlayer,
  };

  return (
    <PlaybackContext.Provider value={value}>
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback(): PlaybackContextValue {
  const ctx = useContext(PlaybackContext);
  if (!ctx) {
    throw new Error('usePlayback must be used within a PlaybackProvider');
  }
  return ctx;
}
