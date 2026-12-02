/* ALMEDICALL — espace administration */
(function () {
  'use strict';
  const A = window.AM;
  const { DB, SOINS, CITIES, STATUS, esc, uid, eur, num, fmtDate, fmtDateTime, todayISO, addDays, soinOf, statusOf, totals, Mailer, Flow, icon, toast, setPath, getPath, store } = A;
  const WHO = 'Admin';
  const VIEWS = { dashboard: 'Tableau de bord', reservations: 'Réservations', cliniques: 'Cliniques', hotels: 'Hôtels', chauffeurs: 'Chauffeurs', messages: 'Messages envoyés', reglages: 'Réglages' };
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const clone = o => JSON.parse(JSON.stringify(o));
  const filt = { q: '', status: '', clinic: '' };
  let dlg;

  /* ---------- Accès ---------- */
  let wired = false;
  async function boot() {
    A.onUnauthorized = () => { toast('Session expirée, reconnectez-vous', true); gate(); };
    await A.hashLogin();
    const sess = A.session.get();
    if (!sess || sess.role !== 'admin') return gate();
    try { await DB.init(); } catch (e) { return gate(e.status === 0 || e.status >= 500 ? e.message : ''); }
    shell();
    if (!wired) { wired = true; DB.onChange(() => { if ($('#view')) render(); }); DB.onStatus(paintSync); window.addEventListener('hashchange', () => { if ($('#view')) render(); }); }
    render(); paintSync(DB.state());
  }
  function gate(msg) {
    document.body.innerHTML = `<div class="gate"><form class="card" id="gf"><div class="brand" style="padding:0"><span class="mk">${icon('plus')}</span><span>ALMEDICALL<small>Administration</small></span></div>
      <h1>Connexion</h1><label class="f">Code d'accès<input type="password" id="gc" autocomplete="current-password" autofocus></label>
      <p class="mute" id="ge" style="color:var(--bad)" ${msg ? '' : 'hidden'}>${esc(msg || 'Code incorrect')}</p><button class="btn p">Entrer</button>
      <p class="mute" style="font-size:12.5px">Démonstration : le code figure sur la <a href="../demo/">page de démo</a>. Les données sont fictives.</p></form></div>`;
    $('#gf').addEventListener('submit', async e => {
      e.preventDefault();
      try { await A.login('admin', { code: $('#gc').value }); boot(); }
      catch (err) { const g = $('#ge'); g.textContent = err.status === 401 ? 'Code incorrect' : err.message; g.hidden = false; }
    });
  }
  function paintSync(st) {
    const el = $('#sync'); if (!el) return;
    const m = DB.meta().storage || {};
    el.className = 'syncline ' + (st === 'off' ? 'bad' : 'ok');
    el.innerHTML = `<i></i>${st === 'off' ? 'Hors ligne, nouvelle tentative…' : 'En direct'}<small>${m.persistent ? 'Données conservées' : 'Données temporaires (mémoire)'} · e-mails ${m.mail === 'resend' ? 'réels' : 'simulés'}</small>`;
  }

  /* ---------- Structure ---------- */
  function shell() {
    document.body.innerHTML = `<div class="shell">
      <aside class="side" id="side"><a class="brand" href="./#dashboard"><span class="mk">${icon('plus')}</span><span>ALMEDICALL<small>Administration</small></span></a>
        <nav class="nav" id="nav" aria-label="Administration"></nav>
        <div class="foot nav"><a href="../index.html" target="_blank" rel="noopener">${icon('ext')}Voir le site</a><a href="../clinic/" target="_blank" rel="noopener">${icon('clinic')}Espace clinique</a><button id="thm" type="button"></button><button id="lgo" type="button">${icon('out')}Se déconnecter</button></div><div class="syncline" id="sync"></div></aside>
      <main class="main"><header class="top"><button class="burger" id="burger" aria-label="Menu" type="button">${icon('menu')}</button><h1 id="ttl"></h1><span class="sp"></span><div class="actions" id="acts"></div></header><div id="view"></div></main></div><dialog id="dlg"></dialog>`;
    dlg = $('#dlg');
    A.initTheme($('#thm'));
    $('#lgo').addEventListener('click', () => { A.session.clear(); location.reload(); });
    $('#burger').addEventListener('click', () => $('#side').classList.toggle('open'));
    $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { location.hash = b.dataset.v; $('#side').classList.remove('open'); } });
    dlg.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === dlg) dlg.close(); });
  }
  function nav() {
    const d = DB.get();
    const n = { reservations: d.bookings.filter(b => b.status === 'demande').length, messages: d.outbox.filter(m => m.status === 'failed').length };
    const items = [['grp', 'Pilotage'], ['dashboard', 'home'], ['reservations', 'inbox'], ['grp', 'Réseau'], ['cliniques', 'clinic'], ['hotels', 'bed'], ['chauffeurs', 'car'], ['grp', 'Système'], ['messages', 'mail'], ['reglages', 'cog']];
    $('#nav').innerHTML = items.map(([k, i]) => k === 'grp' ? `<div class="grp">${i}</div>` :
      `<button type="button" data-v="${k}" ${k === curView() ? 'aria-current="page"' : ''}>${icon(i)}<span>${VIEWS[k]}</span>${n[k] ? `<span class="cnt hot">${n[k]}</span>` : ''}</button>`).join('');
  }
  const curView = () => { const h = (location.hash || '#dashboard').slice(1); return VIEWS[h] ? h : 'dashboard'; };
  function render() {
    const v = curView();
    nav(); $('#ttl').textContent = VIEWS[v]; $('#acts').innerHTML = '';
    ({ dashboard, reservations, cliniques: () => entityView('clinics'), hotels: () => entityView('hotels'), chauffeurs: () => entityView('drivers'), messages, reglages })[v]();
  }
  const setView = h => { $('#view').innerHTML = h; };
  const act = (html, fn) => { const w = document.createElement('div'); w.innerHTML = html; const b = w.firstElementChild; b.addEventListener('click', fn); $('#acts').appendChild(b); };

  /* ---------- Utilitaires d'affichage ---------- */
  const stat = k => { const s = statusOf(k); return `<span class="st ${s[2]}">${esc(s[1])}</span>`; };
  const ago = iso => { const n = Math.round((new Date(todayISO() + 'T12:00:00') - new Date(iso.slice(0, 10) + 'T12:00:00')) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : 'il y a ' + n + ' j'; };
  const cname = id => { const c = DB.find('clinics', id); return c ? c.name : '—'; };
  const ccity = id => { const c = DB.find('clinics', id); return c ? c.city : ''; };
  const sn = id => soinOf(id).n[0];
  const optList = (arr, val, label, none) => (none ? `<option value="">${esc(none)}</option>` : '') + arr.map(x => `<option value="${esc(x.id)}" ${x.id === val ? 'selected' : ''}>${esc(label(x))}</option>`).join('');

  /* ---------- Tableau de bord ---------- */
  function dashboard() {
    const d = DB.get(), t = todayISO(), bs = d.bookings;
    const cnt = s => bs.filter(b => s.includes(b.status)).length;
    const up = bs.filter(b => ['confirme', 'en_soins'].includes(b.status) && b.arrive >= t).length;
    const held = bs.filter(b => b.pay.depositPaid && !b.pay.released && !['annule', 'refuse'].includes(b.status));
    const heldSum = held.reduce((a, b) => a + totals(b).deposit, 0);
    const todo = bs.filter(b => ['demande', 'devis_envoye', 'accepte'].includes(b.status)).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    const appts = bs.flatMap(b => (b.appts || []).filter(a => a.date >= t && !a.done && !['annule', 'refuse'].includes(b.status)).map(a => ({ a, b })))
      .sort((x, y) => (x.a.date + x.a.time) < (y.a.date + y.a.time) ? -1 : 1).slice(0, 8);
    const ev = bs.flatMap(b => b.timeline.map(e => ({ ...e, ref: b.ref, id: b.id }))).sort((x, y) => x.t < y.t ? 1 : -1).slice(0, 10);
    const next = b => b.status === 'demande' ? (b.clinicId ? 'La clinique prépare le devis' : 'Clinique à assigner') : b.status === 'devis_envoye' ? 'En attente de la réponse du client' : 'Acompte à recevoir';
    setView(`<div class="stats">
      <div class="stat"><span>Demandes à traiter</span><b>${cnt(['demande'])}</b><small>en attente d'un devis</small></div>
      <div class="stat"><span>Devis envoyés</span><b>${cnt(['devis_envoye'])}</b><small>en attente du client</small></div>
      <div class="stat"><span>Séjours à venir</span><b>${up}</b><small>confirmés, à partir d'aujourd'hui</small></div>
      <div class="stat"><span>Acomptes en séquestre</span><b>${eur(heldSum)}</b><small>${held.length} réservation${held.length > 1 ? 's' : ''}</small></div></div>
      <div class="split"><div class="card flush"><h2>À traiter</h2>${todo.length ? `<ul class="list">${todo.map(b => `<li class="click" data-b="${b.id}" tabindex="0"><div class="t"><b>${esc(b.client.name)} <span class="mono mute">${esc(b.ref)}</span></b><small>${esc(sn(b.soin))} · ${esc(cname(b.clinicId))} · ${next(b)}</small></div>${stat(b.status)}<span class="when">${ago(b.createdAt)}</span></li>`).join('')}</ul>` : '<div class="empty">Rien à traiter pour le moment</div>'}</div>
      <div class="card flush"><h2>Prochains rendez-vous</h2>${appts.length ? `<ul class="list">${appts.map(({ a, b }) => `<li class="click" data-b="${b.id}" tabindex="0"><div class="t"><b>${esc(a.label)}</b><small>${esc(b.client.name)} · ${esc(cname(b.clinicId))}</small></div><span class="when">${fmtDate(a.date, 'fr', true)}<br>${esc(a.time || '')}</span></li>`).join('')}</ul>` : '<div class="empty">Aucun rendez-vous planifié</div>'}</div></div>
      <div class="card flush" style="margin-top:16px"><h2>Journal d'activité</h2><ul class="list">${ev.map(e => `<li class="click" data-b="${e.id}" tabindex="0"><div class="t"><b>${esc(e.msg)}</b><small>${esc(e.who)} · <span class="mono">${esc(e.ref)}</span></small></div><span class="when">${esc(fmtDateTime(e.t))}</span></li>`).join('')}</ul></div>`);
    bindRows();
  }
  function bindRows() {
    $$('[data-b]').forEach(r => { r.addEventListener('click', () => openBooking(r.dataset.b)); r.addEventListener('keydown', e => { if (e.key === 'Enter') openBooking(r.dataset.b); }); });
  }

  /* ---------- Réservations ---------- */
  function reservations() {
    act(`<button class="btn p" type="button">${icon('plus')}Nouvelle réservation</button>`, () => openBooking(null));
    const d = DB.get();
    setView(`<div class="toolbar"><input type="search" id="fq" placeholder="Rechercher un client, une référence" value="${esc(filt.q)}" aria-label="Rechercher">
      <select id="fs" aria-label="Statut">${`<option value="">Tous les statuts</option>` + STATUS.map(s => `<option value="${s[0]}" ${filt.status === s[0] ? 'selected' : ''}>${esc(s[1])}</option>`).join('')}</select>
      <select id="fc" aria-label="Clinique">${optList(d.clinics, filt.clinic, c => c.name, 'Toutes les cliniques')}</select></div>
      <div class="card flush"><div class="tbl" id="bt"></div></div>`);
    const draw = () => {
      const q = filt.q.toLowerCase();
      const rows = DB.get().bookings.filter(b => (!filt.status || b.status === filt.status) && (!filt.clinic || b.clinicId === filt.clinic) &&
        (!q || (b.ref + ' ' + b.client.name + ' ' + b.client.email + ' ' + b.client.country).toLowerCase().includes(q)));
      $('#bt').innerHTML = rows.length ? `<table><thead><tr><th>Référence</th><th>Client</th><th>Soin</th><th>Clinique</th><th>Arrivée</th><th>Statut</th><th class="right">Total</th></tr></thead><tbody>${rows.map(b => {
        const T = totals(b);
        return `<tr class="click" data-b="${b.id}" tabindex="0"><td class="mono">${esc(b.ref)}${b.demo ? '<small>fictif</small>' : ''}</td><td>${esc(b.client.name)}<small>${esc(b.client.country)}</small></td><td>${esc(sn(b.soin))}</td><td>${esc(cname(b.clinicId))}<small>${esc(ccity(b.clinicId))}</small></td><td class="num">${b.arrive ? fmtDate(b.arrive, 'fr', true) : '—'}</td><td>${stat(b.status)}</td><td class="right num">${b.quote.lines.length ? eur(T.total) : '—'}</td></tr>`;
      }).join('')}</tbody></table>` : '<div class="empty">Aucune réservation ne correspond</div>';
      bindRows();
    };
    $('#fq').addEventListener('input', e => { filt.q = e.target.value; draw(); });
    $('#fs').addEventListener('change', e => { filt.status = e.target.value; draw(); });
    $('#fc').addEventListener('change', e => { filt.clinic = e.target.value; draw(); });
    draw();
  }

  function blankBooking() {
    const d = DB.get();
    return { id: uid('b'), ref: DB.nextRef(), status: 'demande', createdAt: AM.nowISO(), client: { name: '', email: '', phone: '', country: '', lang: 'fr' }, soin: 'implant', clinicId: (d.clinics[0] || {}).id || '', message: '',
      arrive: '', depart: '', flight: '', hotelId: null, nights: 0, driverId: null, trips: 0, quote: { lines: [], validUntil: '', note: '', sentAt: '' }, appts: [], pay: { depositPaid: false, released: false }, report: '', notes: '', timeline: [] };
  }
  const lineRow = l => `<div class="rowline qline"><input type="text" data-f="label" placeholder="Libellé du soin" value="${esc(l.label)}" aria-label="Libellé"><input type="number" step="any" data-f="amount" value="${esc(l.amount)}" aria-label="Montant en euros"><button type="button" class="btn ib" data-rm aria-label="Retirer la ligne">${icon('x')}</button></div>`;
  const apptRow = a => `<div class="rowline ap aline" data-id="${esc(a.id)}"><input type="text" data-f="label" placeholder="Rendez-vous" value="${esc(a.label)}" aria-label="Intitulé"><input type="date" data-f="date" value="${esc(a.date)}" aria-label="Date"><input type="time" data-f="time" value="${esc(a.time)}" aria-label="Heure"><label class="f chk" title="Effectué"><input type="checkbox" data-f="done" ${a.done ? 'checked' : ''} aria-label="Effectué"></label><button type="button" class="btn ib" data-rm aria-label="Retirer">${icon('x')}</button></div>`;
  const fld = (label, name, val, type, extra) => `<label class="f">${label}<input type="${type || 'text'}" name="${name}" value="${esc(val == null ? '' : val)}" ${extra || ''}></label>`;
  const sumHTML = (b) => {
    const T = totals(b), s = DB.get().settings;
    return `<div class="sum"><div><span>Soins (payés à la clinique)</span><b>${eur(T.care)}</b></div><div><span>Frais de service (${esc(s.feeRate)} %)</span><b>${eur(T.fee)}</b></div>
      ${T.hotelObj ? `<div><span>Hôtel, ${num(b.nights)} nuits</span><b>${eur(T.hotel)}</b></div>` : ''}${T.driverObj ? `<div><span>Chauffeur, ${num(b.trips)} trajets</span><b>${eur(T.driver)}</b></div>` : ''}
      <div class="t"><span>Total</span><b>${eur(T.total)}</b></div><div><span>Acompte (${esc(s.depositRate)} %)</span><b>${eur(T.deposit)}</b></div></div>`;
  };

  function readBooking(f, base) {
    const b = clone(base);
    $$('[name]', f).forEach(el => setPath(b, el.name, el.type === 'checkbox' ? el.checked : el.type === 'number' ? num(el.value) : el.value));
    b.hotelId = b.hotelId || null; b.driverId = b.driverId || null;
    b.quote.lines = $$('.qline', f).map(r => ({ label: $('[data-f=label]', r).value.trim(), amount: num($('[data-f=amount]', r).value) })).filter(l => l.label || l.amount);
    b.appts = $$('.aline', f).map(r => ({ id: r.dataset.id || uid('a'), label: $('[data-f=label]', r).value.trim(), date: $('[data-f=date]', r).value, time: $('[data-f=time]', r).value, done: $('[data-f=done]', r).checked })).filter(a => a.label || a.date);
    return b;
  }

  function openBooking(id) {
    const isNew = !id;
    const base = isNew ? blankBooking() : clone(DB.find('bookings', id));
    if (!base) return;
    const d = DB.get();
    dlg.innerHTML = `<form id="bf"><div class="dh"><h2>${isNew ? 'Nouvelle réservation' : esc(base.client.name || 'Réservation')} <span class="mono mute">${esc(base.ref)}</span></h2><button type="button" class="btn ib" data-close aria-label="Fermer">${icon('x')}</button></div>
    <div class="db">
      <section class="sec"><h3>Statut</h3><div class="grid g2"><label class="f">Statut du dossier<select name="status">${STATUS.map(s => `<option value="${s[0]}" ${base.status === s[0] ? 'selected' : ''}>${esc(s[1])}</option>`).join('')}</select></label>
        ${fld('Référence', 'ref', base.ref)}</div></section>
      <section class="sec"><h3>Client</h3><div class="grid g2">${fld('Nom', 'client.name', base.client.name, 'text', 'required')}${fld('E-mail', 'client.email', base.client.email, 'email')}${fld('Téléphone', 'client.phone', base.client.phone, 'tel')}${fld('Pays ou ville', 'client.country', base.client.country)}
        <label class="f">Langue des e-mails<select name="client.lang"><option value="fr" ${base.client.lang === 'fr' ? 'selected' : ''}>Français</option><option value="en" ${base.client.lang === 'en' ? 'selected' : ''}>English</option><option value="ar" ${base.client.lang === 'ar' ? 'selected' : ''}>العربية</option></select></label></div></section>
      <section class="sec"><h3>Soin et clinique</h3><div class="grid g2"><label class="f">Soin<select name="soin">${optList(SOINS, base.soin, s => s.n[0])}</select></label>
        <label class="f">Clinique<select name="clinicId">${optList(d.clinics, base.clinicId, c => `${c.name} — ${c.city}${c.soins.includes(base.soin) ? '' : ' (ne propose pas ce soin)'}`, 'Non assignée')}</select></label></div>
        <label class="f" style="margin-top:16px">Message du client<textarea name="message">${esc(base.message)}</textarea></label></section>
      <section class="sec"><h3>Séjour</h3><div class="grid g3">${fld('Arrivée', 'arrive', base.arrive, 'date')}${fld('Départ', 'depart', base.depart, 'date')}${fld('Vol', 'flight', base.flight)}
        <label class="f">Hôtel<select name="hotelId">${optList(d.hotels, base.hotelId, h => `${h.name} — ${h.city}, ${eur(h.price)}/nuit`, 'Sans hôtel')}</select></label>${fld('Nuits', 'nights', base.nights, 'number', 'min="0"')}<span></span>
        <label class="f">Chauffeur<select name="driverId">${optList(d.drivers, base.driverId, x => `${x.name} — ${x.city}, ${eur(x.price)}/trajet`, 'Sans chauffeur')}</select></label>${fld('Trajets', 'trips', base.trips, 'number', 'min="0"')}</div></section>
      <section class="sec"><h3>Devis</h3><div id="lines">${base.quote.lines.map(lineRow).join('')}</div><button type="button" class="btn sm" id="addLine">${icon('plus')}Ajouter une ligne</button>
        <div class="grid g2" style="margin-top:16px">${fld("Valable jusqu'au", 'quote.validUntil', base.quote.validUntil, 'date')}<label class="f">Message dans l'e-mail<textarea name="quote.note" style="min-height:36px">${esc(base.quote.note)}</textarea></label></div>
        <div id="sumbox">${sumHTML(base)}</div>
        <div class="toolbar" style="margin:16px 0 0"><button type="button" class="btn" id="sendQ">${icon('send')}Enregistrer et envoyer le devis</button>${base.quote.sentAt ? `<span class="mute">Dernier envoi : ${esc(fmtDateTime(base.quote.sentAt))}</span>` : ''}</div></section>
      <section class="sec"><h3>Rendez-vous</h3><div id="appts">${base.appts.map(apptRow).join('')}</div><button type="button" class="btn sm" id="addAppt">${icon('plus')}Ajouter un rendez-vous</button></section>
      <section class="sec"><h3>Paiement</h3><div class="grid g2"><label class="f chk"><input type="checkbox" name="pay.depositPaid" ${base.pay.depositPaid ? 'checked' : ''}>Acompte reçu (en séquestre)</label><label class="f chk"><input type="checkbox" name="pay.released" ${base.pay.released ? 'checked' : ''}>Acompte versé à la clinique</label></div></section>
      <section class="sec"><h3>Compte rendu et notes</h3><div class="grid g2"><label class="f">Compte rendu de la clinique<textarea name="report">${esc(base.report)}</textarea></label><label class="f">Notes internes<textarea name="notes">${esc(base.notes)}</textarea></label></div></section>
      ${isNew ? '' : `<section class="sec"><h3>Historique</h3><ul class="tlx">${base.timeline.slice().reverse().map(e => `<li>${esc(e.msg)}<small>${esc(e.who)} · ${esc(fmtDateTime(e.t))}</small></li>`).join('') || '<li>Aucun événement</li>'}</ul></section>`}
    </div>
    <div class="df">${isNew ? '' : '<button type="button" class="btn d" id="del">Supprimer la réservation</button>'}<span class="sp"></span><button type="button" class="btn" data-close>Fermer</button><button class="btn p" type="submit">Enregistrer</button></div></form>`;
    dlg.showModal();
    const f = $('#bf');
    const refresh = () => { $('#sumbox').innerHTML = sumHTML(readBooking(f, base)); };
    f.addEventListener('input', refresh); f.addEventListener('change', refresh);
    $('#addLine').addEventListener('click', () => { $('#lines').insertAdjacentHTML('beforeend', lineRow({ label: '', amount: '' })); $('#lines .qline:last-child input').focus(); });
    $('#addAppt').addEventListener('click', () => { $('#appts').insertAdjacentHTML('beforeend', apptRow({ id: uid('a'), label: '', date: '', time: '', done: false })); $('#appts .aline:last-child input').focus(); });
    f.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { r.parentElement.remove(); refresh(); } });
    // pré-remplir les lignes au tarif de la clinique quand on change de soin ou de clinique sur un devis vide
    const sync = () => {
      const s = $('[name=soin]', f).value, c = DB.find('clinics', $('[name=clinicId]', f).value);
      if (!$$('.qline', f).length && c && c.prices && c.prices[s]) { $('#lines').innerHTML = lineRow({ label: sn(s), amount: c.prices[s] }); refresh(); }
      const nights = $('[name=nights]', f); if (!num(nights.value) && $('[name=hotelId]', f).value) { nights.value = soinOf(s).nights; refresh(); }
    };
    $('[name=soin]', f).addEventListener('change', sync); $('[name=clinicId]', f).addEventListener('change', sync); $('[name=hotelId]', f).addEventListener('change', sync);
    f.addEventListener('submit', e => { e.preventDefault(); persist(f, base, isNew); dlg.close(); toast('Réservation enregistrée'); });
    $('#sendQ').addEventListener('click', async () => {
      if (!f.reportValidity()) return;
      const bt = $('#sendQ'); bt.disabled = true;
      const nb = persist(f, base, isNew);
      try { const rec = await Flow.sendQuote(nb.id, WHO); dlg.close(); openMessage(rec.id); toast(rec.status === 'sent' ? 'Devis envoyé au client, copie à l\'admin' : rec.status === 'failed' ? 'Échec de l\'envoi : ' + rec.error : 'Devis enregistré et envoi simulé : voir Messages envoyés', rec.status === 'failed'); }
      catch (err) { toast(err.message, true); bt.disabled = false; }
    });
    if (!isNew) {
      const del = $('#del');
      del.addEventListener('click', () => { if (del.dataset.armed) { DB.remove('bookings', base.id); dlg.close(); toast('Réservation supprimée'); } else { del.dataset.armed = '1'; del.textContent = 'Confirmer la suppression'; } });
    }
  }
  function persist(f, base, isNew) {
    const nb = readBooking(f, base), now = AM.nowISO(), push = m => nb.timeline.push({ t: now, who: WHO, msg: m });
    if (isNew) push('Réservation créée par l\'admin');
    else {
      if (nb.status !== base.status) push(`Statut : ${statusOf(base.status)[1]} → ${statusOf(nb.status)[1]}`);
      if (nb.pay.depositPaid !== base.pay.depositPaid) push(nb.pay.depositPaid ? 'Acompte reçu' : 'Acompte marqué non reçu');
      if (nb.pay.released !== base.pay.released) push(nb.pay.released ? "Acompte versé à la clinique" : "Versement à la clinique annulé");
      if (nb.clinicId !== base.clinicId) push('Clinique : ' + cname(nb.clinicId));
      if (JSON.stringify(nb.appts) !== JSON.stringify(base.appts)) push('Rendez-vous modifiés');
      if (JSON.stringify(nb.quote.lines) !== JSON.stringify(base.quote.lines)) push('Lignes du devis modifiées');
    }
    DB.upsert('bookings', nb);
    return nb;
  }

  /* ---------- Cliniques, hôtels, chauffeurs ---------- */
  const E = {
    clinics: {
      title: 'Clinique', plural: 'cliniques', blank: () => ({ id: uid('c'), name: '', city: 'Alger', district: '', email: '', phone: '', soins: [], prices: {}, code: String(Math.floor(1000 + Math.random() * 9000)), active: true, notes: '', i18n: {} }),
      head: ['Clinique', 'Ville', 'Soins proposés', 'E-mail', 'Dossiers', 'Statut'],
      row: c => [`${esc(c.name)}<small>${esc(c.district)}</small>`, esc(c.city), c.soins.map(s => `<span class="tag">${esc(sn(s))}</span>`).join(' ') || '—', esc(c.email), DB.get().bookings.filter(b => b.clinicId === c.id).length, c.active ? '<span class="st ok">Active</span>' : '<span class="st">Masquée</span>'],
      usage: id => DB.get().bookings.filter(b => b.clinicId === id).length
    },
    hotels: {
      title: 'Hôtel', plural: 'hôtels', blank: () => ({ id: uid('h'), name: '', city: 'Alger', district: '', price: 55, email: '', phone: '', active: true, notes: '', i18n: {} }),
      head: ['Hôtel', 'Ville', 'Prix par nuit', 'E-mail', 'Dossiers', 'Statut'],
      row: h => [`${esc(h.name)}<small>${esc(h.district)}</small>`, esc(h.city), `<span class="num">${eur(h.price)}</span>`, esc(h.email), DB.get().bookings.filter(b => b.hotelId === h.id).length, h.active ? '<span class="st ok">Actif</span>' : '<span class="st">Masqué</span>'],
      usage: id => DB.get().bookings.filter(b => b.hotelId === id).length
    },
    drivers: {
      title: 'Chauffeur', plural: 'chauffeurs', blank: () => ({ id: uid('d'), name: '', city: 'Alger', vehicle: 'Berline', price: 20, phone: '', active: true, notes: '', i18n: {} }),
      head: ['Chauffeur', 'Ville', 'Véhicule', 'Prix par trajet', 'Dossiers', 'Statut'],
      row: x => [esc(x.name) + `<small>${esc(x.phone)}</small>`, esc(x.city), esc(x.vehicle), `<span class="num">${eur(x.price)}</span>`, DB.get().bookings.filter(b => b.driverId === x.id).length, x.active ? '<span class="st ok">Actif</span>' : '<span class="st">Masqué</span>'],
      usage: id => DB.get().bookings.filter(b => b.driverId === id).length
    }
  };
  function entityView(coll) {
    const cfg = E[coll];
    act(`<button class="btn p" type="button">${icon('plus')}Ajouter</button>`, () => openEntity(coll, null));
    const rows = DB.get()[coll];
    setView(`<div class="card flush"><div class="tbl">${rows.length ? `<table><thead><tr>${cfg.head.map((h, i) => `<th${i === 4 ? ' class="right"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr class="click" data-e="${r.id}" tabindex="0">${cfg.row(r).map((c, i) => `<td${i === 4 ? ' class="right num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<div class="empty">Aucun élément</div>`}</div></div>
      <p class="mute" style="margin-top:12px;font-size:13px">Les éléments actifs apparaissent sur le site. Les éléments masqués restent dans les dossiers existants.</p>`);
    $$('[data-e]').forEach(r => { const o = () => openEntity(coll, r.dataset.e); r.addEventListener('click', o); r.addEventListener('keydown', e => { if (e.key === 'Enter') o(); }); });
  }
  function openEntity(coll, id) {
    const cfg = E[coll], isNew = !id, o = isNew ? cfg.blank() : clone(DB.find(coll, id));
    const cityOpt = CITIES.map(c => `<option ${o.city === c ? 'selected' : ''}>${c}</option>`).join('');
    const i18n = (lng, k) => esc(getPath(o, `i18n.${lng}.${k}`) || '');
    let body = '';
    if (coll === 'clinics') {
      body = `<div class="grid g2">${fld('Nom', 'name', o.name, 'text', 'required')}<label class="f">Ville<select name="city">${cityOpt}</select></label>${fld('Quartier', 'district', o.district)}${fld('E-mail de la clinique', 'email', o.email, 'email')}${fld('Téléphone', 'phone', o.phone, 'tel')}${fld("Code d'accès à l'espace clinique", 'code', o.code, 'text', 'required')}</div>
      <section class="sec" style="margin-top:20px"><h3>Soins proposés et tarifs (€)</h3><div class="grid g2">${SOINS.map(s => `<div style="display:grid;grid-template-columns:1fr 110px;gap:8px;align-items:center"><label class="f chk"><input type="checkbox" data-soin="${s.id}" ${o.soins.includes(s.id) ? 'checked' : ''}>${esc(s.n[0])}</label><input type="number" step="any" min="0" data-price="${s.id}" value="${esc((o.prices || {})[s.id] != null ? o.prices[s.id] : s.base)}" aria-label="Tarif ${esc(s.n[0])}"></div>`).join('')}</div></section>`;
    } else if (coll === 'hotels') {
      body = `<div class="grid g2">${fld('Nom', 'name', o.name, 'text', 'required')}<label class="f">Ville<select name="city">${cityOpt}</select></label>${fld('Quartier', 'district', o.district)}${fld('Prix par nuit (€)', 'price', o.price, 'number', 'min="0" step="any"')}${fld('E-mail', 'email', o.email, 'email')}${fld('Téléphone', 'phone', o.phone, 'tel')}</div>`;
    } else {
      body = `<div class="grid g2">${fld('Nom', 'name', o.name, 'text', 'required')}<label class="f">Ville<select name="city">${cityOpt}</select></label>${fld('Véhicule', 'vehicle', o.vehicle)}${fld('Prix par trajet (€)', 'price', o.price, 'number', 'min="0" step="any"')}${fld('Téléphone', 'phone', o.phone, 'tel')}</div>`;
    }
    body += `<label class="f chk"><input type="checkbox" name="active" ${o.active ? 'checked' : ''}>Visible sur le site</label>
      <section class="sec"><h3>Traductions sur le site (facultatif)</h3><div class="grid g2">${fld('Nom en anglais', 'i18n.en.name', i18n('en', 'name'))}${fld('Nom en arabe', 'i18n.ar.name', i18n('ar', 'name'))}${coll !== 'drivers' ? fld('Quartier en anglais', 'i18n.en.district', i18n('en', 'district')) + fld('Quartier en arabe', 'i18n.ar.district', i18n('ar', 'district')) : ''}</div></section>
      <label class="f">Notes internes<textarea name="notes">${esc(o.notes)}</textarea></label>`;
    dlg.innerHTML = `<form id="ef"><div class="dh"><h2>${isNew ? 'Ajouter' : 'Modifier'} : ${cfg.title.toLowerCase()}</h2><button type="button" class="btn ib" data-close aria-label="Fermer">${icon('x')}</button></div><div class="db">${body}</div>
      <div class="df">${isNew ? '' : '<button type="button" class="btn d" id="del">Supprimer</button>'}<span class="sp"></span><button type="button" class="btn" data-close>Annuler</button><button class="btn p">Enregistrer</button></div></form>`;
    dlg.showModal();
    const f = $('#ef');
    f.addEventListener('submit', e => {
      e.preventDefault();
      const n = clone(o);
      $$('[name]', f).forEach(el => setPath(n, el.name, el.type === 'checkbox' ? el.checked : el.type === 'number' ? num(el.value) : el.value));
      if (coll === 'clinics') { n.soins = $$('[data-soin]', f).filter(x => x.checked).map(x => x.dataset.soin); n.prices = {}; $$('[data-price]', f).forEach(x => { n.prices[x.dataset.price] = num(x.value); }); }
      DB.upsert(coll, n); dlg.close(); toast(cfg.title + ' enregistré');
    });
    if (!isNew) {
      const del = $('#del'), used = cfg.usage(id);
      del.addEventListener('click', () => {
        if (del.dataset.armed) { DB.remove(coll, id); dlg.close(); toast(cfg.title + ' supprimé'); }
        else { del.dataset.armed = '1'; del.textContent = used ? `Supprimer (utilisé dans ${used} dossier${used > 1 ? 's' : ''})` : 'Confirmer la suppression'; }
      });
    }
  }

  /* ---------- Messages ---------- */
  const KIND = { quote: 'Devis', request: 'Nouvelle demande', ack: 'Accusé de réception', accept: 'Devis accepté', decline: 'Demande déclinée', notification: 'Notification', test: 'Test', message: 'Message' };
  function messages() {
    const rows = DB.get().outbox;
    setView(`<div class="note" style="margin-bottom:16px">${DB.meta().storage && DB.meta().storage.mail === 'resend' ? "Les e-mails partent réellement. Chaque devis est envoyé au patient avec copie à l'adresse admin." : "Mode démonstration : les e-mails sont simulés. Rien ne part, mais chaque message est conservé ici avec le contenu exact que le patient recevrait, copie admin comprise."}</div>
      <div class="card flush"><div class="tbl">${rows.length ? `<table><thead><tr><th>Date</th><th>Type</th><th>Destinataire</th><th>Objet</th><th>Statut</th></tr></thead><tbody>${rows.map(m => `<tr class="click" data-m="${m.id}" tabindex="0"><td class="mono">${esc(fmtDateTime(m.at))}</td><td>${esc(KIND[m.kind] || m.kind)}</td><td>${esc(m.to)}${m.cc ? `<small>copie : ${esc(m.cc)}</small>` : ''}</td><td>${esc(m.subject)}</td><td><span class="st ${m.status === 'sent' ? 'ok' : m.status === 'failed' ? 'bad' : m.status === 'simulated' ? 'info' : 'warn'}">${esc(Mailer.label[m.status])}</span></td></tr>`).join('')}</tbody></table>` : '<div class="empty">Aucun message pour le moment</div>'}</div></div>`);
    $$('[data-m]').forEach(r => { const o = () => openMessage(r.dataset.m); r.addEventListener('click', o); r.addEventListener('keydown', e => { if (e.key === 'Enter') o(); }); });
  }
  function openMessage(id) {
    const m = DB.get().outbox.find(x => x.id === id); if (!m) return;
    dlg.innerHTML = `<form method="dialog"><div class="dh"><h2>${esc(m.subject)}</h2><button type="button" class="btn ib" data-close aria-label="Fermer">${icon('x')}</button></div><div class="db">
      <div class="grid g2"><div><span class="mute">À</span><br>${esc(m.to)}</div><div><span class="mute">Copie</span><br>${esc(m.cc || '—')}</div><div><span class="mute">Date</span><br>${esc(fmtDateTime(m.at))}</div><div><span class="mute">Statut</span><br>${esc(Mailer.label[m.status])}${m.error ? ' : ' + esc(m.error) : ''}</div></div>
      <div class="pre">${esc(m.text)}</div>
      ${m.status === 'simulated' ? `<div class="note">Message simulé : il n'est pas parti. C'est le texte exact que le patient recevrait.</div>` : m.status === 'failed' ? `<div class="note warn">Envoi échoué. Vérifiez la configuration d'envoi.</div>` : ''}</div>
      <div class="df"><span class="sp"></span><button type="button" class="btn" id="rs">Renvoyer</button><a class="btn p" href="${esc(Mailer.mailto(m))}">${icon('mail')}Ouvrir dans ma messagerie</a></div></form>`;
    dlg.showModal();
    $('#rs').addEventListener('click', async () => {
      const r = await Mailer.send({ kind: m.kind, to: m.to, cc: m.cc, subject: m.subject, text: m.text, html: m.html, ref: m.ref });
      dlg.close(); toast(r.status === 'sent' ? 'Message envoyé' : r.status === 'simulated' ? 'Message simulé, rien n\'est parti' : 'Échec : ' + r.error, r.status === 'failed');
    });
  }

  /* ---------- Réglages ---------- */
  // Un fichier complet remplace tout ; un fichier de réservations seules s'ajoute aux existantes
  async function importAny(txt) {
    const o = JSON.parse(txt);
    if (Array.isArray(o.clinics)) { await DB.importJSON(txt); toast('Données importées'); return; }
    if (!Array.isArray(o.bookings)) throw new Error('Fichier invalide');
    const n = await DB.importMerge(o);
    toast(n + ' réservations ajoutées');
  }

  function reglages() {
    const s = DB.get().settings;
    setView(`<form class="card" id="sf" style="max-width:760px;margin-bottom:16px"><h2>Tarifs et e-mails</h2><div class="grid g2">
      ${fld("Adresse e-mail de l'admin (copie des devis)", 'adminEmail', s.adminEmail, 'email')}${fld("Nom d'expéditeur", 'fromName', s.fromName)}
      ${fld('Frais de service (%)', 'feeRate', s.feeRate, 'number', 'min="0" step="any"')}${fld("Acompte (%)", 'depositRate', s.depositRate, 'number', 'min="0" max="100" step="any"')}
      ${fld('Validité du devis (jours)', 'validDays', s.validDays, 'number', 'min="1"')}${fld("Code d'accès admin (vide : aucun)", 'adminCode', s.adminCode, 'text')}</div>
      <p class="mute" style="font-size:13px;margin-top:16px">Envoi réel d'e-mails : définissez RESEND_API_KEY et MAIL_FROM sur le serveur (voir README.md). Sans clé, les e-mails sont simulés.</p>
      <div class="toolbar" style="margin:20px 0 0"><button class="btn p">Enregistrer</button><button type="button" class="btn" id="tst">${icon('send')}Envoyer un e-mail de test</button></div></form>
      <div class="card" style="max-width:760px"><h2>Données</h2><p class="mute" style="margin-bottom:16px">Les données sont stockées sur le serveur de démonstration et partagées entre le site, l'espace admin et l'espace clinique. « Réinitialiser » rétablit le jeu de démo pour tout le monde.</p>
      <div class="toolbar" style="margin:0"><button type="button" class="btn" id="demo">Charger les clients de démo</button><button type="button" class="btn" id="ex">Exporter (JSON)</button><label class="btn" style="cursor:pointer">Importer<input type="file" id="im" accept="application/json" class="sr"></label><button type="button" class="btn d" id="rz">Réinitialiser les données de démo</button></div></div>`);
    $('#sf').addEventListener('submit', e => {
      e.preventDefault();
      DB.update(d => { $$('[name]', e.target).forEach(el => { d.settings[el.name] = el.type === 'number' ? num(el.value) : el.value.trim(); }); });
      toast('Réglages enregistrés');
    });
    $('#tst').addEventListener('click', async () => {
      const r = await Mailer.send({ kind: 'test', to: DB.get().settings.adminEmail, subject: 'Test ALMEDICALL', text: "Ceci est un e-mail de test envoyé depuis l'espace admin." });
      toast(r.status === 'sent' ? 'E-mail de test envoyé' : r.status === 'failed' ? 'Échec : ' + r.error : 'Test préparé : voir Messages envoyés', r.status === 'failed');
    });
    $('#ex').addEventListener('click', () => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([DB.exportJSON()], { type: 'application/json' })); a.download = 'almedicall-donnees-' + todayISO() + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#im').addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      const r = new FileReader(); r.onload = async () => { try { await importAny(r.result); } catch (err) { toast(err.message, true); } }; r.readAsText(file);
    });
    $('#demo').addEventListener('click', async () => {
      try { const r = await fetch('../data/clients-demo.json'); if (!r.ok) throw new Error(); await importAny(await r.text()); }
      catch (e) { toast("Chargement impossible. Utilisez Importer avec data/clients-demo.json", true); }
    });
    const rz = $('#rz'); rz.addEventListener('click', async () => { if (rz.dataset.armed) { try { await DB.reset(); toast('Données de démo rétablies'); } catch (e) { toast(e.message, true); } } else { rz.dataset.armed = '1'; rz.textContent = 'Confirmer : tout sera remplacé'; } });
  }

  boot();
})();
