/* Stockage : fichier local (dev), mémoire (secours) ou Upstash Redis via REST (Vercel / Netlify).
   Même interface pour les trois. Une collection = un hash Redis, un document = un champ JSON,
   ce qui évite d'écraser toute la base à chaque écriture. */
'use strict';
const fs = require('fs');
const path = require('path');

const COLLS = ['bookings', 'clinics', 'hotels', 'drivers', 'outbox'];
const clone = o => JSON.parse(JSON.stringify(o));

class MemoryStore {
  constructor() {
    this.kind = 'memory'; this.persistent = false;
    this.c = {}; COLLS.forEach(k => { this.c[k] = new Map(); });
    this.meta = {}; this.v = 0;
  }
  async list(c) { return [...this.c[c].values()].map(clone); }
  async get(c, id) { const x = this.c[c].get(id); return x ? clone(x) : null; }
  async put(c, id, doc) { this.c[c].set(id, clone(doc)); this._save(); }
  async del(c, id) { const ok = this.c[c].delete(id); this._save(); return ok; }
  async getSettings() { return this.meta.settings ? clone(this.meta.settings) : {}; }
  async setSettings(s) { this.meta.settings = clone(s); this._save(); }
  async bump() { this.v++; this._save(); return this.v; }
  async version() { return this.v; }
  async nextSeq() { this.meta.seq = (this.meta.seq || 1000) + 1; this._save(); return this.meta.seq; }
  async setSeq(n) { this.meta.seq = n; this._save(); }
  async claimSeed() { if (this.meta.seeded) return false; this.meta.seeded = true; this._save(); return true; }
  async wipe() { COLLS.forEach(k => this.c[k].clear()); this._save(); }
  _save() {}
}

class FileStore extends MemoryStore {
  constructor(file) {
    super(); this.kind = 'file'; this.persistent = true; this.file = file;
    try {
      const o = JSON.parse(fs.readFileSync(file, 'utf8'));
      COLLS.forEach(k => (o.c[k] || []).forEach(d => this.c[k].set(d.id, d)));
      this.meta = o.meta || {}; this.v = o.v || 0;
    } catch (e) { /* première exécution */ }
  }
  _save() {
    clearTimeout(this.t);
    this.t = setTimeout(() => {
      try {
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        const c = {}; COLLS.forEach(k => { c[k] = [...this.c[k].values()]; });
        fs.writeFileSync(this.file, JSON.stringify({ c, meta: this.meta, v: this.v }));
      } catch (e) { console.warn('Écriture du fichier de données impossible :', e.message); }
    }, 50);
  }
}

class UpstashStore {
  constructor(url, token) {
    this.kind = 'upstash'; this.persistent = true; this.url = url.replace(/\/$/, ''); this.token = token;
  }
  async _post(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + this.token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j && j.error) || 'Upstash HTTP ' + r.status);
    return j;
  }
  async cmd(args) { const j = await this._post(this.url, args); if (j.error) throw new Error(j.error); return j.result; }
  async pipe(cmds) {
    const j = await this._post(this.url + '/pipeline', cmds);
    return j.map(x => { if (x.error) throw new Error(x.error); return x.result; });
  }
  async list(c) {
    const flat = (await this.cmd(['HGETALL', 'am:' + c])) || [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (e) { /* ignoré */ } }
    return out;
  }
  async get(c, id) { const r = await this.cmd(['HGET', 'am:' + c, id]); return r ? JSON.parse(r) : null; }
  async put(c, id, doc) { await this.cmd(['HSET', 'am:' + c, id, JSON.stringify(doc)]); }
  async del(c, id) { return (await this.cmd(['HDEL', 'am:' + c, id])) > 0; }
  async getSettings() { const r = await this.cmd(['HGET', 'am:meta', 'settings']); return r ? JSON.parse(r) : {}; }
  async setSettings(s) { await this.cmd(['HSET', 'am:meta', 'settings', JSON.stringify(s)]); }
  async bump() { return Number(await this.cmd(['INCR', 'am:ver'])); }
  async version() { return Number(await this.cmd(['GET', 'am:ver'])) || 0; }
  async nextSeq() { return Number(await this.cmd(['HINCRBY', 'am:meta', 'seq', 1])); }
  async setSeq(n) { await this.cmd(['HSET', 'am:meta', 'seq', n]); }
  async claimSeed() { return (await this.cmd(['SET', 'am:seeded', '1', 'NX'])) === 'OK'; }
  async wipe() { await this.pipe(COLLS.map(k => ['DEL', 'am:' + k])); }
}

let instance = null;
function getStore() {
  if (instance) return instance;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) instance = new UpstashStore(url, token);
  else if (process.env.VERCEL || process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    console.warn('[almedicall] Aucun stockage Redis configuré : données en mémoire, non persistantes.');
    instance = new MemoryStore();
  } else instance = new FileStore(process.env.AM_DATA_FILE || path.join(__dirname, '..', '.data', 'db.json'));
  return instance;
}
function resetInstance() { instance = null; }

module.exports = { getStore, resetInstance, MemoryStore, FileStore, UpstashStore, COLLS };
