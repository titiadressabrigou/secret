# MDH3D 3.0 Smart Commerce

Status da Fase 0: diagnóstico concluído em 07/12/2026. A implementação incremental foi validada localmente, versionada no GitHub e publicada na Vercel após a conferência do SHA de release.

## Identidade verificada

- Working tree: `M:\LOJA\mdh3d` (limpa após o commit).
- Branch: `main`.
- Commit local e `origin/main`: `dbacc506c26676995c4cb439adafd65a57c6a481` (`feat: advance MDH3D smart commerce foundation`).
- Remoto Git configurado: `https://github.com/titiadressabrigou/secret.git`.
- O alias `https://github.com/markmathiasx/secret.git` resolve para o mesmo SHA público nesta máquina. A Vercel identifica o repositório como `markmathiasx/secret`; não há divergência de conteúdo comprovada, mas o nome do owner precisa ser normalizado antes de automatizar publicação.
- Vercel: projeto `mdh-3d-store`, ID `prj_2r7sVOUhfP3FQpNE5Aoocyg5pXDo`, Node `24.x`, regiões observadas `iad1`.
- Domínios verificados na Vercel: `www.mdh3d.com.br`, `mdh3d.com.br` e `mdh-3d-store.vercel.app`.
- Deployment de produção publicado: `dpl_71j2XChRXph5BFpciXiq41oyw29r`, SHA `dbacc506c26676995c4cb439adafd65a57c6a481`, estado `READY`.
- O promote foi concluído para `mdh-3d-store.vercel.app`, `mdh3d.com.br` e `www.mdh3d.com.br`; os três endpoints `/api/release` confirmam o SHA `dbacc50`.

## Arquitetura encontrada

- Next.js App Router 15.5.25, React 19, TypeScript, Tailwind, Framer Motion, Three.js, Prisma 6.19.3, Supabase JS/SSR, Mercado Pago e Sentry.
- Camadas presentes: páginas públicas/admin em `app/`, APIs em `app/api/`, componentes em `components/` e `src/components/`, domínio em `lib/` e `src/lib/`, persistência Prisma em `prisma/schema.prisma`, migrations Supabase em `supabase/migrations/`.
- Inventário: 240 arquivos de rota, 255 arquivos em `app/`, 119 em `src/`, 167 em `lib/`, 196 em `components/`, 44 declarações de modelos/enums no Prisma, 10 migrations locais após a fundação do Project Studio, 18 arquivos de teste, 3 arquivos E2E.
- Comércio já existente: catálogo, variantes, carrinho, checkout convidado, Mercado Pago, pedidos, rastreio, cupons, inventário, reviews, perguntas, recomendações, cotação, analytics e rotas de cron.
- Atendimento já existente: chat web/assistente, rotas AI chat, escalonamento WhatsApp, inbox/admin e webhook Meta/WhatsApp. A presença de uma rota não prova que a integração externa está habilitada.
- Pricing já existente: `lib/pricing-engine.ts`, `lib/catalog-pricing-policy.ts`, `src/lib/priceops/` e telas administrativas. O núcleo PRO foi adicionado e conectado ao piso comercial do catálogo; os principais caminhos de criação de pedido/preferência agora registram snapshots, mas descontos, frete e demais canais ainda precisam da reconciliação de F1.
- Project Studio: a aplicação existente tinha upload/arquivos e cadastro, mas não um fluxo completo. A fundação local agora inclui estados, licença, prévia CSV, validação de STL/3MF e migração aditiva não aplicada.

## Backup e restauração

- Snapshot dos diffs não commitados antes da Fase 0: `M:\LOJA\mdh3d-fase0-artifacts\pre-fase0-working-tree.patch`.
- Backup verificável da árvore versionada no commit local: `M:\LOJA\mdh3d-fase0-artifacts\mdh3d-tree-afb9ed8.zip`.
- SHA-256 do backup: `AA1B2D45AA8B72B7B54647B54AF77F071D3F56D74BE5A0A4D0294F4A6A4E4219`.
- Restauração isolada: `M:\LOJA\mdh3d-fase0-artifacts\tree-restore-afb9ed8`. Os arquivos-chave `package.json`, `prisma/schema.prisma`, `app/api/release/route.ts` e `docs/CODEX_EXECUTION_PROTOCOL.md` foram encontrados após a extração.
- O Git bundle foi criado e verificado como completo pelo Git, mas o clone/fetch encontrou um objeto promisor ausente (`e52ed5ad...`). Ele não é tratado como evidência de restore. O ZIP da árvore e o patch são os artefatos de recuperação desta rodada.
- Não foi encontrado arquivo de backup MDH3D independente em `M:\`; o último estado recuperável identificado é o histórico Git mais o deployment Vercel acima.

## Gates executados

No working tree do commit `dbacc50` passaram: `npm run prisma:validate`, `npm run prisma:generate`, `npm run typecheck`, `npm run lint:check`, `npm run build`, `npm run test:images`, `npm run validate:assets:fs`, `npm run security:audit`, `npm run security:scan-secrets`, `npm run seo:validate`, `npm run ux:validate`, `npm run validate:industrial-ui`, `npm run validate:auth`, `npm run validate:db-storage`, `npm run validate:private-routes`, `npm run validate:public-regressions`, `npm run marketplace:phase0`, `94` testes Playwright locais e `git diff --check`.

O scanner de segredos encontrou 0 achados atuais e 0 introduzidos; 64 achados históricos herdados continuam registrados e não foram reescritos nesta rodada.

Pendências verificadas:

1. `npm audit --audit-level=low`: 33 vulnerabilidades transitivas/diretas, incluindo achados high/critical em `zod`, `undici`, `nodemailer`, `sharp`, `ws`, `source-map-js` e `postcss-selector-parser`. Atualização forçada não foi aplicada sem revisar breaking changes.
2. A divergência de release foi resolvida: GitHub, build Vercel e os três domínios públicos respondem com `dbacc50`; o smoke público passou `38/38`. A comparação pixel/performance de laboratório continua não sendo declarada como concluída.
3. Os gates de homologação com banco, pagamentos, Meta e envio de e-mail não podem ser tratados como testes reais enquanto as credenciais e o projeto Supabase correto não forem confirmados.

## Supabase

Foram encontrados dois projetos acessíveis: `jimhpbvmvhgkfrtprvfs` e `vpuynsrtytsveagsuebh`. A leitura de tabelas/migrations falhou no primeiro por timeout e no segundo por autenticação PostgreSQL. Nenhum projeto foi escolhido, nenhuma SQL foi executada e nenhuma migration remota foi aplicada. As migrations locais pendentes são `20261207123000_project_studio_foundation.sql`, `20261207150000_chat_message_external_dedupe.sql`, `20261207151000_marketing_consent_and_notification_channel.sql` e `20261207152000_catalog_search_trigram.sql`.

## Riscos e ordem de execução

| ID | Prioridade | Estado | Trabalho | Evidência de aceite |
| --- | --- | --- | --- | --- |
| F0-01 | P0 | concluído | Identidade, arquitetura, produção, backup e restore isolado | Este documento, relatório de Fase 0 e artefatos em `M:\LOJA\mdh3d-fase0-artifacts` |
| F1-01 | P0 | correção local validada | Schema Zod limitado, rejeição 400 para corpo inválido e validação HMAC existente no webhook Mercado Pago | 4 testes focados, `npm run security:audit`, typecheck e lint passaram; ainda falta release aprovado |
| F1-02 | P0 | aberto | Identificar o Supabase correto e testar backup/restauração em branch/ambiente isolado | projeto confirmado, contagens, migration diff e restore comprovado |
| F1-03 | P0 | aberto | Resolver vulnerabilidades sem `--force` cego e sem quebrar Next/Prisma | `npm audit`, lockfile revisado, typecheck, build e testes |
| F1-04 | P0 | aberto | Reconciliar checkout, catálogo e preço entre local, preview e produção | smoke público e `/api/release` com SHA aprovado |
| F2-01 | P1 | parcial local | Pricing Engine PRO central, preview administrativo e snapshots nos caminhos principais | testes de centavos, margem, lote e snapshot passaram; ainda falta reconciliação de descontos, frete e todos os canais |
| F2-02 | P1 | parcial local | Project Studio, importação segura, licenças, transições e publicação controlada | 14 testes focados e build passaram; persistência depende de selecionar Supabase e aplicar migration em homologação |
| F3-01 | P1 | parcial local | Busca ranqueada pt-BR, filtros/sort, sitemap sem feeds, robots e boundaries noindex | API e build passaram; índice trigram, indexação persistente e auditoria de canonical/schema ainda faltam |
| F4-01 | P1 | parcial local | Experiência premium responsiva com motion acessível e `Reveal` reativo a reduced motion | build e gates de assets passaram; axe em 360/390/768/1440 e métricas reais ainda faltam |
| F5-01 | P1 | parcial local | Kill switch Meta/WhatsApp, dedupe persistente preparado e consentimento server-side | sem envio real; MDH-01, Inbox/outbox durável e Coexistence continuam sem credencial/aceite |
| F6-01 | P2 | parcial local | Estoque canônico com transação, alertas usando Inventory e marketing consentido | endpoints compilam e falham fechado sem DB; fila de produção, BI real e reconciliação financeira ainda faltam |
| F7-01 | P0 | aberto | Regressão final, privacidade, RLS, rollback e treinamento | gates completos, restore, smoke e aceite humano antes de produção |
| F8-01 | P0 | aberto | Evidência de aceite, RLS/performance, rollback comprovado e monitoramento de release | homologação com Supabase confirmado, E2E/axe/perf, restore testado e SHA publicado somente após autorização |

## Decisão arquitetural

Manter o monólito modular atual. O repositório já concentra storefront/admin, domínio, Prisma e adaptadores; separar em microserviços agora aumentaria risco de consistência em preço, estoque, pedidos e webhooks. Primeiro será criada uma fronteira de domínio testável para Pricing Engine e Project Studio. Adaptadores Meta, IA, pagamentos e Storage ficarão atrás de contratos server-side e feature flags desligadas até validação externa.

## Limites desta Fase 0

- Não houve alteração de domínio, alteração de Supabase, migração remota, ativação de WhatsApp, envio de mensagem ou gasto de IA. O deploy Vercel foi autorizado pelo pedido e publicado somente após os gates locais.
- Produção está alinhada ao commit publicado `dbacc50` no GitHub e confirmado pelo `/api/release`; isso não substitui a homologação do banco e dos gateways.
- Não há evidência atual de elegibilidade Coexistence do número WhatsApp, acesso ao Business Manager, banco Supabase correto, credenciais de pagamento ou aprovação de licenças de catálogo.

## Atualização de implementação local — Pricing PRO e Project Studio

- Pricing Engine PRO: `src/lib/priceops/pro.ts` calcula em centavos inteiros e basis points, rejeita moeda/rates inválidos, aplica reserva, lote, taxa variável, margem, piso `ceil(C / (1 - t - m))` e degrau comercial sem arredondar abaixo do piso.
- Integração de preço: `lib/catalog-pricing-policy.ts` usa `catalog-pricing-pro-v1` para o piso e o preço comercial; `npm run catalog:validate-pricing` continuou aprovando 848 produtos.
- Project Studio: `src/lib/project-studio/contracts.ts` bloqueia publicação sem licença comercial verificada, mídia, custo, descrição e validação de fabricação; `src/lib/project-studio/import.ts` faz prévia CSV limitada, parsing BRL exato em centavos e deduplicação de SKU.
- Upload seguro: `lib/security.ts` deixou de aceitar binário arbitrário como STL e valida estrutura ZIP/limites/caminhos/entradas do 3MF; os originais continuam no Storage privado existente.
- Persistência preparada, não aplicada: `prisma/schema.prisma` recebeu projetos, versões, assets, licenças, jobs/linhas de importação, dedupe Meta, consentimento de marketing e canal WhatsApp; as quatro migrations aditivas locais habilitam RLS/índices e continuam fora do banco remoto até a identidade ser confirmada.
- Endpoints administrativos reais: `app/api/admin/projects/route.ts`, `app/api/admin/projects/[id]/route.ts`, `app/api/admin/projects/import/route.ts`, `app/api/admin/projects/import/preview/route.ts` e `app/api/admin/projects/validate/route.ts` exigem admin, rate limit, schemas Zod e `PROJECT_STUDIO_ENABLED=true`; por padrão a flag permanece desligada e não há gravação de dados.
- Busca/SEO: `app/api/catalog/search/route.ts` agora valida filtros, limita paginação, ordena por relevância/preço/novidade e falha para snapshot; `app/sitemap.ts`, `app/robots.ts` e layouts privados removem feeds/áreas privadas da indexação. O índice trigram é local e não aplicado.
- Estoque/consentimento: `app/api/admin/inventory/[id]/route.ts` atualiza `Inventory` e `Product.stock` na mesma transação, cron usa `Inventory` como fonte canônica e `app/api/account/marketing-consent/route.ts` persiste opt-in server-side. Sem banco o comportamento é 503, nunca fallback silencioso.
- Meta/WhatsApp: `META_OUTBOUND_MODE=live` e a flag explícita são exigidos para qualquer saída; dedupe por provider/message ID e race `P2002` estão preparados. Nenhuma mensagem foi enviada.
- Interface/UX: `components/catalog-explorer.tsx` recebeu busca semântica, chips acionáveis de faixa de preço e personalização; `components/reveal.tsx` reage a mudanças de reduced motion; vídeo cinematográfico carrega apenas metadados e permanece oculto em mobile/reduced motion. Os validadores SEO/UX/UI passaram.
- Evidência nova: 14 testes Playwright focados de pricing/upload/Studio/webhook e 16 testes Node de autenticação/preço passaram; `npm run prisma:validate`, `npm run prisma:generate`, `npm run typecheck`, `npm run lint:check`, `npm run security:audit`, `npm run test:images`, `npm run validate:assets:fs` e `npm run build` passaram após as alterações.
- Verificação final: `npm run build` terminou com `EXIT=0`; o build Vercel do deployment `dpl_71j2XChRXph5BFpciXiq41oyw29r` terminou `READY` e o smoke público terminou `38 passed`.
- Snapshot local: `app/api/orders/route.ts` e `app/api/checkout/preference/route.ts` registram versão, moeda, método, quantidade e preço unitário em `OrderItem.pricingSnapshot`, além dos campos de preço Pix/cartão.
- Gate agregado anterior: `npm run marketplace:verify-gates` passou em build, UI, auth, DB/storage, rotas privadas, regressões públicas e `security:audit`; ficou pendente somente `npm audit --audit-level=low`, com 33 vulnerabilidades reportadas pelo lockfile. Os gates incrementais desta rodada estão listados acima.
- Fase 1/2 não estão completas: ainda faltam cobertura de snapshot em todos os caminhos e descontos/frete, aprovação idempotente de lote, persistência do Studio após selecionar o Supabase, RLS com identidade real, worker/antimalware, índice remoto, MDH-01 contextual, outbox/Inbox, Coexistence, fila de produção, BI reconciliado e testes E2E/axe/performance com credenciais de homologação.
- Nenhum banco remoto, WhatsApp ou gateway foi alterado. GitHub e Vercel receberam o commit `dbacc506c26676995c4cb439adafd65a57c6a481`; o endpoint público confirma o mesmo release.

## Atualização pós-Fase 0 — rodada de correção e verificação

- A home agora expõe a vitrine rotativa existente com produtos reais do catálogo, navegação anterior/próxima, pausa manual e estado acessível `aria-pressed`; o autoplay respeita `prefers-reduced-motion` e o hover/foco pausa sem perder o controle do usuário.
- O caminho legado de preferência de checkout falha fechado em produção quando não há conexão persistente com o banco: retorna `503` com `COMMERCE_DATABASE_UNAVAILABLE` e não cria cobrança. O fallback local permanece restrito a desenvolvimento.
- Analytics da Vercel e Speed Insights ficaram condicionados ao runtime Vercel ou à flag explícita; o ambiente local não injeta o script de telemetria e não gera o erro MIME observado anteriormente.
- O teste de carrinho foi corrigido para preservar a persistência entre navegações; a ponte de sessão continua reconciliando convidado e cliente autenticado sem limpar o carrinho local.
- Verificação desta rodada: `npm test -- --reporter=line` passou com `94 passed` e `7 skipped` em `101` testes; `npm run typecheck`, `npm run lint:check`, `npm run prisma:validate`, `npm run test:images`, `npm run validate:assets:fs`, `npm run marketplace:phase0` e `git diff --check` passaram.
- O build local e o build Vercel passaram após as alterações de aplicação. A equivalência de código está comprovada pelo SHA no GitHub, deployment e `/api/release`; a equivalência visual/performance de laboratório continua fora deste gate.

## Entrega commitada e publicada

- Commit: `dbacc506c26676995c4cb439adafd65a57c6a481`; `git ls-remote origin main` retornou o mesmo SHA.
- Vercel: deployment `dpl_71j2XChRXph5BFpciXiq41oyw29r` em `READY`, com promote concluído nos três aliases de produção.
- Produção: `/api/release`, `/`, `/catalogo`, `/carrinho` e `/catalogo/real-001-grinder-3-partes-premium` retornaram `200`; smoke público `38/38`.
