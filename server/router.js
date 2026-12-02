/* Routeur REST d'ALMEDICALL : pur (requête → réponse), sans dépendance à un hébergeur.
   Utilisé tel quel par le serveur local, la fonction Vercel et la fonction Netlify. */
'use strict';
const crypto = require('crypto');
const { getStore } = require('./store');
const auth = require('./auth');
const { deliver, EMAIL } = require('./mail');
const { buildSeed } = require('./seed');
const { SOINS, STATUS, totals, num, soinOf } = require('./ref');

const COLLS = ['bookings', 'clinics', 'hotels', 'drivers'];
const PUBLIC_MAX_BOOKINGS = 500;
const HIDE_DEMO = process.env.AM_HIDE_DEMO === '1';

// Ce que la clinique a le droit de faire passer d'un statut à l'autre
const CLINIC_NEXT = {
  demande: ['devis_envoye', 'refuse'], devis_envoye: ['accepte', 'refuse'], accepte: ['en_soins'],
  confirme: ['en_soins'], en_soins: ['termine'], termine: [], refuse: [], annule: []
};

const err = (status, message) => Object.assign(new Error(message), { http: status });
const ok = (body, status = 200) => ({ status, body });
const rid = p => p + crypto.randomBytes(4).toString('hex');
const nowISO = () => new Date().toISOString();
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);

/* ---------- amorçage ---------- */
let seeded = false;
async function ensureSeed(st) {
  if (seeded) return;
  if (await st.claimSeed()) await loadSeed(st);
  seeded = true;
}
async function loadSeed(st) {
  const s = buildSeed();
  await st.wipe();
  for (const c of COLLS) for (const d of s[c]) {
    if (c === 'bookings') d.trackKey = d.trackKey || 'demo' + String(d.ref).replace(/\D/g, '');
    await st.put(c, d.id, d);
  }
  await st.setSettings(s.settings);
  await st.setSeq(s.seq);
}

async function readDB(st) {
  const [bookings, clinics, hotels, drivers, outbox, settings] = await Promise.all([
    st.list('bookings'), st.list('clinics'), st.list('hotels'), st.list('drivers'), st.list('outbox'), st.getSettings()
  ]);
  const byOrd = (a, b) => (a.ord || 0) - (b.ord || 0);
  clinics.sort(byOrd); hotels.sort(byOrd); drivers.sort(byOrd);
  bookings.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  outbox.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { bookings, clinics, hotels, drivers, outbox, settings };
}

/* ---------- vues par rôle ---------- */
function publicSettings(s) {
  return { adminEmail: s.adminEmail, fromName: s.fromName, feeRate: s.feeRate, depositRate: s.depositRate, validDays: s.validDays };
}
function viewFor(user, db) {
  if (user.role === 'admin') return { ...db, outbox: db.outbox.slice(0, 200) };
  const me = db.clinics.find(c => c.id === user.clinicId);
  return {
    clinics: me ? [me] : [],
    hotels: db.hotels.map(h => ({ id: h.id, name: h.name, city: h.city, district: h.district, price: h.price, active: h.active, i18n: h.i18n })),
    drivers: db.drivers.map(d => ({ id: d.id, name: d.name, city: d.city, vehicle: d.vehicle, price: d.price, active: d.active, i18n: d.i18n })),
    bookings: db.bookings.filter(b => b.clinicId === user.clinicId),
    outbox: db.outbox.filter(o => me && (o.to === me.email || o.cc === me.email)).slice(0, 100),
    settings: publicSettings(db.settings)
  };
}
function catalog(db) {
  return {
    soins: SOINS.map(s => ({ id: s.id, nights: s.nights })),
    clinics: db.clinics.filter(c => c.active !== false).map(c => ({
      id: c.id, name: c.name, city: c.city, district: c.district, soins: c.soins, prices: c.prices, i18n: c.i18n
    })),
    hotels: db.hotels.filter(h => h.active !== false).map(h => ({ id: h.id, name: h.name, city: h.city, district: h.district, price: h.price, i18n: h.i18n })),
    drivers: db.drivers.filter(d => d.active !== false).map(d => ({ id: d.id, name: d.name, city: d.city, vehicle: d.vehicle, price: d.price, i18n: d.i18n })),
    settings: { feeRate: db.settings.feeRate, depositRate: db.settings.depositRate, validDays: db.settings.validDays }
  };
}
function trackView(b, db) {
  const clinic = db.clinics.find(c => c.id === b.clinicId);
  const hotel = db.hotels.find(h => h.id === b.hotelId);
  const hasQ = !!(b.quote && b.quote.lines && b.quote.lines.length);
  const t = hasQ ? totals(b, db) : null;
  return {
    ref: b.ref, status: b.status, soin: b.soin, lang: b.client && b.client.lang, createdAt: b.createdAt,
    client: { name: b.client && b.client.name },
    clinic: clinic ? { name: clinic.name, city: clinic.city, district: clinic.district, i18n: clinic.i18n } : null,
    arrive: b.arrive, depart: b.depart, nights: b.nights,
    hotel: hotel ? { name: hotel.name, district: hotel.district, i18n: hotel.i18n } : null,
    quote: hasQ ? { lines: b.quote.lines, validUntil: b.quote.validUntil, note: b.quote.note, sentAt: b.quote.sentAt } : null,
    totals: t, appts: (b.appts || []).map(a => ({ label: a.label, date: a.date, time: a.time, done: a.done })),
    pay: { depositPaid: !!(b.pay && b.pay.depositPaid) },
    timeline: (b.timeline || []).map(x => ({ t: x.t, who: x.who, msg: x.msg })),
    adminEmail: db.settings.adminEmail
  };
}

/* ---------- courriel + journal ---------- */
async function record(st, m, db) {
  const known = new Set([db.settings.adminEmail, ...db.clinics.map(c => c.email), ...db.hotels.map(h => h.email), ...db.bookings.map(b => b.client && b.client.email)]
    .filter(Boolean).map(s => String(s).toLowerCase()));
  const res = await deliver({ ...m, fromName: db.settings.fromName }, known);
  const rec = {
    id: rid('m_'), at: nowISO(), kind: m.kind || 'info', to: clean(m.to, 200), cc: clean(m.cc, 200), subject: clean(m.subject, 300),
    text: String(m.text || '').slice(0, 20000), html: String(m.html || '').slice(0, 60000), ref: clean(m.ref, 30), status: res.status, error: res.error || ''
  };
  await st.put('outbox', rec.id, rec);
  return rec;
}
function addTimeline(b, who, msg) { (b.timeline = b.timeline || []).push({ t: nowISO(), who, msg }); }

/* ---------- gestion des droits ---------- */
function need(user, ...roles) {
  if (!user) throw err(401, 'Connexion requise');
  if (roles.length && !roles.includes(user.role)) throw err(403, 'Action non autorisée pour ce profil');
}
function clinicMerge(cur, inc, user) {
  const out = { ...cur };
  if (inc.quote !== undefined) out.quote = inc.quote;
  if (Array.isArray(inc.appts)) out.appts = inc.appts;
  if (inc.report !== undefined) out.report = clean(inc.report, 5000);
  if (inc.status && inc.status !== cur.status) {
    if (!(CLINIC_NEXT[cur.status] || []).includes(inc.status)) throw err(409, 'Changement de statut non autorisé : ' + cur.status + ' → ' + inc.status);
    out.status = inc.status;
  }
  if (Array.isArray(inc.timeline)) out.timeline = (cur.timeline || []).concat(inc.timeline.slice((cur.timeline || []).length));
  return out;
}

/* ---------- routes ---------- */
async function handle(req) {
  const st = getStore();
  const method = req.method, p = (req.path || '/').replace(/\/+$/, '') || '/';
  const seg = p.split('/').filter(Boolean);
  const body = req.body || {};
  if (method === 'OPTIONS') return { status: 204, body: null };

  await ensureSeed(st);
  const user = auth.fromHeaders(req.headers);
  const bump = async () => st.bump();

  // --- publics ---
  if (p === '/health' && method === 'GET') {
    return ok({ ok: true, storage: st.kind, persistent: st.persistent, defaultSecret: auth.usingDefaultSecret, mail: process.env.RESEND_API_KEY ? 'resend' : 'simulated', time: nowISO(), v: await st.version() });
  }
  if (p === '/version' && method === 'GET') return ok({ v: await st.version() });

  if (p === '/catalog' && method === 'GET') return ok(catalog(await readDB(st)));

  if (p === '/demo-info' && method === 'GET') {
    if (HIDE_DEMO) return ok({ hidden: true });
    const db = await readDB(st);
    return ok({
      adminCode: db.settings.adminCode,
      clinics: db.clinics.map(c => ({ id: c.id, name: c.name, city: c.city, code: c.code })),
      bookings: db.bookings.filter(b => b.demo).map(b => ({ ref: b.ref, name: b.client.name, status: b.status, k: b.trackKey })),
      activity: db.bookings.flatMap(b => (b.timeline || []).map(e => ({ t: e.t, who: e.who, msg: e.msg, ref: b.ref, name: b.client.name })))
        .sort((x, y) => String(y.t).localeCompare(String(x.t))).slice(0, 8)
    });
  }

  if (p === '/login' && method === 'POST') {
    const db = await readDB(st);
    if (body.role === 'admin') {
      if (String(body.code || '') !== String(db.settings.adminCode)) throw err(401, 'Code incorrect');
      return ok({ token: auth.sign({ role: 'admin' }), role: 'admin' });
    }
    if (body.role === 'clinic') {
      const c = db.clinics.find(x => x.id === body.clinicId);
      if (!c || String(body.code || '') !== String(c.code)) throw err(401, 'Clinique ou code incorrect');
      if (c.active === false) throw err(403, 'Clinique désactivée');
      return ok({ token: auth.sign({ role: 'clinic', clinicId: c.id }), role: 'clinic', clinicId: c.id, name: c.name });
    }
    throw err(400, 'Profil inconnu');
  }

  // Demande de devis déposée depuis le site
  if (p === '/requests' && method === 'POST') {
    const db = await readDB(st);
    if (db.bookings.length >= PUBLIC_MAX_BOOKINGS) throw err(429, 'Limite de démonstration atteinte, merci de réinitialiser la démo.');
    const c = body.client || {};
    const name = clean(c.name, 80), email = clean(c.email, 120);
    if (!name) throw err(422, 'Nom requis');
    if (!EMAIL.test(email)) throw err(422, 'E-mail invalide');
    if (!soinOf(body.soin)) throw err(422, 'Soin inconnu');
    let clinicId = '';
    if (body.clinicId) {
      const cl = db.clinics.find(x => x.id === body.clinicId && x.active !== false);
      if (!cl) throw err(422, 'Clinique inconnue');
      clinicId = cl.id;
    }
    const hotel = body.hotelId ? db.hotels.find(x => x.id === body.hotelId && x.active !== false) : null;
    const driver = body.driverId ? db.drivers.find(x => x.id === body.driverId && x.active !== false) : null;
    const n = await st.nextSeq();
    const b = {
      id: rid('b_'), ref: 'AM-' + n, demo: false, trackKey: crypto.randomBytes(5).toString('hex'),
      status: 'demande', createdAt: nowISO(),
      client: { name, email, phone: clean(c.phone, 40), country: clean(c.country, 80), lang: ['fr', 'en', 'ar'].includes(c.lang) ? c.lang : 'fr' },
      soin: body.soin, clinicId, message: clean(body.message, 2000),
      arrive: /^\d{4}-\d{2}-\d{2}$/.test(body.arrive || '') ? body.arrive : '', depart: /^\d{4}-\d{2}-\d{2}$/.test(body.depart || '') ? body.depart : '',
      notes: clean(body.selection, 300) ? 'Sélection du site : ' + clean(body.selection, 300) : '',
      flight: clean(body.flight, 80), hotelId: hotel ? hotel.id : null, nights: hotel ? soinOf(body.soin).nights : 0, driverId: driver ? driver.id : null, trips: driver ? 4 : 0,
      quote: { lines: [], validUntil: '', note: '', sentAt: '' }, appts: [],
      pay: { depositPaid: false, released: false }, report: '', notes: '',
      timeline: [{ t: nowISO(), who: 'Client', msg: 'Demande de devis reçue depuis le site' }]
    };
    await st.put('bookings', b.id, b);
    const link = req.origin + '/suivi/?r=' + b.ref + '&k=' + b.trackKey;
    const s = soinOf(b.soin);
    await record(st, {
      kind: 'request', ref: b.ref, to: db.settings.adminEmail,
      subject: '[' + b.ref + '] Nouvelle demande : ' + s.n[0],
      text: 'Nouvelle demande de ' + name + ' (' + email + ')\nSoin : ' + s.n[0] + '\nArrivée souhaitée : ' + (b.arrive || 'à définir') + '\n\n' + b.message
    }, db);
    await record(st, {
      kind: 'ack', ref: b.ref, to: email,
      subject: '[' + b.ref + '] Nous avons bien reçu votre demande',
      text: 'Bonjour ' + name + ',\n\nVotre demande ' + b.ref + ' (' + s.n[0] + ') est enregistrée. Vous recevrez un devis dans les 48 h.\nSuivez-la ici : ' + link + '\n\nL\'équipe ALMEDICALL'
    }, db);
    await bump();
    return ok({ ref: b.ref, key: b.trackKey, link: '/suivi/?r=' + b.ref + '&k=' + b.trackKey }, 201);
  }

  // Suivi patient
  if (seg[0] === 'track' && seg[1]) {
    const db = await readDB(st);
    const b = db.bookings.find(x => x.ref === decodeURIComponent(seg[1]));
    const key = req.query.k || body.k || '';
    if (!b || !key || key !== b.trackKey) throw err(404, 'Dossier introuvable');
    if (method === 'GET' && seg.length === 2) return ok(trackView(b, db));
    if (method === 'POST' && seg[2] === 'respond') {
      if (b.status !== 'devis_envoye') throw err(409, 'Aucun devis en attente de réponse');
      if (body.action === 'accept') {
        b.status = 'accepte'; addTimeline(b, 'Client', 'Devis accepté en ligne');
        await st.put('bookings', b.id, b);
        await record(st, { kind: 'accept', ref: b.ref, to: db.settings.adminEmail, subject: '[' + b.ref + '] Devis accepté par le patient', text: b.client.name + ' a accepté le devis en ligne. Prochaine étape : acompte puis confirmation du séjour.' }, db);
      } else if (body.action === 'decline') {
        b.status = 'annule'; addTimeline(b, 'Client', 'Devis refusé en ligne');
        await st.put('bookings', b.id, b);
        await record(st, { kind: 'decline', ref: b.ref, to: db.settings.adminEmail, subject: '[' + b.ref + '] Devis refusé par le patient', text: b.client.name + ' a refusé le devis.' }, db);
      } else throw err(400, 'Action inconnue');
      await bump();
      return ok(trackView(b, db));
    }
    throw err(404, 'Route inconnue');
  }

  // --- connectés ---
  need(user);

  if (p === '/state' && method === 'GET') {
    const db = await readDB(st);
    return ok({ v: await st.version(), role: user.role, clinicId: user.clinicId || null, storage: { kind: st.kind, persistent: st.persistent, mail: process.env.RESEND_API_KEY ? 'resend' : 'simulated' }, ...viewFor(user, db) });
  }

  if (p === '/mail' && method === 'POST') {
    const db = await readDB(st);
    if (!EMAIL.test(String(body.to || ''))) throw err(422, 'Destinataire invalide');
    const rec = await record(st, body, db);
    await bump();
    return ok(rec, 201);
  }

  // Devis envoyé par la clinique (ou l'admin) : enregistre, change le statut, envoie l'e-mail
  if (seg[0] === 'bookings' && seg[2] === 'quote' && method === 'POST') {
    need(user, 'admin', 'clinic');
    const db = await readDB(st);
    const b = db.bookings.find(x => x.id === seg[1]);
    if (!b || (user.role === 'clinic' && b.clinicId !== user.clinicId)) throw err(404, 'Dossier introuvable');
    if (!['demande', 'devis_envoye'].includes(b.status) && user.role === 'clinic') throw err(409, 'Le devis ne peut plus être modifié');
    const q = body.quote || {};
    const lines = (Array.isArray(q.lines) ? q.lines : []).map(l => ({ label: clean(l.label, 160), amount: num(l.amount) })).filter(l => l.label && l.amount > 0);
    if (!lines.length) throw err(422, 'Ajoutez au moins une ligne de devis');
    b.quote = { lines, validUntil: clean(q.validUntil, 10), note: clean(q.note, 1000), sentAt: nowISO() };
    if (user.role === 'admin' && body.hotelId !== undefined) { b.hotelId = clean(body.hotelId, 40); }
    b.status = 'devis_envoye';
    const clinic = db.clinics.find(c => c.id === b.clinicId);
    addTimeline(b, user.role === 'clinic' && clinic ? clinic.name : 'Admin', 'Devis envoyé');
    await st.put('bookings', b.id, b);
    let mail = null;
    if (body.mail && body.mail.subject) {
      mail = await record(st, { ...body.mail, kind: 'quote', ref: b.ref, to: b.client.email, cc: db.settings.adminEmail }, db);
    }
    await bump();
    return ok({ booking: b, mail }, 200);
  }

  if (seg[0] === 'bookings' && seg[2] === 'decline' && method === 'POST') {
    need(user, 'admin', 'clinic');
    const db = await readDB(st);
    const b = db.bookings.find(x => x.id === seg[1]);
    if (!b || (user.role === 'clinic' && b.clinicId !== user.clinicId)) throw err(404, 'Dossier introuvable');
    if (b.status !== 'demande') throw err(409, 'Seule une demande en attente peut être déclinée');
    b.status = 'refuse'; b.notes = [b.notes, clean(body.reason, 500) && 'Motif : ' + clean(body.reason, 500)].filter(Boolean).join('\n');
    const clinic = db.clinics.find(c => c.id === b.clinicId);
    addTimeline(b, user.role === 'clinic' && clinic ? clinic.name : 'Admin', 'Demande déclinée');
    await st.put('bookings', b.id, b);
    let mail = null;
    if (body.mail && body.mail.subject) mail = await record(st, { ...body.mail, kind: 'decline', ref: b.ref, to: b.client.email, cc: db.settings.adminEmail }, db);
    await bump();
    return ok({ booking: b, mail });
  }

  // --- CRUD ---
  if (COLLS.includes(seg[0])) {
    const coll = seg[0], id = seg[1];
    const db = await readDB(st);

    if (method === 'GET' && !id) return ok(viewFor(user, db)[coll]);
    if (method === 'GET' && id) {
      const d = viewFor(user, db)[coll].find(x => x.id === id);
      if (!d) throw err(404, 'Introuvable');
      return ok(d);
    }

    if (method === 'POST' && !id) {
      need(user, 'admin');
      const d = { ...body };
      d.id = clean(d.id, 40) || rid(coll[0] + '_');
      if (await st.get(coll, d.id)) throw err(409, 'Identifiant déjà utilisé');
      if (coll === 'bookings' && !d.ref) d.ref = 'AM-' + await st.nextSeq();
      if (coll === 'bookings' && !d.trackKey) d.trackKey = crypto.randomBytes(5).toString('hex');
      if (coll === 'bookings' && !d.createdAt) d.createdAt = nowISO();
      await st.put(coll, d.id, d); await bump();
      return ok(d, 201);
    }

    if ((method === 'PUT' || method === 'PATCH') && id) {
      const cur = await st.get(coll, id);
      let next;
      if (user.role === 'admin') {
        if (!cur && method === 'PATCH') throw err(404, 'Introuvable');
        next = method === 'PATCH' ? { ...cur, ...body, id } : { ...body, id };
        if (coll === 'bookings') { // champs gérés par le serveur
          if (cur) { next.ref = cur.ref; next.trackKey = cur.trackKey; } else { next.ref = 'AM-' + await st.nextSeq(); next.trackKey = crypto.randomBytes(5).toString('hex'); next.createdAt = next.createdAt || nowISO(); }
        }
      } else {
        if (!cur) throw err(404, 'Introuvable');
        if (coll === 'bookings') {
          if (cur.clinicId !== user.clinicId) throw err(403, 'Ce dossier n\'est pas rattaché à votre clinique');
          next = clinicMerge(cur, body, user);
        } else if (coll === 'clinics') {
          if (id !== user.clinicId) throw err(403, 'Vous ne pouvez modifier que votre clinique');
          next = { ...cur };
          if (body.prices && typeof body.prices === 'object') next.prices = Object.fromEntries(Object.entries(body.prices).filter(([k]) => soinOf(k)).map(([k, v]) => [k, num(v)]));
          ['phone', 'notes', 'district'].forEach(k => { if (body[k] !== undefined) next[k] = clean(body[k], 300); });
          if (Array.isArray(body.soins)) next.soins = body.soins.filter(soinOf);
          if (body.email !== undefined && EMAIL.test(String(body.email))) next.email = clean(body.email, 120);
        } else throw err(403, 'Action non autorisée pour ce profil');
      }
      await st.put(coll, id, next); await bump();
      return ok(next);
    }

    if (method === 'DELETE' && id) {
      need(user, 'admin');
      const done = await st.del(coll, id); await bump();
      return ok({ deleted: done });
    }
  }

  // --- admin seulement ---
  if (p === '/settings' && method === 'PUT') {
    need(user, 'admin');
    const cur = await st.getSettings();
    const s = { ...cur, ...body };
    ['feeRate', 'depositRate', 'validDays'].forEach(k => { s[k] = num(s[k]); });
    s.adminCode = clean(s.adminCode, 40) || cur.adminCode;
    await st.setSettings(s); await bump();
    return ok(s);
  }

  if (p === '/reset' && method === 'POST') {
    need(user, 'admin');
    await loadSeed(st); await bump();
    return ok({ reset: true });
  }

  if (p === '/import' && method === 'POST') {
    need(user, 'admin');
    if (body.replace) await st.wipe();
    let n = 0;
    for (const c of COLLS) for (const d of (Array.isArray(body[c]) ? body[c] : [])) {
      if (!d || typeof d !== 'object') continue;
      d.id = clean(d.id, 40) || rid(c[0] + '_');
      if (c === 'bookings') {
        if (!d.ref) d.ref = 'AM-' + await st.nextSeq();
        d.trackKey = d.trackKey || 'demo' + String(d.ref).replace(/\D/g, '');
      }
      await st.put(c, d.id, d); n++;
    }
    if (body.settings && typeof body.settings === 'object') await st.setSettings({ ...(await st.getSettings()), ...body.settings });
    if (body.replace) {
      const max = Math.max(1040, ...(await st.list('bookings')).map(b => parseInt(String(b.ref).replace(/\D/g, ''), 10) || 0));
      await st.setSeq(max);
    }
    await bump();
    return ok({ imported: n });
  }

  if (p === '/outbox' && method === 'GET') {
    need(user, 'admin');
    return ok((await readDB(st)).outbox);
  }
  if (p === '/outbox' && method === 'DELETE') {
    need(user, 'admin');
    for (const o of await st.list('outbox')) await st.del('outbox', o.id);
    await bump();
    return ok({ cleared: true });
  }

  throw err(404, 'Route inconnue : ' + method + ' ' + p);
}

async function route(req) {
  const st = getStore();
  try {
    const out = await handle(req);
    let v = ''; try { v = out.body && typeof out.body.v === 'number' ? String(out.body.v) : String(await st.version()); } catch (e) { /* ignoré */ }
    return { ...out, headers: { 'X-AM-Version': v } };
  } catch (e) {
    const status = e.http || 500;
    if (status === 500) console.error('[almedicall]', e);
    return { status, body: { error: status === 500 ? 'Erreur serveur : ' + e.message : e.message } };
  }
}

module.exports = { route, STATUS };
