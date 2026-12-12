---
name: mdh3d-release-gate
description: Valida o manifesto de release da MDH3D, a paridade de SHA e os bloqueadores antes de publicar.
---

# MDH3D Release Gate

Use `scripts/release-gate.mjs` with a JSON manifesto produzido por uma execução real:

```powershell
node .agents/skills/mdh3d-release-gate/scripts/release-gate.mjs --manifest reports/mdh44/release/manifest.json --expected-sha <sha>
```

The gate requires `READY`, equal expected/observed SHA, zero route failures, a successful smoke run, and no unresolved P0 blocker. It rejects a preview-only report, a documentation-only claim, or a mismatched domain release. It does not promote aliases, mutate databases or bypass provider controls.
