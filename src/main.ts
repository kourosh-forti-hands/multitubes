import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { promises as fsp } from 'node:fs';

// ---- GPU workaround for macOS white-screen rendering issue ----
app.disableHardwareAcceleration();

// ---- Inline Squirrel Handling (replaces electron-squirrel-startup) ----

if (process.platform === 'win32') {
  const squirrelCmd = process.argv[1];
  if (['--squirrel-install', '--squirrel-updated', '--squirrel-uninstall', '--squirrel-obsolete'].includes(squirrelCmd)) {
    app.quit();
  }
}

// ---- Security Helpers ----

const isDev = !!MAIN_WINDOW_VITE_DEV_SERVER_URL;

function validateSessionId(id: unknown): string {
  if (typeof id !== 'string' || !id || id.length > 200) {
    throw new Error('Invalid session ID');
  }
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    throw new Error('Invalid session ID format');
  }
  return id;
}

function getSafeSessionPath(id: string): string {
  const dir = getSessionsDir();
  const filePath = path.join(dir, `${id}.json`);
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(dir) + path.sep)) {
    throw new Error('Path traversal detected');
  }
  return resolved;
}

// ---- Session Directory ----

let mainWindow: BrowserWindow | null = null;

const getSessionsDir = (): string => {
  const dir = path.join(app.getPath('userData'), 'sessions');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return dir;
};

// ---- Window Creation ----

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'MultiTubes',
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
    },
  });

  // ---- CSP Header ----
  // Only apply CSP to our own app pages, not to YouTube iframe content.
  // Applying CSP to YouTube's responses would block its video streams
  // from *.googlevideo.com and scripts from its CDN domains.
  mainWindow.webContents.session.webRequest.onHeadersReceived((details, callback) => {
    const url = details.url;
    const isOurApp = url.startsWith('http://localhost:') || url.startsWith('file://');
    if (!isOurApp) {
      callback({ cancel: false });
      return;
    }
    const csp = isDev
      ? "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.youtube.com; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://localhost:* http://localhost:*; frame-src https://www.youtube.com https://www.youtube-nocookie.com; img-src 'self' https://img.youtube.com https://i.ytimg.com data:; media-src https://www.youtube.com;"
      : "default-src 'self'; script-src 'self' https://www.youtube.com; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube.com https://www.youtube-nocookie.com; img-src 'self' https://img.youtube.com https://i.ytimg.com data:; media-src https://www.youtube.com;";
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        'Content-Security-Policy': [csp],
      },
    });
  });

  // ---- Permission Handler ----
  mainWindow.webContents.session.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ['fullscreen'];
    callback(allowed.includes(permission));
  });

  // ---- Navigation Guards ----
  const allowedOrigins = ['https://www.youtube.com', 'https://www.youtube-nocookie.com'];

  mainWindow.webContents.on('will-navigate', (event, url) => {
    const parsed = new URL(url);
    if (isDev && parsed.hostname === 'localhost') return;
    if (parsed.protocol === 'file:') return;
    if (!allowedOrigins.includes(parsed.origin)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const parsed = new URL(url);
    if (!allowedOrigins.includes(parsed.origin)) {
      return { action: 'deny' };
    }
    return { action: 'deny' };
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    const loadWithRetry = async (retries = 10, delay = 1000) => {
      for (let i = 0; i < retries; i++) {
        try {
          await mainWindow!.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
          return;
        } catch {
          if (i < retries - 1) {
            await new Promise((r) => setTimeout(r, delay));
          }
        }
      }
    };
    loadWithRetry();
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }
};

// ---- IPC Handlers for Session Management ----

ipcMain.handle('sessions:list', async () => {
  const dir = getSessionsDir();
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  const files = (await fsp.readdir(dir)).filter(f => f.endsWith('.json'));
  const sessions = [];
  for (const file of files) {
    try {
      const filePath = path.join(dir, file);
      const stat = await fsp.stat(filePath);
      if (!stat.isFile() || stat.size > 1024 * 1024) continue;
      const content = await fsp.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(content);
      if (parsed && typeof parsed.id === 'string' && typeof parsed.name === 'string') {
        sessions.push(parsed);
      }
    } catch { /* skip corrupt files */ }
  }
  return sessions.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
});

ipcMain.handle('sessions:save', async (_event, session: unknown) => {
  if (!session || typeof session !== 'object') {
    throw new Error('Invalid session: must be a non-null object');
  }
  const sess = session as Record<string, unknown>;

  if (typeof sess.name !== 'string' || !sess.name.trim() || sess.name.trim().length > 200) {
    throw new Error('Invalid session name: must be a non-empty string, max 200 chars');
  }
  const name = sess.name.trim();

  if (!Array.isArray(sess.videos) || sess.videos.length > 500) {
    throw new Error('Invalid videos: must be an array with max 500 entries');
  }

  for (const v of sess.videos) {
    if (!v || typeof v !== 'object') {
      throw new Error('Invalid video entry: must be an object');
    }
    if (typeof v.url !== 'string' || v.url.length > 2048) {
      throw new Error('Invalid video URL');
    }
    if (typeof v.videoId !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(v.videoId)) {
      throw new Error('Invalid video ID format');
    }
    if (typeof v.title !== 'string' || v.title.length > 500) {
      throw new Error('Invalid video title');
    }
  }

  const cleanVideos = sess.videos.map((v: any) => ({
    url: String(v.url).slice(0, 2048),
    videoId: String(v.videoId),
    title: String(v.title).slice(0, 500),
  }));

  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (!id) {
    throw new Error('Session name produces an empty ID after sanitization');
  }

  const dir = getSessionsDir();
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  const filePath = path.join(dir, `${id}.json`);
  const resolvedPath = path.resolve(filePath);
  if (!resolvedPath.startsWith(path.resolve(dir) + path.sep)) {
    throw new Error('Path traversal detected');
  }

  const now = new Date().toISOString();

  let existing: Record<string, unknown> | null = null;
  try {
    const stat = await fsp.stat(resolvedPath);
    if (stat.size > 1024 * 1024) throw new Error('Session file too large');
    const content = await fsp.readFile(resolvedPath, 'utf-8');
    existing = JSON.parse(content);
  } catch (err: any) {
    if (err.code !== 'ENOENT') {
      if (err.message === 'Session file too large') throw err;
    }
  }

  const data = {
    schemaVersion: 1,
    id,
    name,
    videos: cleanVideos,
    createdAt: (existing as any)?.createdAt || now,
    updatedAt: now,
  };
  await fsp.writeFile(resolvedPath, JSON.stringify(data, null, 2), { mode: 0o600 });
  return data;
});

ipcMain.handle('sessions:load', async (_event, id: unknown) => {
  const validId = validateSessionId(id);
  const resolvedPath = getSafeSessionPath(validId);
  try {
    const stat = await fsp.stat(resolvedPath);
    if (stat.size > 1024 * 1024) throw new Error('Session file too large');
    const content = await fsp.readFile(resolvedPath, 'utf-8');
    return JSON.parse(content);
  } catch (err: any) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
});

ipcMain.handle('sessions:delete', async (_event, id: unknown) => {
  const validId = validateSessionId(id);
  const resolvedPath = getSafeSessionPath(validId);
  try {
    await fsp.unlink(resolvedPath);
    return true;
  } catch (err: any) {
    if (err.code === 'ENOENT') return false;
    throw err;
  }
});

// ---- App Lifecycle ----

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
