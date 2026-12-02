/* Pont entre les requêtes Node (serveur local, Vercel) ou Netlify et le routeur. */
'use strict';
const MAX = 1024 * 1024;

function readStream(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX) { reject(Object.assign(new Error('Corps trop volumineux'), { http: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function parseJSON(raw) {
  if (raw == null || raw === '') return {};
  if (typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  try { return JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : raw); }
  catch (e) { throw Object.assign(new Error('JSON invalide'), { http: 400 }); }
}
function stripPrefix(p) { return p.replace(/^\/\.netlify\/functions\/api/, '').replace(/^\/api/, '') || '/'; }

async function fromNode(req) {
  const u = new URL(req.url, 'http://localhost');
  // Vercel : la règle de réécriture (vercel.json) transmet le chemin d'origine dans ?__p=
  if (u.searchParams.has('__p')) { u.pathname = '/api/' + u.searchParams.get('__p'); u.searchParams.delete('__p'); }
  const raw = req.body !== undefined ? req.body : (req.method === 'GET' || req.method === 'HEAD' ? '' : await readStream(req));
  const proto = (req.headers['x-forwarded-proto'] || 'http').split(',')[0];
  return {
    method: req.method, path: stripPrefix(u.pathname), query: Object.fromEntries(u.searchParams), headers: req.headers,
    body: parseJSON(raw), origin: proto + '://' + (req.headers['x-forwarded-host'] || req.headers.host || 'localhost')
  };
}
function fromNetlify(event) {
  const u = new URL(event.rawUrl || ('http://localhost' + event.path));
  const raw = event.body ? (event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body) : '';
  const h = {}; Object.keys(event.headers || {}).forEach(k => { h[k.toLowerCase()] = event.headers[k]; });
  return { method: event.httpMethod, path: stripPrefix(u.pathname), query: Object.fromEntries(u.searchParams), headers: h, body: parseJSON(raw), origin: u.origin };
}
const CORS = {
  'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS', 'Access-Control-Expose-Headers': 'X-AM-Version'
};
function headersOf(out) { return { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...(out.headers || {}) }; }
function toNode(res, out) {
  res.writeHead(out.status, headersOf(out));
  res.end(out.body == null ? '' : JSON.stringify(out.body));
}
function toNetlify(out) { return { statusCode: out.status, headers: headersOf(out), body: out.body == null ? '' : JSON.stringify(out.body) }; }

module.exports = { fromNode, fromNetlify, toNode, toNetlify };
