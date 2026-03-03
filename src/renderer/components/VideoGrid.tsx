import { useMemo } from 'react';
import { usePlayback } from '../contexts/PlaybackContext';
import { calculateGrid } from '../utils/gridCalculator';
import VideoPlayer from './VideoPlayer';

export default function VideoGrid() {
  const { videos, removeVideo } = usePlayback();

  const { columns } = useMemo(
    () => calculateGrid(videos.length),
    [videos.length],
  );

  if (videos.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <p className="text-lg">Add YouTube videos to get started</p>
      </div>
    );
  }

  return (
    <div
      className="flex-1 overflow-auto p-2"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${columns}, 1fr)`,
        gap: '0.5rem',
        transition: 'all 0.3s ease',
      }}
    >
      {videos.map((video) => (
        <div
          key={video.videoId}
          className="w-full"
          style={{ aspectRatio: '16 / 9', transition: 'all 0.3s ease' }}
        >
          <VideoPlayer
            videoId={video.videoId}
            onRemove={() => removeVideo(video.videoId)}
          />
        </div>
      ))}
    </div>
  );
}
