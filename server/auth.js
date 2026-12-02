/* Jetons signés (HMAC-SHA256), sans état : adaptés aux fonctions serverless.
   Protection de démonstration : définissez AM_SECRET en ligne pour que les jetons ne soient pas prévisibles. */
'use strict';
const crypto = require('crypto');

const SECRET = process.env.AM_SECRET || 'almedicall-demo-secret-change-me';
const TTL = 12 * 3600 * 1000;
const b64 = b => Buffer.from(b).toString('base64url');
const mac = s => crypto.createHmac('sha256', SECRET).update(s).digest();

function sign(payload) {
  const body = b64(JSON.stringify({ ...payload, exp: Date.now() + TTL }));
  return body + '.' + b64(mac(body));
}
function verify(token) {
  if (typeof token !== 'string' || token.indexOf('.') < 1) return null;
  const [body, sig] = token.split('.');
  const good = mac(body), given = Buffer.from(sig, 'base64url');
  if (good.length !== given.length || !crypto.timingSafeEqual(good, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return p.exp > Date.now() ? p : null;
  } catch (e) { return null; }
}
function fromHeaders(h) {
  const a = (h && (h.authorization || h.Authorization)) || '';
  const m = /^Bearer (.+)$/.exec(a);
  return m ? verify(m[1]) : null;
}
const usingDefaultSecret = !process.env.AM_SECRET;

module.exports = { sign, verify, fromHeaders, usingDefaultSecret };
