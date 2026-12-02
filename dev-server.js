/* Serveur local : fichiers statiques + API REST sur /api.  Lancer : npm start  (puis http://localhost:3000) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const { route } = require('./server/router');
const { fromNode, toNode } = require('./server/http');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8'
};
const BLOCKED = /^\/(server|api|netlify|test|dev-server\.js|\.data|node_modules)(\/|$)|^\/(dev-server\.js|package(-lock)?\.json|netlify\.toml|vercel\.json)$|\/\./;

const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    if (u.pathname === '/api' || u.pathname.startsWith('/api/')) {
      let r;
      try { r = await route(await fromNode(req)); }
      catch (e) { r = { status: e.http || 500, body: { error: e.message } }; }
      return toNode(res, r);
    }
    let p = decodeURIComponent(u.pathname);
    if (BLOCKED.test(p) || p.includes('..')) { res.writeHead(404); return res.end('Not found'); }
    let file = path.join(ROOT, p);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!p.endsWith('/')) { res.writeHead(301, { Location: p + '/' + u.search }); return res.end(); }
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { res.writeHead(500); res.end('Erreur serveur'); }
});

if (require.main === module) {
  server.listen(PORT, () => console.log('ALMEDICALL démo : http://localhost:' + PORT + '  (guide de démo : /demo/)'));
}
module.exports = server;
