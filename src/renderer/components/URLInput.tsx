import React, { useState, useCallback } from 'react';
import { extractVideoId, fetchVideoMetadata } from '../utils/youtube';
import { usePlayback } from '../contexts/PlaybackContext';

export default function URLInput() {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { addVideo } = usePlayback();

  const processUrl = useCallback(
    async (rawUrl: string): Promise<boolean> => {
      const url = rawUrl.trim();
      if (!url) return false;

      const videoId = extractVideoId(url);
      if (!videoId) return false;

      const metadata = await fetchVideoMetadata(videoId);
      addVideo({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        videoId,
        title: metadata?.title ?? 'Unknown Video',
        thumbnail: metadata?.thumbnail ?? '',
      });
      return true;
    },
    [addVideo],
  );

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || loading) return;

    setError('');
    setLoading(true);

    try {
      const lines = input.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 20);
      const results = await Promise.all(lines.map(processUrl));

      if (results.every((ok) => !ok)) {
        setError(lines.length > 1 ? 'No valid YouTube URLs found' : 'Invalid YouTube URL');
      } else {
        setInput('');
      }
    } finally {
      setLoading(false);
    }
  }, [input, loading, processUrl]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="w-full px-4 py-2 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={handleKeyDown}
          placeholder="Paste YouTube URL here..."
          maxLength={5000}
          disabled={loading}
          className={`flex-1 px-3 py-2 rounded-lg text-sm bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 border outline-none transition-colors focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 disabled:opacity-50 ${
            error
              ? 'border-red-500 dark:border-red-400'
              : 'border-gray-300 dark:border-gray-600'
          }`}
        />
        <button
          onClick={handleSubmit}
          disabled={loading || !input.trim()}
          className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap flex items-center gap-2"
        >
          {loading && (
            <svg
              className="animate-spin h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          )}
          Add Video
        </button>
      </div>
      {error && (
        <p className="mt-1 text-xs text-red-500 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
