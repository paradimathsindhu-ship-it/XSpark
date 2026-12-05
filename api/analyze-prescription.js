import { applyCors, readBody, sendJson } from './_lib/http.js';
import { parseMedicineText, resolveMedicine, toMedicineRecord } from './_lib/safemed.js';

// Deterministic analysis of entered/confirmed medicine names only.
// Image OCR is NOT run in this build: an uploaded image is preview-only and
// names must be entered or confirmed as text. Unknown/ambiguous names return
// cannot-verify records instead of invented clinical details.
export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  if (req.method !== 'POST') { sendJson(res, 405, { ok: false, error: 'Method not allowed. Use POST.' }); return; }
  const start = Date.now();
  const body = (await readBody(req)) || {};

  const inputs = [];
  if (Array.isArray(body.medicines)) {
    for (const m of body.medicines) {
      if (m && (m.name || m.brand)) inputs.push({ name: m.name || m.brand, strength: m.strength, form: m.form, manufacturer: m.manufacturer });
    }
  }
  if (!inputs.length && typeof body.manualText === 'string') {
    for (const line of body.manualText.split(/\n|;/)) {
      const parsed = parseMedicineText(line.replace(/^\s*\d+[.)]\s*/, ''));
      if (parsed.name && parsed.name.length >= 2) inputs.push(parsed);
    }
  }
  const seen = new Set();
  const unique = inputs.filter((m) => {
    const k = `${m.name}|${m.strength || ''}|${m.form || ''}`.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).slice(0, 20);

  const medicines = unique.length
    ? unique.map((m) => {
        const resolved = resolveMedicine(m);
        if (resolved.status === 'resolved') return toMedicineRecord(resolved.record);
        const placeholder = toMedicineRecord(null, m.name);
        placeholder.strength = m.strength || placeholder.strength;
        placeholder.riskReason = resolved.reason;
        placeholder.aiSummary = `${m.name}: ${resolved.status === 'ambiguous' ? 'ambiguous name' : 'cannot verify'}. ${resolved.reason}`;
        return placeholder;
      })
    : [toMedicineRecord(null, 'No medicine name entered')];

  const cannotCount = medicines.filter((m) => m.statusTag === 'Cannot Verify').length;
  const lasaCount = medicines.filter((m) => m.statusTag === 'LASA Alert').length;
  const flagged = cannotCount + lasaCount;
  const headlineVerdict = cannotCount
    ? `${cannotCount} medicine(s) cannot be verified from team-checked records`
    : lasaCount
      ? `${lasaCount} near-name (LASA) alert(s) to check`
      : 'Ingredient records found for all entered medicines (not a safety guarantee)';
  const summary = medicines.map((m) => `${m.name}: ${m.genericSalt} — ${m.statusTag}.`).join(' ');

  sendJson(res, 200, {
    ok: true,
    patientName: body.patientName || 'Patient Intake',
    patientAge: body.patientAge || 0,
    prescriberName: body.prescriberName || 'Attending Clinician',
    clinicName: body.clinicName || 'Cannot verify',
    ocrConfidence: 0,
    processingSeconds: Math.max(0.1, Number(((Date.now() - start) / 1000).toFixed(1))),
    extractedOcrLines: unique.length
      ? unique.map((m, i) => `${i + 1}. ${m.name}${m.strength ? ` — ${m.strength}` : ''} (entered/confirmed name; image OCR not run)`)
      : ['No medicine name was entered. Image OCR is not run in this deterministic build; type or confirm medicine names as text.'],
    overallRiskScore: cannotCount ? 75 : lasaCount ? 60 : 25,
    overallRiskLevel: cannotCount ? 'Elevated' : lasaCount ? 'Moderate' : 'Low',
    status: flagged ? 'Review Required' : 'Ingredient Match',
    lasaAlertCount: lasaCount,
    pregnancyFlagCount: 0,
    headlineVerdict,
    verdictSummary: summary,
    findingsSummary: summary,
    plainLanguageSummary: `${summary} Ingredient match is not a safety guarantee. Pregnancy, dose, and interaction details cannot be verified here.`,
    recommendedNextStep: flagged
      ? 'Ask a pharmacist to check every flagged or cannot-verify medicine against the prescription strip.'
      : 'Confirm strength, form, and manufacturer on each strip with a pharmacist.',
    medicines,
    checklist: [
      'Confirm brand, ingredient, strength, form, and manufacturer on each strip.',
      'For ambiguous or cannot-verify names, ask a pharmacist before dispensing.',
      'Ingredient match is not a safety guarantee.',
    ],
    ocrResult: {
      auto_fill: null,
      reason: 'Image OCR is not run in this deterministic build. Enter or confirm medicine names as text.',
      candidates: [],
      engines_used: [],
    },
  });
}
