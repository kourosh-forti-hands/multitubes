import { useState, useEffect, useCallback } from 'react';
import { usePlayback } from '../contexts/PlaybackContext';
import type { VideoSession } from '../types';

interface SessionDialogProps {
  mode: 'save' | 'load';
  isOpen: boolean;
  onClose: () => void;
}

export default function SessionDialog({ mode, isOpen, onClose }: SessionDialogProps) {
  const { videos, addVideo, clearVideos } = usePlayback();

  // Save mode state
  const [sessionName, setSessionName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load mode state
  const [sessions, setSessions] = useState<VideoSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Reset state when dialog opens/closes or mode changes
  useEffect(() => {
    if (isOpen) {
      setSessionName('');
      setSaveMessage(null);
      setError('');
      setConfirmDeleteId(null);
    }
  }, [isOpen, mode]);

  // Fetch sessions list when load mode opens
  useEffect(() => {
    if (isOpen && mode === 'load') {
      fetchSessions();
    }
  }, [isOpen, mode]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const fetchSessions = async () => {
    setLoadingSessions(true);
    setError('');
    try {
      const list = await window.electronAPI.sessions.list();
      setSessions(list);
    } catch {
      setError('Failed to load sessions');
    } finally {
      setLoadingSessions(false);
    }
  };

  const handleSave = useCallback(async () => {
    const name = sessionName.trim();
    if (!name || saving) return;

    setSaving(true);
    setSaveMessage(null);
    try {
      await window.electronAPI.sessions.save({
        name,
        videos: videos.map((v) => ({ url: v.url, videoId: v.videoId, title: v.title })),
      });
      setSaveMessage({ type: 'success', text: `Session "${name}" saved` });
      setSessionName('');
    } catch {
      setSaveMessage({ type: 'error', text: 'Failed to save session' });
    } finally {
      setSaving(false);
    }
  }, [sessionName, saving, videos]);

  const handleLoad = useCallback(async (id: string) => {
    if (loadingId) return;
    setLoadingId(id);
    setError('');
    try {
      const session = await window.electronAPI.sessions.load(id);
      if (!session) {
        setError('Session not found');
        return;
      }
      clearVideos();
      const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;
      for (const video of session.videos) {
        if (!VIDEO_ID_PATTERN.test(video.videoId)) {
          console.warn(`Skipping invalid video ID: ${video.videoId}`);
          continue;
        }
        addVideo({ url: video.url, videoId: video.videoId, title: video.title, thumbnail: '' });
      }
      onClose();
    } catch {
      setError('Failed to load session');
    } finally {
      setLoadingId(null);
    }
  }, [loadingId, clearVideos, addVideo, onClose]);

  const handleDelete = useCallback(async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setError('');
    try {
      const ok = await window.electronAPI.sessions.delete(id);
      if (ok) {
        setSessions((prev) => prev.filter((s) => s.id !== id));
      } else {
        setError('Failed to delete session');
      }
    } catch {
      setError('Failed to delete session');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }, [deletingId]);

  if (!isOpen) return null;

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg mx-4 rounded-xl bg-white shadow-2xl dark:bg-gray-800 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {mode === 'save' ? 'Save Session' : 'Load Session'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-300 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4">
          {mode === 'save' ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="session-name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Session Name
                </label>
                <input
                  id="session-name"
                  type="text"
                  value={sessionName}
                  onChange={(e) => {
                    setSessionName(e.target.value);
                    if (saveMessage) setSaveMessage(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  placeholder="My playlist..."
                  autoFocus
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:placeholder-gray-500 dark:focus:border-blue-400 dark:focus:ring-blue-400"
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {videos.length} video{videos.length !== 1 ? 's' : ''} will be saved
              </p>
              {saveMessage && (
                <p className={`text-sm ${saveMessage.type === 'success' ? 'text-green-600 dark:text-green-400' : 'text-red-500 dark:text-red-400'}`}>
                  {saveMessage.text}
                </p>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={!sessionName.trim() || saving || videos.length === 0}
                className="w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {saving ? 'Saving...' : 'Save Session'}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {error && (
                <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
              )}

              {loadingSessions ? (
                <div className="flex items-center justify-center py-8">
                  <svg className="animate-spin h-6 w-6 text-gray-400" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-gray-500 dark:text-gray-400">No saved sessions</p>
                  <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">Save a session first to see it here</p>
                </div>
              ) : (
                <ul className="max-h-80 space-y-2 overflow-y-auto">
                  {sessions.map((session) => (
                    <li
                      key={session.id}
                      className="rounded-lg border border-gray-200 p-3 dark:border-gray-700"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                            {session.name}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                            {session.videos.length} video{session.videos.length !== 1 ? 's' : ''} &middot; {formatDate(session.updatedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          {confirmDeleteId === session.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDelete(session.id)}
                                disabled={deletingId === session.id}
                                className="rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50"
                              >
                                {deletingId === session.id ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded px-2 py-1 text-xs text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleLoad(session.id)}
                                disabled={loadingId !== null}
                                className="rounded px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/20 transition-colors disabled:opacity-50"
                              >
                                {loadingId === session.id ? 'Loading...' : 'Load'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(session.id)}
                                disabled={deletingId !== null}
                                className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                                title="Delete session"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
