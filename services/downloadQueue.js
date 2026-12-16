'use strict';

const { randomUUID } = require('node:crypto');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const PROGRESS_INTERVAL_MS = 250;
const RETRYABLE = new Set(['NETWORK', 'RATE']);

class DownloadQueue {
  /**
   * hooks: {
   *   onJobDone(job), onBlocked(info), onIdle(stats), onStats(stats), onPersist(list)
   * }
   */
  constructor(engine, settingsProvider, send, hooks = {}) {
    this.engine = engine;
    this.settingsProvider = settingsProvider;
    this.send = send;
    this.hooks = hooks;

    this.jobs = new Map();
    this.order = [];
    this.running = new Set();

    this.blocked = null;
    this.userPaused = false;
    this.resumeTimer = null;
    this.pumpTimer = null;
    this.nextStartAt = 0;
    this.autoAttempts = 0;
    this.nextNumber = 1;
    this.completedThisRun = 0;

    this.structureTimer = null;
    this.persistTimer = null;
  }

  /* ------------------------------ views ------------------------------ */

  toPublicJob(job) {
    return {
      id: job.id,
      number: job.number || null,
      title: job.title,
      url: job.url,
      thumbnail: job.thumbnail || null,
      folder: job.folder || null,
      status: job.status,
      stage: job.stage || null,
      progress: job.progress || 0,
      speed: job.speed ?? null,
      eta: job.eta ?? null,
      downloaded: job.downloaded ?? null,
      total: job.total ?? null,
      error: job.error || null,
      errorCode: job.errorCode || null,
      file: job.file || null,
      options: job.options || null,
      subtitle: job.subtitle || null,
      attempt: job.attempt || 0
    };
  }

  stats() {
    const counts = { queued: 0, downloading: 0, paused: 0, done: 0, error: 0, canceled: 0 };
    let progressSum = 0;
    let activeCount = 0;

    for (const id of this.order) {
      const job = this.jobs.get(id);
      if (!job) continue;

      counts[job.status] = (counts[job.status] || 0) + 1;

      if (['queued', 'downloading', 'paused'].includes(job.status)) {
        activeCount += 1;
        progressSum += job.progress || 0;
      }
    }

    // Overall progress over everything that was started in this run.
    const total = counts.done + activeCount;
    const overall = total ? (counts.done * 100 + progressSum) / total / 100 : 0;

    return { counts, overall, pending: activeCount };
  }

  getSnapshot() {
    return {
      jobs: this.order
        .map(id => this.jobs.get(id))
        .filter(Boolean)
        .map(job => this.toPublicJob(job)),
      blocked: this.blocked,
      userPaused: this.userPaused,
      stats: this.stats()
    };
  }

  /* --------------------------- notifications ------------------------- */

  /** Full structural update (debounced). */
  publish() {
    if (this.structureTimer) return;

    this.structureTimer = setTimeout(() => {
      this.structureTimer = null;
      this.send('download:queue', this.getSnapshot());
      this.hooks.onStats?.(this.stats());
      this.schedulePersist();
    }, 40);
  }

  /** Lightweight per-job progress update (throttled). */
  emitProgress(job, force = false) {
    const now = Date.now();

    if (!force && now - (job._lastEmit || 0) < PROGRESS_INTERVAL_MS) return;

    job._lastEmit = now;
    this.send('download:progress', this.toPublicJob(job));
    this.hooks.onStats?.(this.stats());
  }

  schedulePersist() {
    if (!this.hooks.onPersist || this.persistTimer) return;

    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      this.hooks.onPersist(this.serialize());
    }, 1500);
  }

  serialize() {
    return this.order
      .map(id => this.jobs.get(id))
      .filter(job => job && ['queued', 'downloading', 'paused', 'error', 'canceled'].includes(job.status))
      .map(job => ({
        ...this.toPublicJob(job),
        status: job.status === 'downloading' || job.status === 'queued' ? 'paused' : job.status,
        outputName: job.outputName || null,
        number: job.number
      }));
  }

  /** Restores a persisted queue as paused so the user decides when to continue. */
  restore(list) {
    if (!Array.isArray(list)) return;

    for (const saved of list) {
      if (!saved?.url || !saved?.title) continue;

      const job = {
        ...saved,
        id: randomUUID(),
        status: 'paused',
        speed: null,
        eta: null,
        error: 'بعد از بستن برنامه متوقف شد؛ «ادامه» را بزنید.',
        errorCode: null,
        cancelRequested: false
      };

      this.jobs.set(job.id, job);
      this.order.push(job.id);
      this.nextNumber = Math.max(this.nextNumber, (Number(job.number) || 0) + 1);
    }

    this.publish();
  }

  /* ------------------------------ enqueue ---------------------------- */

  enqueue(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('هیچ ویدیویی انتخاب نشده است.');
    }

    const settings = this.settingsProvider();
    const accepted = [];

    for (const item of items) {
      if (!item || typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url)) {
        continue;
      }

      let number = null;

      if (settings.numbering === 'continuous') number = this.nextNumber++;
      else if (settings.numbering === 'playlist' && item.index) number = Number(item.index);

      const job = {
        id: randomUUID(),
        title: String(item.title || 'youtube-video'),
        url: item.url,
        thumbnail: item.thumbnail || null,
        folder: item.folder || null,
        options: item.options || null,
        subtitle: item.subtitle || null,
        number,
        status: 'queued',
        progress: 0,
        speed: null,
        eta: null,
        error: null,
        cancelRequested: false,
        attempt: 0
      };

      this.jobs.set(job.id, job);
      this.order.push(job.id);
      accepted.push(this.toPublicJob(job));
    }

    if (!accepted.length) throw new Error('لینک معتبری برای دانلود پیدا نشد.');

    this.userPaused = false;
    this.publish();
    this.pump();

    return accepted;
  }

  /* ----------------------------- scheduler --------------------------- */

  nextQueued() {
    for (const id of this.order) {
      const job = this.jobs.get(id);
      if (job && job.status === 'queued' && !this.running.has(id)) return job;
    }
    return null;
  }

  schedulePump(ms) {
    clearTimeout(this.pumpTimer);
    this.pumpTimer = setTimeout(() => this.pump(), Math.max(50, ms));
  }

  pump() {
    if (this.blocked || this.userPaused) return;

    const settings = this.settingsProvider();

    if (this.running.size >= settings.concurrency) return;

    const wait = this.nextStartAt - Date.now();

    if (wait > 0) {
      this.schedulePump(wait);
      return;
    }

    const job = this.nextQueued();

    if (!job) {
      this.checkIdle();
      return;
    }

    this.start(job);

    // Stagger additional parallel starts a little.
    if (this.running.size < settings.concurrency && this.nextQueued()) {
      this.nextStartAt = Date.now() + 1500 + Math.random() * 2000;
      this.schedulePump(this.nextStartAt - Date.now());
    }
  }

  randomDelayMs() {
    const s = this.settingsProvider();
    const min = Math.max(0, Number(s.delayMin) || 0);
    const max = Math.max(min, Number(s.delayMax) || min);

    return (min + Math.random() * (max - min)) * 1000;
  }

  checkIdle() {
    if (this.running.size > 0 || this.blocked) return;

    const waiting = this.order.some(id => {
      const job = this.jobs.get(id);
      return job && ['queued', 'downloading'].includes(job.status);
    });

    if (!waiting && this.completedThisRun > 0) {
      const done = this.completedThisRun;
      this.completedThisRun = 0;
      this.hooks.onIdle?.({ done, stats: this.stats() });
    }
  }

  async start(job) {
    this.running.add(job.id);

    job.status = 'downloading';
    job.stage = 'download';
    job.error = null;
    job.errorCode = null;
    job.cancelRequested = false;
    job.interrupt = null;
    job.progress = job.progress || 0;

    this.emitProgress(job, true);
    this.publish();

    let error = null;
    let result = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      job.attempt = attempt + 1;

      if (job.interrupt) break;

      try {
        result = await this.engine.download(job, job.id, update => {
          if (job.interrupt) return;
          Object.assign(job, update);
          this.emitProgress(job);
        });

        error = null;
        break;
      } catch (e) {
        error = e;

        if (job.interrupt) break;

        if (e.code === 'BOT' || e.code === 'COOKIE_BROWSER') break;

        if (!RETRYABLE.has(e.code) || attempt >= 2) break;

        job.error = `تلاش مجدد ${attempt + 1}/2 — ${e.message}`;
        this.emitProgress(job, true);

        await sleep(1500 * 2 ** attempt);
      }
    }

    this.running.delete(job.id);
    job.speed = null;
    job.eta = null;
    job.stage = null;

    if (job.interrupt) {
      job.status = job.interrupt;
      job.error = job.interrupt === 'paused' ? job.pauseReason || null : 'توسط کاربر لغو شد.';
      job.interrupt = null;
    } else if (error) {
      job.status = 'error';
      job.error = error.message;
      job.errorCode = error.code || null;

      if (error.code === 'BOT') {
        // Put the job back at the head of the line; it will run after the block.
        job.status = 'paused';
        job.error = 'منتظر رفع محدودیت یوتیوب…';
        this.block(job, error);
      }
    } else {
      job.status = 'done';
      job.progress = 100;
      job.error = null;
      job.file = result?.file || null;

      this.autoAttempts = 0;
      this.completedThisRun += 1;
      this.nextStartAt = Date.now() + this.randomDelayMs();

      this.hooks.onJobDone?.(this.toPublicJob(job));
    }

    this.emitProgress(job, true);
    this.publish();

    if (this.hooks.onStats) this.hooks.onStats(this.stats());

    this.pump();
    this.checkIdle();
  }

  /* ------------------------------ blocking --------------------------- */

  block(triggerJob, error) {
    if (this.blocked) return;

    const s = this.settingsProvider();
    const auto = s.autoResume && this.autoAttempts < s.maxAutoResume;

    this.autoAttempts += 1;

    // Exponential cool-down: 2, 4, 8 … minutes (capped at 30).
    const minutes = Math.min(30, s.cooldownMinutes * 2 ** Math.max(0, this.autoAttempts - 1));
    const resumeAt = auto ? Date.now() + minutes * 60_000 : null;

    this.blocked = {
      message: error?.message || 'یوتیوب دانلود را موقتاً محدود کرد.',
      auto,
      attempt: this.autoAttempts,
      maxAttempts: s.maxAutoResume,
      resumeAt,
      startedAt: Date.now(),
      cookieSource: s.cookieSource
    };

    for (const id of this.order) {
      const job = this.jobs.get(id);
      if (!job || id === triggerJob?.id) continue;

      if (job.status === 'downloading') {
        job.interrupt = 'paused';
        job.pauseReason = 'متوقف‌شده به‌دلیل محدودیت یوتیوب';
        this.engine.cancel(id);
      } else if (job.status === 'queued') {
        job.status = 'paused';
        job.error = 'متوقف‌شده به‌دلیل محدودیت یوتیوب';
      }
    }

    clearTimeout(this.resumeTimer);

    if (auto) {
      this.resumeTimer = setTimeout(() => this.resume(true), minutes * 60_000);
    }

    this.hooks.onBlocked?.(this.blocked);
    this.publish();
  }

  resume(auto = false) {
    clearTimeout(this.resumeTimer);
    this.resumeTimer = null;

    if (!auto) this.autoAttempts = 0;

    this.blocked = null;
    this.userPaused = false;

    let resumed = 0;

    for (const id of this.order) {
      const job = this.jobs.get(id);

      if (job && job.status === 'paused') {
        job.status = 'queued';
        job.error = null;
        resumed += 1;
        this.emitProgress(job, true);
      }
    }

    this.nextStartAt = 0;
    this.publish();
    this.pump();

    return { resumed };
  }

  /** User pause: stops running downloads (partial files are kept) and holds the queue. */
  pauseAll() {
    this.userPaused = true;

    for (const id of this.order) {
      const job = this.jobs.get(id);
      if (!job) continue;

      if (job.status === 'downloading') {
        job.interrupt = 'paused';
        job.pauseReason = 'توسط کاربر متوقف شد.';
        this.engine.cancel(id);
      } else if (job.status === 'queued') {
        job.status = 'paused';
        job.error = 'توسط کاربر متوقف شد.';
        this.emitProgress(job, true);
      }
    }

    this.publish();
  }

  /* ----------------------------- job actions ------------------------- */

  cancel(id) {
    const job = this.jobs.get(id);

    if (!job || job.status === 'done') return false;

    if (job.status === 'downloading') {
      job.interrupt = 'canceled';
      this.engine.cancel(id);
    } else {
      job.status = 'canceled';
      job.error = 'توسط کاربر لغو شد.';
      job.speed = null;
      job.eta = null;
      this.emitProgress(job, true);
    }

    this.publish();
    return true;
  }

  cancelAll() {
    for (const id of [...this.order]) {
      const job = this.jobs.get(id);
      if (job && ['queued', 'downloading', 'paused'].includes(job.status)) {
        this.cancel(id);
      }
    }

    this.engine.cancelAll();
  }

  retry(id = null) {
    const ids = id
      ? [id]
      : this.order.filter(x => ['error', 'canceled'].includes(this.jobs.get(x)?.status));

    let retried = 0;

    for (const jobId of ids) {
      const job = this.jobs.get(jobId);

      if (!job || !['canceled', 'error', 'paused'].includes(job.status)) continue;

      job.status = 'queued';
      job.progress = job.progress || 0;
      job.speed = null;
      job.eta = null;
      job.error = null;
      job.errorCode = null;
      job.attempt = 0;

      retried += 1;
      this.emitProgress(job, true);
    }

    if (retried > 0) {
      this.userPaused = false;
      this.publish();
      this.pump();
    }

    return { retried };
  }

  remove(id) {
    const job = this.jobs.get(id);

    if (!job || ['downloading'].includes(job.status)) return false;

    this.jobs.delete(id);
    this.order = this.order.filter(x => x !== id);
    this.publish();

    return true;
  }

  clearFinished() {
    let removed = 0;

    for (const id of [...this.order]) {
      const job = this.jobs.get(id);

      if (job && job.status === 'done') {
        this.jobs.delete(id);
        this.order = this.order.filter(x => x !== id);
        removed += 1;
      }
    }

    this.publish();
    return { removed };
  }

  getJob(id) {
    const job = this.jobs.get(id);
    return job ? this.toPublicJob(job) : null;
  }
}

module.exports = DownloadQueue;
