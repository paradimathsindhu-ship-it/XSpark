import { applyCors, queryParams, sendJson } from '../../_lib/http.js';
import { norm, publicRecord, teamCheckedRecords } from '../../_lib/safemed.js';

export default function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'GET') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use GET.' }); return; }
  const q = queryParams(req);
  const table = decodeURIComponent(String(req.query?.table || q.table || ''));
  if (table !== 'team_checked_records') {
    sendJson(res, 404, { ok: false, error: `Table "${table}" is not available. Only team_checked_records is bundled; unverified/raw tables are excluded.` });
    return;
  }
  const needle = norm(q.q || '');
  const limit = Math.min(Math.max(Number(q.limit) || 30, 1), 100);
  const rows = teamCheckedRecords
    .filter((r) => !needle || norm(`${r.brand} ${r.root} ${r.manufacturer} ${r.ingredients.join(' ')}`).includes(needle))
    .slice(0, limit)
    .map((r) => ({ ...publicRecord(r), ingredients: r.ingredients.join(' + ') }));
  sendJson(res, 200, {
    ok: true,
    columns: ['brand', 'root', 'suffix', 'manufacturer', 'form', 'strength', 'ingredients', 'source_name', 'source_date'],
    rows,
    total: teamCheckedRecords.length,
  });
}
