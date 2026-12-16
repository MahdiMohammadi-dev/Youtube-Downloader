'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

function jsonToNetscape(data) {
  const parsed = JSON.parse(data);
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed.cookies)
      ? parsed.cookies
      : null;

  if (!list || list.length === 0) {
    throw new Error('فایل JSON باید آرایه‌ای از کوکی‌های مرورگر باشد.');
  }

  const lines = [
    '# Netscape HTTP Cookie File',
    '# Converted locally by YouTube Downloader'
  ];

  for (const c of list) {
    if (!c.name || c.value === undefined || !c.domain) continue;

    const rawDomain = String(c.domain);
    const domain = rawDomain.replace(/^\./, '');
    const includeSubdomains =
      rawDomain.startsWith('.') || c.hostOnly === false;
    const expiry = Number(c.expirationDate || c.expires || c.expiry || 0);

    lines.push([
      `${includeSubdomains ? '.' : ''}${domain}`,
      includeSubdomains ? 'TRUE' : 'FALSE',
      c.path || '/',
      c.secure ? 'TRUE' : 'FALSE',
      Number.isFinite(expiry) ? Math.floor(expiry) : 0,
      String(c.name).replace(/[\t\r\n]/g, ''),
      String(c.value).replace(/[\t\r\n]/g, '')
    ].join('\t'));
  }

  if (lines.length === 2) {
    throw new Error('هیچ کوکی قابل‌استفاده‌ای در فایل JSON پیدا نشد.');
  }

  return lines.join('\n') + '\n';
}

class CookieManager {
  constructor(userData) {
    this.dir = path.join(userData, 'cookies');
    this.file = path.join(this.dir, 'cookies.txt');
  }

  async initialize() {
    await fs.mkdir(this.dir, { recursive: true });
  }

  getCookiePath() {
    return this.file;
  }

  getCookieDirectory() {
    return this.dir;
  }

  async status() {
    try {
      const content = await fs.readFile(this.file, 'utf8');

      const rows = content
        .split(/\r?\n/)
        .filter(line => line && !line.startsWith('#') && line.split('\t').length >= 7);

      const valid =
        content.includes('# Netscape HTTP Cookie File') && rows.length > 0;

      return {
        state: valid ? 'valid' : 'invalid',
        count: rows.length,
        message: valid
          ? `${rows.length} کوکی بارگذاری شده`
          : 'فایل کوکی وجود دارد اما فرمت آن معتبر نیست.'
      };
    } catch {
      return {
        state: 'missing',
        count: 0,
        message: 'فایل کوکی وارد نشده است.'
      };
    }
  }

  async importFile(source) {
    const raw = await fs.readFile(source, 'utf8');
    const ext = path.extname(source).toLowerCase();
    const trimmed = raw.trim();

    let output;

    if (ext === '.json' || trimmed.startsWith('[') || trimmed.startsWith('{')) {
      output = jsonToNetscape(raw);
    } else {
      const lines = raw.replace(/^\uFEFF/, '').split(/\r?\n/);
      const validRows = lines.filter(
        line => line && !line.startsWith('#') && line.split('\t').length >= 7
      );

      if (!validRows.length) {
        throw new Error('فایل cookies.txt نامعتبر است (فرمت Netscape با هفت ستون لازم است).');
      }

      output = raw.startsWith('# Netscape HTTP Cookie File')
        ? raw
        : '# Netscape HTTP Cookie File\n' + raw;
    }

    await fs.writeFile(this.file, output, { encoding: 'utf8', mode: 0o600 });

    return { canceled: false, status: await this.status() };
  }

  async clear() {
    try {
      await fs.unlink(this.file);
    } catch {
      /* already gone */
    }

    return this.status();
  }
}

module.exports = CookieManager;
