![SafeMed banner](docs/screenshots/safemed-banner.png)

# SafeMed — medicine name-trap check API

SafeMed is a medicine name-safety API that checks whether the medicine
in a cart matches the prescribed medicine by ingredient, and returns
STOP / AMBIGUOUS / MATCHES / CANNOT VERIFY with a detailed reason.

- **Live SafeMed:** https://safemed-final-check.vercel.app/
- **MediKart sample store:** https://sample-medicine-store.vercel.app/

## The problem

Some medicine brand names look or sound almost the same, but the
ingredient inside is completely different. Example: **Olvance**
(olmesartan medoxomil) and **Oleanz** (olanzapine). If the wrong strip
is picked at the counter or in an online cart, the patient gets the
wrong medicine. The name alone is not enough — the ingredient must be
checked.

There is also the opposite trap: one name can mean two different
ingredients. Example: **Linamac** is sold as linagliptin tablets and
also as lenalidomide capsules. Without strength, form, or manufacturer,
nobody should guess which one it is.

## What SafeMed does

SafeMed is a small, deterministic check API. A store sends the
prescription medicine and the cart medicine. SafeMed compares them
against team-checked ingredient records and returns one clear verdict:

- **STOP** — different ingredients. Do not dispense, do not order.
- **AMBIGUOUS** — the name maps to more than one ingredient set.
  Strength, form, or manufacturer is needed. Do not guess.
- **MATCHES** — same ingredient set. This is an ingredient match only.
  It is **never** a safety guarantee.
- **CANNOT VERIFY** — the name is not in the team-checked records.
  Ask a pharmacist.

Every response explains itself: `action`, `reason`, the prescription
and cart records (brand, ingredients, strength, form, manufacturer,
source name/url/date), `similarityPercent`, `nameTrapReason`, and a
strength/form comparison.

No AI decides the verdict. No API key or secret is needed.

## Live links

- SafeMed: https://safemed-final-check.vercel.app/
- MediKart sample medicine store: https://sample-medicine-store.vercel.app/

MediKart is a separate sample store. SafeMed and MediKart are kept
separate; the store calls the SafeMed API at checkout. There is no
market/store tab inside SafeMed, and this is **not a partnership claim**
with any real store, pharmacy, or company.

## Demo video

[Watch 36-second SafeMed demo](docs/safemed-demo.mp4)

## Screenshots

### SafeMed

![SafeMed home](docs/screenshots/safemed-home.png)

### MediKart sample partner

![MediKart sample store](docs/screenshots/medikart-home.png)

### SafeMed STOP at MediKart checkout

![MediKart checkout STOP verdict](docs/screenshots/medikart-stop-checkout.png)

## Folder structure

```text
.                   Main SafeMed app + API (repository root)
  api/              Vercel serverless endpoints (check, health, database, ...)
  api/_data/        Compact team-checked records JSON used by the API
  src/              Existing SafeMed screens (React/Vite)
  tests/            Node tests for the verdict logic and screen API flows
  sample-partner/   Testing example only. Shows how a store calls the API.
  shared/           API contract and types only. No shared runtime code.
  docs/screenshots/ SafeMed and MediKart demo screenshots.
  README.md         This file.
```

There are no tangled imports: `sample-partner/` talks to SafeMed over
HTTP only, and `shared/` contains only the contract/types.

## Checkout check flow

1. Customer adds a medicine to the cart in the sample store.
2. At checkout, the store sends the prescription medicine and the cart
   medicine to `POST /api/check`.
3. SafeMed resolves both names in the team-checked records (exact brand
   first, then brand root; strength/form/manufacturer can disambiguate).
4. The store reads the verdict:
   - `MATCHES` — may continue, after pharmacist strength/form confirmation.
   - `STOP`, `AMBIGUOUS`, `CANNOT VERIFY` — block the order and show the reason.

## Demo cases

| Prescription | Cart | Verdict | Why |
|---|---|---|---|
| Olvance | Oleanz | STOP | Similar names, different ingredients (olmesartan medoxomil vs olanzapine) |
| Azicip | Azee | MATCHES | Different brand names, same ingredient (azithromycin) |
| Linamac | Linamac | AMBIGUOUS | Same name, two ingredient sets (linagliptin vs lenalidomide); strength/form needed |
| Unknown name | Azee | CANNOT VERIFY | Not in team-checked records; unverified records never decide a verdict |

## Run steps

SafeMed app + API (run from the repository root):

```bash
npm install
npm test           # verdict + screen-flow tests
npm run typecheck
npm run build
npm run dev        # frontend only; /api needs Vercel or `vercel dev`
```

Sample partner example:

```bash
node sample-partner/check-example.mjs
# or against a local deployment:
SAFEMED_API_BASE=http://localhost:3000 node sample-partner/check-example.mjs
```

## Vercel deployment

- SafeMed Vercel project: **Root Directory = `.`** (repository root).
- MediKart is a **separate Vercel project** and calls the SafeMed API
  over HTTP at checkout.

## API contract

`POST /api/check`:

```json
{
  "prescription": { "name": "Olvance", "strength": "40 mg", "form": "tablet" },
  "cart": { "name": "Oleanz", "strength": "5 mg", "form": "tablet" }
}
```

Response (shortened):

```json
{
  "ok": true,
  "verdict": "STOP",
  "action": "STOP: do not dispense and do not place the order...",
  "reason": "Different ingredients: Olvance is olmesartan medoxomil, but Oleanz is olanzapine...",
  "prescriptionRecord": { "brand": "Olvance", "ingredients": ["olmesartan medoxomil"], "strength": "40 mg", "form": "tablet", "manufacturer": "...", "source_name": "...", "source_url": "...", "source_date": "2026-12-05" },
  "cartRecord": { "brand": "Oleanz", "ingredients": ["olanzapine"], "...": "..." },
  "similarityPercent": 57,
  "nameTrapReason": "Name trap: ...",
  "strengthComparison": { "prescription": "40 mg", "cart": "5 mg", "match": false },
  "formComparison": { "prescription": "tablet", "cart": "tablet", "match": true }
}
```

Other endpoints: `GET /api/health`, `GET /api/database/status`,
`GET /api/database/search`, plus deterministic fallbacks used by the
existing SafeMed screens (`analyze-prescription`, `lookup-medicine`,
`medicine-details`). Full contract: `shared/api-contract.md`.
CORS is enabled for `https://sample-medicine-store.vercel.app`.

## Data and proof (only what the new code verifies)

- The API bundles a compact extract of **754 team-checked records**
  covering **570 brand roots**, with factual fields only (brand, root,
  suffix, manufacturer, form, strength, ingredients, source
  name/url/date).
- The source metadata lists 179,521 unverified discovery records.
  They are **not bundled** and **never** decide a verdict. Unknown
  names return `CANNOT VERIFY`.
- Raw SQL, OCR vocabulary, environment files, and secrets are excluded.
- Local verification of this code: `npm test` 10/10 passed (including
  Olvance→Oleanz STOP, Azicip→Azee MATCHES, Linamac AMBIGUOUS, unknown
  CANNOT VERIFY), `npm run typecheck` passed, `npm run build` passed.

## Safety limits

- SafeMed checks brand name → ingredient records only. It does not
  check dose, pregnancy, interactions, allergies, or whether a medicine
  is right for a patient. Those fields return "cannot verify".
- `MATCHES` means the ingredient set matches. It never means "safe".
- Image OCR and translation are not run in this deterministic build;
  medicine names must be entered or confirmed as text, and the API
  says so plainly instead of faking a result.
- Always confirm the strip against the prescription with a pharmacist.

## Why are there two folders / websites? Simple words

**One project only: SafeMed.** MediKart / `sample-partner/` is not a
second project, product, or partnership. It is only a testing demo,
like a future pharmacy app, made to prove SafeMed can connect inside
an existing medicine-buying app.

How it works:

1. Store sends prescription medicine name + cart medicine name.
2. SafeMed API checks both names in its own team-checked records.
3. SafeMed returns verdict + detailed reason.
4. Store blocks the order on STOP, or allows pharmacist-confirmed
   checkout on ingredient match.

Benefit: SafeMed does not need people to open a separate website.
It becomes an API inside medicine apps people already use. That is
the scalability path.

Original uploaded SafeMed backup is kept untouched separately outside
this package (secrets excluded), so the original work remains safe
and this remains one SafeMed project with a sample testing store.

## Team XSpark

- Sagar Naik (Team Leader) — https://github.com/sagarnaik220108-beep
- Karan Raj — https://github.com/karanraj-ux
- Sindhu Paradimath — https://github.com/paradimathsindhu-ship-it
- Subhashini — https://github.com/subhaashinimahesh-star
