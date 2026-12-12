---
name: mdh3d-market-evidence
description: Gera e valida evidências comparáveis de mercado da MDH3D sem inventar concorrentes, custos, preços ou licenças.
---

# MDH3D Market Evidence

Generate the first 50 classified catalog rows and merge dated public research without changing active prices:

```powershell
node scripts/marketplace/build-market-evidence-report.mjs --csv reports/mdh44/market/market-evidence-50.csv --json reports/mdh44/market/market-evidence-50.json
node .agents/skills/mdh3d-market-evidence/scripts/market-evidence.mjs --validate reports/mdh44/market/market-evidence-50.csv
```

Unresearched rows are explicitly `NOT_RESEARCHED`; individually searched rows preserve their competitor evidence, including incomplete or non-equivalent matches. The report includes product dimensions/material, separate unknown weight/print-time fields, costs still missing, URLs, observed offers, and price-change gate. Rows with fewer than three verified comparable vendors, missing full cost, or missing approval remain blocked. No current price is changed. The validator rejects a published/eligible row without three evidence URLs, exact cost, sustainable floor, and explicit approval.
