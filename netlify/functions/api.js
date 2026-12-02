/* Fonction Netlify : /api/* est redirigé ici par netlify.toml. */
const { route } = require('../../server/router');
const { fromNetlify, toNetlify } = require('../../server/http');

exports.handler = async event => {
  let r;
  try { r = await route(fromNetlify(event)); }
  catch (e) { r = { status: e.http || 500, body: { error: e.message } }; }
  return toNetlify(r);
};
