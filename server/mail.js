/* Envoi d'e-mails. Sans RESEND_API_KEY, le message est simulé : il est conservé dans les messages
   (admin) avec son contenu complet, mais rien ne part. Avec la clé, envoi réel via l'API Resend. */
'use strict';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function deliver(m, known) {
  if (!process.env.RESEND_API_KEY) return { status: 'simulated' };
  if (!process.env.MAIL_FROM) return { status: 'failed', error: 'MAIL_FROM manquant' };
  // Garde-fou : on n'écrit qu'à des adresses connues de la plateforme
  const ok = a => !a || (known && known.has(String(a).toLowerCase()));
  if (!ok(m.to) || !ok(m.cc)) return { status: 'failed', error: 'Destinataire inconnu de la plateforme' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: (m.fromName ? m.fromName + ' <' : '<') + process.env.MAIL_FROM.replace(/^.*<|>$/g, '') + '>',
        to: [m.to], cc: m.cc ? [m.cc] : undefined, reply_to: m.replyTo || undefined,
        subject: m.subject, text: m.text, html: m.html || undefined
      })
    });
    return r.ok ? { status: 'sent' } : { status: 'failed', error: 'HTTP ' + r.status };
  } catch (e) { return { status: 'failed', error: e.message }; }
}

module.exports = { deliver, EMAIL };
