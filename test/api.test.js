/* Test de bout en bout de l'API : parcours demande → devis → acceptation → confirmation → soins. */
'use strict';
const assert = require('assert');
const os = require('os'), path = require('path');
process.env.AM_DATA_FILE = path.join(os.tmpdir(), 'am-test-' + process.pid + '.json');
const server = require('../dev-server');

let base, pass = 0;
async function call(method, url, body, token) {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null, v: r.headers.get('x-am-version') };
}
const t = async (name, fn) => { try { await fn(); pass++; console.log('  ok  ' + name); } catch (e) { console.error('FAIL  ' + name + '\n      ' + e.message); process.exitCode = 1; } };

(async () => {
  await new Promise(r => server.listen(0, r));
  base = 'http://localhost:' + server.address().port;
  let admin, clinic, ref, key, id;

  await t('health', async () => { const r = await call('GET', '/api/health'); assert.equal(r.status, 200); assert.equal(r.body.ok, true); });
  await t('catalogue public sans codes ni e-mails', async () => {
    const r = await call('GET', '/api/catalog'); assert.equal(r.status, 200);
    assert(r.body.clinics.length >= 5); assert(!JSON.stringify(r.body).includes('"code"')); assert(!JSON.stringify(r.body).includes('@'));
  });
  await t('état refusé sans connexion', async () => { assert.equal((await call('GET', '/api/state')).status, 401); });
  await t('connexion admin : mauvais puis bon code', async () => {
    assert.equal((await call('POST', '/api/login', { role: 'admin', code: 'x' })).status, 401);
    const r = await call('POST', '/api/login', { role: 'admin', code: 'admin' }); assert.equal(r.status, 200); admin = r.body.token;
  });
  await t('connexion clinique', async () => {
    const r = await call('POST', '/api/login', { role: 'clinic', clinicId: 'c_safir', code: '1111' });
    assert.equal(r.status, 401);
    const d = await call('GET', '/api/demo-info'); const c = d.body.clinics.find(x => x.id === 'c_safir');
    const ok = await call('POST', '/api/login', { role: 'clinic', clinicId: 'c_safir', code: c.code }); assert.equal(ok.status, 200); clinic = ok.body.token;
  });
  await t('demande invalide rejetée', async () => {
    assert.equal((await call('POST', '/api/requests', { client: { name: 'A', email: 'nope' }, soin: 'implant' })).status, 422);
    assert.equal((await call('POST', '/api/requests', { client: { name: 'A', email: 'a@b.co' }, soin: 'zzz' })).status, 422);
  });
  await t('demande publique créée', async () => {
    const r = await call('POST', '/api/requests', { client: { name: 'Test Patient', email: 'test@example.com', lang: 'fr' }, soin: 'implant', clinicId: 'c_safir', arrive: '2027-01-10', message: 'Bonjour' });
    assert.equal(r.status, 201); ref = r.body.ref; key = r.body.key; assert(/^AM-\d+$/.test(ref));
  });
  await t('admin voit la demande + courriels simulés', async () => {
    const s = await call('GET', '/api/state', null, admin); const b = s.body.bookings.find(x => x.ref === ref);
    assert(b && b.status === 'demande'); id = b.id;
    assert(s.body.outbox.some(o => o.ref === ref && o.kind === 'request')); assert(s.body.outbox.every(o => o.status !== 'sent'));
  });
  await t('clinique voit uniquement ses dossiers', async () => {
    const s = await call('GET', '/api/state', null, clinic);
    assert(s.body.bookings.length && s.body.bookings.every(b => b.clinicId === 'c_safir')); assert(s.body.bookings.some(b => b.ref === ref));
    assert(!JSON.stringify(s.body).includes('adminCode'));
  });
  await t('clinique ne peut pas modifier le dossier d\'une autre clinique ni les routes admin', async () => {
    const s = await call('GET', '/api/state', null, admin); const other = s.body.bookings.find(b => b.clinicId && b.clinicId !== 'c_safir');
    assert.equal((await call('PUT', '/api/bookings/' + other.id, { report: 'x' }, clinic)).status, 403);
    assert.equal((await call('POST', '/api/reset', null, clinic)).status, 403);
    assert.equal((await call('DELETE', '/api/bookings/' + id, null, clinic)).status, 403);
  });
  await t('suivi public refuse une mauvaise clé', async () => { assert.equal((await call('GET', '/api/track/' + ref + '?k=bad')).status, 404); });
  await t('devis envoyé par la clinique → e-mail patient avec copie admin', async () => {
    const r = await call('POST', '/api/bookings/' + id + '/quote', { quote: { lines: [{ label: 'Consultation', amount: 40 }, { label: 'Implant', amount: 600 }], validUntil: '2027-01-01' }, mail: { subject: 'Votre devis', text: 'Voir ' + ref } }, clinic);
    assert.equal(r.status, 200); assert.equal(r.body.booking.status, 'devis_envoye');
    assert.equal(r.body.mail.to, 'test@example.com'); assert(r.body.mail.cc.includes('@')); assert.equal(r.body.mail.status, 'simulated');
  });
  await t('devis vide rejeté', async () => { assert.equal((await call('POST', '/api/bookings/' + id + '/quote', { quote: { lines: [] } }, clinic)).status, 422); });
  await t('patient voit le devis en ligne et l\'accepte', async () => {
    const g = await call('GET', '/api/track/' + ref + '?k=' + key); assert.equal(g.status, 200); assert.equal(g.body.totals.care, 640); assert(!JSON.stringify(g.body).includes('trackKey'));
    const a = await call('POST', '/api/track/' + ref + '/respond', { k: key, action: 'accept' }); assert.equal(a.status, 200); assert.equal(a.body.status, 'accepte');
    assert.equal((await call('POST', '/api/track/' + ref + '/respond', { k: key, action: 'accept' })).status, 409);
  });
  await t('admin confirme après acompte', async () => {
    const r = await call('PATCH', '/api/bookings/' + id, { status: 'confirme', pay: { depositPaid: true, released: false } }, admin);
    assert.equal(r.status, 200); assert.equal(r.body.status, 'confirme'); assert.equal(r.body.ref, ref);
  });
  await t('clinique : transitions de statut contrôlées', async () => {
    assert.equal((await call('PUT', '/api/bookings/' + id, { status: 'termine' }, clinic)).status, 409);
    const a = await call('PUT', '/api/bookings/' + id, { status: 'en_soins', appts: [{ id: 'a1', label: 'Pose', date: '2027-01-12', time: '10:00', done: false }] }, clinic);
    assert.equal(a.status, 200); assert.equal(a.body.status, 'en_soins'); assert.equal(a.body.client.name, 'Test Patient');
    const f = await call('PUT', '/api/bookings/' + id, { status: 'termine', pay: { depositPaid: false, released: true }, clinicId: 'x' }, clinic);
    assert.equal(f.status, 200); assert.equal(f.body.status, 'termine'); assert.equal(f.body.pay.depositPaid, true); assert.equal(f.body.clinicId, 'c_safir');
  });
  await t('suivi reflète le statut final', async () => { const g = await call('GET', '/api/track/' + ref + '?k=' + key); assert.equal(g.body.status, 'termine'); assert(g.body.timeline.length >= 3); });
  await t('version incrémentée à chaque écriture', async () => {
    const a = (await call('GET', '/api/version')).body.v; await call('PATCH', '/api/bookings/' + id, { notes: 'n' }, admin); const b = (await call('GET', '/api/version')).body.v; assert(b > a);
  });
  await t('CRUD admin sur hôtels', async () => {
    const c = await call('POST', '/api/hotels', { name: 'Hôtel Test', city: 'Alger', price: 50, active: true }, admin); assert.equal(c.status, 201);
    const u = await call('PUT', '/api/hotels/' + c.body.id, { name: 'Hôtel Test 2', price: 60 }, admin); assert.equal(u.body.name, 'Hôtel Test 2');
    assert.equal((await call('DELETE', '/api/hotels/' + c.body.id, null, admin)).body.deleted, true);
    assert.equal((await call('GET', '/api/hotels/' + c.body.id, null, admin)).status, 404);
  });
  await t('corps JSON invalide → 400', async () => {
    const r = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' }); assert.equal(r.status, 400);
  });
  await t('route inconnue → 404, fichiers sensibles bloqués', async () => {
    assert.equal((await call('GET', '/api/nope', null, admin)).status, 404);
    assert.equal((await fetch(base + '/server/router.js')).status, 404); assert.equal((await fetch(base + '/.data/db.json')).status, 404);
    assert.equal((await fetch(base + '/index.html')).status, 200);
  });
  await t('réinitialisation de la démo', async () => {
    assert.equal((await call('POST', '/api/reset', null, admin)).status, 200);
    const s = await call('GET', '/api/state', null, admin); assert(!s.body.bookings.some(b => b.ref === ref)); assert.equal(s.body.bookings.length, 17);
    const n = await call('POST', '/api/requests', { client: { name: 'Z', email: 'z@example.com' }, soin: 'bilan' }); assert(parseInt(n.body.ref.slice(3), 10) > 1071);
  });

  console.log('\n' + pass + ' vérifications réussies');
  server.close(); try { require('fs').unlinkSync(process.env.AM_DATA_FILE); } catch (e) {}
})();
