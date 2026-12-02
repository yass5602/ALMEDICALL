/* Page de démo : parcours guidé, connexions en un clic, activité en direct, réinitialisation. */
(function () {
  'use strict';
  const A = window.AM, { esc, fmtDateTime } = A;
  const $ = (s, r) => (r || document).querySelector(s);
  let info = null, health = null, clinicId = 'c_safir', armed = false;

  const adminUrl = v => `../admin/#as=admin&code=${encodeURIComponent(info.adminCode)}&v=${v || 'reservations'}`;
  const clinicUrl = v => { const c = info.clinics.find(x => x.id === clinicId) || info.clinics[0]; return `../clinic/#as=clinic&id=${encodeURIComponent(c.id)}&code=${encodeURIComponent(c.code)}&v=${v || 'demandes'}`; };
  const trackUrl = b => `../suivi/?r=${encodeURIComponent(b.ref)}&k=${encodeURIComponent(b.k)}`;

  function chips() {
    if (!health) return '';
    const c = [];
    c.push(health.persistent ? ['', 'Données conservées (' + health.storage + ')'] : ['warn', 'Données temporaires : réinitialisées si le serveur redémarre']);
    c.push(health.mail === 'resend' ? ['', 'E-mails réels'] : ['', 'E-mails simulés : consultables dans l\'admin, rien ne part']);
    c.push(['', 'Données fictives']);
    return c.map(([k, t]) => `<span class="dm-chip ${k}"><i></i>${esc(t)}</span>`).join('');
  }
  function steps() {
    const sel = `<select id="cl" aria-label="Clinique">${info.clinics.map(c => `<option value="${esc(c.id)}" ${c.id === clinicId ? 'selected' : ''}>${esc(c.name)} · ${esc(c.city)}</option>`).join('')}</select>`;
    const pending = info.bookings.find(b => b.status === 'devis_envoye');
    return [
      ['Patient', 'Il choisit son soin et envoie sa demande', 'Sur le site, le patient compose son séjour (soin, clinique, hôtel, chauffeur) et envoie sa demande de devis. Il reçoit sa référence et un lien de suivi.', `<a class="btn btn-p sm" href="../#sejours" target="_blank" rel="noopener">Ouvrir le site</a>`],
      ['Clinique', 'Elle reçoit la demande et envoie un devis', 'La demande apparaît tout de suite dans l\'espace de la clinique. Elle chiffre les soins, propose des rendez-vous et envoie le devis : le patient le reçoit par e-mail, ALMEDICALL en reçoit une copie.', `${sel}<a class="btn btn-p sm" id="goClinic" href="${clinicUrl('demandes')}" target="_blank" rel="noopener">Ouvrir l'espace clinique</a>`],
      ['ALMEDICALL', 'L\'admin voit le devis passer', 'Tarifs, dates et heures des rendez-vous remontent dans l\'administration. Le message envoyé au patient est conservé tel qu\'il l\'a reçu.', `<a class="btn btn-p sm" href="${adminUrl('reservations')}" target="_blank" rel="noopener">Réservations</a><a class="btn btn-s sm" href="${adminUrl('messages')}" target="_blank" rel="noopener">Messages envoyés</a>`],
      ['Patient', 'Il consulte son devis et l\'accepte en ligne', 'Depuis le lien de suivi, le patient voit le détail du devis, l\'acompte et ses rendez-vous, puis accepte ou refuse. Pour aller vite, ouvrez un dossier de démonstration dont le devis est déjà envoyé.', pending ? `<a class="btn btn-p sm" href="${trackUrl(pending)}" target="_blank" rel="noopener">Ouvrir le suivi de ${esc(pending.name)}</a>` : '<span class="mute">Aucun devis en attente : refaites l\'étape 1 et 2.</span>'],
      ['ALMEDICALL', 'L\'admin enregistre l\'acompte et confirme le séjour', 'Dans la fiche de la réservation, l\'admin coche « acompte reçu » et passe le dossier en « séjour confirmé ». Le patient le voit sur son suivi.', `<a class="btn btn-p sm" href="${adminUrl('reservations')}" target="_blank" rel="noopener">Ouvrir les réservations</a>`],
      ['Clinique', 'Elle démarre les soins, puis clôture le dossier', 'La clinique marque « soins commencés » puis « soins terminés » et ajoute un compte rendu. L\'admin est prévenu à chaque étape.', `<a class="btn btn-p sm" id="goClinic2" href="${clinicUrl('dossiers')}" target="_blank" rel="noopener">Ouvrir les dossiers de la clinique</a>`]
    ].map(([w, h, p, a], i) => `<li><span class="dm-n">${i + 1}</span><div class="dm-card"><span class="dm-who">${w}</span><h3>${h}</h3><p>${p}</p><div class="dm-act">${a}</div></div></li>`).join('');
  }
  function feed() {
    return info.activity.length ? info.activity.map(e => `<li><span>${esc(e.msg)} <span class="mono">${esc(e.ref)}</span></span><small>${esc(e.who)} · ${esc(e.name)} · ${esc(fmtDateTime(e.t))}</small></li>`).join('') : '<li><span class="mute">Aucune activité</span></li>';
  }
  function draw() {
    if (info.hidden) { $('#app').innerHTML = '<p>La page de démo est désactivée sur ce serveur.</p>'; return; }
    $('#app').innerHTML = `<section><h1>Démo interactive ALMEDICALL</h1><p class="dm-lead">Trois écrans reliés par la même API : le patient, ALMEDICALL et la clinique. Chaque action faite sur un écran apparaît en direct sur les deux autres. Suivez les six étapes en ouvrant chaque écran dans son propre onglet.</p><div class="dm-chips">${chips()}</div></section>
      <section><ol class="dm-steps">${steps()}</ol></section>
      <section class="dm-grid"><div class="dm-card"><h2>Identifiants de démonstration</h2><table class="dm-tbl"><tbody><tr><th>Administration</th><td class="mono">${esc(info.adminCode)}</td></tr>${info.clinics.map(c => `<tr><th>${esc(c.name)}</th><td class="mono">${esc(c.code)}</td></tr>`).join('')}</tbody></table>
        <p class="dm-note">Les boutons ci-dessus vous connectent automatiquement. Ces codes ne servent que si vous ouvrez les espaces à la main.</p></div>
        <div class="dm-card"><h2>Activité en direct</h2><ul class="dm-feed" id="feed">${feed()}</ul>
        <div class="dm-act" style="margin-top:20px"><button class="btn btn-s sm" id="rz">${armed ? 'Confirmer : tout sera remplacé' : 'Réinitialiser la démo'}</button></div>
        <p class="dm-note">Réinitialiser efface les demandes créées pendant la démo et rétablit les 17 dossiers fictifs, pour tous les écrans ouverts.</p></div></section>`;
    const cl = $('#cl'); if (cl) cl.addEventListener('change', () => { clinicId = cl.value; $('#goClinic').href = clinicUrl('demandes'); $('#goClinic2').href = clinicUrl('dossiers'); });
    $('#rz').addEventListener('click', reset);
  }
  async function reset() {
    if (!armed) { armed = true; $('#rz').textContent = 'Confirmer : tout sera remplacé'; return; }
    armed = false;
    try { await A.login('admin', { code: info.adminCode }); await A.api('POST', '/reset'); A.session.clear(); A.toast('Démo réinitialisée'); await refresh(true); }
    catch (e) { A.toast(e.message, true); }
    $('#rz').textContent = 'Réinitialiser la démo';
  }
  async function refresh(full) {
    try {
      const [i, h] = await Promise.all([A.Public.demoInfo(), A.Public.health()]);
      const sameB = info && JSON.stringify(i.bookings) === JSON.stringify(info.bookings);
      const sameA = info && JSON.stringify(i.activity) === JSON.stringify(info.activity);
      info = i; health = h;
      if (full || !$('#feed') || !sameB) draw(); else if (!sameA) { $('#feed').innerHTML = feed(); }
    } catch (e) {
      if (!info) $('#app').innerHTML = `<section><h1>Démo interactive ALMEDICALL</h1><p class="dm-lead">${esc(e.message)}</p></section>`;
    }
  }
  refresh(true);
  setInterval(() => { if (!document.hidden && info && !info.hidden) refresh(false); }, 6000);
})();
