import { applyCors, readBody, queryParams, sendJson } from './_lib/http.js';
import { checkPair, normalizeInput } from './_lib/safemed.js';

function pickSide(body, keys) {
  for (const k of keys) if (body?.[k] !== undefined) return body[k];
  return undefined;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) { res.statusCode = 204; res.end(); return; }
  let prescription; let cart;
  if (req.method === 'GET') {
    const q = queryParams(req);
    prescription = q.prescription ?? q.prescribed ?? q.expected;
    cart = q.cart ?? q.dispensed ?? q.actual ?? q.product;
    // Optional detail params, e.g. prescriptionStrength / cartForm
    const withDetails = (side, prefix) => {
      if (!side) return side;
      const obj = { name: side };
      if (q[`${prefix}Strength`]) obj.strength = q[`${prefix}Strength`];
      if (q[`${prefix}Form`]) obj.form = q[`${prefix}Form`];
      if (q[`${prefix}Manufacturer`]) obj.manufacturer = q[`${prefix}Manufacturer`];
      return obj;
    };
    prescription = withDetails(prescription, 'prescription');
    cart = withDetails(cart, 'cart');
  } else if (req.method === 'POST') {
    const body = await readBody(req);
    if (body === null) {
      sendJson(res, 400, { ok: false, verdict: 'CANNOT VERIFY', error: 'Request body must be valid JSON.' });
      return;
    }
    prescription = pickSide(body, ['prescription', 'prescribed', 'prescriptionMedicine', 'expected', 'rx']);
    cart = pickSide(body, ['cart', 'dispensed', 'cartMedicine', 'actual', 'product', 'strip']);
    // Array form: check pairwise and return the worst verdict + all results.
    if (Array.isArray(prescription) || Array.isArray(cart)) {
      const rxList = Array.isArray(prescription) ? prescription : [prescription];
      const cartList = Array.isArray(cart) ? cart : [cart];
      if (rxList.length !== cartList.length) {
        sendJson(res, 400, { ok: false, verdict: 'CANNOT VERIFY', error: 'Prescription and cart lists must have the same length for pairwise checking.' });
        return;
      }
      const results = rxList.map((rx, i) => checkPair(rx, cartList[i]));
      const rank = { STOP: 3, AMBIGUOUS: 2, 'CANNOT VERIFY': 1, MATCHES: 0 };
      const worst = [...results].sort((a, b) => rank[b.verdict] - rank[a.verdict])[0];
      sendJson(res, 200, { ...worst, results, checkedPairs: results.length });
      return;
    }
  } else {
    sendJson(res, 405, { ok: false, verdict: 'CANNOT VERIFY', error: 'Method not allowed. Use GET or POST.' });
    return;
  }
  if (!normalizeInput(prescription) || !normalizeInput(cart)) {
    sendJson(res, 400, {
      ok: false,
      verdict: 'CANNOT VERIFY',
      error: 'Provide both prescription and cart medicine names, e.g. {"prescription":{"name":"Olvance"},"cart":{"name":"Oleanz"}}.',
      action: 'Cannot verify without both medicine names. Ask a pharmacist.',
    });
    return;
  }
  sendJson(res, 200, checkPair(prescription, cart));
}
