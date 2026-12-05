# SafeMed check API contract

This is the only shared contract between SafeMed at the repository root
(the deployable app/API) and `sample-partner/` (a testing example only).
There are no code imports
between them; a partner integrates over HTTP only.

## POST /api/check

Request (each side may be a string, or an object):

```json
{
  "prescription": { "name": "Olvance", "strength": "40 mg", "form": "tablet", "manufacturer": "Sun Pharma" },
  "cart": { "name": "Oleanz", "strength": "5 mg", "form": "tablet" }
}
```

Accepted aliases: `prescribed` / `prescriptionMedicine` / `expected` for the
prescription side; `dispensed` / `cartMedicine` / `actual` / `product` for
the cart side. Inside an object: `name` | `brand` | `medicine` |
`productName`, `strength` | `dose`, `form` | `dosageForm`,
`manufacturer` | `company`. `GET /api/check?prescription=Olvance&cart=Oleanz`
also works.

Response fields: `ok`, `verdict` (`STOP` | `AMBIGUOUS` | `MATCHES` |
`CANNOT VERIFY`), `action`, `reason`, `prescription` / `cart` (input,
resolved record or candidates), `prescriptionRecord` / `cartRecord`,
`similarityPercent`, `nameTrapReason`, `comparison` (ingredients, strength,
form, manufacturer), `strengthComparison`, `formComparison`, `database`,
`disclaimer`.

Rules: only team-checked records decide a verdict. Unverified discovery
records are never used. Same name mapping to multiple ingredient sets is
`AMBIGUOUS` unless provided strength/form/manufacturer disambiguates.
Different ingredient sets are `STOP`. Same ingredient set is `MATCHES`
(ingredient match only — never a safety guarantee). Unknown names are
`CANNOT VERIFY`.

CORS is enabled for `https://sample-medicine-store.vercel.app` (and
localhost for development).
