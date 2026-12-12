# MDH3D 4.0 — registro de ferramentas e skills

Data de captura: 2026-12-11. Este registro separa o que foi realmente executado do que ficou bloqueado ou foi adiado. Nenhum plugin é tratado como evidência apenas por estar mencionado no pedido.

## AVAILABLE_USED

| Ferramenta/skill | Uso comprovado | Evidência |
|---|---|---|
| Superpowers | fluxo de plano, TDD, verificação antes de conclusão e depuração sistemática | `docs/superpowers/plans/2026-12-11-mdh3d-4-smart-commerce.md`; comandos de gates |
| pstack-rigor | critérios, estado, reversibilidade, separação de simulação e integração real | este relatório e `docs/MDH3D_STATUS.md` |
| Context Mode | indexação e busca do repositório e do prompt; redução de contexto | fonte indexada `MDH3D_4_PROMPT_CODEX.md` e árvore local |
| Context7 | consulta oficial de Next.js, Supabase e Prisma antes do próximo código | fontes retornadas em 2026-12-11 |
| GitHub connector | repositório, commit e status do commit | `reports/release-evidence.json` |
| Supabase connector | inventário read-only de projetos ativos | `reports/release-evidence.json` |
| Vercel connector | tentativa read-only de projeto/deployments e status do commit | `reports/release-evidence.json` |
| Playwright/local gates | testes existentes de checkout e pricing; validações de imagem/assets | `RELATORIO-EXECUCAO-MARKETPLACE.md` e comandos do `AGENTS.md` |

## DEFERRED

| Ferramenta/skill | Motivo objetivo |
|---|---|
| PromptScout AEO/GEO | auditoria pública separada ainda não foi executada; o prompt exige distinguir HTML parcial de indexação real |
| Artificial Analysis | não há modelo de IA selecionado para MDH-01; usar benchmark agora não prova adequação do produto |
| OMNIGATE/x402 | x402 não faz parte do checkout BRL aprovado; não será introduzido como pagamento paralelo |
| Arena | o diagnóstico paralelo disponível está limitado a uma auditoria read-only; não há evidência de comparação independente adicional |
| skill-creator/Skill Craft/omgskills | não existe nova skill necessária para o patch G0/G2; criar uma seria escopo sem ganho verificável |
| Neon | Supabase/Postgres é a stack declarada; não trocar provedor |
| Sentry/Sumly/Buffer/vidIQ | credenciais e autorização de analytics/publicação não estão confirmadas; não enviar dados nem publicar campanha |
| ReactVision XR/NVIDIA | WebGL/AR não é pré-requisito do próximo gate e pode degradar LCP |
| Cloudflare/Netlify/Hostinger/Railway/Replit/Base44/Lovable/Floot | não trocar o provedor atual nem duplicar deploy |

## BLOCKED_AUTH

- Vercel project/deployment read via connector: HTTP 403.
- Supabase production project: não identificado entre os projetos read-only visíveis.
- Meta WhatsApp Coexistence, Mercado Pago, SMTP e provedor de IA: credenciais/contas de sandbox não estão disponíveis.

## NOT_APPLICABLE_TO_G0

- Engenharia reversa externa, ferramenta jurídica coreana e automação de campanhas não têm papel no inventário read-only.
- Não foram usados segredos, dados de clientes, automação de WhatsApp Web, scraping com login/CAPTCHA ou publicação em serviços externos.

## Regra de evidência

Uma funcionalidade só pode ser marcada como publicada depois de código, teste, ambiente, SHA, runtime e rollback serem comprovados. “Plugin disponível” não conta como execução.

## MDH3D 4.1 — AnimePetEngine

- USED: pesquisa web de licenciamento (Unity Asset Store e candidato CC0 no itch.io); decisão registrada em `docs/adr/anime-pets.md`.
- USED: implementação local com React, Pointer Events, CSS e máquina de estados; sem motor 3D adicional e sem chamadas de IA para pets.
- USED: build, TypeScript, lint, Playwright, testes Node, validação de imagens/assets, auditoria de segurança e scan de segredos no workspace `M:\\loja\\mdh3d`.
- USED: integração de configuração administrativa persistida via `GET /api/anime-pets/settings`, com allowlist pública e fallback sem banco.
- BLOCKED: nenhum asset externo foi autorizado para publicação; licença comercial exige conferência humana e evidência persistida.
- DEFERRED: integração de asset externo, publicação Vercel, migrations Supabase e medição de conversão em produção.
