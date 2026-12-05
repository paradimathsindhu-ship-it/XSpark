import { applyCors, sendJson } from '../_lib/http.js';

export default function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  sendJson(res, 200, {
    ok: true,
    ocrAvailable: false,
    note: 'Image OCR is not run in this deterministic build. Enter or confirm medicine names as text.',
  });
}
