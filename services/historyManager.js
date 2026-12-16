'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const MAX_ENTRIES = 1000;

class HistoryManager {
  constructor(userData) {
    this.file = path.join(userData, 'history.json');
    this.queueFile = path.join(userData, 'queue.json');
    this.items = [];
    this.saveTimer = null;
  }

  async load() {
    try {
      const data = JSON.parse(await fs.readFile(this.file, 'utf8'));
      this.items = Array.isArray(data) ? data : [];
    } catch {
      this.items = [];
    }
  }

  list() {
    return this.items;
  }

  add(job) {
    this.items.unshift({
      id: randomUUID(),
      title: job.title,
      url: job.url,
      thumbnail: job.thumbnail || null,
      file: job.file || null,
      mode: job.options?.mode || null,
      finishedAt: Date.now()
    });

    if (this.items.length > MAX_ENTRIES) this.items.length = MAX_ENTRIES;

    this.scheduleSave();
    return this.items[0];
  }

  get(id) {
    return this.items.find(item => item.id === id) || null;
  }

  remove(id) {
    this.items = this.items.filter(item => item.id !== id);
    this.scheduleSave();
  }

  clear() {
    this.items = [];
    this.scheduleSave();
  }

  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.flush(), 500);
  }

  async flush() {
    clearTimeout(this.saveTimer);
    await fs.writeFile(this.file, JSON.stringify(this.items), 'utf8').catch(() => {});
  }

  /* Persisted unfinished queue */

  async saveQueue(list) {
    await fs.writeFile(this.queueFile, JSON.stringify(list), 'utf8').catch(() => {});
  }

  async loadQueue() {
    try {
      const data = JSON.parse(await fs.readFile(this.queueFile, 'utf8'));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }
}

module.exports = HistoryManager;
