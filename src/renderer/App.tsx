import { useState } from 'react';
import { ThemeProvider } from './contexts/ThemeContext';
import { PlaybackProvider, usePlayback } from './contexts/PlaybackContext';
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts';
import NavBar from './components/NavBar';
import URLInput from './components/URLInput';
import VideoGrid from './components/VideoGrid';
import MasterControls from './components/MasterControls';
import SessionDialog from './components/SessionDialog';

function AppContent() {
  const [sessionMode, setSessionMode] = useState<'save' | 'load' | null>(null);
  const { videos } = usePlayback();
  useKeyboardShortcuts();

  return (
    <div className={`flex h-screen flex-col bg-gray-50 pt-12 dark:bg-gray-900 dark:text-gray-100 ${videos.length > 0 ? 'pb-14' : ''}`}>
      <NavBar
        onSaveSession={() => setSessionMode('save')}
        onLoadSession={() => setSessionMode('load')}
      />
      <URLInput />
      <VideoGrid />
      <MasterControls />
      {sessionMode && (
        <SessionDialog
          mode={sessionMode}
          isOpen={true}
          onClose={() => setSessionMode(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <PlaybackProvider>
        <AppContent />
      </PlaybackProvider>
    </ThemeProvider>
  );
}
