import { applyCors, readBody, sendJson } from '../_lib/http.js';
import { parseMedicineText, resolveMedicine } from '../_lib/safemed.js';

// Text-only deterministic fallback: parses entered text lines and resolves
// them against team-checked records. Images return cannot-verify guidance.
export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' }); return; }
  const body = (await readBody(req)) || {};
  if (typeof body.text === 'string' && body.text.trim()) {
    const candidates = body.text.split(/\n|;/).map((line) => parseMedicineText(line)).filter((p) => p.name).map((p) => {
      const resolved = resolveMedicine(p);
      return {
        medicine: resolved.record?.brand || p.name,
        root: resolved.record?.root || p.name,
        strength: resolved.record?.strength || p.strength,
        form: resolved.record?.form || p.form,
        ingredients: resolved.record?.ingredients || [],
        manufacturer: resolved.record?.manufacturer,
        verified: resolved.status === 'resolved',
        confidence: resolved.status === 'resolved' ? 100 : 0,
        matched_text: p.name,
        ambiguous_name: resolved.status === 'ambiguous',
      };
    });
    sendJson(res, 200, { ok: true, auto_fill: null, reason: 'Parsed entered text only; confirm each name before checking.', candidates, engines_used: ['deterministic-text'] });
    return;
  }
  sendJson(res, 200, {
    ok: true,
    auto_fill: null,
    reason: 'Image OCR is not run in this deterministic build, so the image cannot be verified. Enter or confirm medicine names as text.',
    candidates: [],
    engines_used: [],
  });
}
