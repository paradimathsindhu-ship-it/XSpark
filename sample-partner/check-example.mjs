#!/usr/bin/env node
/**
 * Sample partner testing example ONLY.
 *
 * This is not a real partner integration and makes no partnership claim.
 * It shows how any medicine store could call SafeMed's POST /api/check at
 * checkout over HTTP. It imports nothing from ../safemed — HTTP only.
 * The live MediKart sample store stays separate; this folder is not merged
 * into SafeMed and SafeMed has no market/store tab.
 *
 * Run:
 *   node sample-partner/check-example.mjs
 *   SAFEMED_API_BASE=http://localhost:3000 node sample-partner/check-example.mjs
 */
const API_BASE = (process.env.SAFEMED_API_BASE || 'https://safemed-final-check.vercel.app').replace(/\/+$/, '');

async function checkAtCheckout(prescription, cart) {
  const res = await fetch(`${API_BASE}/api/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prescription, cart }),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(`SafeMed check failed (${res.status}): ${JSON.stringify(data)}`);
  return data;
}

function show(label, r) {
  console.log(`\n${label}`);
  console.log(`  verdict:            ${r.verdict}`);
  console.log(`  action:             ${r.action}`);
  console.log(`  reason:             ${r.reason}`);
  console.log(`  nameTrapReason:     ${r.nameTrapReason} (similarity ${r.similarityPercent}%)`);
  console.log(`  prescriptionRecord: ${r.prescriptionRecord ? `${r.prescriptionRecord.brand} = ${r.prescriptionRecord.ingredients.join(' + ')} · ${r.prescriptionRecord.strength} · ${r.prescriptionRecord.form} · ${r.prescriptionRecord.manufacturer} · source: ${r.prescriptionRecord.source_name} (${r.prescriptionRecord.source_date})` : 'none (ambiguous/unknown)'}`);
  console.log(`  cartRecord:         ${r.cartRecord ? `${r.cartRecord.brand} = ${r.cartRecord.ingredients.join(' + ')} · ${r.cartRecord.strength} · ${r.cartRecord.form} · ${r.cartRecord.manufacturer} · source: ${r.cartRecord.source_name} (${r.cartRecord.source_date})` : 'none (ambiguous/unknown)'}`);
  console.log(`  strengthComparison: ${JSON.stringify(r.strengthComparison)}`);
  console.log(`  formComparison:     ${JSON.stringify(r.formComparison)}`);
  // Checkout rule for a sample store: only MATCHES may continue, and even
  // then it is an ingredient match only — never a safety guarantee.
  console.log(`  checkout:           ${r.verdict === 'MATCHES' ? 'may continue after pharmacist strength/form confirmation' : 'BLOCKED — do not place order'}`);
}

const stop = await checkAtCheckout({ name: 'Olvance' }, { name: 'Oleanz' });
show('Demo 1 — prescription Olvance, cart Oleanz (expect STOP)', stop);
if (stop.verdict !== 'STOP') throw new Error(`Expected STOP, got ${stop.verdict}`);

const matches = await checkAtCheckout({ name: 'Azicip' }, { name: 'Azee' });
show('Demo 2 — prescription Azicip, cart Azee (expect MATCHES)', matches);
if (matches.verdict !== 'MATCHES') throw new Error(`Expected MATCHES, got ${matches.verdict}`);

console.log('\nSample partner example passed: STOP and MATCHES verdicts received with detailed reason fields.');
