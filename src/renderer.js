'use strict';

/* ===================================================================
   Renderer — no inline styles (CSP). All dynamic sizing via CSSOM.
   =================================================================== */

const $ = id => document.getElementById(id);
const api = window.downloader;

const state = {
  settings: null,
  info: null, // { title, entries: [...], isPlaylist }
  mode: 'video',
  jobs: new Map(), // id -> public job
  jobEls: new Map(), // id -> { root, refs }
  blocked: null,
  userPaused: false,
  queueFilter: 'all',
  history: [],
  clipboardSeen: null,
  engine: null
};

/* ------------------------------ helpers ------------------------------ */

const faNum = n => Number(n).toLocaleString('fa-IR');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);
}

function formatDuration(seconds) {
  const v = Number(seconds);
  if (!Number.isFinite(v) || v <= 0) return '';
  const h = Math.floor(v / 3600);
  const m = Math.floor((v % 3600) / 60);
  const s = Math.floor(v % 60);
  const mm = String(m).padStart(h ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatBytes(bytes) {
  const v = Number(bytes);
  if (!Number.isFinite(v) || v <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  let n = v;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatSpeed(bps) {
  const text = formatBytes(bps);
  return text ? `${text}/s` : '';
}

function formatEta(seconds) {
  const v = Number(seconds);
  if (!Number.isFinite(v) || v < 0) return '';
  const h = Math.floor(v / 3600);
  const m = Math.floor((v % 3600) / 60);
  const s = Math.floor(v % 60);
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDate(ts) {
  try {
    return new Date(ts).toLocaleString('fa-IR', {
      dateStyle: 'medium', timeStyle: 'short'
    });
  } catch {
    return '';
  }
}

function toast(message, type = '') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  $('toasts').appendChild(el);

  setTimeout(() => {
    el.remove();
  }, type === 'error' ? 6500 : 3800);

  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}

function setHidden(el, hidden) {
  el.classList.toggle('hidden', hidden);
}

function icon(name) {
  return `<svg class="icon"><use href="#i-${name}"/></svg>`;
}

const STATUS_TEXT = {
  queued: 'در صف',
  downloading: 'در حال دانلود',
  done: 'تکمیل شد',
  error: 'ناموفق',
  canceled: 'لغو شد',
  paused: 'متوقف'
};

/* ------------------------------ tabs ------------------------------ */

function showTab(name) {
  document.querySelectorAll('.tab-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach(p =>
    p.classList.toggle('active', p.id === `tab-${name}`));

  if (name === 'history') loadHistory();
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => showTab(btn.dataset.tab));
});

/* ------------------------------ theme ------------------------------ */

const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

function applyTheme(pref) {
  const resolved = pref === 'system' ? (systemDark.matches ? 'dark' : 'light') : pref;
  document.documentElement.dataset.theme = resolved;
  $('themeIcon').setAttribute('href', resolved === 'dark' ? '#i-moon' : '#i-sun');
}

systemDark.addEventListener('change', () => {
  if (state.settings?.theme === 'system') applyTheme('system');
});

$('themeBtn').addEventListener('click', () => {
  const current = document.documentElement.dataset.theme;
  saveSettings({ theme: current === 'dark' ? 'light' : 'dark' });
});

/* ------------------------------ settings ------------------------------ */

let saveTimer;
let pendingPatch = {};

function saveSettings(patch, { silent = false } = {}) {
  Object.assign(pendingPatch, patch);
  Object.assign(state.settings, patch);
  syncSettingsUi();
  clearTimeout(saveTimer);

  saveTimer = setTimeout(async () => {
    const toSend = pendingPatch;
    pendingPatch = {};

    try {
      state.settings = await api.updateSettings(toSend);
      syncSettingsUi();

      if (!silent) {
        const note = $('savedNote');
        note.textContent = 'ذخیره شد ✓';
        note.classList.add('flash');
        setTimeout(() => {
          note.textContent = 'تغییرات به‌صورت خودکار ذخیره می‌شود.';
          note.classList.remove('flash');
        }, 1600);
      }
    } catch (error) {
      toast(error.message, 'error');
      try {
        state.settings = (await api.getState()).settings;
        syncSettingsUi();
      } catch { /* ignore */ }
    }
  }, 350);
}

function syncSettingsUi() {
  const s = state.settings;
  if (!s) return;

  applyTheme(s.theme);

  document.querySelectorAll('[data-setting]').forEach(el => {
    const key = el.dataset.setting;
    if (document.activeElement === el) return;

    if (el.type === 'checkbox') el.checked = Boolean(s[key]);
    else el.value = s[key] ?? '';
  });

  document.querySelectorAll('[data-seg]').forEach(group => {
    const key = group.dataset.seg;
    group.querySelectorAll('button').forEach(b =>
      b.classList.toggle('active', b.dataset.value === s[key]));
  });

  setHidden($('cookieBrowserBox'), s.cookieSource !== 'browser');
  setHidden($('cookieFileBox'), s.cookieSource !== 'file');
  $('downloadPath').textContent = s.downloadDir;

  // Download-bar defaults (only when the user hasn't touched them yet).
  if (!state.barTouched) {
    state.mode = s.mode;
    $('qualitySelect').value = s.quality;
    $('audioFormatSelect').value = s.audioFormat;
  }

  syncModeUi();
}

document.querySelectorAll('[data-setting]').forEach(el => {
  const key = el.dataset.setting;
  const isNumber = el.type === 'number' || el.dataset.type === 'number';

  const handler = () => {
    let value;
    if (el.type === 'checkbox') value = el.checked;
    else if (isNumber) value = Number(el.value);
    else value = el.value;

    if (isNumber && !Number.isFinite(value)) return;
    saveSettings({ [key]: value });
  };

  el.addEventListener(el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'input', handler);
});

document.querySelectorAll('[data-seg]').forEach(group => {
  group.addEventListener('click', event => {
    const btn = event.target.closest('button[data-value]');
    if (!btn) return;
    saveSettings({ [group.dataset.seg]: btn.dataset.value });
  });
});

/* ------------------------------ cookies ------------------------------ */

function showCookieStatus(status) {
  const el = $('cookieStatus');
  const s = state.settings;
  let cls = 'neutral';
  let text = 'بدون کوکی';

  if (s.cookieSource === 'browser') {
    cls = 'valid';
    text = `خودکار از ${$('cookieBrowserBox').querySelector('select option:checked')?.textContent.split(' ')[0] || 'مرورگر'}`;
  } else if (s.cookieSource === 'file') {
    cls = status?.state === 'valid' ? 'valid' : 'invalid';
    text = status?.message || 'فایل کوکی';
  }

  el.textContent = text;
  el.className = `pill ${cls}`;

  // Nudge users who have no cookie source at all.
  setHidden($('settingsDot'), s.cookieSource !== 'none');
}

async function refreshCookieStatus() {
  const state2 = await api.getState();
  state.settings = state2.settings;
  showCookieStatus(state2.cookieStatus);
}

$('testCookiesBtn').addEventListener('click', async () => {
  const btn = $('testCookiesBtn');
  const out = $('cookieTestResult');
  btn.disabled = true;
  out.className = 'test-result';
  out.textContent = 'در حال آزمایش… (ممکن است چند ثانیه طول بکشد)';

  try {
    const result = await api.testCookies();
    out.className = `test-result ${result.ok ? 'ok' : 'bad'}`;
    out.textContent = result.message;
  } catch (error) {
    out.className = 'test-result bad';
    out.textContent = error.message;
  } finally {
    btn.disabled = false;
  }
});

$('importCookiesBtn').addEventListener('click', async () => {
  try {
    const result = await api.chooseCookies();
    if (result.canceled) return;
    state.settings = result.settings;
    syncSettingsUi();
    showCookieStatus(result.status);
    toast('کوکی وارد شد.', 'ok');
  } catch (error) {
    toast(error.message, 'error');
  }
});

$('clearCookiesBtn').addEventListener('click', async () => {
  const result = await api.clearCookies();
  state.settings = result.settings;
  syncSettingsUi();
  showCookieStatus(result.status);
  toast('کوکی ذخیره‌شده حذف شد.');
});

$('cookieFolderBtn').addEventListener('click', () => api.openCookieFolder());

document.querySelectorAll('[data-seg="cookieSource"] button, [data-setting="cookieBrowser"]')
  .forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'click', () => {
    setTimeout(refreshCookieStatus, 450);
  }));

/* ------------------------------ engine ------------------------------ */

function showEngine(engine) {
  state.engine = engine;
  const chip = $('engineChip');

  if (!engine.available) {
    chip.textContent = 'yt-dlp پیدا نشد';
    chip.className = 'chip bad';
    $('engineVersion').textContent = 'نصب نیست';
  } else {
    chip.textContent = `yt-dlp ${engine.version}`;
    chip.className = `chip ${engine.ffmpeg ? 'ok' : 'warn'}`;
    $('engineVersion').textContent = engine.version;
  }

  $('engineFfmpeg').textContent = engine.ffmpeg ? 'آماده' : 'نصب نیست';
}

$('recheckBtn').addEventListener('click', async () => {
  showEngine(await api.refreshEngine());
  toast('وضعیت موتور بررسی شد.');
});

$('updateEngineBtn').addEventListener('click', async () => {
  const btn = $('updateEngineBtn');
  const out = $('engineMessage');
  btn.disabled = true;
  out.className = 'test-result';
  out.textContent = 'در حال به‌روزرسانی…';

  try {
    const result = await api.updateEngine();
    out.className = `test-result ${result.ok ? 'ok' : 'bad'}`;
    out.textContent = result.message || (result.ok ? 'انجام شد.' : 'ناموفق');
    if (result.engine) showEngine(result.engine);
  } catch (error) {
    out.className = 'test-result bad';
    out.textContent = error.message;
  } finally {
    btn.disabled = false;
  }
});

$('ffmpegBtn').addEventListener('click', async () => {
  const result = await api.chooseFfmpeg();
  if (result.canceled) return;
  state.settings = result;
  showEngine(await api.refreshEngine());
});

$('folderBtn').addEventListener('click', async () => {
  const result = await api.chooseFolder();
  if (result.canceled) return;
  state.settings = result;
  syncSettingsUi();
  toast('پوشه دانلود تغییر کرد.', 'ok');
});

/* ------------------------------ URL input ------------------------------ */

const urlInput = $('urlInput');

function autoGrow() {
  urlInput.style.height = 'auto';
  urlInput.style.height = `${Math.min(150, urlInput.scrollHeight)}px`;
}

urlInput.addEventListener('input', autoGrow);

urlInput.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    fetchInfo();
  }
});

function extractUrls(text) {
  return [...new Set(
    String(text || '')
      .split(/\s+/)
      .map(t => t.trim())
      .filter(t => /^https?:\/\//i.test(t))
  )];
}

$('pasteBtn').addEventListener('click', async () => {
  const text = await api.readClipboard();

  if (!text) {
    toast('لینک یوتیوب در کلیپ‌بورد پیدا نشد.');
    return;
  }

  urlInput.value = text;
  autoGrow();
  urlInput.focus();
});

async function checkClipboard() {
  if (!state.settings?.watchClipboard) return setHidden($('clipChip'), true);

  try {
    const url = await api.readClipboard();
    const current = urlInput.value.trim();

    if (url && url !== state.clipboardSeen && !current.includes(url)) {
      $('clipUrl').textContent = url;
      setHidden($('clipChip'), false);
      state.clipUrlValue = url;
    } else if (!url) {
      setHidden($('clipChip'), true);
    }
  } catch { /* ignore */ }
}

$('clipUse').addEventListener('click', () => {
  urlInput.value = state.clipUrlValue;
  state.clipboardSeen = state.clipUrlValue;
  setHidden($('clipChip'), true);
  autoGrow();
  fetchInfo();
});

$('clipDismiss').addEventListener('click', () => {
  state.clipboardSeen = state.clipUrlValue;
  setHidden($('clipChip'), true);
});

window.addEventListener('focus', checkClipboard);

// Drag & drop of links
let dragDepth = 0;

window.addEventListener('dragenter', event => {
  event.preventDefault();
  dragDepth++;
  setHidden($('dropOverlay'), false);
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) setHidden($('dropOverlay'), true);
});
window.addEventListener('dragover', event => event.preventDefault());
window.addEventListener('drop', event => {
  event.preventDefault();
  dragDepth = 0;
  setHidden($('dropOverlay'), true);

  const text =
    event.dataTransfer.getData('text/uri-list') ||
    event.dataTransfer.getData('text/plain');

  const urls = extractUrls(text);
  if (!urls.length) return;

  showTab('download');
  urlInput.value = urls.join('\n');
  autoGrow();
  fetchInfo();
});

/* ------------------------------ fetching ------------------------------ */

async function fetchInfo() {
  const urls = extractUrls(urlInput.value);

  if (!urls.length) {
    toast('یک لینک معتبر یوتیوب وارد کنید.');
    return;
  }

  const btn = $('fetchBtn');
  btn.disabled = true;
  btn.querySelector('span').textContent = 'در حال دریافت…';
  setHidden($('fetchError'), true);
  setHidden($('resultsPanel'), true);
  setHidden($('downloadEmpty'), true);
  setHidden($('skeleton'), false);

  try {
    const infos = [];
    const errors = [];

    for (const url of urls) {
      try {
        infos.push(await api.fetchInfo(url));
      } catch (error) {
        errors.push(`${url}\n${error.message}`);
      }
    }

    if (!infos.length) throw new Error(errors.join('\n\n'));

    renderInfo(mergeInfos(infos));

    if (errors.length) toast(`${faNum(errors.length)} لینک خوانده نشد.`, 'error');
  } catch (error) {
    const box = $('fetchError');
    box.textContent = error.message;
    setHidden(box, false);
    setHidden($('downloadEmpty'), false);
  } finally {
    setHidden($('skeleton'), true);
    btn.disabled = false;
    btn.querySelector('span').textContent = 'دریافت اطلاعات';
  }
}

$('fetchBtn').addEventListener('click', fetchInfo);

function mergeInfos(infos) {
  if (infos.length === 1) {
    const info = infos[0];

    if (info.type === 'playlist') {
      return {
        title: info.title,
        channel: info.channel,
        thumbnail: info.thumbnail,
        isPlaylist: true,
        folder: info.title,
        entries: info.entries.map(e => ({ ...e, selected: true }))
      };
    }

    return {
      title: info.title,
      channel: info.channel,
      thumbnail: info.thumbnail,
      duration: info.duration,
      isPlaylist: false,
      folder: null,
      entries: [{
        id: info.id || 'single',
        index: 1,
        title: info.title,
        duration: info.duration,
        url: info.webpageUrl,
        thumbnail: info.thumbnail,
        channel: info.channel,
        selected: true
      }]
    };
  }

  // Several links: flatten into one list.
  const entries = [];

  for (const info of infos) {
    if (info.type === 'playlist') {
      info.entries.forEach(e => entries.push({ ...e, folder: info.title }));
    } else {
      entries.push({
        id: info.id,
        title: info.title,
        duration: info.duration,
        url: info.webpageUrl,
        thumbnail: info.thumbnail,
        channel: info.channel
      });
    }
  }

  entries.forEach((e, i) => {
    e.index = i + 1;
    e.selected = true;
  });

  return {
    title: `${faNum(infos.length)} لینک`,
    channel: 'مجموعه لینک‌ها',
    thumbnail: entries[0]?.thumbnail,
    isPlaylist: true,
    folder: null,
    entries
  };
}

/* ------------------------------ results ------------------------------ */

function renderInfo(info) {
  state.info = info;
  state.barTouched = false;
  syncSettingsUi();

  setHidden($('resultsPanel'), false);
  setHidden($('downloadEmpty'), true);

  const total = info.entries.reduce((sum, e) => sum + (Number(e.duration) || 0), 0);

  $('videoSummary').innerHTML = `
    ${info.thumbnail ? `<img src="${escapeHtml(info.thumbnail)}" alt="" />` : ''}
    <div>
      <h3>${escapeHtml(info.title)}</h3>
      <div class="meta">
        <span class="tag">${escapeHtml(info.channel)}</span>
        ${info.isPlaylist
          ? `<span class="tag">${faNum(info.entries.length)} ویدیو</span>`
          : `<span class="tag">${escapeHtml(formatDuration(info.duration) || 'مدت نامشخص')}</span>`}
        ${info.isPlaylist && total
          ? `<span class="tag">مجموع ${escapeHtml(formatDuration(total))}</span>` : ''}
      </div>
    </div>`;

  ['selectAllBtn', 'deselectAllBtn', 'invertBtn', 'rangeBox']
    .forEach(id => setHidden($(id), !info.isPlaylist));
  setHidden(document.querySelector('.search'), !info.isPlaylist);

  $('rangeFrom').value = 1;
  $('rangeTo').value = info.entries.length;
  $('filterInput').value = '';

  const list = $('videoList');
  list.innerHTML = '';

  const frag = document.createDocumentFragment();

  info.entries.forEach((video, index) => {
    const row = document.createElement('div');
    row.className = 'video-row selected';
    row.dataset.index = index;

    row.innerHTML = `
      <input type="checkbox" class="check video-check" checked aria-label="انتخاب" />
      <div class="thumb">
        ${video.thumbnail ? `<img loading="lazy" src="${escapeHtml(video.thumbnail)}" alt="" />` : ''}
        ${video.duration ? `<span class="dur">${escapeHtml(formatDuration(video.duration))}</span>` : ''}
      </div>
      <div class="item-info">
        ${info.isPlaylist ? `<div class="item-index">${faNum(video.index)}</div>` : ''}
        <div class="item-title">${escapeHtml(video.title)}</div>
        ${video.channel && info.isPlaylist ? `<div class="item-sub">${escapeHtml(video.channel)}</div>` : ''}
      </div>
      <button class="btn ghost small sub-toggle" data-sub="${index}">
        ${icon('captions')} <span>زیرنویس</span>
      </button>
      <div class="subtitle-options" id="sub-${index}"></div>`;

    frag.appendChild(row);
  });

  list.appendChild(frag);
  updateSelection();
}

$('videoList').addEventListener('click', event => {
  const subBtn = event.target.closest('[data-sub]');

  if (subBtn) {
    loadSubtitleOptions(Number(subBtn.dataset.sub), subBtn);
    return;
  }

  if (event.target.closest('.subtitle-options')) return;

  const row = event.target.closest('.video-row');
  if (!row) return;

  const check = row.querySelector('.video-check');
  if (event.target !== check) check.checked = !check.checked;

  row.classList.toggle('selected', check.checked);
  updateSelection();
});

function visibleRows() {
  return [...document.querySelectorAll('.video-row')].filter(r => r.style.display !== 'none');
}

function setChecked(rows, value) {
  rows.forEach(row => {
    row.querySelector('.video-check').checked = value;
    row.classList.toggle('selected', value);
  });
  updateSelection();
}

function updateSelection() {
  const rows = [...document.querySelectorAll('.video-row')];
  const selected = rows.filter(r => r.querySelector('.video-check').checked);
  const duration = selected.reduce(
    (sum, r) => sum + (Number(state.info.entries[r.dataset.index].duration) || 0), 0);

  $('selectionCount').textContent = `${faNum(selected.length)} از ${faNum(rows.length)} انتخاب شده`;
  $('selectionMeta').textContent = duration ? `مجموع ${formatDuration(duration)}` : '';
  $('downloadBtn').disabled = selected.length === 0;
  $('downloadBtnText').textContent =
    selected.length > 1 ? `دانلود ${faNum(selected.length)} ویدیو` : 'دانلود';
}

$('selectAllBtn').addEventListener('click', () => setChecked(visibleRows(), true));
$('deselectAllBtn').addEventListener('click', () => setChecked(visibleRows(), false));
$('invertBtn').addEventListener('click', () => {
  visibleRows().forEach(row => {
    const check = row.querySelector('.video-check');
    check.checked = !check.checked;
    row.classList.toggle('selected', check.checked);
  });
  updateSelection();
});

$('rangeBtn').addEventListener('click', () => {
  const from = Number($('rangeFrom').value) || 1;
  const to = Number($('rangeTo').value) || Infinity;

  document.querySelectorAll('.video-row').forEach(row => {
    const n = state.info.entries[row.dataset.index].index;
    const inside = n >= from && n <= to;
    row.querySelector('.video-check').checked = inside;
    row.classList.toggle('selected', inside);
  });

  updateSelection();
});

$('filterInput').addEventListener('input', () => {
  const q = $('filterInput').value.trim().toLowerCase();

  document.querySelectorAll('.video-row').forEach(row => {
    const title = state.info.entries[row.dataset.index].title.toLowerCase();
    row.style.display = !q || title.includes(q) ? '' : 'none';
  });
});

/* ------------------------------ subtitles ------------------------------ */

async function loadSubtitleOptions(index, button) {
  const video = state.info.entries[index];
  const box = $(`sub-${index}`);

  if (box.classList.contains('open') && box.dataset.loaded) {
    box.classList.remove('open');
    return;
  }

  box.classList.add('open');
  if (box.dataset.loaded) return;

  button.disabled = true;
  box.textContent = 'در حال بررسی زیرنویس‌ها…';

  try {
    const options = await api.fetchSubtitleOptions(video.url);

    if (!options.length) {
      box.textContent = 'برای این ویدیو زیرنویسی وجود ندارد.';
      return;
    }

    box.dataset.loaded = '1';
    box.innerHTML = `
      <label>زبان
        <select class="select subtitle-lang">
          ${options.map(o => `<option value="${escapeHtml(o.lang)}">${escapeHtml(o.name)} (${escapeHtml(o.lang)})</option>`).join('')}
        </select>
      </label>
      <label>نوع
        <select class="select subtitle-source">
          <option value="manual">دستی</option>
          <option value="automatic">خودکار</option>
        </select>
      </label>
      <label>فرمت
        <select class="select subtitle-format">
          <option value="srt">SRT</option>
          <option value="vtt">VTT</option>
        </select>
      </label>
      <label class="subtitle-enable">
        <input type="checkbox" class="check subtitle-enabled" /> دانلود زیرنویس
      </label>`;

    const lang = box.querySelector('.subtitle-lang');
    const source = box.querySelector('.subtitle-source');

    const sync = () => {
      const selected = options.find(o => o.lang === lang.value);
      [...source.options].forEach(opt => {
        opt.disabled = opt.value === 'manual' ? !selected.manual : !selected.automatic;
      });
      if (source.selectedOptions[0]?.disabled) {
        source.value = selected.manual ? 'manual' : 'automatic';
      }
    };

    lang.addEventListener('change', sync);
    sync();
  } catch (error) {
    box.textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

/* ------------------------------ download bar ------------------------------ */

function syncModeUi() {
  document.querySelectorAll('#modeSeg button').forEach(b =>
    b.classList.toggle('active', b.dataset.value === state.mode));
  setHidden($('qualitySelect'), state.mode === 'audio');
  setHidden($('audioFormatSelect'), state.mode !== 'audio');
}

$('modeSeg').addEventListener('click', event => {
  const btn = event.target.closest('button[data-value]');
  if (!btn) return;
  state.mode = btn.dataset.value;
  state.barTouched = true;
  syncModeUi();
});

['qualitySelect', 'audioFormatSelect'].forEach(id =>
  $(id).addEventListener('change', () => { state.barTouched = true; }));

function collectSelected() {
  const options = {
    mode: state.mode,
    quality: $('qualitySelect').value,
    audioFormat: $('audioFormatSelect').value
  };

  return [...document.querySelectorAll('.video-row')]
    .filter(row => row.querySelector('.video-check').checked)
    .map(row => {
      const video = state.info.entries[row.dataset.index];
      const box = row.querySelector('.subtitle-options');
      let subtitle = null;

      if (box?.querySelector('.subtitle-enabled')?.checked) {
        subtitle = {
          lang: box.querySelector('.subtitle-lang').value,
          source: box.querySelector('.subtitle-source').value,
          format: box.querySelector('.subtitle-format').value
        };
      }

      return {
        title: video.title,
        url: video.url,
        thumbnail: video.thumbnail,
        index: video.index,
        folder: video.folder || state.info.folder || null,
        options,
        subtitle
      };
    });
}

$('downloadBtn').addEventListener('click', async () => {
  const items = collectSelected();

  if (!items.length) return toast('حداقل یک ویدیو را انتخاب کنید.');

  try {
    const accepted = await api.startDownload(items);
    toast(`${faNum(accepted.length)} مورد به صف اضافه شد.`, 'ok');
    showTab('queue');
  } catch (error) {
    toast(error.message, 'error');
  }
});

/* ------------------------------ queue rendering ------------------------------ */

function jobHtml(job) {
  return `
    <div class="thumb">${job.thumbnail ? `<img loading="lazy" src="${escapeHtml(job.thumbnail)}" alt="" />` : ''}</div>
    <div class="item-info">
      <div class="job-title" data-ref="title"></div>
      <div class="job-meta">
        <span class="status-tag" data-ref="status"></span>
        <span data-ref="extra"></span>
      </div>
      <div class="job-error" data-ref="error"></div>
    </div>
    <div class="metrics">
      <div class="bar"><span data-ref="bar"></span></div>
      <div class="metric-line">
        <span data-ref="percent"></span>
        <span class="ltr" data-ref="speed"></span>
      </div>
    </div>
    <div class="job-actions" data-ref="actions"></div>`;
}

function createJobEl(job) {
  const root = document.createElement('div');
  root.className = 'job';
  root.dataset.id = job.id;
  root.innerHTML = jobHtml(job);

  const refs = {};
  root.querySelectorAll('[data-ref]').forEach(el => { refs[el.dataset.ref] = el; });
  refs.title.textContent = job.title;
  refs.title.title = job.title;

  return { root, refs, actionsKey: null };
}

function actionButtons(job) {
  const b = [];

  if (['queued', 'downloading', 'paused'].includes(job.status)) {
    b.push(`<button class="icon-btn danger" data-act="cancel" title="لغو" aria-label="لغو">${icon('x')}</button>`);
  }
  if (['error', 'canceled'].includes(job.status)) {
    b.push(`<button class="icon-btn" data-act="retry" title="تلاش مجدد" aria-label="تلاش مجدد">${icon('retry')}</button>`);
  }
  if (job.status === 'done') {
    b.push(`<button class="icon-btn" data-act="reveal" title="نمایش فایل" aria-label="نمایش فایل">${icon('folder')}</button>`);
  }
  if (['done', 'error', 'canceled', 'paused', 'queued'].includes(job.status)) {
    b.push(`<button class="icon-btn" data-act="remove" title="حذف از فهرست" aria-label="حذف">${icon('trash')}</button>`);
  }

  return b.join('');
}

function updateJobEl(entry, job) {
  const { root, refs } = entry;
  const pct = Math.max(0, Math.min(100, Number(job.progress) || 0));

  root.className = `job st-${job.status}${job.stage === 'processing' ? ' stage-processing' : ''}`;

  refs.status.textContent =
    job.status === 'downloading' && job.stage === 'processing'
      ? 'در حال ترکیب و پردازش'
      : STATUS_TEXT[job.status] || job.status;

  const extra = [];
  if (job.number) extra.push(`#${faNum(job.number)}`);
  if (job.status === 'downloading' && job.total) {
    extra.push(`${formatBytes(job.downloaded)} / ${formatBytes(job.total)}`);
  }
  if (job.status === 'downloading' && job.eta != null && job.stage !== 'processing') {
    extra.push(`باقی‌مانده ${formatEta(job.eta)}`);
  }
  if (job.attempt > 1 && job.status === 'downloading') extra.push(`تلاش ${faNum(job.attempt)}`);
  refs.extra.textContent = extra.join(' · ');

  refs.error.textContent = job.error || '';
  setHidden(refs.error, !job.error);

  refs.bar.style.width = `${job.status === 'done' ? 100 : pct}%`;
  refs.percent.textContent = job.status === 'done' ? 'کامل' : `${faNum(pct.toFixed(1))}٪`;
  refs.speed.textContent = job.status === 'downloading' ? formatSpeed(job.speed) : '';

  const key = `${job.status}`;
  if (entry.actionsKey !== key) {
    refs.actions.innerHTML = actionButtons(job);
    entry.actionsKey = key;
  }
}

function matchesFilter(job) {
  switch (state.queueFilter) {
    case 'active': return job.status === 'downloading';
    case 'queued': return ['queued', 'paused'].includes(job.status);
    case 'done': return job.status === 'done';
    case 'failed': return ['error', 'canceled'].includes(job.status);
    default: return true;
  }
}

function renderQueue(snapshot) {
  const jobs = snapshot.jobs || [];
  state.blocked = snapshot.blocked;
  state.userPaused = snapshot.userPaused;
  state.jobs = new Map(jobs.map(j => [j.id, j]));

  const list = $('queueList');
  const wanted = jobs.filter(matchesFilter);
  const wantedIds = new Set(wanted.map(j => j.id));

  // Remove vanished rows
  for (const [id, entry] of state.jobEls) {
    if (!wantedIds.has(id)) {
      entry.root.remove();
      state.jobEls.delete(id);
    }
  }

  // Create/update/reorder
  let previous = null;

  for (const job of wanted) {
    let entry = state.jobEls.get(job.id);

    if (!entry) {
      entry = createJobEl(job);
      state.jobEls.set(job.id, entry);
    }

    updateJobEl(entry, job);

    const expectedNext = previous ? previous.nextSibling : list.firstChild;
    if (entry.root !== expectedNext) list.insertBefore(entry.root, expectedNext);
    previous = entry.root;
  }

  setHidden($('queueEmpty'), jobs.length > 0);

  // Stats
  const c = snapshot.stats?.counts || {};
  $('statActive').textContent = faNum(c.downloading || 0);
  $('statQueued').textContent = faNum((c.queued || 0) + (c.paused || 0));
  $('statDone').textContent = faNum(c.done || 0);
  $('statFailed').textContent = faNum((c.error || 0) + (c.canceled || 0));

  const pending = snapshot.stats?.pending || 0;
  $('queueBadge').textContent = faNum(pending);
  setHidden($('queueBadge'), pending === 0);

  const hasPaused = jobs.some(j => j.status === 'paused');
  setHidden($('resumeBtn'), !(hasPaused || snapshot.userPaused || snapshot.blocked));
  setHidden($('pauseAllBtn'), snapshot.userPaused || Boolean(snapshot.blocked) || pending === 0);

  renderBlockBanner();
}

function onProgress(job) {
  state.jobs.set(job.id, job);
  const entry = state.jobEls.get(job.id);
  if (entry) updateJobEl(entry, job);
}

$('queueList').addEventListener('click', async event => {
  const btn = event.target.closest('[data-act]');
  if (!btn) return;

  const id = btn.closest('.job').dataset.id;

  try {
    switch (btn.dataset.act) {
      case 'cancel': await api.cancelDownload(id); break;
      case 'retry': await api.retryDownload(id); break;
      case 'remove': await api.removeJob(id); break;
      case 'reveal': {
        const r = await api.revealJob(id);
        if (r.missing) toast('فایل پیدا نشد؛ پوشه دانلود باز شد.');
        break;
      }
    }
  } catch (error) {
    toast(error.message, 'error');
  }
});

$('queueFilter').addEventListener('click', async event => {
  const btn = event.target.closest('[data-filter]');
  if (!btn) return;

  state.queueFilter = btn.dataset.filter;
  document.querySelectorAll('#queueFilter .fchip').forEach(c =>
    c.classList.toggle('active', c === btn));

  renderQueue(await api.getQueue());
});

$('pauseAllBtn').addEventListener('click', () => api.pauseAll());
$('resumeBtn').addEventListener('click', () => api.resumeQueue());
$('retryAllBtn').addEventListener('click', async () => {
  const result = await api.retryDownload(null);
  if (!result.retried) toast('مورد ناموفقی برای تلاش مجدد نیست.');
});
$('clearDoneBtn').addEventListener('click', () => api.clearFinished());
$('openFolderBtn').addEventListener('click', () => api.openDownloads());

/* ------------------------------ block banner ------------------------------ */

let blockTicker = null;

function renderBlockBanner() {
  const b = state.blocked;
  const banner = $('blockBanner');

  clearInterval(blockTicker);
  blockTicker = null;

  if (!b) {
    setHidden(banner, true);
    return;
  }

  setHidden(banner, false);

  const update = () => {
    const meter = $('blockMeter');

    if (b.auto && b.resumeAt) {
      const remaining = Math.max(0, Math.round((b.resumeAt - Date.now()) / 1000));
      const total = Math.max(1, Math.round((b.resumeAt - (b.startedAt || Date.now())) / 1000));
      const m = Math.floor(remaining / 60);
      const s = String(remaining % 60).padStart(2, '0');

      $('blockText').textContent =
        `ادامه خودکار تا ${m}:${s} دیگر (تلاش ${faNum(b.attempt)} از ${faNum(b.maxAttempts)}). ` +
        (b.cookieSource === 'browser'
          ? 'کوکی تازه از مرورگر خوانده خواهد شد.'
          : 'اگر منبع کوکی «از مرورگر» نیست، آن را در تنظیمات فعال کنید تا شانس موفقیت بیشتر شود.');

      setHidden(meter, false);
      $('blockMeterFill').style.width = `${Math.min(100, 100 - (remaining / total) * 100)}%`;
    } else {
      $('blockText').textContent =
        'ادامه خودکار تمام شد یا خاموش است. در مرورگر خود وارد یوتیوب شوید، منبع کوکی را «از مرورگر» بگذارید و سپس ادامه را بزنید.';
      setHidden(meter, true);
    }
  };

  b.startedAt = b.startedAt || Date.now();
  update();
  blockTicker = setInterval(update, 1000);
}

$('blockResumeBtn').addEventListener('click', () => api.resumeQueue());
$('blockSettingsBtn').addEventListener('click', () => showTab('settings'));

/* ------------------------------ history ------------------------------ */

async function loadHistory() {
  state.history = await api.getHistory();
  renderHistory();
}

function renderHistory() {
  const q = $('historySearch').value.trim().toLowerCase();
  const items = state.history.filter(i => !q || i.title.toLowerCase().includes(q));
  const list = $('historyList');

  setHidden($('historyEmpty'), state.history.length > 0);

  list.innerHTML = items.map(item => `
    <div class="job st-done" data-hid="${escapeHtml(item.id)}">
      <div class="thumb">${item.thumbnail ? `<img loading="lazy" src="${escapeHtml(item.thumbnail)}" alt="" />` : ''}</div>
      <div class="item-info">
        <div class="job-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        <div class="job-meta">
          <span class="status-tag">${item.mode === 'audio' ? 'صدا' : 'ویدیو'}</span>
          <span>${escapeHtml(formatDate(item.finishedAt))}</span>
        </div>
      </div>
      <div></div>
      <div class="job-actions">
        <button class="icon-btn" data-hact="reveal" title="نمایش فایل" aria-label="نمایش فایل">${icon('folder')}</button>
        <button class="icon-btn" data-hact="again" title="دانلود دوباره" aria-label="دانلود دوباره">${icon('retry')}</button>
        <button class="icon-btn danger" data-hact="remove" title="حذف از تاریخچه" aria-label="حذف">${icon('trash')}</button>
      </div>
    </div>`).join('');
}

$('historySearch').addEventListener('input', renderHistory);

$('historyList').addEventListener('click', async event => {
  const btn = event.target.closest('[data-hact]');
  if (!btn) return;

  const id = btn.closest('[data-hid]').dataset.hid;
  const item = state.history.find(i => i.id === id);

  switch (btn.dataset.hact) {
    case 'reveal': {
      const r = await api.revealHistory(id);
      if (r.missing) toast('فایل پیدا نشد (شاید جابه‌جا یا حذف شده)؛ پوشه دانلود باز شد.');
      break;
    }
    case 'again':
      showTab('download');
      urlInput.value = item.url;
      autoGrow();
      fetchInfo();
      break;
    case 'remove':
      await api.removeHistory(id);
      state.history = state.history.filter(i => i.id !== id);
      renderHistory();
      break;
  }
});

$('historyClearBtn').addEventListener('click', async () => {
  if (!state.history.length) return;
  if (!confirm('کل تاریخچه پاک شود؟ (فایل‌های دانلودشده حذف نمی‌شوند)')) return;
  await api.clearHistory();
  state.history = [];
  renderHistory();
});

/* ------------------------------ wiring & startup ------------------------------ */

api.onProgress(onProgress);
api.onQueue(snapshot => {
  // The main process sends `blocked` without the local start time.
  if (snapshot.blocked && state.blocked?.attempt === snapshot.blocked.attempt) {
    snapshot.blocked.startedAt = state.blocked.startedAt;
  }
  renderQueue(snapshot);
});
api.onHistoryAdded(item => {
  state.history.unshift(item);
});

document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v' &&
      document.activeElement === document.body) {
    $('pasteBtn').click();
  }
});

async function init() {
  const initial = await api.getState();

  state.settings = initial.settings;
  state.mode = initial.settings.mode;

  syncSettingsUi();
  showCookieStatus(initial.cookieStatus);
  showEngine(initial.engine);

  if (!initial.engine.available) {
    toast(initial.engine.message || 'yt-dlp نصب نیست.', 'error');
  } else if (!initial.engine.ffmpeg) {
    toast('FFmpeg پیدا نشد. برای ترکیب صدا و تصویر آن را نصب کنید.', 'error');
  }

  renderQueue(await api.getQueue());
  checkClipboard();
}

init().catch(error => toast(error.message, 'error'));
