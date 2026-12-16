'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

const ENUMS = {
  cookieSource: ['browser', 'file', 'none'],
  cookieBrowser: [
    'firefox', 'chrome', 'edge', 'brave', 'chromium',
    'opera', 'vivaldi', 'whale', 'safari'
  ],
  mode: ['video', 'audio'],
  quality: ['best', '2160', '1440', '1080', '720', '480', '360'],
  audioFormat: ['mp3', 'm4a', 'opus'],
  container: ['mp4', 'mkv'],
  numbering: ['off', 'continuous', 'playlist'],
  theme: ['dark', 'light', 'system']
};

const NUMBERS = {
  concurrency: [1, 3],
  fragments: [1, 16],
  sleepRequests: [0, 30],
  cooldownMinutes: [1, 60],
  maxAutoResume: [0, 20]
};

const BOOLS = [
  'autoResume',
  'embedMetadata',
  'embedThumbnail',
  'playlistFolder',
  'notifications',
  'watchClipboard'
];

const STRINGS = ['ffmpegPath', 'ytDlpPath', 'cookieProfile'];

function defaults() {
  return {
    downloadDir: path.join(os.homedir(), 'Downloads', 'YouTube Downloader'),

    // Cookies / anti-block
    cookieSource: null, // resolved on first start
    cookieBrowser: 'firefox',
    cookieProfile: '',
    autoResume: true,
    cooldownMinutes: 2,
    maxAutoResume: 6,
    sleepRequests: 1,

    // Pacing
    concurrency: 1,
    delayMin: 3,
    delayMax: 10,
    rateLimit: '',

    // Download defaults
    mode: 'video',
    quality: 'best',
    audioFormat: 'mp3',
    container: 'mp4',
    embedMetadata: true,
    embedThumbnail: false,
    playlistFolder: true,
    numbering: 'continuous',
    fragments: 4,

    // App
    theme: 'dark',
    notifications: true,
    watchClipboard: true,

    // Paths
    ffmpegPath: '',
    ytDlpPath: ''
  };
}

class SettingsManager {
  constructor(userData) {
    this.file = path.join(userData, 'settings.json');
    this.data = null;
  }

  async load() {
    const base = defaults();

    try {
      const saved = JSON.parse(await fs.readFile(this.file, 'utf8'));
      this.data = { ...base, ...saved };
    } catch {
      this.data = base;
    }

    // Legacy: older versions only allowed up to 2 and had no cookieSource.
    this.data = this.sanitize(this.data);

    await fs.mkdir(this.data.downloadDir, { recursive: true });
    await this.save();
  }

  get() {
    return { ...this.data };
  }

  sanitize(input) {
    const next = { ...input };
    const base = defaults();

    for (const [key, allowed] of Object.entries(ENUMS)) {
      if (key === 'cookieSource' && next[key] === null) continue;
      if (!allowed.includes(next[key])) next[key] = base[key];
    }

    for (const [key, [min, max]] of Object.entries(NUMBERS)) {
      const value = Number(next[key]);
      next[key] = Number.isFinite(value)
        ? Math.max(min, Math.min(max, Math.round(value)))
        : base[key];
    }

    next.delayMin = clamp(next.delayMin, 0, 600, base.delayMin);
    next.delayMax = clamp(next.delayMax, 0, 900, base.delayMax);
    if (next.delayMax < next.delayMin) next.delayMax = next.delayMin;

    for (const key of BOOLS) next[key] = Boolean(next[key]);
    for (const key of STRINGS) next[key] = String(next[key] ?? '').trim();

    next.rateLimit = String(next.rateLimit ?? '').trim();
    if (next.rateLimit && !/^\d+(\.\d+)?[KMG]?$/i.test(next.rateLimit)) {
      next.rateLimit = '';
    }

    if (typeof next.downloadDir !== 'string' || !next.downloadDir) {
      next.downloadDir = base.downloadDir;
    }

    return next;
  }

  async update(patch) {
    const allowedKeys = Object.keys(defaults());
    const clean = {};

    for (const [key, value] of Object.entries(patch || {})) {
      if (allowedKeys.includes(key)) clean[key] = value;
    }

    // Reject an invalid rate limit loudly instead of silently dropping it.
    if (
      clean.rateLimit !== undefined &&
      String(clean.rateLimit).trim() &&
      !/^\d+(\.\d+)?[KMG]?$/i.test(String(clean.rateLimit).trim())
    ) {
      throw new Error('محدودیت سرعت نامعتبر است. مثال: 2M یا 500K');
    }

    this.data = this.sanitize({ ...this.data, ...clean });

    await fs.mkdir(this.data.downloadDir, { recursive: true });
    await this.save();

    return this.get();
  }

  async save() {
    await fs.writeFile(
      this.file,
      JSON.stringify(this.data, null, 2),
      'utf8'
    );
  }
}

function clamp(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
}

module.exports = SettingsManager;
module.exports.ENUMS = ENUMS;
