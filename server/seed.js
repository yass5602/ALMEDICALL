/* Jeu de données de démonstration (fictif). Les dates sont relatives à aujourd'hui. */
'use strict';
const demoExtra = require('./demo-bookings.json');
const todayISO = () => new Date().toISOString().slice(0, 10);
const nowISO = () => new Date().toISOString();
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const BASE_DAY = '2026-11-30'; // jour de référence du fichier demo-bookings.json
const shiftAll = (v, days) => {
  if (typeof v === 'string') {
    const m = /^(\d{4}-\d{2}-\d{2})(.*)$/.exec(v);
    return m ? addDays(m[1], days) + m[2] : v;
  }
  if (Array.isArray(v)) return v.map(x => shiftAll(x, days));
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = shiftAll(v[k], days); }); return o; }
  return v;
};
function buildSeed() {
  const t = todayISO();
    const care = (a, b) => [{ label: a, amount: b }];
    const clinics = [
      { id: 'c_oliviers', name: 'Clinique Les Oliviers', city: 'Alger', district: 'Hydra', email: 'oliviers@example.com', phone: '+213 •• •• •• ••', soins: ['cataracte', 'laser', 'bilan', 'irm'], code: '1111', active: true, notes: '',
        prices: { cataracte: 900, laser: 1100, bilan: 180, irm: 120 }, i18n: { en: { name: 'Les Oliviers Clinic', district: 'Hydra' }, ar: { name: 'عيادة الزيتون', district: 'حيدرة' } } },
      { id: 'c_safir', name: 'Centre Dentaire Safir', city: 'Alger', district: 'Didouche Mourad', email: 'safir@example.com', phone: '+213 •• •• •• ••', soins: ['implant', 'facettes'], code: '2222', active: true, notes: '',
        prices: { implant: 650, facettes: 1200 }, i18n: { en: { name: 'Safir Dental Centre', district: 'Didouche Mourad' }, ar: { name: 'مركز صفير لطب الأسنان', district: 'ديدوش مراد' } } },
      { id: 'c_tamda', name: 'Institut Capillaire Tamda', city: 'Alger', district: 'Bab Ezzouar', email: 'tamda@example.com', phone: '+213 •• •• •• ••', soins: ['greffe'], code: '3333', active: true, notes: '',
        prices: { greffe: 1500 }, i18n: { en: { name: 'Tamda Hair Institute', district: 'Bab Ezzouar' }, ar: { name: 'معهد تامدا لزراعة الشعر', district: 'باب الزوار' } } },
      { id: 'c_atlas', name: "Centre d'Imagerie Atlas", city: 'Alger', district: 'El Biar', email: 'atlas@example.com', phone: '+213 •• •• •• ••', soins: ['irm', 'bilan'], code: '4444', active: true, notes: '',
        prices: { irm: 110, bilan: 170 }, i18n: { en: { name: 'Atlas Imaging Centre', district: 'El Biar' }, ar: { name: 'مركز أطلس للتصوير الطبي', district: 'الأبيار' } } },
      { id: 'c_phare', name: 'Clinique du Phare', city: 'Oran', district: 'Front de mer', email: 'phare@example.com', phone: '+213 •• •• •• ••', soins: ['cataracte', 'laser', 'bilan', 'greffe', 'irm'], code: '5555', active: true, notes: '',
        prices: { cataracte: 880, laser: 1050, bilan: 170, greffe: 1450, irm: 115 }, i18n: { en: { name: 'Phare Clinic', district: 'Seafront' }, ar: { name: 'عيادة المنارة', district: 'الواجهة البحرية' } } },
      { id: 'c_andalouses', name: 'Centre Dentaire Les Andalouses', city: 'Oran', district: 'Centre-ville', email: 'andalouses@example.com', phone: '+213 •• •• •• ••', soins: ['implant', 'facettes'], code: '6666', active: true, notes: '',
        prices: { implant: 620, facettes: 1150 }, i18n: { en: { name: 'Les Andalouses Dental Centre', district: 'City centre' }, ar: { name: 'مركز الأندلسيات لطب الأسنان', district: 'وسط المدينة' } } },
      { id: 'c_rhumel', name: 'Centre Dentaire Rhumel', city: 'Constantine', district: 'Coudiat', email: 'rhumel@example.com', phone: '+213 •• •• •• ••', soins: ['implant', 'facettes'], code: '7777', active: true, notes: '',
        prices: { implant: 600, facettes: 1100 }, i18n: { en: { name: 'Rhumel Dental Centre', district: 'Coudiat' }, ar: { name: 'مركز الرمال لطب الأسنان', district: 'القديات' } } }
    ];
    const hotels = [
      { id: 'h_didouche', name: 'Hôtel Didouche', city: 'Alger', district: 'Centre', price: 55, email: 'didouche@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Didouche Hotel', district: 'Centre' }, ar: { name: 'فندق ديدوش', district: 'الوسط' } } },
      { id: 'h_hydra', name: 'Résidence Hydra', city: 'Alger', district: 'Hydra', price: 70, email: 'hydra@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Hydra Residence', district: 'Hydra' }, ar: { name: 'إقامة حيدرة', district: 'حيدرة' } } },
      { id: 'h_front', name: 'Hôtel Front de mer', city: 'Oran', district: 'Front de mer', price: 55, email: 'front@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Seafront Hotel', district: 'Seafront' }, ar: { name: 'فندق الواجهة البحرية', district: 'الواجهة البحرية' } } },
      { id: 'h_canastel', name: 'Résidence Canastel', city: 'Oran', district: 'Canastel', price: 65, email: 'canastel@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Canastel Residence', district: 'Canastel' }, ar: { name: 'إقامة كاناستيل', district: 'كاناستيل' } } },
      { id: 'h_coudiat', name: 'Hôtel Coudiat', city: 'Constantine', district: 'Coudiat', price: 55, email: 'coudiat@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Coudiat Hotel', district: 'Coudiat' }, ar: { name: 'فندق القديات', district: 'القديات' } } },
      { id: 'h_sidi', name: 'Résidence Sidi Mabrouk', city: 'Constantine', district: 'Sidi Mabrouk', price: 60, email: 'sidi@example.com', phone: '', active: true, notes: '', i18n: { en: { name: 'Sidi Mabrouk Residence', district: 'Sidi Mabrouk' }, ar: { name: 'إقامة سيدي مبروك', district: 'سيدي مبروك' } } }
    ];
    const drivers = [
      { id: 'd_yacine', name: 'Yacine', city: 'Alger', vehicle: 'Berline', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Yacine' }, ar: { name: 'ياسين' } } },
      { id: 'd_samir', name: 'Samir', city: 'Alger', vehicle: 'Monospace', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Samir' }, ar: { name: 'سمير' } } },
      { id: 'd_nadia', name: 'Nadia', city: 'Oran', vehicle: 'Berline', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Nadia' }, ar: { name: 'نادية' } } },
      { id: 'd_karim', name: 'Karim', city: 'Oran', vehicle: 'Monospace', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Karim' }, ar: { name: 'كريم' } } },
      { id: 'd_walid', name: 'Walid', city: 'Constantine', vehicle: 'Berline', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Walid' }, ar: { name: 'وليد' } } },
      { id: 'd_sofiane', name: 'Sofiane', city: 'Constantine', vehicle: 'Monospace', price: 20, phone: '+213 •• •• •• ••', active: true, notes: '', i18n: { en: { name: 'Sofiane' }, ar: { name: 'سفيان' } } }
    ];
    const tl = (d, who, msg) => ({ t: d + 'T09:00:00.000Z', who, msg });
    const bookings = [
      { id: 'b1', ref: 'AM-1041', demo: true, status: 'confirme', createdAt: addDays(t, -9) + 'T10:00:00.000Z',
        client: { name: 'Karim B.', email: 'karim.b@example.com', phone: '+33 6 •• •• •• 12', country: 'Lyon, France', lang: 'fr' },
        soin: 'implant', clinicId: 'c_safir', message: 'Une dent à remplacer, radio panoramique jointe.',
        arrive: addDays(t, 3), depart: addDays(t, 9), flight: 'AH 1009 Lyon → Alger', hotelId: 'h_didouche', nights: 6, driverId: 'd_yacine', trips: 4,
        quote: { lines: [{ label: 'Consultation et radio 3D', amount: 40 }, { label: "Pose de l'implant et couronne céramique", amount: 610 }], validUntil: addDays(t, 14), note: '', sentAt: addDays(t, -7) + 'T11:00:00.000Z' },
        appts: [{ id: 'a1', label: 'Consultation et radio 3D', date: addDays(t, 4), time: '10:00', done: false }, { id: 'a2', label: "Pose de l'implant", date: addDays(t, 5), time: '14:00', done: false }, { id: 'a3', label: 'Contrôle', date: addDays(t, 8), time: '11:00', done: false }],
        pay: { depositPaid: true, released: false }, report: '', notes: '',
        timeline: [tl(addDays(t, -9), 'Client', 'Demande de devis reçue'), tl(addDays(t, -7), 'Centre Dentaire Safir', 'Devis envoyé'), tl(addDays(t, -6), 'Admin', 'Devis accepté'), tl(addDays(t, -5), 'Admin', 'Acompte reçu, séjour confirmé')] },
      { id: 'b2', ref: 'AM-1027', demo: true, status: 'termine', createdAt: addDays(t, -40) + 'T10:00:00.000Z',
        client: { name: 'Aminata D.', email: 'aminata.d@example.com', phone: '+223 •• •• 48', country: 'Bamako, Mali', lang: 'fr' },
        soin: 'cataracte', clinicId: 'c_oliviers', message: '', arrive: addDays(t, -30), depart: addDays(t, -26), flight: 'AH 5013 Bamako → Alger', hotelId: 'h_hydra', nights: 4, driverId: 'd_samir', trips: 4,
        quote: { lines: [{ label: 'Opération de la cataracte, implant inclus', amount: 900 }], validUntil: addDays(t, -35), note: '', sentAt: addDays(t, -38) + 'T09:00:00.000Z' },
        appts: [{ id: 'a4', label: 'Bilan pré-opératoire', date: addDays(t, -30), time: '09:00', done: true }, { id: 'a5', label: 'Opération', date: addDays(t, -29), time: '10:30', done: true }, { id: 'a6', label: 'Contrôle', date: addDays(t, -27), time: '09:00', done: true }],
        pay: { depositPaid: true, released: true }, report: "Opération de l'œil droit sans complication. Gouttes 4 fois par jour pendant 3 semaines.", notes: '',
        timeline: [tl(addDays(t, -40), 'Client', 'Demande de devis reçue'), tl(addDays(t, -38), 'Clinique Les Oliviers', 'Devis envoyé'), tl(addDays(t, -26), 'Clinique Les Oliviers', 'Séjour terminé, compte rendu ajouté')] },
      { id: 'b3', ref: 'AM-1050', demo: true, status: 'demande', createdAt: addDays(t, -1) + 'T16:20:00.000Z',
        client: { name: 'Sophie L.', email: 'sophie.l@example.com', phone: '+33 6 •• •• •• 40', country: 'Paris, France', lang: 'fr' },
        soin: 'greffe', clinicId: 'c_tamda', message: "Je souhaite une greffe de la ligne frontale, disponible en janvier.", arrive: addDays(t, 40), depart: addDays(t, 44), flight: '', hotelId: 'h_didouche', nights: 3, driverId: 'd_yacine', trips: 4,
        quote: { lines: [], validUntil: '', note: '', sentAt: '' }, appts: [], pay: { depositPaid: false, released: false }, report: '', notes: '',
        timeline: [tl(addDays(t, -1), 'Client', 'Demande de devis reçue')] },
      { id: 'b4', ref: 'AM-1051', demo: true, status: 'devis_envoye', createdAt: addDays(t, -4) + 'T14:00:00.000Z',
        client: { name: 'Mohamed R.', email: 'mohamed.r@example.com', phone: '+33 7 •• •• •• 05', country: 'Marseille, France', lang: 'fr' },
        soin: 'facettes', clinicId: 'c_andalouses', message: 'Quatre facettes sur les dents du haut.', arrive: addDays(t, 25), depart: addDays(t, 31), flight: '', hotelId: null, nights: 0, driverId: 'd_nadia', trips: 3,
        quote: { lines: [{ label: 'Consultation et empreintes', amount: 50 }, { label: '4 facettes céramique, pose', amount: 1100 }], validUntil: addDays(t, 10), note: '', sentAt: addDays(t, -2) + 'T10:00:00.000Z' },
        appts: [{ id: 'a7', label: 'Consultation et empreintes', date: addDays(t, 26), time: '09:30', done: false }, { id: 'a8', label: 'Pose des facettes', date: addDays(t, 30), time: '15:00', done: false }],
        pay: { depositPaid: false, released: false }, report: '', notes: 'Loge chez sa famille à Oran.',
        timeline: [tl(addDays(t, -4), 'Client', 'Demande de devis reçue'), tl(addDays(t, -2), 'Centre Dentaire Les Andalouses', 'Devis envoyé')] },
      { id: 'b5', ref: 'AM-1052', demo: true, status: 'demande', createdAt: nowISO(),
        client: { name: 'Fatou S.', email: 'fatou.s@example.com', phone: '+221 •• ••• •• 18', country: 'Dakar, Sénégal', lang: 'fr' },
        soin: 'bilan', clinicId: 'c_phare', message: 'Bilan complet pour ma mère, 68 ans. Elle voyage avec moi.', arrive: addDays(t, 20), depart: addDays(t, 22), flight: '', hotelId: 'h_front', nights: 2, driverId: 'd_karim', trips: 4,
        quote: { lines: [], validUntil: '', note: '', sentAt: '' }, appts: [], pay: { depositPaid: false, released: false }, report: '', notes: '',
        timeline: [tl(t, 'Client', 'Demande de devis reçue')] }
    ];
  const days = Math.round((new Date(t + 'T12:00:00Z') - new Date(BASE_DAY + 'T12:00:00Z')) / 864e5);
  const extra = shiftAll(demoExtra.bookings, days);
  const all = bookings.concat(extra);
  all.forEach(b => { b.demo = true; });
  const seq = Math.max(...all.map(b => parseInt(String(b.ref).replace(/\D/g, ''), 10) || 0));
  clinics.forEach((c, i) => { c.ord = i; }); hotels.forEach((c, i) => { c.ord = i; }); drivers.forEach((c, i) => { c.ord = i; });
  return {
    seq, clinics, hotels, drivers, bookings: all, outbox: [],
    settings: { adminEmail: 'admin@almedicall.com', fromName: 'ALMEDICALL', feeRate: 5, depositRate: 20, mailEndpoint: '/api/send-mail', adminCode: 'admin', validDays: 14 }
  };
}
module.exports = { buildSeed };
