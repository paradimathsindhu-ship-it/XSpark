import { applyCors, readBody, sendJson } from './_lib/http.js';
import { resolveMedicine, toMedicineRecord } from './_lib/safemed.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' }); return; }
  const body = await readBody(req);
  const name = String(body?.medicineName || body?.name || body?.query || '').trim();
  if (!name) { sendJson(res, 400, { ok: false, error: 'Medicine name is required.' }); return; }
  const resolved = resolveMedicine({ name, strength: body?.strength, form: body?.form, manufacturer: body?.manufacturer });
  if (resolved.status === 'resolved') {
    sendJson(res, 200, { ok: true, ...toMedicineRecord(resolved.record) });
    return;
  }
  // Ambiguous or unknown: return a cannot-verify record so the UI stays honest.
  const placeholder = toMedicineRecord(null, name);
  placeholder.riskReason = resolved.reason;
  placeholder.aiSummary = `${name}: ${resolved.status === 'ambiguous' ? 'ambiguous name' : 'cannot verify'}. ${resolved.reason}`;
  sendJson(res, 200, { ok: true, ...placeholder, candidates: (resolved.candidates || []).map((r) => toMedicineRecord(r)) });
}
