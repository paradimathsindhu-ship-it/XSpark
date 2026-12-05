# Sample partner (testing example only)

This folder is a **sample partner testing example only**. It is not a real
partner, it makes **no partnership claim**, and it is not merged into
SafeMed. SafeMed has no market/store tab. The live MediKart sample store
stays separate; this example only shows the HTTP call a store could make
at checkout.

## Run

```bash
node sample-partner/check-example.mjs
# or against a local SafeMed dev/deployment:
SAFEMED_API_BASE=http://localhost:3000 node sample-partner/check-example.mjs
```

It calls `POST /api/check` twice and prints the detailed reason fields
(`verdict`, `action`, `reason`, `nameTrapReason`, `similarityPercent`,
`prescriptionRecord`, `cartRecord`, `strengthComparison`,
`formComparison`):

1. Prescription **Olvance** → cart **Oleanz** — expect `STOP`
   (olmesartan medoxomil vs olanzapine: similar names, different ingredients).
2. Prescription **Azicip** → cart **Azee** — expect `MATCHES`
   (both azithromycin: ingredient match only, never a safety guarantee).

Checkout rule shown in the example: only `MATCHES` may continue, after
pharmacist strength/form confirmation. `STOP`, `AMBIGUOUS`, and
`CANNOT VERIFY` block the order.

No secrets are needed. The example imports nothing from `../safemed`;
integration is HTTP only. See `../shared/api-contract.md`.
