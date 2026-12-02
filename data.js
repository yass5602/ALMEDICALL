/* ALMEDICALL — couche de données partagée (site, admin, clinique, suivi patient).
   Les données vivent sur le serveur (API REST /api). Ce fichier garde un cache synchrone côté
   navigateur (DB.get / find / update / upsert / remove), écrit chaque modification vers l'API
   et interroge le serveur toutes les 4 s pour afficher en direct ce que font les autres écrans. */
(function (global) {
  'use strict';
  const BASE = global.AM_API_BASE || '/api';

  /* ---------- Référentiels ---------- */
  const SOINS = [
    { id: 'implant',   n: ['Implant dentaire', 'Dental implant', 'زراعة الأسنان'], nights: 6, base: 650 },
    { id: 'facettes',  n: ['Facettes et esthétique dentaire', 'Veneers and cosmetic dentistry', 'القشور وتجميل الأسنان'], nights: 6, base: 1200 },
    { id: 'greffe',    n: ['Greffe de cheveux', 'Hair transplant', 'زراعة الشعر'], nights: 3, base: 1500 },
    { id: 'cataracte', n: ['Opération de la cataracte', 'Cataract surgery', 'جراحة الساد'], nights: 4, base: 900 },
    { id: 'laser',     n: ['Chirurgie laser des yeux', 'Laser eye surgery', 'جراحة العيون بالليزر'], nights: 3, base: 1100 },
    { id: 'irm',       n: ['Imagerie médicale', 'Medical imaging', 'التصوير الطبي'], nights: 2, base: 120 },
    { id: 'bilan',     n: ['Bilan de santé complet', 'Full health check-up', 'فحص صحي شامل'], nights: 2, base: 180 }
  ];
  const CITIES = ['Alger', 'Oran', 'Constantine'];
  const STATUS = [
    ['demande', 'Demande reçue', 'warn'],
    ['devis_envoye', 'Devis envoyé', 'info'],
    ['accepte', 'Devis accepté', 'info'],
    ['confirme', 'Séjour confirmé', 'ok'],
    ['en_soins', 'En soins', 'ok'],
    ['termine', 'Terminé', 'mute'],
    ['refuse', 'Décliné par la clinique', 'bad'],
    ['annule', 'Annulé', 'bad']
  ];
  const LANGS = ['fr', 'en', 'ar'];

  /* ---------- Utilitaires ---------- */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = p => p + '_' + Math.random().toString(36).slice(2, 9);
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const nowISO = () => new Date().toISOString();
  const soinOf = id => SOINS.find(s => s.id === id) || { id, n: [id, id, id], nights: 0, base: 0 };
  const statusOf = k => STATUS.find(s => s[0] === k) || [k, k, 'mute'];
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  const eur = n => (Math.round(num(n) * 100) / 100).toLocaleString('fr-FR') + ' €';
  const LOC = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-DZ' };
  function fmtDate(iso, lang, short) {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(LOC[lang || 'fr'] || 'fr-FR', short
        ? { day: 'numeric', month: 'short', numberingSystem: 'latn' }
        : { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'latn' }).format(new Date(iso + 'T12:00:00'));
    } catch (e) { return iso; }
  }
  function fmtDateTime(iso) {
    try { return new Date(iso).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; }
  }


  /* ---------- Client API ---------- */
  const SKEY = 'am-session';
  const Session = {
    get() { try { return JSON.parse(sessionStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } },
    set(s) { try { sessionStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} },
    clear() { try { sessionStorage.removeItem(SKEY); } catch (e) {} }
  };
  async function api(method, path, body, opt) {
    opt = opt || {};
    if (location.protocol === 'file:') { const er = new Error('Page ouverte depuis un fichier : lancez « npm start » dans le dossier puis ouvrez http://localhost:3000' + location.pathname.replace(/^.*ALMEDICALL/i, '').replace(/\\/g, '/')); er.status = 0; throw er; }
    const s = Session.get();
    const headers = { 'Content-Type': 'application/json' };
    if (s && s.token && !opt.anon) headers.Authorization = 'Bearer ' + s.token;
    let r;
    try { r = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (e) { const er = new Error('Serveur injoignable. Vérifiez la connexion.'); er.status = 0; throw er; }
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { /* page HTML : l'API n'est pas déployée */ }
    if (!r.ok) {
      const er = new Error((j && j.error) || ('API indisponible (HTTP ' + r.status + '). Lancez « npm start » ou déployez les fonctions /api.'));
      er.status = r.status;
      if (r.status === 401 && s && !opt.anon) { Session.clear(); if (AM.onUnauthorized) AM.onUnauthorized(er); }
      throw er;
    }
    api.v = Number(r.headers.get('x-am-version')) || api.v || 0;
    return j;
  }
  async function login(role, o) {
    o = o || {};
    const r = await api('POST', '/login', { role, clinicId: o.clinicId, code: o.code }, { anon: true });
    Session.set({ token: r.token, role: r.role, clinicId: r.clinicId || null, name: r.name || '' });
    return r;
  }
  // Connexion directe depuis la page de démo : /admin/#as=admin&code=…  ou  /clinic/#as=clinic&id=…&code=…
  async function hashLogin() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (!h.get('code')) return false;
    history.replaceState(null, '', location.pathname + location.search + (h.get('v') ? '#' + h.get('v') : ''));
    try { await login(h.get('as') || 'admin', { clinicId: h.get('id'), code: h.get('code') }); return true; } catch (e) { return false; }
  }
  const trackUrl = b => location.origin + '/suivi/?r=' + encodeURIComponent(b.ref) + '&k=' + encodeURIComponent(b.trackKey || '');

  /* ---------- Base de données (cache + écriture vers l'API) ---------- */
  const COLLS = ['bookings', 'clinics', 'hotels', 'drivers'];
  const J = JSON.stringify;
  let cache = null, snap = {}, ver = 0, meta = {}, lastJ = '', pend = 0, q = Promise.resolve(), timer = null, busy = false, state = 'idle';
  const subs = [], statusSubs = [];
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const setState = s => { if (s !== state) { state = s; statusSubs.forEach(f => f(s)); } };
  const empty = () => ({ bookings: [], clinics: [], hotels: [], drivers: [], outbox: [], settings: {} });
  function takeSnap() {
    snap = {}; COLLS.forEach(c => { snap[c] = {}; (cache[c] || []).forEach(d => { snap[c][d.id] = J(d); }); });
    snap.settings = J(cache.settings || {});
  }
  // File d'attente : les écritures partent dans l'ordre, une à la fois
  function run(fn) { pend++; const p = q.then(fn); q = p.catch(() => {}).then(() => { pend--; }); return p; }
  function noteVersion() { if (api.v === ver + 1) ver = api.v; }
  function fail(e) { AM.toast(e.message, true); return DB.sync(true).catch(() => {}); }
  function apply(c, res) {
    noteVersion();
    const i = (cache[c] || []).findIndex(x => x.id === res.id);
    if (i < 0) return;
    if (J(cache[c][i]) !== J(res)) { cache[c][i] = res; snap[c][res.id] = J(res); emit(); }
  }
  function writeDiff() {
    const s = Session.get(); if (!s) return;
    const admin = s.role === 'admin';
    COLLS.forEach(c => {
      if (!admin && c !== 'bookings' && c !== 'clinics') return;
      const now = {}; (cache[c] || []).forEach(d => { now[d.id] = d; });
      Object.keys(now).forEach(id => {
        const str = J(now[id]);
        if (snap[c][id] === str) return;
        snap[c][id] = str;
        if (!admin && c === 'clinics' && id !== s.clinicId) return;
        run(() => api('PUT', '/' + c + '/' + encodeURIComponent(id), now[id])).then(res => apply(c, res)).catch(fail);
      });
      if (admin) Object.keys(snap[c]).forEach(id => {
        if (now[id]) return;
        delete snap[c][id];
        run(() => api('DELETE', '/' + c + '/' + encodeURIComponent(id))).then(noteVersion).catch(fail);
      });
    });
    if (admin) {
      const str = J(cache.settings || {});
      if (str !== snap.settings) { snap.settings = str; run(() => api('PUT', '/settings', cache.settings)).then(noteVersion).catch(fail); }
    }
  }
  async function tick() {
    if (document.hidden || pend || busy || !Session.get()) return;
    busy = true;
    try {
      const r = await api('GET', '/version', undefined, { anon: true });
      if (r.v !== ver) {
        const a = document.activeElement;
        if (!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest('dialog'))) await DB.sync();
      }
      setState('ok');
    } catch (e) { setState('off'); }
    busy = false;
  }

  const DB = {
    // Charge l'état depuis le serveur et démarre la synchronisation en direct
    async init() {
      await DB.sync(true);
      clearInterval(timer); timer = setInterval(tick, 4000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
      return meta;
    },
    async sync(force) {
      const s = await api('GET', '/state');
      const nj = J([s.bookings, s.clinics, s.hotels, s.drivers, s.outbox, s.settings]);
      const changed = nj !== lastJ;
      cache = { bookings: s.bookings, clinics: s.clinics, hotels: s.hotels, drivers: s.drivers, outbox: s.outbox, settings: s.settings };
      lastJ = nj; ver = s.v; meta = { role: s.role, clinicId: s.clinicId, storage: s.storage };
      takeSnap(); setState('ok');
      if (changed || force === true) emit();
      return meta;
    },
    meta() { return meta; },
    state() { return state; },
    onStatus(fn) { statusSubs.push(fn); },
    flush() { return q.catch(() => {}); },
    get() { return cache || empty(); },
    update(fn) { const d = DB.get(); const r = fn(d); writeDiff(); emit(); return r; },
    onChange(fn) { subs.push(fn); },
    find(coll, id) { return (DB.get()[coll] || []).find(x => x.id === id); },
    upsert(coll, obj) { return DB.update(d => { const a = d[coll]; const i = a.findIndex(x => x.id === obj.id); if (i >= 0) a[i] = obj; else a.unshift(obj); return obj; }); },
    remove(coll, id) { return DB.update(d => { d[coll] = d[coll].filter(x => x.id !== id); }); },
    nextRef() { return 'AM-…'; },   // la référence définitive est attribuée par le serveur
    log(bookingId, who, msg) { return DB.update(d => { const b = d.bookings.find(x => x.id === bookingId); if (b) b.timeline.push({ t: nowISO(), who, msg }); }); },
    exportJSON() { const d = DB.get(); return JSON.stringify({ settings: d.settings, clinics: d.clinics, hotels: d.hotels, drivers: d.drivers, bookings: d.bookings, outbox: d.outbox }, null, 2); },
    async importJSON(txt) {
      const o = JSON.parse(txt);
      if (!o || !Array.isArray(o.bookings) || !Array.isArray(o.clinics)) throw new Error('Fichier invalide');
      await DB.flush(); await api('POST', '/import', { ...o, replace: true }); await DB.sync(true);
    },
    async importMerge(o) { await DB.flush(); const r = await api('POST', '/import', { bookings: o.bookings || [] }); await DB.sync(true); return r.imported; },
    async reset() { await DB.flush(); await api('POST', '/reset'); await DB.sync(true); }
  };

  /* ---------- Devis ---------- */
  function totals(b) {
    const d = DB.get(), s = d.settings;
    const care = (b.quote.lines || []).reduce((a, l) => a + num(l.amount), 0);
    const fee = Math.round(care * num(s.feeRate) / 100);
    const h = b.hotelId ? DB.find('hotels', b.hotelId) : null;
    const dr = b.driverId ? DB.find('drivers', b.driverId) : null;
    const hotel = h ? num(b.nights) * num(h.price) : 0;
    const driver = dr ? num(b.trips) * num(dr.price) : 0;
    const total = care + fee + hotel + driver;
    return { care, fee, hotel, driver, total, deposit: Math.round(total * num(s.depositRate) / 100), hotelObj: h, driverObj: dr };
  }
  const names = {
    fr: { hi: 'Bonjour', subj: 'Votre devis ALMEDICALL', intro: 'Voici votre devis pour', clinic: 'Clinique', care: 'Soins (payés à la clinique)', fee: 'Frais de service ALMEDICALL', hotel: 'Hôtel', night: 'nuits', driver: 'Chauffeur', trip: 'trajets', total: 'Total', dep: "Acompte à la réservation", escrow: "Il reste en séquestre jusqu'à votre premier soin. Si votre visa est refusé, il vous est remboursé.", valid: "Devis valable jusqu'au", appts: 'Rendez-vous proposés', accept: 'Pour accepter ou refuser ce devis, ouvrez votre espace de suivi. Vous pouvez aussi répondre à cet e-mail.', track: 'Suivre ma demande et répondre au devis', bye: 'Cordialement', team: "L'équipe ALMEDICALL", nb: "Les soins sont réalisés par la clinique. ALMEDICALL organise votre séjour et ne réalise aucun acte médical.", opt: '(options)' },
    en: { hi: 'Hello', subj: 'Your ALMEDICALL quote', intro: 'Here is your quote for', clinic: 'Clinic', care: 'Treatment (paid to the clinic)', fee: 'ALMEDICALL service fee', hotel: 'Hotel', night: 'nights', driver: 'Driver', trip: 'trips', total: 'Total', dep: 'Deposit at booking', escrow: 'It is held in escrow until your first treatment. If your visa is refused, it is refunded.', valid: 'Quote valid until', appts: 'Proposed appointments', accept: 'To accept or decline this quote, open your tracking page. You can also reply to this email.', track: 'Track my request and reply to the quote', bye: 'Kind regards', team: 'The ALMEDICALL team', nb: 'Treatment is performed by the clinic. ALMEDICALL organises your stay and performs no medical acts.', opt: '(options)' },
    ar: { hi: 'مرحبًا', subj: 'عرض السعر من ALMEDICALL', intro: 'إليك عرض السعر الخاص بـ', clinic: 'العيادة', care: 'العلاج (يُدفع للعيادة)', fee: 'رسوم خدمة ALMEDICALL', hotel: 'الفندق', night: 'ليالٍ', driver: 'السائق', trip: 'رحلات', total: 'المجموع', dep: 'العربون عند الحجز', escrow: 'يبقى في حساب ضمان حتى أول علاج. وإذا رُفضت تأشيرتك يُسترد لك.', valid: 'العرض صالح حتى', appts: 'المواعيد المقترحة', accept: 'لقبول العرض أو رفضه، افتح صفحة المتابعة. ويمكنك أيضًا الرد على هذا البريد.', track: 'تتبّع طلبي والرد على العرض', bye: 'مع أطيب التحيات', team: 'فريق ALMEDICALL', nb: 'تُجرى العلاجات في العيادة. تنظّم ALMEDICALL إقامتك ولا تجري أي عمل طبي.', opt: '(اختياري)' }
  };
  function buildQuoteEmail(b) {
    const d = DB.get(), L = b.client.lang || 'fr', X = names[L] || names.fr, li = Math.max(0, LANGS.indexOf(L));
    const c = DB.find('clinics', b.clinicId), T = totals(b), soin = soinOf(b.soin).n[li];
    const rows = [];
    (b.quote.lines || []).forEach(l => rows.push([l.label, eur(l.amount)]));
    rows.push([X.fee, eur(T.fee)]);
    if (T.hotelObj) rows.push([`${X.hotel} : ${T.hotelObj.name}, ${b.nights} ${X.night} ${X.opt}`, eur(T.hotel)]);
    if (T.driverObj) rows.push([`${X.driver} : ${T.driverObj.name}, ${b.trips} ${X.trip || 'trips'} ${X.opt}`, eur(T.driver)]);
    const ap = (b.appts || []).map(a => `${fmtDate(a.date, L)} ${a.time || ''} — ${a.label}`);
    const link = b.trackKey ? AM.trackUrl(b) : '';
    const subject = `${X.subj} ${b.ref} — ${soin}`;
    const text = [
      `${X.hi} ${b.client.name},`, '', `${X.intro} ${soin}.`, c ? `${X.clinic} : ${c.name}, ${c.city}` : '', '',
      ...rows.map(r => `- ${r[0]} : ${r[1]}`), '', `${X.total} : ${eur(T.total)}`, `${X.dep} (${d.settings.depositRate} %) : ${eur(T.deposit)}`, X.escrow, '',
      b.quote.validUntil ? `${X.valid} ${fmtDate(b.quote.validUntil, L)}.` : '', '',
      ap.length ? X.appts + ' :' : '', ...ap.map(a => '- ' + a), ap.length ? '' : '',
      b.quote.note ? b.quote.note : '', b.quote.note ? '' : '', X.accept, link ? X.track + ' : ' + link : '', '', X.nb, '', X.bye, X.team
    ].filter((x, i, a) => !(x === '' && a[i - 1] === '')).join('\n');
    const dir = L === 'ar' ? 'rtl' : 'ltr';
    const html = `<div dir="${dir}" style="font-family:Arial,sans-serif;font-size:15px;color:#1f1b16;max-width:560px"><p>${esc(X.hi)} ${esc(b.client.name)},</p><p>${esc(X.intro)} <b>${esc(soin)}</b>${c ? ` — ${esc(c.name)}, ${esc(c.city)}` : ''}.</p>
<table style="border-collapse:collapse;width:100%">${rows.map(r => `<tr><td style="padding:8px 0;border-bottom:1px solid #e5dfd3">${esc(r[0])}</td><td style="padding:8px 0;border-bottom:1px solid #e5dfd3;text-align:end;white-space:nowrap">${esc(r[1])}</td></tr>`).join('')}
<tr><td style="padding:10px 0"><b>${esc(X.total)}</b></td><td style="padding:10px 0;text-align:end"><b>${esc(eur(T.total))}</b></td></tr></table>
<p>${esc(X.dep)} (${esc(d.settings.depositRate)} %) : <b>${esc(eur(T.deposit))}</b><br>${esc(X.escrow)}</p>
${b.quote.validUntil ? `<p>${esc(X.valid)} ${esc(fmtDate(b.quote.validUntil, L))}.</p>` : ''}
${ap.length ? `<p><b>${esc(X.appts)}</b></p><ul>${ap.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
${b.quote.note ? `<p>${esc(b.quote.note)}</p>` : ''}<p>${esc(X.accept)}</p>${link ? `<p><a href="${esc(link)}" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#0f5c4d;color:#fff;text-decoration:none">${esc(X.track)}</a></p>` : ''}<p style="color:#6f665b;font-size:13px">${esc(X.nb)}</p><p>${esc(X.bye)},<br>${esc(X.team)}</p></div>`;
    return { subject, text, html };
  }


  /* ---------- Envoi d'e-mails ----------
     Le serveur enregistre chaque message dans « Messages ». Sans clé d'envoi (RESEND_API_KEY),
     le statut est « simulé » : le contenu complet est visible mais rien ne part. */
  const Mailer = {
    async send(m) {
      try {
        const rec = await api('POST', '/mail', { kind: m.kind || 'message', to: m.to, cc: m.cc || '', replyTo: m.replyTo || '', subject: m.subject, text: m.text, html: m.html || '', ref: m.ref || '' });
        if (cache && cache.outbox && Session.get() && Session.get().role === 'admin') { cache.outbox.unshift(rec); lastJ = ''; }
        return rec;
      } catch (e) { return { id: uid('m'), at: nowISO(), kind: m.kind || 'message', to: m.to, cc: m.cc || '', subject: m.subject, text: m.text, html: m.html || '', ref: m.ref || '', status: 'failed', error: e.message }; }
    },
    mailto(rec) {
      const body = encodeURIComponent((rec.text || '').slice(0, 1800));
      return `mailto:${encodeURIComponent(rec.to)}?${rec.cc ? 'cc=' + encodeURIComponent(rec.cc) + '&' : ''}subject=${encodeURIComponent(rec.subject)}&body=${body}`;
    },
    label: { sent: 'Envoyé', simulated: 'Simulé, non envoyé', prepared: 'Préparé, non envoyé', failed: 'Échec' }
  };

  /* ---------- Parcours : actions partagées ---------- */
  const Flow = {
    // La clinique (ou l'admin) envoie le devis : e-mail au client avec copie à l'admin, statut mis à jour.
    async sendQuote(bookingId, who) {
      await DB.flush();
      const b = DB.find('bookings', bookingId); if (!b) throw new Error('Réservation introuvable');
      if (!b.client.email) throw new Error("Pas d'adresse e-mail pour ce client");
      if (!(b.quote.lines || []).length) throw new Error('Ajoutez au moins une ligne de soins au devis');
      const mail = buildQuoteEmail(b);
      const r = await run(() => api('POST', '/bookings/' + encodeURIComponent(bookingId) + '/quote', { quote: b.quote, mail: { subject: mail.subject, text: mail.text, html: mail.html } }));
      noteVersion();
      const i = DB.get().bookings.findIndex(x => x.id === bookingId);
      if (i >= 0) { DB.get().bookings[i] = r.booking; snap.bookings[bookingId] = J(r.booking); }
      if (r.mail && Session.get() && Session.get().role === 'admin') DB.get().outbox.unshift(r.mail);
      emit();
      return r.mail || { status: 'prepared', error: '' };
    },
    async notifyAdmin(b, subject, text, kind) {
      return Mailer.send({ kind: kind || 'notification', to: DB.get().settings.adminEmail, subject, text, ref: b.ref });
    },
    async declineRequest(bookingId, who, reason) {
      await DB.flush();
      const b = DB.find('bookings', bookingId);
      const r = await run(() => api('POST', '/bookings/' + encodeURIComponent(bookingId) + '/decline', { reason }));
      noteVersion();
      const i = DB.get().bookings.findIndex(x => x.id === bookingId);
      if (i >= 0) { DB.get().bookings[i] = r.booking; snap.bookings[bookingId] = J(r.booking); }
      emit();
      return Flow.notifyAdmin(b, `[${b.ref}] Demande déclinée par ${who}`, `La demande ${b.ref} (${b.client.name}) a été déclinée par ${who}.\nMotif : ${reason || 'non précisé'}`, 'notification');
    },
    async rescheduleNotice(b, who, what) {
      const L = b.client.lang || 'fr';
      const txt = `${names[L].hi} ${b.client.name},\n\n${what}\n\n${names[L].bye},\n${names[L].team}`;
      return Mailer.send({ kind: 'rendez-vous', to: b.client.email, cc: DB.get().settings.adminEmail, subject: `[${b.ref}] ${names[L].appts}`, text: txt, ref: b.ref });
    }
  };

  /* ---------- Site public : catalogue, demande de devis, suivi patient ---------- */
  const Public = {
    async catalog() { return api('GET', '/catalog', undefined, { anon: true }); },
    async submitRequest(p) { return api('POST', '/requests', p, { anon: true }); },
    async track(ref, key) { return api('GET', '/track/' + encodeURIComponent(ref) + '?k=' + encodeURIComponent(key), undefined, { anon: true }); },
    async respond(ref, key, action) { return api('POST', '/track/' + encodeURIComponent(ref) + '/respond', { k: key, action }, { anon: true }); },
    async health() { return api('GET', '/health', undefined, { anon: true }); },
    async demoInfo() { return api('GET', '/demo-info', undefined, { anon: true }); }
  };

  /* ---------- Interface partagée : icônes, thème, notifications ---------- */
  const P = {
    home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', inbox: '<path d="M4 13l2-8h12l2 8"/><path d="M4 13v6h16v-6h-5l-1 2h-4l-1-2z"/>',
    clinic: '<path d="M4 21V8l8-4 8 4v13M9 21v-5h6v5M12 9v4M10 11h4"/>', bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.5"/>',
    car: '<path d="M5 16V12l2-5h10l2 5v4M3 16h18M7 16v2M17 16v2"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>', moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>', euro: '<path d="M18 6a7 7 0 1 0 0 12M4 10h10M4 14h10"/>'
  };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;
  function initTheme(btn) {
    const root = document.documentElement;
    try { const t = localStorage.getItem('almedicall-theme'); if (t === 'dark' || t === 'light') root.dataset.theme = t; } catch (e) {}
    const eff = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const paint = () => { btn.innerHTML = icon(eff() === 'dark' ? 'sun' : 'moon') + '<span>' + (eff() === 'dark' ? 'Mode clair' : 'Mode sombre') + '</span>'; };
    paint();
    btn.addEventListener('click', () => { const n = eff() === 'dark' ? 'light' : 'dark'; root.dataset.theme = n; try { localStorage.setItem('almedicall-theme', n); } catch (e) {} paint(); });
  }
  let toastTimer;
  function toast(msg, bad) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, bad ? 6000 : 3500);
  }
  function setPath(o, path, v) { const k = path.split('.'); let c = o; k.slice(0, -1).forEach(p => { if (typeof c[p] !== 'object' || c[p] === null) c[p] = {}; c = c[p]; }); c[k[k.length - 1]] = v; }
  function getPath(o, path) { return path.split('.').reduce((c, p) => (c == null ? c : c[p]), o); }
  const store = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };

  const AM = global.AM = { icon, initTheme, toast, setPath, getPath, store, DB, SOINS, CITIES, STATUS, LANGS, esc, uid, todayISO, addDays, nowISO, soinOf, statusOf, num, eur, fmtDate, fmtDateTime, totals, buildQuoteEmail, Mailer, Flow, Public, api, login, hashLogin, session: Session, trackUrl, onUnauthorized: null };
})(window);
