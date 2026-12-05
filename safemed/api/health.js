import { applyCors, sendJson } from './_lib/http.js';
import { databaseStatus } from './_lib/safemed.js';

export default function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'GET') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use GET.' }); return; }
  sendJson(res, 200, {
    ok: true,
    service: 'SafeMed deterministic ingredient-name check API',
    deterministic: true,
    aiUsed: false,
    database: databaseStatus(),
  });
}
