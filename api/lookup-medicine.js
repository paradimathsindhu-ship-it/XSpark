import { applyCors, readBody, sendJson } from './_lib/http.js';
import { resolveMedicine, toMedicineRecord } from './_lib/safemed.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' }); return; }
  const body = await readBody(req);
  const query = String(body?.query || body?.name || '').trim();
  if (!query) { sendJson(res, 400, { ok: false, error: 'Medicine query is required.' }); return; }
  const resolved = resolveMedicine(query);
  if (resolved.status === 'resolved') {
    const med = toMedicineRecord(resolved.record);
    sendJson(res, 200, {
      ok: true,
      title: `${med.name} · ${med.genericSalt}`,
      description: `${med.strength} · ${med.routeForm} · ${resolved.record.manufacturer}. ${med.lasaSummary}`,
      badge: med.statusTag,
      severity: med.statusTag === 'LASA Alert' ? 'warning' : 'match',
      similarityPercent: med.lasaSimilarityScore,
      source: 'team-checked',
      matchedMedicine: med,
    });
    return;
  }
  sendJson(res, 200, {
    ok: true,
    title: resolved.status === 'ambiguous' ? `${query} — AMBIGUOUS name` : `${query} — CANNOT VERIFY`,
    description: resolved.reason,
    badge: resolved.status === 'ambiguous' ? 'AMBIGUOUS' : 'Cannot Verify',
    severity: 'warning',
    similarityPercent: 0,
    source: 'team-checked',
    candidates: (resolved.candidates || []).map((r) => toMedicineRecord(r)),
  });
}
