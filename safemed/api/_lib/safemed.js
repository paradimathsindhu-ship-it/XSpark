// Deterministic SafeMed core. No AI, no secrets, no network.
// Only team-checked records (api/_data/team-checked.json, extracted factual
// fields) may decide a verdict. Unverified discovery records are not bundled
// and are never used. Never outputs a safety guarantee.
import records0 from '../_data/team-checked-0.json' with { type: 'json' };
import records1 from '../_data/team-checked-1.json' with { type: 'json' };
import records2 from '../_data/team-checked-2.json' with { type: 'json' };
import records3 from '../_data/team-checked-3.json' with { type: 'json' };
import records4 from '../_data/team-checked-4.json' with { type: 'json' };
const records = [...records0, ...records1, ...records2, ...records3, ...records4];

export const TEAM_CHECKED_COUNT = records.length;
export const TEAM_CHECKED_ROOTS = new Set(records.map((r) => norm(r.root))).size;
export const UNVERIFIED_DISCOVERY_COUNT = 179521; // metadata only; never a verdict

const FORM_WORDS = {
  tab: 'tablet', tabs: 'tablet', tablet: 'tablet', tablets: 'tablet',
  cap: 'capsule', caps: 'capsule', capsule: 'capsule', capsules: 'capsule',
  syp: 'syrup', syrup: 'syrup', susp: 'suspension', suspension: 'suspension',
  inj: 'injection', injection: 'injection', drops: 'drops', drop: 'drops',
  cream: 'cream', ointment: 'ointment', gel: 'gel', lotion: 'lotion',
  inhaler: 'inhaler', spray: 'spray', powder: 'powder', sachet: 'sachet',
  solution: 'solution', liquid: 'liquid', expectorant: 'expectorant',
  suppository: 'suppository', patch: 'patch', granules: 'granules',
};
const SALT_WORDS = new Set([
  'hydrochloride', 'hydrobromide', 'maleate', 'mesylate', 'besylate',
  'sulfate', 'sulphate', 'phosphate', 'sodium', 'potassium', 'calcium',
  'medoxomil', 'fumarate', 'tartrate', 'succinate', 'dihydrate',
  'monohydrate', 'trihydrate', 'hemihydrate',
]);

export function norm(value) {
  return String(value ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}
const compact = (v) => norm(v).replace(/ /g, '');

export function parseStrength(value) {
  if (value === null || value === undefined || value === '') return null;
  const text = String(value).toLowerCase().replace(/,/g, '');
  const parts = [];
  const re = /(\d+(?:\.\d+)?)\s*(mcg|µg|ug|mg|g|ml|l|iu|%|units?)?/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (!m[1]) continue;
    // Skip bare denominators like the "5" in "100 mg/5 ml" second part is kept
    // as its own part; comparisons use full part sets, so this stays honest.
    parts.push({ value: Number(m[1]), unit: (m[2] || '').replace('µg', 'mcg').replace('ug', 'mcg').replace('units', 'unit') });
  }
  return parts.length ? parts : null;
}

function strengthMatches(inputStrength, recordStrength) {
  const a = parseStrength(inputStrength);
  const b = parseStrength(recordStrength);
  if (!a || !b) return null;
  // Every input part must be present in the record (unit must match if given).
  return a.every((p) =>
    b.some((q) => q.value === p.value && (!p.unit || !q.unit || p.unit === q.unit)),
  );
}

export function normalizeForm(value) {
  if (!value) return null;
  const tokens = norm(value).split(' ').filter(Boolean);
  for (const t of tokens) if (FORM_WORDS[t]) return FORM_WORDS[t];
  return tokens.length ? tokens.join(' ') : null;
}
function formMatches(inputForm, recordForm) {
  const a = normalizeForm(inputForm);
  const b = normalizeForm(recordForm);
  if (!a || !b) return null;
  return a === b;
}

function manufacturerMatches(inputMfr, recordMfr) {
  if (!inputMfr || !recordMfr) return null;
  const stop = new Set(['ltd', 'limited', 'pvt', 'private', 'pharma', 'pharmaceuticals', 'pharmaceutical', 'laboratories', 'labs', 'india', 'healthcare', 'company', 'co', 'inc']);
  const toks = (v) => norm(v).split(' ').filter((t) => t && !stop.has(t));
  const a = toks(inputMfr);
  const b = new Set(toks(recordMfr));
  if (!a.length || !b.size) return null;
  return a.some((t) => b.has(t));
}

/** Split a free-text medicine string into name + extracted strength/form. */
export function parseMedicineText(text) {
  let raw = String(text ?? '').trim();
  raw = raw.replace(/^(tab|cap|inj|syp|susp|drp)\.?\s+/i, '');
  const strengthMatch = raw.match(/(\d+(?:\.\d+)?\s*(?:mcg|mg|g|ml|iu|%)(?:\s*\+\s*\d+(?:\.\d+)?\s*(?:mcg|mg|g|ml|iu|%))*)/i);
  let strength = strengthMatch ? strengthMatch[1].replace(/\s+/g, ' ') : undefined;
  let namePart = strengthMatch ? raw.replace(strengthMatch[0], ' ') : raw;
  // Trailing bare number, e.g. "Dolo 650"
  if (!strength) {
    const bare = namePart.match(/\s(\d+(?:\.\d+)?)\s*$/);
    if (bare) { strength = bare[1]; namePart = namePart.slice(0, bare.index); }
  }
  let form;
  const tokens = namePart.split(/\s+/).filter(Boolean);
  const kept = [];
  for (const t of tokens) {
    const f = FORM_WORDS[norm(t)];
    if (f && !form) form = f;
    else kept.push(t);
  }
  return { name: kept.join(' ').replace(/[-–—]+$/, '').trim(), strength, form };
}

export function normalizeInput(input) {
  if (input === null || input === undefined) return null;
  if (typeof input === 'string' || typeof input === 'number') {
    const parsed = parseMedicineText(String(input));
    return parsed.name ? { ...parsed, raw: String(input) } : null;
  }
  if (typeof input === 'object') {
    const rawName = input.name ?? input.brand ?? input.medicine ?? input.productName ?? input.product_name ?? input.title ?? '';
    const parsed = parseMedicineText(String(rawName));
    if (!parsed.name) return null;
    return {
      name: parsed.name,
      strength: input.strength ?? input.dose ?? input.dosage ?? parsed.strength,
      form: input.form ?? input.dosageForm ?? input.dosage_form ?? parsed.form,
      manufacturer: input.manufacturer ?? input.company ?? input.brandManufacturer,
      raw: String(rawName),
    };
  }
  return null;
}

const ingredientKey = (r) => r.ingredients.map((i) => norm(i)).sort().join('|');
const baseIngredientKey = (r) =>
  r.ingredients
    .map((i) => norm(i).split(' ').filter((t) => !SALT_WORDS.has(t)).join(' '))
    .sort()
    .join('|');

export function publicRecord(r) {
  if (!r) return null;
  return {
    id: r.id,
    brand: r.brand,
    brandName: r.brand,
    root: r.root,
    suffix: r.suffix || '',
    manufacturer: r.manufacturer,
    ingredients: [...r.ingredients],
    strength: r.strength,
    form: r.form,
    source_name: r.source_name,
    source_url: r.source_url,
    source_date: r.source_date,
    sourceName: r.source_name,
    sourceUrl: r.source_url,
    sourceDate: r.source_date,
  };
}

/**
 * Resolve one side to team-checked record(s).
 * Exact brand first, then brand root. Multiple ingredient sets stay
 * ambiguous unless provided strength/form/manufacturer disambiguates.
 */
export function resolveMedicine(input) {
  const parsed = normalizeInput(input);
  if (!parsed) return { input: null, status: 'unknown', record: null, candidates: [], reason: 'No medicine name provided.' };
  const nameNorm = norm(parsed.name);
  const nameCompact = compact(parsed.name);
  let candidates = records.filter((r) => norm(r.brand) === nameNorm || compact(r.brand) === nameCompact);
  let matchedBy = candidates.length ? 'exact brand' : null;
  if (!candidates.length) {
    candidates = records.filter((r) => norm(r.root) === nameNorm || compact(r.root) === nameCompact);
    if (candidates.length) matchedBy = 'brand root';
  }
  if (!candidates.length) {
    return {
      input: parsed, status: 'unknown', record: null, candidates: [], matchedBy: null,
      reason: `"${parsed.name}" is not in the team-checked records, so it cannot be verified. Unverified discovery records never decide a verdict.`,
    };
  }
  const groups = new Map();
  for (const r of candidates) {
    const k = ingredientKey(r);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  if (groups.size === 1) {
    const record = pickBest(candidates, parsed);
    return { input: parsed, status: 'resolved', record, candidates, matchedBy, disambiguatedBy: [] };
  }
  // Multiple ingredient sets: try disambiguation with provided details.
  const filters = [
    ['strength', parsed.strength, (r) => strengthMatches(parsed.strength, r.strength)],
    ['form', parsed.form, (r) => formMatches(parsed.form, r.form)],
    ['manufacturer', parsed.manufacturer, (r) => manufacturerMatches(parsed.manufacturer, r.manufacturer)],
  ].filter(([, v]) => v !== undefined && v !== null && v !== '');
  let pool = candidates;
  const used = [];
  for (const [label, , fn] of filters) {
    const narrowed = pool.filter((r) => fn(r) === true);
    if (narrowed.length && narrowed.length < pool.length) { pool = narrowed; used.push(label); }
    else if (!narrowed.length) {
      return {
        input: parsed, status: 'unknown', record: null, candidates, matchedBy, disambiguatedBy: used,
        reason: `"${parsed.name}" is a name with multiple ingredient sets, and the provided ${label} does not match any team-checked record for it, so it cannot be verified.`,
      };
    }
    if (new Set(pool.map(ingredientKey)).size === 1) break;
  }
  if (new Set(pool.map(ingredientKey)).size === 1) {
    return { input: parsed, status: 'resolved', record: pickBest(pool, parsed), candidates, matchedBy, disambiguatedBy: used };
  }
  return {
    input: parsed, status: 'ambiguous', record: null, candidates: pool, matchedBy, disambiguatedBy: used,
    reason: `"${parsed.name}" maps to ${new Set(pool.map(ingredientKey)).size} different ingredient sets in team-checked records (${[...new Set(pool.map((r) => r.ingredients.join(' + ')))].join(' vs ')}). Strength, form, or manufacturer from the strip/prescription is needed to tell which one it is.`,
  };
}

function pickBest(candidates, parsed) {
  const score = (r) =>
    (strengthMatches(parsed.strength, r.strength) === true ? 4 : 0) +
    (formMatches(parsed.form, r.form) === true ? 2 : 0) +
    (manufacturerMatches(parsed.manufacturer, r.manufacturer) === true ? 1 : 0);
  return [...candidates].sort((a, b) => score(b) - score(a) || a.brand.localeCompare(b.brand) || a.id.localeCompare(b.id))[0];
}

export function similarityPercent(a, b) {
  const x = compact(a); const y = compact(b);
  if (!x || !y) return 0;
  if (x === y) return 100;
  const dp = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array(y.length).fill(0)]);
  for (let j = 0; j <= y.length; j++) dp[0][j] = j;
  for (let i = 1; i <= x.length; i++) {
    for (let j = 1; j <= y.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
  }
  return Math.round(100 * (1 - dp[x.length][y.length] / Math.max(x.length, y.length)));
}

function compareField(label, aVal, bVal, matchFn) {
  const match = aVal && bVal ? matchFn(aVal, bVal) : null;
  return {
    prescription: aVal ?? null,
    cart: bVal ?? null,
    match,
    note: match === true
      ? `${label} matches (${aVal}).`
      : match === false
        ? `${label} differs: prescription ${aVal} vs cart ${bVal}. Ask a pharmacist before substituting.`
        : `${label} cannot be compared from the records provided.`,
  };
}

export function checkPair(prescriptionInput, cartInput) {
  const rx = resolveMedicine(prescriptionInput);
  const cart = resolveMedicine(cartInput);
  const rxName = rx.input?.name ?? '';
  const cartName = cart.input?.name ?? '';
  const sim = similarityPercent(rxName, cartName);

  let verdict; let reason; let action;
  if (rx.status === 'unknown' || cart.status === 'unknown') {
    verdict = 'CANNOT VERIFY';
    reason = [rx.status === 'unknown' ? rx.reason : null, cart.status === 'unknown' ? cart.reason : null].filter(Boolean).join(' ');
    action = 'Cannot verify from team-checked records. Ask a pharmacist to check the strip against the prescription before dispensing or ordering.';
  } else if (rx.status === 'ambiguous' || cart.status === 'ambiguous') {
    verdict = 'AMBIGUOUS';
    reason = [rx.status === 'ambiguous' ? rx.reason : null, cart.status === 'ambiguous' ? cart.reason : null].filter(Boolean).join(' ');
    action = 'Do not guess. Get the strength, form, and manufacturer from the prescription/strip and check again, or ask a pharmacist.';
  } else if (ingredientKey(rx.record) !== ingredientKey(cart.record) && baseIngredientKey(rx.record) !== baseIngredientKey(cart.record)) {
    verdict = 'STOP';
    reason = `Different ingredients: ${rx.record.brand} is ${rx.record.ingredients.join(' + ')}, but ${cart.record.brand} is ${cart.record.ingredients.join(' + ')}. This is not the prescribed medicine.`;
    action = 'STOP: do not dispense and do not place the order. Ask a pharmacist for the prescribed medicine.';
  } else {
    verdict = 'MATCHES';
    const saltNote = ingredientKey(rx.record) !== ingredientKey(cart.record)
      ? ' Ingredient salt forms differ in the records, so confirm with a pharmacist.'
      : '';
    reason = `Same ingredient set: both ${rx.record.brand} and ${cart.record.brand} are ${rx.record.ingredients.join(' + ')} in team-checked records.${saltNote} Ingredient match only — this does not prove the medicine is right for the patient.`;
    action = 'Ingredient match only. Confirm strength and form with a pharmacist before dispensing or ordering.';
  }

  const strengthComparison = compareField(
    'Strength',
    rx.record?.strength ?? rx.input?.strength ?? null,
    cart.record?.strength ?? cart.input?.strength ?? null,
    (a, b) => strengthMatches(a, b) === true && strengthMatches(b, a) === true,
  );
  const formComparison = compareField(
    'Form',
    rx.record?.form ?? rx.input?.form ?? null,
    cart.record?.form ?? cart.input?.form ?? null,
    (a, b) => formMatches(a, b),
  );
  if (verdict === 'MATCHES' && (strengthComparison.match === false || formComparison.match === false)) {
    action = 'Same ingredient, but strength/form differs. Do not substitute without pharmacist confirmation.';
  }

  const nameTrapReason =
    verdict === 'STOP'
      ? sim >= 50
        ? `Name trap: "${rxName}" and "${cartName}" are ${sim}% similar in spelling but contain different ingredients.`
        : `Different names and different ingredients ("${rxName}" vs "${cartName}", ${sim}% spelling similarity).`
      : verdict === 'AMBIGUOUS'
        ? `Same/near name maps to multiple ingredient sets, so the name alone cannot decide (${sim}% spelling similarity).`
        : verdict === 'MATCHES'
          ? rxName.toLowerCase() === cartName.toLowerCase()
            ? 'Same brand name and same ingredient set in team-checked records.'
            : `Different brand names (${sim}% spelling similarity) with the same ingredient set.`
          : `Cannot verify the name pair ("${rxName}" vs "${cartName}", ${sim}% spelling similarity) from team-checked records.`;

  const side = (s) => ({
    input: s.input,
    status: s.status,
    matchedBy: s.matchedBy ?? null,
    disambiguatedBy: s.disambiguatedBy ?? [],
    record: publicRecord(s.record),
    candidates: (s.candidates || []).map(publicRecord),
  });

  return {
    ok: true,
    verdict,
    action,
    reason,
    prescription: side(rx),
    cart: side(cart),
    prescriptionRecord: publicRecord(rx.record),
    cartRecord: publicRecord(cart.record),
    similarityPercent: sim,
    nameTrapReason,
    comparison: {
      ingredients: {
        prescription: rx.record?.ingredients ?? null,
        cart: cart.record?.ingredients ?? null,
        match: rx.record && cart.record ? baseIngredientKey(rx.record) === baseIngredientKey(cart.record) : null,
      },
      strength: strengthComparison,
      form: formComparison,
      manufacturer: {
        prescription: rx.record?.manufacturer ?? null,
        cart: cart.record?.manufacturer ?? null,
        match: rx.record && cart.record ? manufacturerMatches(rx.record.manufacturer, cart.record.manufacturer) : null,
      },
    },
    strengthComparison,
    formComparison,
    database: {
      teamCheckedRecords: TEAM_CHECKED_COUNT,
      teamCheckedRoots: TEAM_CHECKED_ROOTS,
      unverifiedDiscoveryRecords: UNVERIFIED_DISCOVERY_COUNT,
      unverifiedUsedForVerdict: false,
      note: 'Only team-checked records decide verdicts. Unverified records never produce a verdict.',
    },
    disclaimer: 'Ingredient-name check only. MATCHES is not a safety guarantee; confirm strength, form, dose, and patient suitability with a pharmacist or doctor.',
  };
}

/** Near-name candidates with different ingredient sets (deterministic). */
export function nearNameTraps(record, limit = 3) {
  if (!record) return [];
  const seen = new Set();
  return records
    .filter((r) => norm(r.root) !== norm(record.root) && ingredientKey(r) !== ingredientKey(record))
    .map((r) => ({ record: r, percent: similarityPercent(record.root, r.root) }))
    .filter((x) => x.percent >= 55)
    .sort((a, b) => b.percent - a.percent || a.record.brand.localeCompare(b.record.brand))
    .filter((x) => {
      const k = norm(x.record.root);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, limit);
}

export function searchRecords(query, limit = 20) {
  const q = norm(query);
  const cap = Math.min(Math.max(Number(limit) || 20, 1), 100);
  if (!q) return [...records].sort((a, b) => a.brand.localeCompare(b.brand)).slice(0, cap);
  const scored = [];
  for (const r of records) {
    const brand = norm(r.brand); const root = norm(r.root);
    const ing = r.ingredients.map(norm).join(' ');
    let score = -1;
    if (brand === q || root === q) score = 100;
    else if (brand.startsWith(q) || root.startsWith(q)) score = 80;
    else if (brand.includes(q) || root.includes(q)) score = 60;
    else if (ing.includes(q)) score = 40;
    else if (norm(r.manufacturer).includes(q)) score = 20;
    if (score >= 0) scored.push({ r, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.r.brand.localeCompare(b.r.brand) || a.r.id.localeCompare(b.r.id))
    .slice(0, cap)
    .map((x) => x.r);
}

export function ambiguousBrandKeys() {
  const byBrand = new Map();
  for (const r of records) {
    const k = norm(r.brand);
    if (!byBrand.has(k)) byBrand.set(k, new Set());
    byBrand.get(k).add(ingredientKey(r));
  }
  return new Set([...byBrand.entries()].filter(([, v]) => v.size > 1).map(([k]) => k));
}

const CANNOT = 'Cannot verify from team-checked records';

/** Frontend MedicineRecord shape, filled only with factual/cannot-verify text. */
export function toMedicineRecord(record, queryName) {
  if (!record) {
    const name = queryName || 'Unknown medicine';
    return {
      id: `cannot-verify-${compact(name) || 'unknown'}`,
      name, strength: CANNOT, tallManName: name, genericSalt: CANNOT,
      therapeuticClass: CANNOT, dosageSchedule: 'Follow the prescription label; cannot verify here',
      routeForm: CANNOT, maxDailyLimit: CANNOT, administration: CANNOT,
      statusTag: 'Cannot Verify', riskScore: 70, riskLevel: 'Moderate',
      riskReason: 'Not in team-checked records; unverified records never decide a verdict.',
      lasaSimilarityScore: 0,
      lasaSummary: 'Cannot verify look-alike/sound-alike risk for an unknown name.',
      lasaPairs: [], pregnancyCategory: CANNOT, pregnancySummary: `${CANNOT}. Ask a pharmacist or doctor.`,
      pregnancyT12: CANNOT, pregnancyT3: CANNOT, lactation: CANNOT, renalHepatic: CANNOT,
      recommendedAction: 'Ask a pharmacist to check the strip against the prescription.',
      interactions: [], counseling: ['Confirm brand, ingredient, strength, form, and manufacturer on the strip.'],
      aiSummary: `${name}: cannot verify. It is not in the ${TEAM_CHECKED_COUNT} team-checked records.`,
      halfLife: CANNOT, onset: CANNOT, isFallbackAiSummary: true,
      databaseSource: 'Team-checked records (no match)',
    };
  }
  const traps = nearNameTraps(record);
  const ambiguous = ambiguousBrandKeys().has(norm(record.brand));
  const topSim = traps[0]?.percent ?? 0;
  const statusTag = ambiguous ? 'Cannot Verify' : traps.length ? 'LASA Alert' : 'Ingredient Match';
  return {
    id: record.id,
    name: record.brand,
    strength: record.strength,
    tallManName: record.brand,
    genericSalt: record.ingredients.join(' + '),
    therapeuticClass: CANNOT,
    dosageSchedule: 'Follow the prescription label; cannot verify here',
    routeForm: record.form,
    maxDailyLimit: CANNOT,
    administration: CANNOT,
    statusTag,
    riskScore: ambiguous ? 85 : Math.max(20, topSim),
    riskLevel: ambiguous || topSim >= 70 ? 'Elevated' : topSim >= 45 ? 'Moderate' : 'Low',
    riskReason: ambiguous
      ? 'This exact brand name maps to multiple ingredient sets; strength/form/manufacturer is needed.'
      : traps.length
        ? `Near-name trap: ${traps[0].record.brand} (${topSim}% spelling similarity, different ingredients).`
        : 'Ingredient record found in team-checked records. This is not a safety guarantee.',
    lasaSimilarityScore: topSim,
    lasaSummary: traps.length
      ? `Similar names with different ingredients: ${traps.map((t) => `${t.record.brand} (${t.record.ingredients.join(' + ')}, ${t.percent}%)`).join('; ')}.`
      : 'No near-name different-ingredient candidate found in team-checked records. Cannot verify beyond this dataset.',
    lasaPairs: traps.map((t) => ({
      name: t.record.brand,
      genericName: t.record.ingredients.join(' + '),
      tallMan: t.record.brand,
      description: `${t.percent}% spelling similarity, different ingredients. Check the ingredient on the strip.`,
      matchPercent: t.percent,
    })),
    pregnancyCategory: CANNOT,
    pregnancySummary: `${CANNOT}. Ask a pharmacist or doctor.`,
    pregnancyT12: CANNOT, pregnancyT3: CANNOT, lactation: CANNOT, renalHepatic: CANNOT,
    recommendedAction: 'Confirm ingredient, strength, form, and manufacturer on the strip against the prescription.',
    interactions: [],
    counseling: [
      `Ingredient in team-checked record: ${record.ingredients.join(' + ')} (${record.strength}, ${record.form}, ${record.manufacturer}).`,
      `Source: ${record.source_name}, accessed ${record.source_date}.`,
      'Ingredient match is not a safety guarantee.',
    ],
    aiSummary: `${record.brand} (${record.manufacturer}) — ${record.ingredients.join(' + ')}, ${record.strength}, ${record.form}. Source: ${record.source_name} (${record.source_date}). Clinical details beyond brand/ingredient/strength/form/manufacturer cannot be verified here.`,
    halfLife: CANNOT, onset: CANNOT, isFallbackAiSummary: false,
    databaseSource: `${record.source_name} · ${record.source_date}`,
  };
}

export function databaseStatus() {
  const ambiguous = ambiguousBrandKeys().size;
  return {
    ok: true,
    loaded: true,
    sourceFileName: 'team-checked-records.json (compact factual extract)',
    importedAt: '2026-12-05',
    totalTables: 1,
    totalRows: TEAM_CHECKED_COUNT,
    medicineCount: TEAM_CHECKED_COUNT,
    lasaPairCount: ambiguous,
    interactionCount: 0,
    tables: [{
      name: 'team_checked_records',
      columns: ['id', 'brand', 'root', 'suffix', 'manufacturer', 'form', 'strength', 'ingredients', 'source_name', 'source_url', 'source_date'],
      rowCount: TEAM_CHECKED_COUNT,
      role: 'medicines',
    }],
    teamCheckedRecords: TEAM_CHECKED_COUNT,
    teamCheckedRoots: TEAM_CHECKED_ROOTS,
    ambiguousBrandNames: ambiguous,
    unverifiedDiscoveryRecords: UNVERIFIED_DISCOVERY_COUNT,
    unverifiedUsedForVerdict: false,
    note: 'Read-only deterministic dataset. Unverified discovery records are not bundled and never decide a verdict.',
  };
}

export { records as teamCheckedRecords };
