'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('downloader', {
  // State & settings
  getState: () => invoke('app:get-state'),
  refreshEngine: () => invoke('app:refresh-engine'),
  updateSettings: patch => invoke('app:update-settings', patch),
  chooseFolder: () => invoke('app:choose-folder'),
  chooseFfmpeg: () => invoke('app:choose-ffmpeg'),
  updateEngine: () => invoke('app:update-engine'),

  // Cookies
  chooseCookies: () => invoke('app:choose-cookies'),
  clearCookies: () => invoke('app:clear-cookies'),
  testCookies: () => invoke('app:test-cookies'),
  openCookieFolder: () => invoke('app:open-cookie-folder'),

  // Metadata
  fetchInfo: url => invoke('app:fetch-info', url),
  fetchSubtitleOptions: url => invoke('app:subtitle-options', url),
  readClipboard: () => invoke('app:read-clipboard'),

  // Queue
  startDownload: items => invoke('download:start', items),
  cancelDownload: id => invoke('download:cancel', id),
  retryDownload: id => invoke('download:retry', id || null),
  resumeQueue: () => invoke('download:resume'),
  pauseAll: () => invoke('download:pause-all'),
  removeJob: id => invoke('download:remove', id),
  clearFinished: () => invoke('download:clear-finished'),
  getQueue: () => invoke('download:get-queue'),
  revealJob: id => invoke('download:reveal', id),
  openDownloads: () => invoke('app:open-downloads'),

  // History
  getHistory: () => invoke('history:list'),
  removeHistory: id => invoke('history:remove', id),
  clearHistory: () => invoke('history:clear'),
  revealHistory: id => invoke('history:reveal', id),

  // Events (each returns an unsubscribe function)
  onProgress: cb => subscribe('download:progress', cb),
  onQueue: cb => subscribe('download:queue', cb),
  onHistoryAdded: cb => subscribe('history:added', cb)
});
