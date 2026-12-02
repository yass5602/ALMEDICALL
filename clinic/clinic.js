/* ALMEDICALL — espace clinique : demandes, devis, rendez-vous, dossiers, tarifs */
(function () {
  'use strict';
  const A = window.AM;
  const { DB, SOINS, esc, uid, eur, num, fmtDate, fmtDateTime, todayISO, addDays, soinOf, statusOf, totals, buildQuoteEmail, Mailer, Flow, icon, toast, setPath, store } = A;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const clone = o => JSON.parse(JSON.stringify(o));
  const VIEWS = { demandes: 'Demandes', devis: 'Devis envoyés', dossiers: 'Dossiers', rdv: 'Rendez-vous', tarifs: 'Tarifs et profil' };
  let clinicId = null, dlg;
  const me = () => DB.find('clinics', clinicId);
  const mine = () => DB.get().bookings.filter(b => b.clinicId === clinicId);
  const sn = id => soinOf(id).n[0];
  const stat = k => { const s = statusOf(k); return `<span class="st ${s[2]}">${esc(s[1])}</span>`; };
  const ago = iso => { const n = Math.round((new Date(todayISO() + 'T12:00:00') - new Date(iso.slice(0, 10) + 'T12:00:00')) / 864e5); return n <= 0 ? "aujourd'hui" : n === 1 ? 'hier' : 'il y a ' + n + ' j'; };
  const fld = (label, name, val, type, extra) => `<label class="f">${label}<input type="${type || 'text'}" name="${name}" value="${esc(val == null ? '' : val)}" ${extra || ''}></label>`;

  /* ---------- Accès ---------- */
  let wired = false;
  async function boot() {
    A.onUnauthorized = () => { toast('Session expirée, reconnectez-vous', true); gate(); };
    await A.hashLogin();
    const sess = A.session.get();
    if (!sess || sess.role !== 'clinic') return gate();
    clinicId = sess.clinicId;
    try { await DB.init(); } catch (e) { return gate(e.message); }
    if (!me() || me().active === false) { A.session.clear(); return gate('Cette clinique n\'est plus active'); }
    shell();
    if (!wired) { wired = true; DB.onChange(() => { if ($('#view')) render(); }); DB.onStatus(paintSync); window.addEventListener('hashchange', () => { if ($('#view')) render(); }); }
    render(); paintSync(DB.state());
  }
  async function gate(msg) {
    let cl = [];
    try { cl = (await A.Public.catalog()).clinics; } catch (e) { msg = msg || e.message; }
    document.body.innerHTML = `<div class="gate"><form class="card" id="gf"><div class="brand" style="padding:0"><span class="mk">${icon('plus')}</span><span>ALMEDICALL<small>Espace clinique</small></span></div>
      <h1>Connexion</h1>
      <label class="f">Clinique<select id="gs" ${cl.length ? '' : 'disabled'}>${cl.length ? '' : '<option>Liste indisponible</option>'}${cl.map(c => `<option value="${esc(c.id)}">${esc(c.name)} — ${esc(c.city)}</option>`).join('')}</select></label>
      <label class="f">Code d'accès<input type="password" id="gc" autocomplete="current-password"></label>
      <p class="mute" id="ge" style="color:var(--bad)" ${msg ? '' : 'hidden'}>${esc(msg || 'Code incorrect')}</p><button class="btn p">Entrer</button>
      <p class="mute" style="font-size:12.5px">Démonstration : les codes des cliniques figurent sur la <a href="../demo/">page de démo</a>. Les données sont fictives.</p></form></div>`;
    $('#gf').addEventListener('submit', async e => {
      e.preventDefault();
      try { await A.login('clinic', { clinicId: $('#gs').value, code: $('#gc').value.trim() }); boot(); }
      catch (err) { const g = $('#ge'); g.textContent = err.status === 401 ? 'Code incorrect' : err.message; g.hidden = false; }
    });
  }
  function paintSync(st) {
    const el = $('#sync'); if (!el) return;
    el.className = 'syncline ' + (st === 'off' ? 'bad' : 'ok');
    el.innerHTML = `<i></i>${st === 'off' ? 'Hors ligne, nouvelle tentative…' : 'En direct'}`;
  }
  function shell() {
    document.body.innerHTML = `<div class="shell"><aside class="side" id="side"><a class="brand" href="./"><span class="mk">${icon('plus')}</span><span>ALMEDICALL<small>Espace clinique</small></span></a>
      <nav class="nav" id="nav" aria-label="Espace clinique"></nav>
      <div class="foot nav"><button id="thm" type="button"></button><button id="out" type="button">${icon('out')}Se déconnecter</button></div><div class="syncline" id="sync"></div></aside>
      <main class="main"><header class="top"><button class="burger" id="burger" aria-label="Menu" type="button">${icon('menu')}</button><h1 id="ttl"></h1><span class="sp"></span><span class="mute" id="who"></span></header><div id="view"></div></main></div><dialog id="dlg"></dialog>`;
    dlg = $('#dlg');
    A.initTheme($('#thm'));
    $('#burger').addEventListener('click', () => $('#side').classList.toggle('open'));
    $('#out').addEventListener('click', () => { A.session.clear(); location.hash = ''; location.reload(); });
    $('#nav').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { location.hash = b.dataset.v; $('#side').classList.remove('open'); } });
    dlg.addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === dlg) dlg.close(); });
  }
  const curView = () => { const h = (location.hash || '#demandes').slice(1); return VIEWS[h] ? h : 'demandes'; };
  const setView = h => { $('#view').innerHTML = h; };
  function render() {
    if (!me()) return gate();
    const v = curView(), bs = mine();
    const n = { demandes: bs.filter(b => b.status === 'demande').length };
    const ic = { demandes: 'inbox', devis: 'send', dossiers: 'file', rdv: 'cal', tarifs: 'euro' };
    $('#nav').innerHTML = `<div class="grp">${esc(me().name)}</div>` + Object.keys(VIEWS).map(k => `<button type="button" data-v="${k}" ${k === v ? 'aria-current="page"' : ''}>${icon(ic[k])}<span>${VIEWS[k]}</span>${n[k] ? `<span class="cnt hot">${n[k]}</span>` : ''}</button>`).join('');
    $('#ttl').textContent = VIEWS[v]; $('#who').textContent = me().city;
    ({ demandes: () => listView(['demande'], 'Aucune demande en attente. Les nouvelles demandes de devis apparaissent ici.'), devis: () => listView(['devis_envoye'], "Aucun devis en attente de réponse."), dossiers: () => listView(['accepte', 'confirme', 'en_soins', 'termine', 'refuse', 'annule'], 'Aucun dossier pour le moment.'), rdv, tarifs })[v]();
  }

  /* ---------- Listes ---------- */
  function listView(statuses, emptyMsg) {
    const rows = mine().filter(b => statuses.includes(b.status)).sort((a, b) => a.createdAt < b.createdAt ? 1 : -1);
    setView(`<div class="card flush">${rows.length ? `<div class="tbl"><table><thead><tr><th>Référence</th><th>Patient</th><th>Soin</th><th>Arrivée souhaitée</th><th>Statut</th><th class="right">Soins</th></tr></thead><tbody>${rows.map(b => {
      const T = totals(b);
      return `<tr class="click" data-b="${b.id}" tabindex="0"><td class="mono">${esc(b.ref)}<small>${ago(b.createdAt)}</small></td><td>${esc(b.client.name)}<small>${esc(b.client.country)}</small></td><td>${esc(sn(b.soin))}</td><td class="num">${b.arrive ? fmtDate(b.arrive, 'fr', true) : '—'}</td><td>${stat(b.status)}</td><td class="right num">${b.quote.lines.length ? eur(T.care) : '—'}</td></tr>`;
    }).join('')}</tbody></table></div>` : `<div class="empty">${esc(emptyMsg)}</div>`}</div>`);
    $$('[data-b]').forEach(r => { const o = () => openBooking(r.dataset.b); r.addEventListener('click', o); r.addEventListener('keydown', e => { if (e.key === 'Enter') o(); }); });
  }

  function rdv() {
    const t = todayISO();
    const all = mine().filter(b => !['refuse', 'annule'].includes(b.status)).flatMap(b => (b.appts || []).filter(a => a.date).map(a => ({ a, b })))
      .sort((x, y) => (x.a.date + (x.a.time || '')) < (y.a.date + (y.a.time || '')) ? -1 : 1);
    const up = all.filter(x => x.a.date >= t && !x.a.done), past = all.filter(x => x.a.date < t || x.a.done);
    const grp = arr => { const m = {}; arr.forEach(x => (m[x.a.date] = m[x.a.date] || []).push(x)); return Object.keys(m).map(d => `<div><h3>${esc(fmtDate(d, 'fr'))}</h3><ul class="list card flush">${m[d].map(({ a, b }) => `<li class="click" data-b="${b.id}" tabindex="0"><span class="when" style="min-width:48px;text-align:start">${esc(a.time || '—')}</span><div class="t"><b>${esc(a.label)}</b><small>${esc(b.client.name)} · ${esc(b.ref)} · ${esc(sn(b.soin))}</small></div>${a.done ? '<span class="st ok">Fait</span>' : ''}</li>`).join('')}</ul></div>`).join(''); };
    setView(`<div class="cal">${up.length ? grp(up) : '<div class="card"><div class="empty">Aucun rendez-vous à venir. Ajoutez-les depuis un dossier.</div></div>'}</div>${past.length ? `<h2 style="margin:32px 0 12px;font-size:15px;font-weight:500" class="mute">Passés ou effectués</h2><div class="cal">${grp(past.reverse())}</div>` : ''}`);
    $$('[data-b]').forEach(r => { const o = () => openBooking(r.dataset.b); r.addEventListener('click', o); r.addEventListener('keydown', e => { if (e.key === 'Enter') o(); }); });
  }

  /* ---------- Dossier ---------- */
  const lineRow = l => `<div class="rowline qline"><input type="text" data-f="label" placeholder="Libellé du soin" value="${esc(l.label)}" aria-label="Libellé"><input type="number" step="any" min="0" data-f="amount" value="${esc(l.amount)}" aria-label="Montant en euros"><button type="button" class="btn ib" data-rm aria-label="Retirer la ligne">${icon('x')}</button></div>`;
  const apptRow = a => `<div class="rowline ap aline" data-id="${esc(a.id)}"><input type="text" data-f="label" placeholder="Rendez-vous" value="${esc(a.label)}" aria-label="Intitulé"><input type="date" data-f="date" value="${esc(a.date)}" aria-label="Date"><input type="time" data-f="time" value="${esc(a.time)}" aria-label="Heure"><label class="f chk" title="Effectué"><input type="checkbox" data-f="done" ${a.done ? 'checked' : ''} aria-label="Effectué"></label><button type="button" class="btn ib" data-rm aria-label="Retirer">${icon('x')}</button></div>`;
  const readLines = f => $$('.qline', f).map(r => ({ label: $('[data-f=label]', r).value.trim(), amount: num($('[data-f=amount]', r).value) })).filter(l => l.label || l.amount);
  const readAppts = f => $$('.aline', f).map(r => ({ id: r.dataset.id || uid('a'), label: $('[data-f=label]', r).value.trim(), date: $('[data-f=date]', r).value, time: $('[data-f=time]', r).value, done: $('[data-f=done]', r).checked })).filter(a => a.label || a.date);
  const collect = (f, base) => {
    const b = clone(base);
    b.quote.lines = readLines(f); b.quote.validUntil = $('[name=validUntil]', f).value; b.quote.note = $('[name=note]', f).value;
    b.appts = readAppts(f); b.report = $('[name=report]', f).value;
    return b;
  };
  const careSum = f => readLines(f).reduce((a, l) => a + num(l.amount), 0);

  function openBooking(id) {
    const base = clone(DB.find('bookings', id)); if (!base || base.clinicId !== clinicId) return;
    const s = DB.get().settings, canQuote = ['demande', 'devis_envoye'].includes(base.status), closed = ['refuse', 'annule'].includes(base.status);
    const defLines = base.quote.lines.length ? base.quote.lines : (me().prices && me().prices[base.soin] != null ? [{ label: sn(base.soin), amount: me().prices[base.soin] }] : []);
    const valid = base.quote.validUntil || addDays(todayISO(), s.validDays || 14);
    const hotel = base.hotelId ? DB.find('hotels', base.hotelId) : null, driver = base.driverId ? DB.find('drivers', base.driverId) : null;
    dlg.innerHTML = `<form id="bf"><div class="dh"><h2>${esc(base.client.name)} <span class="mono mute">${esc(base.ref)}</span></h2><button type="button" class="btn ib" data-close aria-label="Fermer">${icon('x')}</button></div><div class="db">
      <section class="sec"><h3>Demande</h3><div class="grid g2">
        <div><span class="mute">Statut</span><br>${stat(base.status)}</div><div><span class="mute">Soin</span><br>${esc(sn(base.soin))}</div>
        <div><span class="mute">Patient</span><br>${esc(base.client.name)}${base.client.country ? ', ' + esc(base.client.country) : ''}</div><div><span class="mute">Contact</span><br>${esc(base.client.email || '—')}<br>${esc(base.client.phone || '')}</div>
        <div><span class="mute">Arrivée et départ</span><br>${base.arrive ? esc(fmtDate(base.arrive, 'fr')) : 'Non précisée'}${base.depart ? ' → ' + esc(fmtDate(base.depart, 'fr')) : ''}${base.flight ? '<br>Vol ' + esc(base.flight) : ''}</div>
        <div><span class="mute">Séjour</span><br>${hotel ? 'Hôtel : ' + esc(hotel.name) : 'Sans hôtel'}<br>${driver ? 'Chauffeur : ' + esc(driver.name) : 'Sans chauffeur'}</div></div>
        ${base.message ? `<div class="note" style="margin-top:16px">${esc(base.message)}</div>` : ''}</section>
      <section class="sec"><h3>Devis${base.quote.sentAt ? ` <span class="mute" style="font-weight:400">· envoyé le ${esc(fmtDateTime(base.quote.sentAt))}</span>` : ''}</h3>
        <div id="lines">${defLines.map(lineRow).join('')}</div>
        ${closed ? '' : `<button type="button" class="btn sm" id="addLine">${icon('plus')}Ajouter une ligne</button>`}
        <div class="grid g2" style="margin-top:16px">${fld("Valable jusqu'au", 'validUntil', valid, 'date')}<label class="f">Message au patient (facultatif)<textarea name="note" style="min-height:36px">${esc(base.quote.note)}</textarea></label></div>
        <div class="sum"><div style="border:0;padding-top:0"><span>Total des soins, réglé à la clinique</span><b id="care">${eur(defLines.reduce((a, l) => a + num(l.amount), 0))}</b></div></div>
        <p class="mute" style="font-size:13px;margin-top:8px">Le patient reçoit ce devis par e-mail avec les frais de service ALMEDICALL (${esc(s.feeRate)} %) indiqués à part. L'équipe ALMEDICALL reçoit une copie avec les tarifs.</p>
        <div id="prev" hidden class="pre" style="margin-top:12px"></div>
        <div class="toolbar" style="margin:16px 0 0">${canQuote ? `<button type="button" class="btn p" id="sendQ">${icon('send')}${base.status === 'devis_envoye' ? 'Renvoyer le devis' : 'Envoyer le devis'}</button>` : ''}<button type="button" class="btn" id="pv">Aperçu de l'e-mail</button></div></section>
      <section class="sec"><h3>Rendez-vous</h3><div id="appts">${base.appts.map(apptRow).join('')}</div>${closed ? '' : `<button type="button" class="btn sm" id="addAppt">${icon('plus')}Ajouter un rendez-vous</button>
        <label class="f chk" style="margin-top:12px"><input type="checkbox" id="nt" ${['accepte', 'confirme', 'en_soins'].includes(base.status) ? 'checked' : ''}>Prévenir le patient par e-mail si les rendez-vous changent (copie à ALMEDICALL)</label>`}</section>
      ${['confirme', 'en_soins', 'termine'].includes(base.status) ? `<section class="sec"><h3>Compte rendu</h3><label class="f">Résumé des soins, visible par ALMEDICALL<textarea name="report">${esc(base.report)}</textarea></label></section>` : '<input type="hidden" name="report" value="' + esc(base.report) + '">'}
      <section class="sec"><h3>Historique</h3><ul class="tlx">${base.timeline.slice().reverse().map(e => `<li>${esc(e.msg)}<small>${esc(e.who)} · ${esc(fmtDateTime(e.t))}</small></li>`).join('')}</ul></section>
      <section class="sec" id="declbox" hidden><h3>Décliner la demande</h3><label class="f">Motif, transmis à ALMEDICALL<textarea id="reason" placeholder="Ex. soin non disponible à ces dates"></textarea></label><div class="toolbar" style="margin:12px 0 0"><button type="button" class="btn d" id="decl2">Confirmer le refus</button></div></section>
    </div><div class="df">
      ${base.status === 'demande' ? '<button type="button" class="btn d" id="decl">Décliner</button>' : ''}
      ${base.status === 'devis_envoye' ? '<button type="button" class="btn" id="acc">Accepté par le patient (téléphone)</button>' : ''}
      ${base.status === 'confirme' ? '<button type="button" class="btn" id="go">Soins commencés</button>' : ''}
      ${base.status === 'en_soins' ? '<button type="button" class="btn" id="end">Soins terminés</button>' : ''}
      <span class="sp"></span><button type="button" class="btn" data-close>Fermer</button>${closed ? '' : '<button class="btn p" type="submit">Enregistrer</button>'}</div></form>`;
    dlg.showModal();
    const f = $('#bf');
    const upd = () => { $('#care').textContent = eur(careSum(f)); $('#prev').hidden = true; };
    f.addEventListener('input', upd);
    const al = $('#addLine'); if (al) al.addEventListener('click', () => { $('#lines').insertAdjacentHTML('beforeend', lineRow({ label: '', amount: '' })); $('#lines .qline:last-child input').focus(); });
    const aa = $('#addAppt'); if (aa) aa.addEventListener('click', () => { $('#appts').insertAdjacentHTML('beforeend', apptRow({ id: uid('a'), label: '', date: '', time: '', done: false })); $('#appts .aline:last-child input').focus(); });
    f.addEventListener('click', e => { const r = e.target.closest('[data-rm]'); if (r) { r.parentElement.remove(); upd(); } });
    $('#pv').addEventListener('click', () => { const tmp = collect(f, base); const m = buildQuoteEmail(tmp); const p = $('#prev'); p.hidden = false; p.textContent = 'Objet : ' + m.subject + '\n\n' + m.text; });

    const save = (note) => {
      const nb = collect(f, base), me_ = me().name, now = AM.nowISO();
      const live = DB.find('bookings', base.id);
      if (live) { nb.status = live.status; nb.pay = clone(live.pay); nb.timeline = clone(live.timeline); }
      const apptsChanged = JSON.stringify(nb.appts) !== JSON.stringify(base.appts);
      if (JSON.stringify(nb.quote.lines) !== JSON.stringify(base.quote.lines)) nb.timeline.push({ t: now, who: me_, msg: 'Devis modifié : soins ' + eur(nb.quote.lines.reduce((a, l) => a + num(l.amount), 0)) });
      if (apptsChanged) nb.timeline.push({ t: now, who: me_, msg: 'Rendez-vous mis à jour (' + nb.appts.filter(a => a.date).map(a => fmtDate(a.date, 'fr', true) + (a.time ? ' ' + a.time : '')).join(', ') + ')' });
      if (nb.report !== base.report) nb.timeline.push({ t: now, who: me_, msg: 'Compte rendu mis à jour' });
      DB.upsert('bookings', nb);
      return { nb, apptsChanged };
    };
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const { nb, apptsChanged } = save();
      const nt = $('#nt');
      if (apptsChanged && nt && nt.checked && nb.client.email) {
        const lines = nb.appts.filter(a => a.date).map(a => `- ${a.label} : ${fmtDate(a.date, nb.client.lang || 'fr')}${a.time ? ' à ' + a.time : ''}`).join('\n');
        await Flow.rescheduleNotice(nb, me().name, `${me().name} a mis à jour vos rendez-vous (${nb.ref}) :\n\n${lines}`);
      }
      dlg.close(); toast('Dossier enregistré');
    });
    const sq = $('#sendQ');
    if (sq) sq.addEventListener('click', async () => {
      if (!readLines(f).length) return toast('Ajoutez au moins une ligne de soins', true);
      if (!base.client.email) return toast("Le patient n'a pas laissé d'adresse e-mail", true);
      sq.disabled = true; save();
      try {
        const rec = await Flow.sendQuote(base.id, me().name);
        dlg.close();
        toast(rec.status === 'sent' ? 'Devis envoyé au patient, copie à ALMEDICALL' : rec.status === 'failed' ? "Échec de l'envoi : " + rec.error : 'Devis enregistré et transmis à ALMEDICALL. Envoi simulé en démonstration, le patient le voit sur son suivi.', rec.status === 'failed');
      } catch (err) { toast(err.message, true); sq.disabled = false; }
    });
    const setStatus = (to, msg) => { save(); DB.update(d => { const x = d.bookings.find(y => y.id === base.id); x.status = to; x.timeline.push({ t: AM.nowISO(), who: me().name, msg }); }); Flow.notifyAdmin(base, `[${base.ref}] ${msg}`, `${me().name} : ${msg}\nPatient : ${base.client.name}\nSoin : ${sn(base.soin)}`); dlg.close(); toast('Statut mis à jour'); };
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    bind('#acc', () => setStatus('accepte', 'Le patient a accepté le devis par téléphone'));
    bind('#go', () => setStatus('en_soins', 'Soins commencés'));
    bind('#end', () => setStatus('termine', 'Soins terminés'));
    bind('#decl', () => { $('#declbox').hidden = false; $('#reason').focus(); });
    bind('#decl2', async () => { await Flow.declineRequest(base.id, me().name, $('#reason').value.trim()); dlg.close(); toast('Demande déclinée, ALMEDICALL est prévenue'); });
  }

  /* ---------- Tarifs et profil ---------- */
  function tarifs() {
    const c = me();
    setView(`<form class="card" id="tf" style="max-width:760px"><h2>Soins et tarifs (€)</h2>
      <p class="mute" style="margin-bottom:16px">Ces tarifs pré-remplissent vos devis. Cochez les soins que vous proposez : ils apparaissent sur le site.</p>
      <div class="grid g2">${SOINS.map(s => `<div style="display:grid;grid-template-columns:1fr 110px;gap:8px;align-items:center"><label class="f chk"><input type="checkbox" data-soin="${s.id}" ${c.soins.includes(s.id) ? 'checked' : ''}>${esc(s.n[0])}</label><input type="number" min="0" step="any" data-price="${s.id}" value="${esc((c.prices || {})[s.id] != null ? c.prices[s.id] : s.base)}" aria-label="Tarif ${esc(s.n[0])}"></div>`).join('')}</div>
      <h2 style="margin-top:28px">Coordonnées</h2><div class="grid g2">${fld('E-mail de la clinique', 'email', c.email, 'email')}${fld('Téléphone', 'phone', c.phone, 'tel')}${fld('Quartier', 'district', c.district)}</div>
      <div class="toolbar" style="margin:24px 0 0"><button class="btn p">Enregistrer</button></div></form>`);
    $('#tf').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target;
      DB.update(d => {
        const x = d.clinics.find(y => y.id === clinicId);
        x.soins = $$('[data-soin]', f).filter(i => i.checked).map(i => i.dataset.soin);
        x.prices = {}; $$('[data-price]', f).forEach(i => { x.prices[i.dataset.price] = num(i.value); });
        ['email', 'phone', 'district'].forEach(k => { x[k] = $('[name=' + k + ']', f).value.trim(); });
      });
      toast('Tarifs enregistrés');
    });
  }

  boot();
})();
