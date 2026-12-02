/* Fonction Vercel : toutes les routes /api/* passent par le même routeur que le serveur local. */
const { route } = require('../server/router');
const { fromNode, toNode } = require('../server/http');

module.exports = async (req, res) => {
  let r;
  try { r = await route(await fromNode(req)); }
  catch (e) { r = { status: e.http || 500, body: { error: e.message } }; }
  toNode(res, r);
};
