/* Page de suivi patient : lit /api/track et permet d'accepter ou de refuser le devis en ligne. */
(function () {
  'use strict';
  const A = window.AM, { esc, eur, fmtDate, fmtDateTime, soinOf } = A;
  const LANGS = ['fr', 'en', 'ar'];
  const q = new URLSearchParams(location.search);
  const ref = (q.get('r') || '').trim(), key = (q.get('k') || '').trim();
  const $ = (s, r) => (r || document).querySelector(s);

  const TX = {
    fr: { title: 'Suivi de votre demande', lead: 'Retrouvez ici votre devis, vos rendez-vous et l\'avancement de votre séjour.', lk_h: 'Retrouver ma demande', lk_ref: 'Référence', lk_key: 'Code de suivi', lk_go: 'Voir ma demande', lk_help: 'Le lien de suivi est dans l\'e-mail reçu après votre demande.', nf: 'Dossier introuvable. Vérifiez la référence et le code.', off: 'Service momentanément indisponible. Réessayez dans un instant.',
      st: ['Demande reçue', 'Devis envoyé', 'Devis accepté', 'Séjour confirmé', 'En soins', 'Terminé'],
      s_demande: 'La clinique prépare votre devis détaillé. Vous serez prévenu par e-mail dès qu\'il est prêt.', s_devis_envoye: 'Votre devis est prêt. Vous pouvez l\'accepter ou le refuser ci-dessous.', s_accepte: 'Devis accepté. ALMEDICALL vous indique comment régler l\'acompte pour confirmer votre séjour.', s_confirme: 'Séjour confirmé. Retrouvez vos rendez-vous ci-dessous.', s_en_soins: 'Vos soins sont en cours.', s_termine: 'Séjour terminé. Merci de votre confiance.', s_refuse: 'La clinique ne peut pas donner suite à cette demande. ALMEDICALL vous contacte pour proposer une alternative.', s_annule: 'Cette demande est annulée.',
      lab: { demande: 'Demande reçue', devis_envoye: 'Devis envoyé', accepte: 'Devis accepté', confirme: 'Séjour confirmé', en_soins: 'En soins', termine: 'Terminé', refuse: 'Décliné par la clinique', annule: 'Annulé' },
      for: 'Soin', clinic: 'Clinique', arrive: 'Arrivée', quote_h: 'Votre devis', fee: 'Frais de service ALMEDICALL', hotel: 'Hôtel', night: 'nuits', driver: 'Chauffeur', total: 'Total', dep: 'Acompte à la réservation', care: 'Soins réglés à la clinique', escrow: 'Il reste en séquestre jusqu\'à votre premier soin. Si votre visa est refusé, il vous est remboursé.', valid: 'Valable jusqu\'au', optional: 'options',
      accept: 'Accepter le devis', decline: 'Refuser', decline2: 'Confirmer le refus', busy: 'Envoi…', appts_h: 'Vos rendez-vous', hist_h: 'Historique', contact: 'Une question ? Écrivez à', demo: 'Démonstration : données fictives, aucun paiement réel.', done: 'fait', note: 'Message de la clinique' },
    en: { title: 'Track your request', lead: 'Your quote, appointments and stay progress, all in one place.', lk_h: 'Find my request', lk_ref: 'Reference', lk_key: 'Tracking code', lk_go: 'View my request', lk_help: 'The tracking link is in the email you received after your request.', nf: 'Request not found. Check the reference and code.', off: 'Service temporarily unavailable. Please try again shortly.',
      st: ['Request received', 'Quote sent', 'Quote accepted', 'Stay confirmed', 'In treatment', 'Completed'],
      s_demande: 'The clinic is preparing your itemised quote. You will get an email as soon as it is ready.', s_devis_envoye: 'Your quote is ready. You can accept or decline it below.', s_accepte: 'Quote accepted. ALMEDICALL will tell you how to pay the deposit to confirm your stay.', s_confirme: 'Stay confirmed. Your appointments are below.', s_en_soins: 'Your treatment is under way.', s_termine: 'Stay completed. Thank you for your trust.', s_refuse: 'The clinic cannot follow up on this request. ALMEDICALL will contact you with an alternative.', s_annule: 'This request has been cancelled.',
      lab: { demande: 'Request received', devis_envoye: 'Quote sent', accepte: 'Quote accepted', confirme: 'Stay confirmed', en_soins: 'In treatment', termine: 'Completed', refuse: 'Declined by the clinic', annule: 'Cancelled' },
      for: 'Treatment', clinic: 'Clinic', arrive: 'Arrival', quote_h: 'Your quote', fee: 'ALMEDICALL service fee', hotel: 'Hotel', night: 'nights', driver: 'Driver', total: 'Total', dep: 'Deposit at booking', care: 'Treatment paid to the clinic', escrow: 'It is held in escrow until your first treatment. If your visa is refused, it is refunded.', valid: 'Valid until', optional: 'options',
      accept: 'Accept the quote', decline: 'Decline', decline2: 'Confirm decline', busy: 'Sending…', appts_h: 'Your appointments', hist_h: 'History', contact: 'Questions? Write to', demo: 'Demonstration: fictional data, no real payment.', done: 'done', note: 'Message from the clinic' },
    ar: { title: 'متابعة طلبك', lead: 'تجد هنا عرض السعر ومواعيدك وتقدّم إقامتك.', lk_h: 'العثور على طلبي', lk_ref: 'المرجع', lk_key: 'رمز المتابعة', lk_go: 'عرض طلبي', lk_help: 'رابط المتابعة موجود في البريد الذي وصلك بعد الطلب.', nf: 'لم يتم العثور على الطلب. تحقق من المرجع والرمز.', off: 'الخدمة غير متاحة مؤقتًا. أعد المحاولة بعد قليل.',
      st: ['تم استلام الطلب', 'تم إرسال العرض', 'تم قبول العرض', 'تأكيد الإقامة', 'قيد العلاج', 'مكتمل'],
      s_demande: 'تُعدّ العيادة عرض السعر المفصّل. سنُعلمك بالبريد الإلكتروني فور جاهزيته.', s_devis_envoye: 'عرض السعر جاهز. يمكنك قبوله أو رفضه أدناه.', s_accepte: 'تم قبول العرض. ستخبرك ALMEDICALL بطريقة دفع العربون لتأكيد إقامتك.', s_confirme: 'تم تأكيد الإقامة. مواعيدك أدناه.', s_en_soins: 'علاجك جارٍ.', s_termine: 'انتهت الإقامة. شكرًا لثقتك.', s_refuse: 'لا تستطيع العيادة متابعة هذا الطلب. ستتواصل معك ALMEDICALL لاقتراح بديل.', s_annule: 'تم إلغاء هذا الطلب.',
      lab: { demande: 'تم استلام الطلب', devis_envoye: 'تم إرسال العرض', accepte: 'تم قبول العرض', confirme: 'تأكيد الإقامة', en_soins: 'قيد العلاج', termine: 'مكتمل', refuse: 'اعتذرت العيادة', annule: 'ملغى' },
      for: 'العلاج', clinic: 'العيادة', arrive: 'الوصول', quote_h: 'عرض السعر', fee: 'رسوم خدمة ALMEDICALL', hotel: 'الفندق', night: 'ليالٍ', driver: 'السائق', total: 'المجموع', dep: 'العربون عند الحجز', care: 'العلاج المدفوع للعيادة', escrow: 'يبقى في حساب ضمان حتى أول علاج. وإذا رُفضت تأشيرتك يُسترد لك.', valid: 'صالح حتى', optional: 'اختياري',
      accept: 'قبول العرض', decline: 'رفض', decline2: 'تأكيد الرفض', busy: 'جارٍ الإرسال…', appts_h: 'مواعيدك', hist_h: 'السجل', contact: 'سؤال؟ راسلنا على', demo: 'نسخة تجريبية: بيانات وهمية ولا دفع حقيقي.', done: 'تم', note: 'رسالة من العيادة' }
  };
  const FLOW = ['demande', 'devis_envoye', 'accepte', 'confirme', 'en_soins', 'termine'];
  let LI = 0, view = null, lastJ = '', armed = false, busy = false, offline = false;
  const T = () => TX[LANGS[LI]];
  const root = document.documentElement;
  const bidi = s => '⁦' + s + '⁩';

  function setLang(code, save) {
    LI = Math.max(0, LANGS.indexOf(code));
    root.lang = LANGS[LI]; root.dir = LI === 2 ? 'rtl' : 'ltr';
    document.title = 'ALMEDICALL — ' + T().title;
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === LANGS[LI]));
    if (save) { try { localStorage.setItem('almedicall-lang', LANGS[LI]); } catch (e) {} }
    render();
  }
  const tr = (o, k, fb) => (o && o.i18n && o.i18n[LANGS[LI]] && o.i18n[LANGS[LI]][k]) || fb;

  function lookup(msg) {
    const t = T();
    $('#app').innerHTML = `<div class="sv-head"><h1>${esc(t.title)}</h1><p class="sv-lead">${esc(t.lead)}</p></div>
      <form class="sv-card sv-form" id="lk"><h2>${esc(t.lk_h)}</h2>
        <label>${esc(t.lk_ref)}<input name="r" value="${esc(ref)}" placeholder="AM-1234" dir="ltr" required autocomplete="off"></label>
        <label>${esc(t.lk_key)}<input name="k" value="${esc(key)}" dir="ltr" required autocomplete="off"></label>
        ${msg ? `<p class="sv-err" role="alert">${esc(msg)}</p>` : ''}
        <button class="btn btn-p">${esc(t.lk_go)}</button><p style="font-size:13px;color:var(--mute)">${esc(t.lk_help)}</p></form><p class="sv-demo">${esc(t.demo)}</p>`;
    $('#lk').addEventListener('submit', e => { e.preventDefault(); const f = e.target; location.search = '?r=' + encodeURIComponent(f.r.value.trim()) + '&k=' + encodeURIComponent(f.k.value.trim()); });
  }

  function render() {
    const t = T();
    if (!ref || !key) return lookup(offline ? t.off : '');
    if (!view) { $('#app').innerHTML = '<div class="sv-skel"></div><div class="sv-skel"></div>'; return; }
    const b = view, L = LANGS[LI], sn = soinOf(b.soin).n[LI], bad = b.status === 'refuse' || b.status === 'annule';
    const idx = FLOW.indexOf(b.status);
    const clinicName = b.clinic ? tr(b.clinic, 'name', b.clinic.name) : '';
    const meta = [[t.for, sn], b.clinic ? [t.clinic, `${clinicName}, ${b.clinic.city}`] : null, b.arrive ? [t.arrive, fmtDate(b.arrive, L)] : null].filter(Boolean)
      .map(([k, v]) => `<span><b style="font-weight:500">${esc(k)}</b> · ${esc(v)}</span>`).join('');
    const steps = bad ? '' : `<section class="sv-card"><ol class="sv-steps">${FLOW.map((k, i) => `<li class="${i < idx || b.status === 'termine' ? 'done' : i === idx ? 'now' : ''}"><i></i><span>${esc(t.st[i])}${i === idx && b.status !== 'termine' ? '' : ''}</span></li>`).join('')}</ol></section>`;
    let quote = '';
    if (b.quote && b.totals) {
      const T2 = b.totals, rows = b.quote.lines.map(l => `<div class="sv-row"><span>${esc(l.label)}</span><span>${esc(eur(l.amount))}</span></div>`).join('')
        + `<div class="sv-row sub"><span>${esc(t.fee)}</span><span>${esc(eur(T2.fee))}</span></div>`
        + (T2.hotel ? `<div class="sv-row sub"><span>${esc(t.hotel)}${b.hotel ? ' : ' + esc(tr(b.hotel, 'name', b.hotel.name)) : ''}, ${bidi(b.nights + ' ' + t.night)} (${esc(t.optional)})</span><span>${esc(eur(T2.hotel))}</span></div>` : '')
        + (T2.driver ? `<div class="sv-row sub"><span>${esc(t.driver)} (${esc(t.optional)})</span><span>${esc(eur(T2.driver))}</span></div>` : '');
      const canAnswer = b.status === 'devis_envoye';
      quote = `<section class="sv-card"><h2>${esc(t.quote_h)}</h2><div class="sv-rows">${rows}<div class="sv-row tot"><span>${esc(t.total)}</span><span>${esc(eur(T2.total))}</span></div></div>
        <div class="sv-note"><b style="font-weight:500">${esc(t.dep)} : ${esc(eur(T2.deposit))}</b><br>${esc(t.escrow)}${b.quote.validUntil ? `<br>${esc(t.valid)} ${esc(fmtDate(b.quote.validUntil, L))}` : ''}</div>
        ${b.quote.note ? `<div class="sv-note"><b style="font-weight:500">${esc(t.note)}</b><br>${esc(b.quote.note)}</div>` : ''}
        ${canAnswer ? `<div class="sv-act"><button class="btn btn-p" id="ok" ${busy ? 'disabled' : ''}>${esc(busy ? t.busy : t.accept)}</button><button class="btn btn-s" id="no" ${busy ? 'disabled' : ''}>${esc(armed ? t.decline2 : t.decline)}</button></div>` : ''}</section>`;
    }
    const appts = (b.appts || []).filter(a => a.date).length ? `<section class="sv-card"><h2>${esc(t.appts_h)}</h2><ul class="sv-list">${b.appts.filter(a => a.date).map(a => `<li><span>${esc(a.label)}${a.done ? `<small>${esc(t.done)}</small>` : ''}</span><span class="when">${esc(fmtDate(a.date, L))}${a.time ? ' · ' + bidi(a.time) : ''}</span></li>`).join('')}</ul></section>` : '';
    const hist = `<section class="sv-card"><h2>${esc(t.hist_h)}</h2><ul class="sv-list">${(b.timeline || []).slice().reverse().map(e => `<li><span>${esc(e.msg)}<small>${esc(e.who)}</small></span><span class="when">${esc(fmtDateTime(e.t))}</span></li>`).join('')}</ul></section>`;
    $('#app').innerHTML = `<div class="sv-head"><div class="sv-ref"><span class="mono">${bidi(esc(b.ref))}</span><span class="sv-chip ${bad ? 'bad' : ''}">${esc(t.lab[b.status] || b.status)}</span></div>
      <h1>${esc(b.client.name)}</h1><p class="sv-lead">${esc(t['s_' + b.status] || '')}</p><div class="sv-meta">${meta}</div></div>
      ${steps}${quote}${appts}${hist}<p class="sv-demo">${esc(t.contact)} ${esc(b.adminEmail || '')}<br>${esc(t.demo)}</p>`;
    const ok = $('#ok'), no = $('#no');
    if (ok) ok.addEventListener('click', () => answer('accept'));
    if (no) no.addEventListener('click', () => { if (!armed) { armed = true; render(); } else answer('decline'); });
  }

  async function answer(action) {
    busy = true; render();
    try { view = await A.Public.respond(ref, key, action); lastJ = JSON.stringify(view); }
    catch (e) { A.toast(e.message, true); }
    busy = false; armed = false; render();
  }
  async function load(first) {
    if (!ref || !key) return;
    try {
      const v = await A.Public.track(ref, key);
      offline = false;
      const j = JSON.stringify(v);
      if (j !== lastJ || first) { lastJ = j; view = v; if (!busy) render(); }
    } catch (e) {
      if (first) { if (e.status === 404) return lookup(T().nf); offline = true; return lookup(T().off); }
    }
  }

  document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang, true)));
  let saved = null; try { saved = localStorage.getItem('almedicall-lang'); } catch (e) {}
  setLang(LANGS.includes(saved) ? saved : 'fr', false);
  load(true).then(() => {
    if (view && !saved) setLang(view.lang || 'fr', false);
    setInterval(() => { if (!document.hidden && !busy) load(false); }, 10000);
  });
})();
