# MDH3D 4.4 — Status verificável da execução

Atualizado em 2026-12-12. Este é o registro autoritativo desta execução; distingue código, testes, homologação e produção. O arquivo `MDH3D_4_4_PROMPT_FULL_STACK_CODEX.md` não está presente na raiz deste checkout; os requisitos foram fornecidos integralmente na conversa.

## Release e ambientes

- Repositório: `https://github.com/titiadressabrigou/secret`; branch `codex/mdh3d-44-continuity`; commit do código da candidata `a6d51ac9b450dd13fd0cfcd86f0896c1d7575dc0` (`fix: keep cookie consent visible without blocking storefront`). O head atual `43442b66ad01720eaacafa06d824d6c855090af4` contém apenas atualização documental adicional.
- PR draft #21: `https://github.com/titiadressabrigou/secret/pull/21`; não mesclado, aguardando aprovação visual.
- Vercel Preview mais recente: `dpl_BnCjpGTupbgrSxAn4YwTodXjtAQq`, `READY`, SHA `43442b66ad01720eaacafa06d824d6c855090af4`; URL `https://mdh-3d-store-8unvqrfqa-markmathias.vercel.app`. Smoke remoto em `/`, `/catalogo`, `/carrinho`, `/checkout`, `/api/release` e `/api/catalog/health` retornou HTTP 200; `/api/release` confirmou o SHA acima. A diferença para o commit de aplicação `a6d51ac` é documental.
- O Preview usa catálogo estático e overrides restritos à branch para manter banco, Blob, pagamentos e WhatsApp desativados. Nenhuma variável de produção foi alterada.
- Produção continua intacta no SHA `ff0275bf5866fe66792a5adedfe88fd921ec5c5c`; nenhuma migration, alteração de preço ativo ou promoção foi executada.
- Candidata local: `http://192.168.1.68:3000`; baseline isolado: `http://192.168.1.68:3001`. Ambos responderam HTTP 200; runtime da candidata confirmou o SHA `a6d51ac`. Endereço LAN detectado na interface Ethernet: `192.168.1.68`.
- Link temporário Vercel Share para avaliação visual foi atualizado; validade informada pelo serviço: até 2026-12-13 20:18 UTC. O token de acesso não é armazenado neste repositório.

## Gates e matriz de aceite

| Gate | Estado | Evidência / resultado | Pendência bloqueante ou próxima ação |
| --- | --- | --- | --- |
| G0 — baseline e reprodução | TESTED | Baseline e candidata capturados: 8 rotas × 5 viewports, 40 capturas por versão; sem resposta não-200 no conjunto final. | Revisão visual e aceite do proprietário. |
| G1 — Prisma e integridade | BLOCKED | Supabase `jimhpbvmvhgkfrtprvfs` ativo; leitura encontrou 8 migrations registradas e 10 tabelas públicas legadas com RLS. `DATABASE_URL`/`DIRECT_URL` comerciais não identificadas. P1001 anterior aponta para `127.0.0.1:5432`, não para o projeto remoto. | Fornecer/identificar conexões de homologação e provar identidade do banco Prisma; então backup/restauração isolados, reconciliação de schema e teste de migrations. Nenhuma alteração remota foi feita. |
| G2 — storefront comercial | STAGING_VERIFIED | Redesign em rotas reais; busca/filtros/paginação, catálogo, PDP, carrinho e checkout renderizam. E2E local, axe e smoke Preview aprovados. Corrigido consentimento que cobria conteúdo em telas estreitas. | Compra/personalização com meios reais não homologadas; favoritos permanecem locais; aprovação visual pendente. |
| G3 — pesquisa e preços | IN_PROGRESS | Arquivos CSV/JSON cobrem 50 SKUs reais; 10 receberam pesquisa individual com fontes; 0 elegíveis para publicação de preço. | Completar pesquisa individual dos 40 restantes, comparabilidade e custos reais; submeter lote para aprovação. Nenhum preço ativo alterado. |
| G4 — descoberta e licenças | IN_PROGRESS | 10 oportunidades analisadas; 4 condicionais e 4 excluídas. | Meta de 30 e piloto de 10–15 não atingidos; falta validação documental individual, arquivo, dimensões, custo e teste de fabricação. Nenhum candidato publicado. |
| G5 — Anime Pets e MDH-01 | IN_PROGRESS | Correções de pausa, aba oculta e movimento reduzido; 2 testes direcionados aprovados; candidatos de sprites documentados. | Licença comercial de sprite profissional não comprovada; gestos/dispositivos não integralmente homologados; MDH-01 sem benchmark de 50 casos e sem integração comprovada ao catálogo real. |
| G6 — operação e CI | IN_PROGRESS | CI e CI/CD remotos reportaram sucesso nos quality gates; validação local completa passou. O workflow Industrial Quality Gate falhou em `commerce-os:score` (75/100 no domínio operacional). | Corrigir causas sem desativar gates. Checkout, estoque persistente, Mercado Pago, SMTP e WhatsApp não homologados por ausência de credenciais/ambiente de teste. |
| G7 — performance e aquisição | IN_PROGRESS | 20 referências públicas, 12 roteiros, 3 planos de captação e revisão SEO/AEO em `reports/mdh44/research/g7-marketing-seo.md`; 5 rodadas Lighthouse locais por rota. | Nenhuma filmagem autorizada localizada; nenhum vídeo publicado; dados reais de campo/analytics indisponíveis. Checkout e métricas de campo não atingem aceite. |
| G8 — release | IN_PROGRESS | Preview Vercel `READY`, smoke remoto e SHA verificado; PR permanece draft; produção permaneceu no SHA anterior. | Gate Industrial reprovado, aceite visual do proprietário e validação dos serviços comerciais pendentes. Não promover produção. |

## Testes e medições

- `npm run build` — PASS; 687 rotas geradas; JS compartilhado inicial reportado em 103 KB.
- `npm test -- --reporter=line` — PASS: 100 passed, 7 skipped (107 total). Testes de consentimento: 2/2.
- `npm run typecheck`, `npm run lint:check`, `git diff --check` — PASS.
- `npm run marketplace:axe` — PASS: 12 combinações de rota/viewport, zero violações; teclado e skip link verificados.
- Capturas finais: `reports/mdh44/visual/candidate-release-final/manifest.json` — 40 combinações (8 rotas × 5 viewports), todas HTTP 200. Baseline: `reports/mdh44/visual/baseline-final/manifest.json`.
- Lighthouse é medição de laboratório, não CrUX/Core Web Vitals p75. Cinco execuções por rota: home mediana Performance 100, LCP 1206 ms, CLS 0; categoria 100, 1211 ms, CLS 0; PDP 99, 1882 ms, CLS 0; catálogo 100, 1208 ms, CLS 0; checkout 90, LCP 3489 ms (faixa 3480–3645), CLS 0,052. Checkout não cumpre LCP ≤ 2,5 s; INP p75 de usuários não foi medido. Resumo: `reports/mdh44/lighthouse-repeats/candidate-release-final/summary.md`.
- GitHub Actions no SHA de aplicação `a6d51ac`: `ci` concluído com sucesso; `ci-cd` quality-gates passou e `smoke-prod` foi skipped, pois não houve release de produção; `Industrial Quality Gate` falhou em `npm run commerce-os:score` após build, lint, typecheck e Playwright aprovados. No head documental `43442b6`, `ci` e `ci-cd` passaram; a execução de `Industrial Quality Gate` ainda estava em andamento na última consulta.
- Falha do gate industrial: `ecommerceOperational=75/100`; verificações `ecommerce:catalog_integrity` e `ecommerce:no_runtime_phase_blockers`. O relatório local detectou `grinder-3-partes-premium` a R$64,90, custo de produção R$41,21 e margem 23,08%, inferior à política de 30%; também há dependências de banco, Mercado Pago e SMTP não homologadas, além de itens operacionais. Não alterar o preço automaticamente: revisão e aprovação do proprietário são necessárias.
- Auditoria de produção (`npm run security:audit:production`) passou; scan de segredos não encontrou novos achados de alta confiança, mas reporta 64 históricos herdados. `npm audit` completo permanece com advisories de dependências já existentes; não foi executado autofix.
- Ambiente local não comprovou login nem pagamentos: `AUTH_SECRET`, banco e segredos de gateway/email não estão configurados no ambiente de teste. A candidata ainda serve as páginas públicas.

## Evidências de negócio e arquivos

- Catálogo Preview: 538 itens públicos de 848 registros de origem; `configuredSource=static`, `servedSource=static`, `fallbackActive=false`, `database.configured=false`, `database.connectable=false`. Não há divergência entre preço público e checkout comprovada em banco porque o checkout comercial persistido está desativado neste ambiente.
- G3: `reports/mdh44/market/market-evidence-50.csv` e `reports/mdh44/market/market-evidence-50.json`.
- G4/G5/G7: `reports/mdh44/research/`.
- Screenshots e manifesto da candidata: `reports/mdh44/visual/candidate-release-final/`; baseline: `reports/mdh44/visual/baseline-final/`.
- Essas evidências e artefatos de teste estão no working tree local quando não versionados; nenhum relatório foi apresentado como dado de produção.

## Ferramentas e limitações

- Usadas nesta execução: GitHub para branch/PR/Actions; Vercel para Preview, smoke e SHA de release; Supabase em leitura; Context7 para documentação Next.js compatível com a versão instalada; navegador/Playwright, axe e Lighthouse locais.
- Claude Opus/Sonnet independentes e juiz Arena não foram executados: não havia runner multi-modelo autorizado disponível nesta sessão. Não há resultados atribuídos a esses modelos.
- Plugins sem integração efetiva nesta execução não são declarados como usados. WhatsApp, meios de pagamento, SMTP, Search Console, Merchant Center e fontes privadas exigem credenciais/aprovações que não estão no ambiente.

## Próximas ações que destravam os gates

1. Proprietário avalia o Preview e registra aprovação ou ajustes visuais na PR #21.
2. Identificar conexões `DATABASE_URL` e `DIRECT_URL` de homologação, confirmar que pertencem ao banco comercial correto e disponibilizar caminho para backup/restauração isolada.
3. Rever o SKU com margem abaixo do piso no painel; não publicar novo preço sem aprovação explícita.
4. Completar evidências de mercado/licenças e fornecer credenciais sandbox de pagamentos, SMTP e WhatsApp oficial para homologação.
5. Reduzir LCP de checkout e resolver as duas verificações do Industrial Quality Gate sem remover testes ou proteções.

Não declarar MDH3D 4.4 concluído: os gates G1, G3–G8 permanecem abertos conforme a matriz acima, e produção segue deliberadamente inalterada.
