'use strict';

const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  shell,
  clipboard,
  Notification
} = require('electron');

const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');

const SettingsManager = require('./services/settingsManager');
const CookieManager = require('./services/cookieManager');
const YtDlpService = require('./services/ytDlpService');
const DownloadQueue = require('./services/downloadQueue');
const HistoryManager = require('./services/historyManager');

let mainWindow;
let settings;
let cookies;
let ytDlp;
let queue;
let history;
let engineCache = null;

app.setName('YouTube Downloader');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function send(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function notify(title, body) {
  if (!settings.get().notifications || !Notification.isSupported()) return;
  if (mainWindow && mainWindow.isFocused()) return;

  const note = new Notification({ title, body, silent: false });
  note.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  note.show();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 980,
    minHeight: 680,
    backgroundColor: '#0b0f1c',
    title: 'YouTube Downloader',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Never navigate the app window away; open links in the system browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', event => event.preventDefault());

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function resolveCookieDefaults() {
  const current = settings.get();

  if (current.cookieSource === null) {
    const status = await cookies.status();

    await settings.update({
      cookieSource: status.state === 'valid' ? 'file' : 'none'
    });
  }
}

app.whenReady().then(async () => {
  settings = new SettingsManager(app.getPath('userData'));
  await settings.load();

  cookies = new CookieManager(app.getPath('userData'));
  await cookies.initialize();

  await resolveCookieDefaults();

  history = new HistoryManager(app.getPath('userData'));
  await history.load();

  ytDlp = new YtDlpService(
    () => settings.get(),
    () => cookies.getCookiePath()
  );

  queue = new DownloadQueue(ytDlp, () => settings.get(), send, {
    onJobDone: job => {
      const entry = history.add(job);
      send('history:added', entry);
    },

    onBlocked: info => {
      notify(
        'یوتیوب دانلود را محدود کرد',
        info.auto
          ? 'برنامه بعد از چند دقیقه خودکار ادامه می‌دهد.'
          : 'برای ادامه، صف را دستی از سر بگیرید.'
      );
    },

    onIdle: ({ done }) => {
      notify('دانلودها تمام شد', `${done} فایل با موفقیت دانلود شد.`);
    },

    onStats: stats => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      mainWindow.setProgressBar(stats.pending > 0 ? Math.min(1, stats.overall) : -1);
    },

    onPersist: list => history.saveQueue(list)
  });

  queue.restore(await history.loadQueue());

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch(error => {
  dialog.showErrorBox('Startup error', error.message);
});

/* ------------------------------------------------------------------ */
/* IPC helpers                                                         */
/* ------------------------------------------------------------------ */

function handle(channel, fn) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return await fn(...args);
    } catch (error) {
      // Re-throw with a clean message so the renderer shows readable text.
      throw new Error(error?.message || String(error));
    }
  });
}

async function engineStatus(force = false) {
  if (!force && engineCache && Date.now() - engineCache.at < 30_000) {
    return engineCache.value;
  }

  const value = await ytDlp.checkEngine();
  engineCache = { at: Date.now(), value };

  return value;
}

async function reveal(file) {
  if (file && fsSync.existsSync(file)) {
    shell.showItemInFolder(file);
    return { ok: true };
  }

  await fs.mkdir(settings.get().downloadDir, { recursive: true });
  await shell.openPath(settings.get().downloadDir);

  return { ok: false, missing: true };
}

/* ------------------------------------------------------------------ */
/* IPC                                                                 */
/* ------------------------------------------------------------------ */

handle('app:get-state', async () => ({
  settings: settings.get(),
  cookieStatus: await cookies.status(),
  engine: await engineStatus(),
  platform: process.platform
}));

handle('app:refresh-engine', () => engineStatus(true));

handle('app:fetch-info', url => ytDlp.fetchInfo(String(url || '').trim()));

handle('app:subtitle-options', url => ytDlp.fetchSubtitleOptions(url));

handle('app:update-engine', async () => {
  const result = await ytDlp.updateEngine();
  engineCache = null;
  return result;
});

handle('app:test-cookies', () => ytDlp.testCookies());

handle('app:choose-cookies', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import YouTube cookies',
    properties: ['openFile'],
    filters: [{ name: 'Cookie files', extensions: ['txt', 'json'] }]
  });

  if (result.canceled || !result.filePaths[0]) return { canceled: true };

  const imported = await cookies.importFile(result.filePaths[0]);

  // Importing a file implies the user wants to use it.
  const updated = await settings.update({ cookieSource: 'file' });

  return { ...imported, settings: updated };
});

handle('app:clear-cookies', async () => {
  const status = await cookies.clear();

  if (settings.get().cookieSource === 'file') {
    await settings.update({ cookieSource: 'none' });
  }

  return { status, settings: settings.get() };
});

handle('app:choose-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory']
  });

  if (result.canceled || !result.filePaths[0]) return { canceled: true };

  return settings.update({ downloadDir: result.filePaths[0] });
});

handle('app:choose-ffmpeg', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'FFmpeg',
    properties: ['openFile', 'openDirectory']
  });

  if (result.canceled || !result.filePaths[0]) return { canceled: true };

  const updated = await settings.update({ ffmpegPath: result.filePaths[0] });
  engineCache = null;

  return updated;
});

handle('app:update-settings', async patch => {
  const updated = await settings.update(patch);

  if ('ffmpegPath' in (patch || {}) || 'ytDlpPath' in (patch || {})) {
    engineCache = null;
  }

  queue.pump();

  return updated;
});

handle('app:read-clipboard', () => {
  const text = clipboard.readText().trim();

  return /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i.test(text)
    ? text.split(/\s+/)[0]
    : null;
});

handle('app:open-downloads', async () => {
  await fs.mkdir(settings.get().downloadDir, { recursive: true });
  return shell.openPath(settings.get().downloadDir);
});

handle('app:open-cookie-folder', () => shell.openPath(cookies.getCookieDirectory()));

/* Queue */

handle('download:start', items => queue.enqueue(items));
handle('download:cancel', id => queue.cancel(id));
handle('download:retry', id => queue.retry(id || null));
handle('download:resume', () => queue.resume(false));
handle('download:pause-all', () => queue.pauseAll());
handle('download:remove', id => queue.remove(id));
handle('download:clear-finished', () => queue.clearFinished());
handle('download:get-queue', () => queue.getSnapshot());
handle('download:reveal', id => reveal(queue.getJob(id)?.file));

/* History */

handle('history:list', () => history.list());
handle('history:remove', id => history.remove(id));
handle('history:clear', () => history.clear());
handle('history:reveal', id => reveal(history.get(id)?.file));

/* ------------------------------------------------------------------ */
/* Lifecycle                                                           */
/* ------------------------------------------------------------------ */

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (!queue) return;

  // Save unfinished jobs synchronously before cancelling them.
  try {
    fsSync.writeFileSync(history.queueFile, JSON.stringify(queue.serialize()));
    fsSync.writeFileSync(history.file, JSON.stringify(history.list()));
  } catch {
    /* best effort */
  }

  queue.cancelAll();
});
