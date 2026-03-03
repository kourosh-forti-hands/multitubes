import { contextBridge, ipcRenderer } from 'electron';

export interface VideoSession {
  schemaVersion: number;
  id: string;
  name: string;
  videos: Array<{ url: string; videoId: string; title: string }>;
  createdAt: string;
  updatedAt: string;
}

contextBridge.exposeInMainWorld('electronAPI', {
  sessions: {
    list: (): Promise<VideoSession[]> => ipcRenderer.invoke('sessions:list'),
    save: (session: { name: string; videos: Array<{ url: string; videoId: string; title: string }> }): Promise<VideoSession> =>
      ipcRenderer.invoke('sessions:save', session),
    load: (id: string): Promise<VideoSession | null> => ipcRenderer.invoke('sessions:load', id),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke('sessions:delete', id),
  },
});
