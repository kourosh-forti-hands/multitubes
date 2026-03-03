export interface VideoInfo {
  url: string;
  videoId: string;
  title: string;
  thumbnail: string;
}

export interface VideoSession {
  schemaVersion: number;
  id: string;
  name: string;
  videos: Array<{ url: string; videoId: string; title: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface ElectronAPI {
  sessions: {
    list: () => Promise<VideoSession[]>;
    save: (session: { name: string; videos: Array<{ url: string; videoId: string; title: string }> }) => Promise<VideoSession>;
    load: (id: string) => Promise<VideoSession | null>;
    delete: (id: string) => Promise<boolean>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

// YouTube IFrame API types
export interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
  getVideoUrl: () => string;
}

export interface YTPlayerEvent {
  target: YTPlayer;
  data: number;
}

export enum YTPlayerState {
  UNSTARTED = -1,
  ENDED = 0,
  PLAYING = 1,
  PAUSED = 2,
  BUFFERING = 3,
  CUED = 5,
}

declare global {
  interface Window {
    YT: {
      Player: new (
        element: string | HTMLElement,
        config: {
          videoId?: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (event: YTPlayerEvent) => void;
            onStateChange?: (event: YTPlayerEvent) => void;
            onError?: (event: YTPlayerEvent) => void;
          };
        },
      ) => YTPlayer;
      PlayerState: typeof YTPlayerState;
    };
    onYouTubeIframeAPIReady: () => void;
  }
}
