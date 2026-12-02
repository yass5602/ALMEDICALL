/* Référentiels et calculs côté serveur (miroir de ceux de data.js). */
'use strict';

const SOINS = [
  { id: 'implant', n: ['Implant dentaire', 'Dental implant', 'زراعة الأسنان'], nights: 6 },
  { id: 'facettes', n: ['Facettes et esthétique dentaire', 'Veneers and cosmetic dentistry', 'القشور وتجميل الأسنان'], nights: 6 },
  { id: 'greffe', n: ['Greffe de cheveux', 'Hair transplant', 'زراعة الشعر'], nights: 3 },
  { id: 'cataracte', n: ['Opération de la cataracte', 'Cataract surgery', 'جراحة الساد'], nights: 4 },
  { id: 'laser', n: ['Chirurgie laser des yeux', 'Laser eye surgery', 'جراحة العيون بالليزر'], nights: 3 },
  { id: 'irm', n: ['Imagerie médicale', 'Medical imaging', 'التصوير الطبي'], nights: 2 },
  { id: 'bilan', n: ['Bilan de santé complet', 'Full health check-up', 'فحص صحي شامل'], nights: 2 }
];
const STATUS = ['demande', 'devis_envoye', 'accepte', 'confirme', 'en_soins', 'termine', 'refuse', 'annule'];
const STATUS_LABEL = {
  demande: 'Demande reçue', devis_envoye: 'Devis envoyé', accepte: 'Devis accepté', confirme: 'Séjour confirmé',
  en_soins: 'En soins', termine: 'Terminé', refuse: 'Décliné par la clinique', annule: 'Annulé'
};
const LANGS = ['fr', 'en', 'ar'];

const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
const soinOf = id => SOINS.find(s => s.id === id);

// Calcul d'un devis : soins + frais de service (affichés à part) + hôtel + chauffeur (facultatifs)
function totals(b, db) {
  const s = db.settings || {};
  const care = (b.quote && b.quote.lines || []).reduce((a, l) => a + num(l.amount), 0);
  const fee = Math.round(care * num(s.feeRate) / 100);
  const h = b.hotelId ? (db.hotels || []).find(x => x.id === b.hotelId) : null;
  const d = b.driverId ? (db.drivers || []).find(x => x.id === b.driverId) : null;
  const hotel = h ? num(b.nights) * num(h.price) : 0;
  const driver = d ? num(b.trips) * num(d.price) : 0;
  const total = care + fee + hotel + driver;
  return { care, fee, hotel, driver, total, deposit: Math.round(total * num(s.depositRate) / 100) };
}

module.exports = { SOINS, STATUS, STATUS_LABEL, LANGS, num, soinOf, totals };
