import { useMemo } from 'react';
import { usePlayback } from '../contexts/PlaybackContext';
import { calculateGrid } from '../utils/gridCalculator';
import VideoPlayer from './VideoPlayer';

export default function VideoGrid() {
  const { videos, removeVideo } = usePlayback();

  const { columns, rows } = useMemo(() => {
    const grid = calculateGrid(videos.length);
    return { columns: grid.columns, rows: Math.ceil(videos.length / grid.columns) };
  }, [videos.length]);

  if (videos.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p className="text-lg">Add YouTube videos to get started</p>
      </div>
    );
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div
        className="absolute inset-0 overflow-hidden p-2"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          gap: '0.5rem',
        }}
      >
        {videos.map((video) => (
          <div
            key={video.videoId}
            className="h-full w-full overflow-hidden"
          >
            <VideoPlayer
              videoId={video.videoId}
              onRemove={() => removeVideo(video.videoId)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
