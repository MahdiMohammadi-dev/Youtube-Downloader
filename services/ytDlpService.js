'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const YT_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be'
];

function isYouTubeUrl(value) {
  try {
    return YT_HOSTS.includes(new URL(value).hostname);
  } catch {
    return false;
  }
}

function cleanTitle(title) {
  let value = String(title || 'youtube-video')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\x00-\x1F]/g, '_')
    .replace(/[. ]+$/g, '')
    .trim();

  value = value || 'youtube-video';

  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i.test(value)) {
    value = `_${value}`;
  }

  return Array.from(value).slice(0, 150).join('');
}

class DownloadError extends Error {
  constructor(message, code = 'UNKNOWN', raw = '') {
    super(message);
    this.name = 'DownloadError';
    this.code = code;
    this.raw = raw;
  }
}

const ERROR_RULES = [
  {
    code: 'COOKIE_BROWSER',
    test: /could not (copy|find|read).{0,40}cookie|failed to decrypt|cookies? database|unsupported (browser|keyring)|DPAPI|could not find .{0,30}profile|keyring/i,
    message:
      'خواندن کوکی از مرورگر ممکن نشد. اگر Chrome/Edge/Brave دارید آن را کامل ببندید (یا از Firefox استفاده کنید)، نام مرورگر/پروفایل را در تنظیمات بررسی کنید و دوباره امتحان کنید.'
  },
  {
    code: 'BOT',
    test: /sign in to confirm|not a bot|automated queries|bot check|unusual traffic/i,
    message:
      'یوتیوب درخواست تأیید «ربات نبودن» داد و دانلود موقتاً محدود شده است.'
  },
  {
    code: 'AGE',
    test: /age[- ]restricted|confirm your age|inappropriate for some users/i,
    message:
      'این ویدیو محدودیت سنی دارد؛ باید با حسابی که دسترسی دارد وارد شده باشید (کوکی مرورگر را فعال کنید).'
  },
  {
    code: 'PRIVATE',
    test: /private video|members-only|join this channel|this video is private/i,
    message:
      'این ویدیو خصوصی یا ویژه اعضاست و حساب فعلی به آن دسترسی ندارد.'
  },
  {
    code: 'UNAVAILABLE',
    test: /video unavailable|has been removed|no longer available|not available in your country|blocked it/i,
    message: 'این ویدیو در دسترس نیست (حذف شده یا در کشور شما مسدود است).'
  },
  {
    code: 'FORBIDDEN',
    test: /HTTP Error 403|Forbidden/i,
    message:
      'یوتیوب این درخواست را رد کرد (۴۰۳). yt-dlp را به‌روزرسانی کنید و کوکی مرورگر را فعال کنید.'
  },
  {
    code: 'RATE',
    test: /HTTP Error 429|too many requests/i,
    message: 'تعداد درخواست‌ها زیاد بوده (۴۲۹). کمی صبر کنید و فاصله بین دانلودها را بیشتر کنید.'
  },
  {
    code: 'FFMPEG',
    test: /ffmpeg|ffprobe/i,
    message:
      'FFmpeg پیدا نشد یا کار نکرد. آن را نصب کنید یا مسیرش را در تنظیمات بدهید.'
  },
  {
    code: 'NETWORK',
    test: /timed out|timeout|ECONNRESET|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|network is unreachable|HTTP Error 5\d\d|Bad Gateway|Service Unavailable|Gateway Timeout|getaddrinfo/i,
    message: 'مشکل شبکه یا اتصال اینترنت.'
  }
];

function classifyError(raw) {
  const text = String(raw || '');

  for (const rule of ERROR_RULES) {
    if (rule.test.test(text)) {
      return new DownloadError(rule.message, rule.code, text);
    }
  }

  const tail = text
    .split('\n')
    .filter(Boolean)
    .slice(-3)
    .join('\n')
    .slice(0, 600);

  return new DownloadError(tail || 'خطای ناشناخته از yt-dlp.', 'UNKNOWN', text);
}

function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;

  try {
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        windowsHide: true
      });
    } else {
      process.kill(-child.pid, 'SIGTERM');
    }
  } catch {
    try { child.kill(); } catch { /* ignore */ }
  }
}

function utf8Env() {
  return {
    ...process.env,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1'
  };
}

function runCaptureRaw(command, args, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      env: utf8Env()
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(result);
    };

    const timer = setTimeout(() => {
      killTree(child);
      finish(new DownloadError('زمان اجرای yt-dlp تمام شد.', 'NETWORK'));
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');

    child.stdout.on('data', chunk => {
      stdout += chunk;
      if (stdout.length > 20_000_000) {
        killTree(child);
        finish(new DownloadError('خروجی yt-dlp بیش از حد بزرگ بود.'));
      }
    });

    child.stderr.on('data', chunk => {
      stderr += chunk;
      if (stderr.length > 200000) stderr = stderr.slice(-200000);
    });

    child.on('error', error => {
      finish(
        new DownloadError(
          `اجرای ${path.basename(command)} ممکن نشد (${error.message}). برنامه را نصب کنید یا مسیر آن را در تنظیمات بدهید.`,
          'NO_BINARY'
        )
      );
    });

    child.on('close', code => finish(null, { code, stdout, stderr }));
  });
}

async function runCapture(command, args, timeoutMs) {
  const { code, stdout, stderr } = await runCaptureRaw(command, args, timeoutMs);

  if (code === 0) return stdout;

  throw classifyError(stderr || stdout || `yt-dlp exited with code ${code}`);
}

const num = value => {
  if (value === undefined || value === null || value === '' || value === 'NA') {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/**
 * Parses the machine-readable lines produced by our --progress-template and
 * --print options. `state` is a per-download scratch object.
 */
function parseOutputLine(line, state) {
  const text = String(line || '').trim();
  if (!text) return null;

  if (text.startsWith('[FILE]')) {
    state.file = text.slice(6).trim();
    return null;
  }

  if (text.startsWith('[dl]|')) {
    const [, fmt, downloaded, total, estimate, speed, eta] = text.split('|');

    if (!fmt || fmt === 'NA') return null;

    if (state.lastFormat !== fmt) {
      if (state.lastFormat !== null) state.streamsDone += 1;
      state.lastFormat = fmt;
    }

    const done = num(downloaded) || 0;
    const size = num(total) ?? num(estimate);
    const fraction = size ? Math.min(1, done / size) : 0;
    const streams = Math.max(state.expectedStreams, state.streamsDone + 1);

    return {
      status: 'downloading',
      stage: 'download',
      progress: Math.min(99, ((state.streamsDone + fraction) / streams) * 100),
      downloaded: done,
      total: size,
      speed: num(speed),
      eta: num(eta)
    };
  }

  if (text.startsWith('[pp]|')) {
    const [, name, status] = text.split('|');

    if (status === 'started' || status === 'processing') {
      return {
        status: 'downloading',
        stage: 'processing',
        progress: 99,
        speed: null,
        eta: null,
        processing: name && name !== 'NA' ? name : null
      };
    }
  }

  return null;
}

function buildVideoFormat(quality) {
  if (!quality || quality === 'best') return 'bv*+ba/b';

  const h = Number(quality);

  return `bv*[height<=${h}]+ba/b[height<=${h}]/bv*+ba/b`;
}

/* ------------------------------------------------------------------ */
/* Service                                                             */
/* ------------------------------------------------------------------ */

class YtDlpService {
  constructor(settingsProvider, cookieProvider) {
    this.settingsProvider = settingsProvider;
    this.cookieProvider = cookieProvider;
    this.children = new Map();
    this.infoCache = new Map();
    this.ffmpegOkUntil = 0;
  }

  command() {
    return (
      this.settingsProvider().ytDlpPath ||
      (process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
    );
  }

  ffmpegCommand() {
    return this.settingsProvider().ffmpegPath || 'ffmpeg';
  }

  /** ffmpeg may be configured as a folder or as the executable itself. */
  ffmpegLocationArg() {
    const value = this.settingsProvider().ffmpegPath;
    return value ? ['--ffmpeg-location', value] : [];
  }

  async hasFfmpeg(force = false) {
    if (!force && Date.now() < this.ffmpegOkUntil) return true;

    try {
      const configured = this.settingsProvider().ffmpegPath;
      let binary = 'ffmpeg';

      if (configured) {
        const isDir =
          fsSync.existsSync(configured) &&
          fsSync.statSync(configured).isDirectory();

        binary = isDir
          ? path.join(configured, process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
          : configured;
      }

      await runCapture(binary, ['-version'], 15000);
      this.ffmpegOkUntil = Date.now() + 60_000;
      return true;
    } catch {
      return false;
    }
  }

  async checkEngine() {
    try {
      const version = (await runCapture(this.command(), ['--version'], 15000)).trim();

      return {
        available: true,
        version,
        ffmpeg: await this.hasFfmpeg(true)
      };
    } catch (error) {
      return {
        available: false,
        version: null,
        ffmpeg: false,
        message: error.message
      };
    }
  }

  async updateEngine() {
    try {
      const { code, stdout, stderr } = await runCaptureRaw(
        this.command(),
        ['-U', '--no-color'],
        180000
      );

      const output = `${stdout}\n${stderr}`.trim();

      return {
        ok: code === 0,
        message:
          code === 0
            ? output.split('\n').filter(Boolean).slice(-3).join('\n')
            : output.split('\n').filter(Boolean).slice(-3).join('\n') ||
              'به‌روزرسانی انجام نشد.',
        engine: await this.checkEngine()
      };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  /** Builds the cookie arguments according to the chosen source. */
  cookieArgs() {
    const s = this.settingsProvider();

    if (s.cookieSource === 'browser') {
      const spec = s.cookieProfile
        ? `${s.cookieBrowser}:${s.cookieProfile}`
        : s.cookieBrowser;

      return ['--cookies-from-browser', spec];
    }

    if (s.cookieSource === 'file') {
      const file = this.cookieProvider();

      if (file && fsSync.existsSync(file)) return ['--cookies', file];
    }

    return [];
  }

  baseArgs() {
    return [
      '--no-warnings',
      '--no-color',
      '--encoding', 'utf-8',
      ...this.cookieArgs()
    ];
  }

  /**
   * Quick check that the cookie source can actually be read.
   * Uses the very first YouTube video, which is public, so it only
   * validates the cookie plumbing, not account access.
   */
  async testCookies() {
    const args = [
      '--no-color',
      '--encoding', 'utf-8',
      ...this.cookieArgs(),
      '-v',
      '--simulate',
      '--no-playlist',
      'https://www.youtube.com/watch?v=jNQXAC9IVRw'
    ];

    const settings = this.settingsProvider();

    if (settings.cookieSource === 'none') {
      return { ok: true, count: 0, message: 'بدون کوکی کار می‌کنید.' };
    }

    try {
      const { code, stderr, stdout } = await runCaptureRaw(
        this.command(),
        args,
        90000
      );

      const text = `${stderr}\n${stdout}`;
      const match = text.match(/Extracted (\d+) cookies?/i);
      const count = match ? Number(match[1]) : null;

      if (code !== 0) {
        const error = classifyError(text);
        return { ok: false, code: error.code, message: error.message };
      }

      if (settings.cookieSource === 'browser' && count === 0) {
        return {
          ok: false,
          count,
          message:
            'مرورگر خوانده شد اما کوکی‌ای پیدا نشد. نام پروفایل را بررسی کنید و مطمئن شوید در آن مرورگر وارد یوتیوب شده‌اید.'
        };
      }

      return {
        ok: true,
        count,
        message:
          count !== null
            ? `اتصال برقرار است؛ ${count} کوکی خوانده شد.`
            : 'اتصال برقرار است.'
      };
    } catch (error) {
      return { ok: false, message: error.message };
    }
  }

  async fetchSubtitleOptions(url) {
    if (!isYouTubeUrl(url)) {
      throw new DownloadError('لینک معتبر یوتیوب وارد کنید.', 'URL');
    }

    const output = await runCapture(
      this.command(),
      [...this.baseArgs(), '--dump-single-json', '--skip-download', '--no-playlist', url],
      180000
    );

    let info;

    try {
      info = JSON.parse(output.trim().split('\n').at(-1));
    } catch {
      throw new DownloadError('اطلاعات زیرنویس خوانده نشد. yt-dlp را به‌روزرسانی کنید.');
    }

    const manual = info.subtitles || {};
    const automatic = info.automatic_captions || {};
    const languages = new Set([...Object.keys(manual), ...Object.keys(automatic)]);

    return [...languages]
      .filter(lang => lang !== 'live_chat')
      .sort((a, b) => a.localeCompare(b))
      .map(lang => ({
        lang,
        name: manual[lang]?.[0]?.name || automatic[lang]?.[0]?.name || lang,
        manual: Array.isArray(manual[lang]) && manual[lang].length > 0,
        automatic: Array.isArray(automatic[lang]) && automatic[lang].length > 0
      }));
  }

  async fetchInfo(url) {
    if (!isYouTubeUrl(url)) {
      throw new DownloadError('لینک معتبر ویدیو یا پلی‌لیست یوتیوب وارد کنید.', 'URL');
    }

    const cached = this.infoCache.get(url);

    if (cached && Date.now() - cached.at < 5 * 60_000) return cached.info;

    const output = await runCapture(
      this.command(),
      [...this.baseArgs(), '--dump-single-json', '--flat-playlist', '--skip-download', url],
      180000
    );

    let raw;

    try {
      raw = JSON.parse(output.trim().split('\n').at(-1));
    } catch {
      throw new DownloadError('اطلاعات ویدیو خوانده نشد. yt-dlp را به‌روزرسانی کنید.');
    }

    const thumbFor = entry =>
      entry.thumbnail ||
      entry.thumbnails?.at(-1)?.url ||
      (entry.id ? `https://i.ytimg.com/vi/${entry.id}/mqdefault.jpg` : null);

    const entries = Array.isArray(raw.entries)
      ? raw.entries
          .filter(Boolean)
          .map((entry, index) => {
            const videoUrl =
              entry.url && /^https?:\/\//i.test(entry.url)
                ? entry.url
                : entry.id
                  ? `https://www.youtube.com/watch?v=${entry.id}`
                  : null;

            return {
              id: entry.id || String(index),
              index: index + 1,
              title: entry.title || `ویدیو ${index + 1}`,
              duration: entry.duration || null,
              url: videoUrl,
              thumbnail: thumbFor(entry),
              channel: entry.channel || entry.uploader || null
            };
          })
          .filter(item => item.url)
      : [];

    const isPlaylist =
      ['playlist', 'multi_video'].includes(raw._type) || entries.length > 0;

    const info = {
      type: isPlaylist ? 'playlist' : 'video',
      id: raw.id || null,
      title: raw.title || 'ویدیوی یوتیوب',
      thumbnail: thumbFor(raw) || entries[0]?.thumbnail || null,
      duration: raw.duration || null,
      channel: raw.channel || raw.uploader || 'کانال نامشخص',
      webpageUrl: raw.webpage_url || url,
      entries
    };

    this.infoCache.set(url, { at: Date.now(), info });

    if (this.infoCache.size > 50) {
      this.infoCache.delete(this.infoCache.keys().next().value);
    }

    return info;
  }

  async download(item, jobId, emit) {
    const s = this.settingsProvider();
    const options = {
      mode: s.mode,
      quality: s.quality,
      audioFormat: s.audioFormat,
      container: s.container,
      ...(item.options || {})
    };

    const useAudio = options.mode === 'audio';

    if (!(await this.hasFfmpeg())) {
      throw new DownloadError(
        'FFmpeg پیدا نشد. آن را نصب کنید یا مسیرش را در تنظیمات مشخص کنید؛ بدون آن ترکیب صدا و تصویر ممکن نیست.',
        'FFMPEG'
      );
    }

    const targetDir = item.folder && s.playlistFolder
      ? path.join(s.downloadDir, cleanTitle(item.folder))
      : s.downloadDir;

    await fs.mkdir(targetDir, { recursive: true });

    // The output name is decided once so a retry resumes the same .part file.
    if (!item.outputName) {
      const base = cleanTitle(
        item.number ? `${item.number} - ${item.title}` : item.title
      );

      const existing = await fs.readdir(targetDir).catch(() => []);
      let unique = base;
      let counter = 2;

      while (existing.some(name => name === unique || name.startsWith(`${unique}.`))) {
        unique = `${base} (${counter++})`;
      }

      item.outputName = unique;
    }

    const output = path.join(targetDir, `${item.outputName}.%(ext)s`);

    const args = [
      ...this.baseArgs(),
      '--newline',
      '--progress',
      '--no-simulate',
      '--no-overwrites',
      '--no-playlist',
      '--windows-filenames',
      '--concurrent-fragments', String(s.fragments),
      '--retries', '5',
      '--fragment-retries', '5',
      '--socket-timeout', '30',
      '--progress-template',
      'download:[dl]|%(info.format_id)s|%(progress.downloaded_bytes)s|%(progress.total_bytes)s|%(progress.total_bytes_estimate)s|%(progress.speed)s|%(progress.eta)s',
      '--progress-template',
      'postprocess:[pp]|%(progress.postprocessor)s|%(progress.status)s',
      '--print', 'after_move:[FILE]%(filepath)s',
      ...this.ffmpegLocationArg()
    ];

    if (s.sleepRequests > 0) {
      args.push('--sleep-requests', String(s.sleepRequests));
    }

    if (s.rateLimit) args.push('--limit-rate', s.rateLimit);

    if (useAudio) {
      args.push(
        '-f', 'bestaudio/best',
        '-x',
        '--audio-format', options.audioFormat,
        '--audio-quality', '0'
      );
    } else {
      args.push(
        '-f', buildVideoFormat(options.quality),
        '--merge-output-format', options.container
      );
    }

    if (s.embedMetadata) args.push('--embed-metadata');

    if (s.embedThumbnail && !(useAudio && options.audioFormat === 'opus')) {
      args.push('--embed-thumbnail');
    }

    if (item.subtitle?.lang) {
      args.push(item.subtitle.source === 'automatic' ? '--write-auto-subs' : '--write-subs');
      args.push('--sub-langs', item.subtitle.lang);
      args.push('--sub-format', item.subtitle.format === 'vtt' ? 'vtt/best' : 'srt/best');

      if (item.subtitle.format !== 'vtt') args.push('--convert-subs', 'srt');
    }

    args.push('-o', output, item.url);

    return this.runDownloadProcess(args, jobId, useAudio ? 1 : 2, emit);
  }

  runDownloadProcess(args, jobId, expectedStreams, emit) {
    return new Promise((resolve, reject) => {
      const child = spawn(this.command(), args, {
        windowsHide: true,
        env: utf8Env(),
        detached: process.platform !== 'win32'
      });

      this.children.set(jobId, child);

      const state = {
        lastFormat: null,
        streamsDone: 0,
        expectedStreams,
        file: null
      };

      let stderr = '';
      let outBuffer = '';
      let errBuffer = '';
      let settled = false;

      const finish = (error, result) => {
        if (settled) return;
        settled = true;
        this.children.delete(jobId);
        if (error) reject(error);
        else resolve(result);
      };

      const consume = (chunk, which) => {
        let buffer = (which === 'out' ? outBuffer : errBuffer) + chunk;
        const lines = buffer.split(/[\r\n]+/);
        buffer = lines.pop() || '';

        for (const line of lines) {
          const update = parseOutputLine(line, state);
          if (update) emit(update);
        }

        if (which === 'out') outBuffer = buffer;
        else errBuffer = buffer;
      };

      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');

      child.stdout.on('data', chunk => consume(chunk, 'out'));

      child.stderr.on('data', chunk => {
        stderr += chunk;
        if (stderr.length > 30000) stderr = stderr.slice(-30000);
        consume(chunk, 'err');
      });

      child.on('error', error => {
        finish(
          new DownloadError(
            `اجرای yt-dlp ممکن نشد: ${error.message}. مسیر آن را بررسی کنید.`,
            'NO_BINARY'
          )
        );
      });

      child.on('close', code => {
        if (outBuffer) parseOutputLine(outBuffer, state);

        if (code === 0) {
          finish(null, { ok: true, file: state.file });
        } else {
          finish(classifyError(stderr || `yt-dlp exited with code ${code}`));
        }
      });
    });
  }

  cancel(id) {
    killTree(this.children.get(id));
  }

  cancelAll() {
    for (const child of this.children.values()) killTree(child);
  }
}

module.exports = YtDlpService;
module.exports.cleanTitle = cleanTitle;
module.exports.isYouTubeUrl = isYouTubeUrl;
module.exports.classifyError = classifyError;
module.exports.parseOutputLine = parseOutputLine;
module.exports.buildVideoFormat = buildVideoFormat;
module.exports.DownloadError = DownloadError;
