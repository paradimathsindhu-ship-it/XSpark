import { applyCors, queryParams, sendJson } from '../_lib/http.js';
import { databaseStatus, publicRecord, searchRecords, toMedicineRecord } from '../_lib/safemed.js';

export default function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'GET') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use GET.' }); return; }
  const q = queryParams(req);
  const found = searchRecords(q.q || '', q.limit || 20);
  sendJson(res, 200, {
    ok: true,
    query: q.q || '',
    count: found.length,
    results: found.map((r) => toMedicineRecord(r)),
    records: found.map(publicRecord),
    status: databaseStatus(),
    note: 'Team-checked records only. No match means cannot verify; unverified records are never returned as a verdict.',
  });
}
