import { applyCors, readBody, sendJson } from './_lib/http.js';

// Deterministic build: no AI translation. Returns the English summary with a
// clear note instead of inventing a translation.
export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' }); return; }
  const body = await readBody(req);
  if (!body?.body || !body?.targetLang) {
    sendJson(res, 400, { ok: false, error: 'Summary text and targetLang are required.' });
    return;
  }
  const note = body.targetLang === 'en' ? '' : 'Translation is not available in this deterministic build, so the English summary is shown. ';
  sendJson(res, 200, {
    ok: true,
    overviewLabel: 'Summary',
    actionLabel: 'Recommended Next Step',
    body: `${note}${body.body}`,
    action: body.action || 'Confirm flagged medicines with a licensed pharmacist before dispensing.',
  });
}
