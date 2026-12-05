# SafeMed (deploy root)

React/Vite frontend + Vercel serverless API. Deterministic only: no AI,
no API key, no secret, no environment variable needed.

The existing SafeMed screens and behaviour are preserved. The only
in-app adaptations are the ones needed so the deployed UI works without a
secret: API calls go to the deterministic serverless endpoints below,
image upload is preview-only (names are entered/confirmed as text), the
database screen is a read-only view of the bundled team-checked extract
(raw SQL import is not available in this deployment), and
"Verified Safe" / "safe to dispense" wording is replaced with
ingredient-match / cannot-verify wording. `MATCHES` is an ingredient
match only, never a safety guarantee.

## Data

`api/_data/team-checked.json` is a compact extract of factual fields
(brand, root, suffix, manufacturer, form, strength, ingredients,
source name/url/date) from the team-checked records only:
**754 records, 570 brand roots**. Unverified discovery records
(179,521 in the source metadata) are not bundled and never decide a
verdict. Raw SQL and OCR vocabulary files are excluded.

## API

- `GET /api/health`
- `POST /api/check` (also `GET`) — prescription vs cart verdict:
  `STOP` / `AMBIGUOUS` / `MATCHES` / `CANNOT VERIFY`, with `action`,
  `reason`, prescription/cart records, `similarityPercent`,
  `nameTrapReason`, and strength/form comparison. CORS enabled for
  `https://sample-medicine-store.vercel.app`.
- `GET /api/database/status`, `GET /api/database/search?q=&limit=`,
  `GET /api/database/table/team_checked_records`
- `POST /api/analyze-prescription`, `POST /api/lookup-medicine`,
  `POST /api/medicine-details`, `POST /api/translate-summary`,
  `GET /api/ocr/health`, `POST /api/ocr/extract` — deterministic
  fallbacks so the existing screens keep working. Clinical fields that
  are not in the team-checked records return "cannot verify" instead of
  invented details. Translation and image OCR are not run; the endpoints
  say so plainly.

## Run

```bash
npm install
npm run dev        # frontend only; /api needs a Vercel deployment or `vercel dev`
npm test
npm run typecheck
npm run build
```

Deploy this folder (`safemed/`) as the Vercel project root.
