---
name: verify-mdh3d
description: Verifica as jornadas públicas reais da MDH3D contra um servidor local, preview ou produção, sem inventar dados.
---

# Verify MDH3D

Use `scripts/verify-mdh3d.mjs` from this skill for a deterministic smoke gate.

```powershell
node .agents/skills/verify-mdh3d/scripts/verify-mdh3d.mjs --base-url http://127.0.0.1:3000 --expected-sha <sha> --output reports/mdh44/verify-local.json
```

The verifier checks the release endpoint, catalog health, public routes, status codes and horizontal-availability metadata when the endpoint exposes it. A missing database is reported as a blocked dynamic capability, not converted into a successful database check.

Use it after build/start and before release promotion. It never writes to PostgreSQL, Supabase, payments, messaging or customer data.
