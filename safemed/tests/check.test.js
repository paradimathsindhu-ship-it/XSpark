import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPair, databaseStatus } from '../api/_lib/safemed.js';
import checkHandler from '../api/check.js';
import healthHandler from '../api/health.js';

test('Olvance -> Oleanz is STOP with detailed reason fields', () => {
  const r = checkPair({ name: 'Olvance' }, { name: 'Oleanz' });
  assert.equal(r.ok, true);
  assert.equal(r.verdict, 'STOP');
  assert.deepEqual(r.prescriptionRecord.ingredients, ['olmesartan medoxomil']);
  assert.deepEqual(r.cartRecord.ingredients, ['olanzapine']);
  assert.ok(r.prescriptionRecord.source_name && r.prescriptionRecord.source_url && r.prescriptionRecord.source_date);
  assert.ok(r.similarityPercent > 0);
  assert.match(r.nameTrapReason, /Name trap/);
  assert.equal(r.formComparison.match, true);
  assert.equal(r.strengthComparison.match, false);
  assert.doesNotMatch(JSON.stringify(r), /Verified Safe|safe to dispense/i);
});

test('Azicip -> Azee is MATCHES (ingredient match only, never safe)', () => {
  const r = checkPair({ name: 'Azicip' }, { name: 'Azee' });
  assert.equal(r.verdict, 'MATCHES');
  assert.deepEqual(r.prescriptionRecord.ingredients, ['azithromycin']);
  assert.deepEqual(r.cartRecord.ingredients, ['azithromycin']);
  assert.equal(r.strengthComparison.match, true);
  assert.match(r.action, /Ingredient match only/);
  assert.match(r.disclaimer, /not a safety guarantee/);
});

test('Linamac without strength/form is AMBIGUOUS', () => {
  const r = checkPair({ name: 'Linamac' }, { name: 'Linamac' });
  assert.equal(r.verdict, 'AMBIGUOUS');
  assert.equal(r.prescriptionRecord, null);
  assert.ok(r.prescription.candidates.length >= 2);
  const sets = new Set(r.prescription.candidates.map((c) => c.ingredients.join('+')));
  assert.ok(sets.has('linagliptin') && sets.has('lenalidomide'));
});

test('Linamac disambiguated by strength/form can STOP', () => {
  const r = checkPair(
    { name: 'Linamac', strength: '5 mg', form: 'tablet' },
    { name: 'Linamac', strength: '10 mg', form: 'capsule' },
  );
  assert.equal(r.verdict, 'STOP');
  assert.deepEqual(r.prescriptionRecord.ingredients, ['linagliptin']);
  assert.deepEqual(r.cartRecord.ingredients, ['lenalidomide']);
});

test('unknown medicine is CANNOT VERIFY; unverified never verdict', () => {
  const r = checkPair({ name: 'NoSuchMedicineXYZ' }, { name: 'Azee' });
  assert.equal(r.verdict, 'CANNOT VERIFY');
  assert.equal(r.prescriptionRecord, null);
  assert.equal(r.database.unverifiedUsedForVerdict, false);
  assert.equal(r.database.teamCheckedRecords, 754);
});

test('same ingredient with different strength still flags strength mismatch', () => {
  const r = checkPair('Dolo 650', 'Febrex 500');
  assert.equal(r.verdict, 'MATCHES');
  assert.equal(r.strengthComparison.match, false);
  assert.match(r.action, /strength\/form differs/);
});

test('database status reports team-checked extract only', () => {
  const s = databaseStatus();
  assert.equal(s.medicineCount, 754);
  assert.equal(s.teamCheckedRoots, 570);
  assert.equal(s.unverifiedUsedForVerdict, false);
});

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    end(chunk) { this.body = chunk || ''; },
  };
}

test('POST /api/check handler + CORS for sample store origin', async () => {
  const req = {
    method: 'POST',
    url: '/api/check',
    headers: { origin: 'https://sample-medicine-store.vercel.app', 'content-type': 'application/json' },
    body: { prescription: { name: 'Olvance' }, cart: { name: 'Oleanz' } },
  };
  const res = mockRes();
  await checkHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.headers['access-control-allow-origin'], 'https://sample-medicine-store.vercel.app');
  assert.equal(JSON.parse(res.body).verdict, 'STOP');
});

test('GET /api/health handler is deterministic, no AI', () => {
  const res = mockRes();
  healthHandler({ method: 'GET', url: '/api/health', headers: {} }, res);
  const body = JSON.parse(res.body);
  assert.equal(body.ok, true);
  assert.equal(body.deterministic, true);
  assert.equal(body.aiUsed, false);
});

import statusHandler from '../api/database/status.js';
import searchHandler from '../api/database/search.js';
import analyzeHandler from '../api/analyze-prescription.js';
import lookupHandler from '../api/lookup-medicine.js';
import detailsHandler from '../api/medicine-details.js';

test('original screen API flows still respond (status/search/analyze/lookup/details)', async () => {
  const run = async (handler, req) => {
    const res = mockRes();
    await handler(req, res);
    assert.equal(res.statusCode, 200);
    return JSON.parse(res.body);
  };
  const status = await run(statusHandler, { method: 'GET', url: '/api/database/status', headers: {} });
  assert.equal(status.loaded, true);
  assert.equal(status.medicineCount, 754);

  const search = await run(searchHandler, { method: 'GET', url: '/api/database/search?q=Olvance&limit=5', headers: {} });
  assert.ok(search.results.some((m) => m.name === 'Olvance' && m.genericSalt.includes('olmesartan')));

  const analysis = await run(analyzeHandler, {
    method: 'POST', url: '/api/analyze-prescription', headers: {},
    body: { medicines: [{ name: 'Olvance' }, { name: 'NoSuchMedicineXYZ' }] },
  });
  assert.equal(analysis.medicines.length, 2);
  assert.equal(analysis.status, 'Review Required');
  assert.ok(analysis.medicines.some((m) => m.statusTag === 'Cannot Verify'));

  const lookup = await run(lookupHandler, {
    method: 'POST', url: '/api/lookup-medicine', headers: {}, body: { query: 'Linamac' },
  });
  assert.equal(lookup.badge, 'AMBIGUOUS');

  const details = await run(detailsHandler, {
    method: 'POST', url: '/api/medicine-details', headers: {}, body: { medicineName: 'Azee' },
  });
  assert.equal(details.name, 'Azee');
  assert.match(details.pregnancyCategory, /Cannot verify/);
});
