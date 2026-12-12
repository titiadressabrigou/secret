# MDH3D 3.0 Smart Commerce — arquivo histórico

> **Atualização de 2026-12-12:** o conteúdo histórico abaixo reflete uma execução anterior e não descreve o release atual. Para branch, SHA, Preview, produção, testes e bloqueios atuais da MDH3D 4.4, consulte [`docs/MDH3D_4_4_EXECUTION_STATUS.md`](MDH3D_4_4_EXECUTION_STATUS.md). Não use os SHAs e estados históricos deste documento como evidência do estado corrente.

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

## Atualização corrente — Fase 0/1 auditável

Data da execução: 2026-12-09 (UTC; sessão iniciada em 2026-12-08 America/Sao_Paulo).

- Plano mestre lido integralmente: `C:\Users\markkk\Downloads\MDH3D_PLANO_CODEX.md`, SHA-256 `5759D87435EAD65808789D08AB75B4448F9C1B43C0BEC73D70F9621045F09261`; cópia de trabalho em `M:\loja\mdh3d-fase0-artifacts\MDH3D_PLANO_CODEX.md` com o mesmo hash.
- Backup usado somente para comparação: `M:\loja\mdh3d-fase0-artifacts\mdh3d-tree-afb9ed8.zip`; nenhum reset, limpeza, sobrescrita destrutiva ou migração remota foi executado.
- Estado antes desta rodada: `bc6f420f3e2553e4387f7bf7934f4ff757462242` em `main`, idêntico ao `origin/main` e ao deployment Vercel `dpl_GS7Qu38kdYPk1zqj2WtPyFA9xFLN` (`READY`). O `/api/release` público respondeu o mesmo SHA; por isso os testes anteriores não mostravam mudança.
- GitHub conferido pelo conector: `titiadressabrigou/secret`, acesso de push disponível, comparação `bc6f420..main` idêntica antes das alterações desta rodada.
- Vercel conferida pelo conector: projeto `mdh-3d-store`, Node `24.x`, domínios `www.mdh3d.com.br`, `mdh3d.com.br` e `mdh-3d-store.vercel.app`. Após o push, o deployment `dpl_2VuuAFJKRFGWJLzutpXpbtmYjFcW` recebeu o SHA `c96a5d919934fc0ad6fd1235518b98a6e18b7fe2`, mas ficou `BLOCKED` antes do build pelo requisito de `verified commits`; a produção permaneceu no deployment `READY` anterior.
- Supabase conferido somente em leitura: `jimhpbvmvhgkfrtprvfs` está saudável e expõe 10 tabelas públicas com RLS habilitado e zero registros; `vpuynsrtytsveagsuebh` está saudável, mas a leitura de tabelas falhou por autenticação PostgreSQL. O projeto de produção continua não identificado; nenhuma migration remota foi aplicada.

### Correções implementadas nesta rodada

1. Auditor canônico: `/produto/[slug]` agora é reconhecido como redirect legado para `/catalogo/[slug]`; Product, Review, Breadcrumb e canonical são avaliados no PDP real, sem duplicar JSON-LD.
2. Copy de confiança: catálogo passou a exibir “Compra segura via checkout externo”, “Feito sob encomenda”, políticas e atendimento humano sem selos fictícios; “Garantia 30 dias” foi removida e substituída por “CDC: 7 dias elegíveis”.
3. Pricing: `validate-commercial-pricing` foi alinhado ao `calculatePrice`/`priceFloorCents`/`recommendedPriceCents` do Pricing Engine PRO; a auditoria da vitrine consulta o mesmo piso central e não usa mais “custo + 30%” como regra falsa.
4. Licenças e PI: títulos externos deixaram de entrar no copy público dos 500 itens A1; proveniência `review-required` não é serializada para o cliente. O item continua preservado para revisão administrativa e continua sem checkout direto até licença comercial verificada.
5. Evidência local: `npm run typecheck`, `npm run pricing:validate-commercial` e `npm run marketplace:audit-phases` passaram; o relatório de fases atual marcou 84,88%. O audit atual registra zero achados de PI, SEO canônico 100% e catálogo sem Picsum.
6. Pricing vertical slice: `PRICING_V2=true` passa pelo mesmo `getSellablePrice` em orçamento, pedido direto e preferência Mercado Pago; com a flag ausente/falsa, o preço publicado anterior é preservado. Nenhum preço ativo foi alterado nesta rodada.

### Três modos de diagnóstico solicitados

| Pergunta | Resposta comprovada | Próxima ação |
|---|---|---|
| Não abriu por quê? | Antes do código atual, os gates/ambiente externo não tinham prova de banco, Lighthouse e credenciais; não havia evidência de falha específica do browser nesta rodada. | Rodar smoke Playwright e Lighthouse em servidor de produção local e guardar logs.
| Abriu mas não ficou por quê? | O push chegou ao GitHub, mas o deployment de `c96a5d9` foi bloqueado antes do build por `verified commits`; por isso o domínio ainda responde `bc6f420`. | Verificar a política de commits verificados no projeto Vercel ou publicar com uma credencial Vercel autenticada; depois exigir `READY` e conferir `/api/release` pelo novo SHA.
| Como melhorar ainda? | Faltam homologação Supabase correta, preços abaixo do piso PRO, Meta/Mercado Pago/SMTP reais, analytics runtime, performance lab, restore e fila de produção. | Executar o backlog P0/P1 abaixo sem ativar integrações externas por suposição.

### Backlog rastreável e dependências

| ID | Prioridade | Estado | Dependência | Aceite |
|---|---|---|---|---|
| F0-01 | P0 | concluído | nenhuma | hash do plano, backup, identidade e baseline registrados |
| F0-02 | P0 | concluído | nenhuma | auditoria canônica e relatório reproduzível |
| F1-01 | P0 | pronto para revisão | aprovação humana de preços | batch de preços PRO, snapshots e rollback sem alterar pedidos antigos |
| F1-02 | P0 | bloqueado externo | identificar Supabase e credenciais de homologação | backup/restore isolado, contagens e RLS runtime comprovados |
| F1-03 | P0 | aberto | revisão de dependências | `npm audit` resolvido sem force cego, build e regressão verdes |
| F2-01 | P1 | parcial | Supabase de homologação | Project Studio persistente, licença, mídia privada e importação idempotente |
| F3-01 | P1 | parcial | índice remoto | busca lexical/trigram, catálogo, sitemap e feed coerentes |
| F4-01 | P1 | parcial | baseline de performance | motion acessível, imagens reais, 360/390/768/1440 sem overflow |
| F5-01 | P1 | bloqueado externo | Meta Business/Coexistence e IA | MDH-01 com ferramentas allowlist, Inbox, handoff e kill switch |
| F6-01 | P1 | parcial | gateway/frete reais | estoque reservado, produção, margem real e notificações consentidas |
| F7-01 | P0 | pendente | todos os itens acima | regressão, restore, rollback, treinamento e aceite de produção |

### Bloqueios honestos atuais

- Os 39 produtos da vitrine direta estão abaixo do piso calculado pelo Pricing Engine PRO; não foram reajustados automaticamente porque o plano exige aprovação humana e não permite alterar preço ativo silenciosamente.
- `DATABASE_URL`, Mercado Pago, SMTP, Meta/WhatsApp e chave de IA não estão disponíveis para uma prova real nesta sessão; as flags continuam desligadas quando exigido.
- Lighthouse, analytics runtime, Docker e restore remoto ainda não constituem evidência desta rodada.
- A entrega não será chamada de “100% concluída” até esses gates externos passarem; o código local permanece reversível e pronto para a próxima aprovação.

## Atualização da implementação Smart Commerce — 2026-12-09

Esta seção substitui qualquer leitura de sucesso implícito das seções históricas acima. O trabalho abaixo está no working tree local desta execução; produção, Supabase remoto e Meta continuam sem alteração.

### Entregas implementadas

- Pricing Engine PRO: lotes persistentes com `DRAFT/PENDING_APPROVAL/APPROVED/PUBLISHED/REJECTED`, concorrência otimista, auditoria e publicação somente após aprovação; preço de cartão usa `calculateCardPrice` em todos os novos caminhos.
- Estoque: reserva atômica antes do pagamento, liberação em falha, consumo após aprovação, expiração por cron e movimentos de reserva/liberação/consumo/ajuste; o checkout deixou de consumir estoque antes da confirmação.
- Produção: fila `QUEUED -> PRINTING -> QUALITY_ASSURANCE -> PACKED -> SHIPPED`, eventos de transição, jobs idempotentes por item pago e painel administrativo responsivo.
- Project Studio: rascunhos, importação CSV existente, conversão controlada para produto rascunho, validação de licença/mídia/custo/fabricação e portfólio público apenas para projetos publicados e verificados.
- Busca: índice persistente `ProductSearchIndex`, sinônimos pt-BR, limpeza de itens arquivados, consulta do índice quando disponível e fallback explícito para o catálogo legado.
- MDH-01: ferramentas allowlist para busca, produto, preço público, prazo, política e handoff; artigos publicados na base administrativa; `AiRun` registra execução sem armazenar a mensagem bruta.
- Inbox/WhatsApp: handoff persistente, assignments, outbox e cron de envio; webhook com deduplicação por payload, pausa do bot em atendimento humano e endpoint administrativo de pré-verificação de Coexistence sem migrar o número.
- Prova social: ordenação por recentes/melhores, upload validado de fotos/vídeos, vínculo ao usuário, storage privado, moderação administrativa e exposição assinada somente após aprovação.
- Entitlements digitais: tokens opacos com hash, limite/expiração de download e URL privada assinada; nenhum arquivo original ficou público.
- Governança: telas administrativas para lotes de preço, Project Studio, produção, base do MDH-01 e moderação de avaliações; APIs rejeitam banco indisponível em vez de inventar dados.

### Evidência desta execução

- Commit local da implementação: `41b0023` (`feat: implement smart commerce foundation`); o relatório de Fase 0 foi regenerado após esse commit.
- `npm run prisma:validate`: passou.
- `npm run prisma:generate`: passou.
- `npm run typecheck`: passou.
- `npm run lint:check`: passou; o warning de `<img>` da prova social foi removido na revisão seguinte.
- `npm run build`: passou; as novas rotas foram coletadas pelo Next.js.
- `npm test -- --reporter=line`: `94 passed`, `7 skipped`, processo encerrado com código `0`.
- Smoke standalone: `/api/release` respondeu HTTP `200` e derivou o SHA/branch do Git local; a validação de startup permanece bloqueada apenas por credenciais de banco, autenticação, pagamentos e e-mail ausentes neste ambiente.
- `npx playwright test tests/priceops-pro.spec.ts tests/checkout.spec.ts --reporter=line`: `10 passed`.
- `npm run test:images`: passou, 538 produtos públicos verificados.
- `npm run validate:assets:fs`: passou, 248 assets verificados.
- `npm run marketplace:phase0`: passou e regenerou `RELATORIO-EXECUCAO-MARKETPLACE.md`.
- `npm run security:audit`: passou sem achados críticos.
- `npm run security:scan-secrets`: 0 achados atuais/introduzidos; 64 históricos herdados permanecem documentados.
- `git diff --check`: passou.

### O que ainda impede chamar de 100%

- As migrations `prisma/migrations/003_mdh3d_smart_commerce/migration.sql` e `supabase/migrations/20261209100000_smart_commerce_core.sql` estão preparadas, mas não foram aplicadas remotamente porque o projeto Supabase de produção não foi identificado/confirmado.
- Não existe prova nesta execução de restore remoto, RLS com usuários reais, gateway Mercado Pago, SMTP, Meta Coexistence, IA externa, Lighthouse/axe em produção, Docker, analytics runtime ou smoke do novo SHA no domínio público.
- A política de commits verificados da Vercel continua sendo bloqueio externo conhecido; o SHA público anterior não deve ser descrito como esta versão.
- O audit de dependências continua com vulnerabilidades transitivas já documentadas; não foi aplicado upgrade forçado.

### Rollback

- Reverter o commit desta rodada retorna o app à árvore anterior sem tocar no banco remoto.
- Se as migrations forem aprovadas futuramente, aplicar somente em homologação, verificar contagens/RLS/restore e promover em ordem; rollback de aplicação não desfaz schema automaticamente.

## MDH3D 4.0 — G0 reconciliado e G2 preparado — 2026-12-11

Esta seção é a fotografia mais recente desta execução e substitui qualquer interpretação de que a versão local já está publicada.

### Identidade comprovada

- Workspace: `M:\\loja\\mdh3d`.
- Branch local: `main`.
- SHA local/GitHub auditado: `2a143881e0167afee940be951073f965d52e3c24`.
- Domínio público observado em `/api/release`: `bc6f420f3e2553e4387f7bf7934f4ff757462242`; portanto local e produção ainda divergem.
- Vercel: leitura do projeto e listagem de deployments retornaram `403`; o status `success` de um check não foi tratado como prova de deployment READY.
- Supabase: dois projetos ativos foram vistos em modo read-only, mas o projeto de produção não foi identificado; nenhuma migration remota foi aplicada.

### Artefatos G0

- `reports/release-evidence.json`: reconciliação GitHub/Vercel/Supabase, ações proibidas e próximo gate.
- `reports/requirements-matrix.csv`: matriz rastreável de requisitos e dependências.
- `reports/tool-usage.md`: ferramentas usadas, adiadas, bloqueadas e não aplicáveis.
- `docs/adr/market-pricing.md`: decisão para o Market Intelligence reutilizar o Pricing Engine PRO.
- `docs/superpowers/plans/2026-12-11-mdh3d-4-smart-commerce.md`: ordem incremental de execução.

### Gates locais executados nesta rodada

- `npm run marketplace:phase0`: passou.
- `npm run prisma:validate`: passou.
- `npm run prisma:generate`: passou.
- `npm run typecheck`: passou.
- `npm run lint:check`: passou.
- `npm run test:images`: passou (`538` produtos públicos verificados).
- `npm run validate:assets:fs`: passou (`248` assets verificados).
- `npm run marketplace:audit-phases`: passou e registrou baseline atual de `84,88%`.

### Impedimentos que permanecem reais

- Sem projeto Supabase confirmado, backup/restore/RLS remoto não podem ser declarados.
- Sem acesso autenticado ao projeto Vercel, não é possível provar preview READY ou publicar o SHA local.
- Sem evidência de mercado válida, nenhum preço foi alterado e nenhum desconto foi inventado.
- Mercado Pago, SMTP, Meta/WhatsApp, IA externa, analytics runtime, Lighthouse/axe em produção e restore continuam gates externos.

O próximo patch é o domínio de simulação do Market Intelligence, sem publicação automática, com testes de mediana, piso, conflito de margem, deduplicação e ausência de comparáveis.

## MDH3D 4.0 — G2/G3 implementados localmente — 2026-12-11

Esta é a atualização após a implementação incremental. O código local foi verificado; nenhuma integração externa, migration remota, alteração de preço ativo ou publicação em produção foi executada.

### Implementado e verificável

- Market Intelligence: domínio determinístico, validação de evidências, três vendedores independentes, mediana em centavos, alvo de R$ 1–R$ 2 abaixo da mediana e proteção pelo piso do Pricing Engine PRO. Conflitos retornam `CONFLITO_MARGEM`; ausência de evidência retorna `SEM_COMPARAVEL`; o fluxo é dry-run e exige revisão administrativa.
- Market Intelligence persistente: schema Prisma, migrations versionadas, APIs administrativas e registro idempotente de fontes, observações, lotes e decisões. As migrations estão preparadas, mas continuam não aplicadas remotamente.
- Catálogo: filtros, busca, coleção, preço, status, paginação e ordenação passaram a ser calculados no servidor para `/catalogo` e `/busca`; payloads carregados no cliente carregam revisão determinística para impedir mistura de versões.
- Cache: publicação de lote de preço invalida as visões de catálogo, busca, PDP e endpoint de dados; a resposta informa se a atualização de cache foi concluída.
- Content Studio: rascunhos persistentes, revisão, aprovação e agendamento, com auditoria e flag `CONTENT_STUDIO`; publicação externa ainda não existe no fluxo e não é simulada como concluída.
- Direção artística: preview Neo Anime Editorial Hybrid com três variantes selecionáveis (`neo-glass`, `editorial-industrial`, `anime-studio`), motion acessível e métricas locais honestas; indicadores fictícios `100/100/100` e descrições genéricas foram removidos.

### Evidência local desta etapa

- `npm run build`: passou com Next.js 15.5.25 e Prisma 6.19.3.
- `npm run prisma:validate`: passou.
- `npm run prisma:generate`: passou.
- `npm run typecheck`: passou.
- `npm run lint:check`: passou.
- Testes direcionados de catálogo e Market Intelligence: `20 passed`.
- `npm run marketplace:phase0`, `npm run test:images` e `npm run validate:assets:fs`: passaram na execução registrada.

### Estado não concluído

- Produção pública ainda responde `bc6f420`; o workspace/GitHub contém `2a143881` antes deste patch. O acesso Vercel continua `403`/sem sessão CLI, portanto não há prova de deployment READY para este código.
- Projeto Supabase de produção continua não identificado; backup/restore, RLS com usuários reais e migrations remotas não foram comprovados.
- Comparáveis de mercado reais, preços ativos, Mercado Pago, SMTP, Meta/WhatsApp, IA externa, analytics runtime, Lighthouse/axe em ambiente publicado e teste E2E completo continuam pendentes.
- A suíte completa em servidor limpo passou: `94 passed`, `7 skipped`, `0 failed`; o preview NeoGlass também passou isoladamente após corrigir o teste para o contrato visual atual.
- `npm run security:audit` passou sem achados críticos; `npm run security:scan-secrets` encontrou `0` achados atuais/introduzidos e `64` históricos herdados já documentados.
- O próximo gate é revisar o diff, criar commit rastreável e, se autorizado pela política do repositório, enviar somente o código ao GitHub. Deploy/promote Vercel permanece bloqueado até autenticação e verificação de commits.

## Pós-commit e reconciliação pública — 2026-12-11

- Commit criado: `79e9fd0228e1184b38f2561b2ed576107c65f569` (`feat: implement mdh3d 4 smart commerce foundations`).
- Push comprovado: `origin/main` aponta para o mesmo SHA local `79e9fd0`.
- Runtime local comprovado após build: `GET http://localhost:3000/api/release` retornou HTTP `200` e o SHA exato `79e9fd0228e1184b38f2561b2ed576107c65f569`; `GET /catalogo?category=games` também retornou HTTP `200`.
- Domínio público rechecado em `https://www.mdh3d.com.br/api/release`: HTTP `200`, release `2a143881e0167afee940be951073f965d52e3c24`; a produção ainda não está no commit novo.
- Nenhuma promoção Vercel foi executada: o projeto/listagem continuam bloqueados por `403` e a CLI local permanece sem autenticação. Nenhuma migration Supabase, alteração de preço ativo, migração WhatsApp ou cobrança foi executada.
- `reports/release-evidence.json` foi atualizado para separar o SHA commitado do SHA realmente observado no domínio público.
- Estado final do repositório desta execução: `HEAD` e `origin/main` estavam sincronizados na verificação final, com a árvore de trabalho limpa. Os commits posteriores ao código funcional apenas registram evidências e a auditoria regenerada.

## MDH3D 4.1 — Premium Commerce & AnimePetEngine — 2026-12-11

Esta seção registra a implementação local desta rodada. A feature permanece desligada por padrão em produção; nenhuma migration remota, alteração de preço, migração de WhatsApp ou publicação Vercel foi executada.

### Implementado e verificável

- `AnimePetEngine` independente, carregado de forma dinâmica após interação/atraso, com Pointer Events, CSS transforms, `requestAnimationFrame`, pausa em aba oculta, `prefers-reduced-motion`, limites de viewport e sem motor 3D ou chamadas de IA.
- Estados e transições cobertos: `IDLE`, `WALK`, `RUN`, `JUMP`, `FALL`, `LAND`, `SLEEP`, `DRAG`, `CLICK_REACTION`, `SPECIAL_ACTION`, `INTERACT`, `CELEBRATE` e `HIDDEN`.
- Mochi, Kira e Byte são ilustrações SVG originais MDH3D; nenhum sprite externo foi baixado ou publicado. A pesquisa de licenças e o fluxo de aprovação estão em `docs/adr/anime-pets.md`.
- Clique, duplo clique, arraste por mouse/toque, interação entre pets, menu de contexto, seleção, tamanho, quantidade, pausa, ocultação e persistência local. O máximo inicial é três no desktop e um em ponteiro coarse/mobile.
- Rotas críticas (checkout, pagamento, login, cadastro, conta, admin, orçamento, personalização e rastreio) ocultam o engine; a área da camada não captura ponteiro fora do personagem; formulários críticos suspendem a interação.
- `/admin/anime-pets` e APIs administrativas persistem configuração, ativos, direitos, campanhas e auditoria; ativos externos ficam em rascunho até direitos verificáveis. `GET /api/anime-pets/settings` entrega somente configurações públicas seguras ao runtime e usa fallback offline.
- Preview isolado `/preview/neoglass-2026` usa catálogo real, mostra os pets e não altera dados comerciais. O MDH-01, catálogo, preços, carrinho e checkout permanecem separados dos pets.
- `prefetch` foi desabilitado somente para links da conta client-only no header/footer, evitando prefetch RSC desnecessário sem alterar a navegação.
- Migrations aditivas preparadas em `prisma/migrations/006_anime_pets/` e `supabase/migrations/20261211120000_anime_pets.sql`; não aplicadas remotamente.

### Evidência local desta etapa

- `npm run prisma:validate`: passou.
- `npm run typecheck`: passou.
- `npm run lint:check`: passou.
- `npm run build`: passou; Next.js coletou `/admin/anime-pets`, APIs administrativas e `/api/anime-pets/settings`.
- `node --test tests/anime-pets.test.mjs`: `6 passed`.
- `npm test -- --reporter=line`: `94 passed`, `7 skipped`, `0 failed`.
- `npx playwright test tests/e2e/neoglass-preview.spec.ts --reporter=line`: `1 passed`; validou renderização, clique, menu, ocultação e reabertura.
- `npm run test:images`: passou com `538` produtos públicos verificados; `npm run validate:assets:fs`: passou com `248` assets.
- `npm run security:audit`: passou sem achados críticos; `npm run security:scan-secrets`: `0` achados atuais/introduzidos, `64` históricos herdados documentados.
- `git diff --check`: passou.

### Bloqueios que permanecem reais

- `ANIME_PETS` continua `false` no `.env.example`; ativação exige revisão administrativa, migration aplicada em homologação e medição de performance/conversão. O preview é a única superfície que força visualização.
- Não há prova de licença comercial de personagens externos; por isso nenhum asset de franquia foi incorporado.
- Supabase remoto, backup/restore/RLS, Vercel READY, domínio público no novo SHA, Mercado Pago, SMTP, Meta/WhatsApp e IA continuam bloqueados pelas credenciais/autorizações ausentes.
- Lighthouse/axe em produção, métricas reais de conversão e comparação pública com/sem pets ainda não foram comprovados nesta máquina.

### Rollback

- Desligar `ANIME_PETS` remove o engine do storefront sem tocar catálogo ou banco.
- Reverter o commit desta rodada remove UI, APIs, arte e migrations preparadas; migrations remotas não são desfeitas automaticamente porque não foram aplicadas.

## Reconciliação Vercel/Supabase — 2026-12-11

Esta é a evidência mais recente desta execução e substitui os bloqueios externos descritos nas seções históricas acima.

### Vercel

- Projeto confirmado: `mdh-3d-store` (`prj_2r7sVOUhfP3FQpNE5Aoocyg5pXDo`), Node `24.x`, target `production`.
- O proprietário desativou `Require Verified Commits`, que estava cancelando os deployments antes do build.
- Deployment publicado: `dpl_CRvDAUGg7jKAMmrmE3TCfwRxAdM3`, estado `READY`, commit `9e87a7d1626a5865f946e6a20e0e6457cd84ca40`.
- `origin/main`, `HEAD` local e o metadata Git do deployment conferem no mesmo SHA.
- Domínios verificados e apontados ao projeto: `www.mdh3d.com.br`, `mdh3d.com.br` (redirect 307 para `www`) e `mdh-3d-store.vercel.app`.
- Smoke público: `/`, `/catalogo`, `/carrinho` e `/api/release` retornaram HTTP `200`; o release público retornou `9e87a7d1626a5865f946e6a20e0e6457cd84ca40`.

### Supabase

- Projeto confirmado: `jimhpbvmvhgkfrtprvfs` (`ACTIVE_HEALTHY`, `us-west-2`). O inventário contém dez tabelas públicas legadas, todas com RLS; as tabelas Prisma em PascalCase não existem nesse projeto.
- Aplicada `harden_rls_policy_targets` (`20261212025413`): as políticas das tabelas públicas agora são restritas a `authenticated` e usam `auth.uid()` inicializado uma vez.
- Criado o bucket privado `mdh-private-assets` (`public=false`) pela migration `mdh_storage_private_bucket` (`20261212025459`).
- A migration completa de policies de `storage.objects` foi tentada e rejeitada pelo papel conectado por falta de ownership da tabela; RLS de `storage.objects` já estava habilitado. Não foi feita elevação de privilégio nem alteração destrutiva.
- As migrations Prisma de catálogo, Project Studio, Smart Commerce, Market Intelligence, Content Studio e Anime Pets não foram enviadas a este Supabase porque seu schema não corresponde ao banco Prisma usado por `DATABASE_URL`; aplicá-las aqui quebraria as FKs e o runtime.

### Estado final

- Código publicado e produção estão alinhados pelo SHA de release.
- Dados existentes não foram apagados, preços ativos não foram alterados e nenhum gateway, WhatsApp ou mensagem foi acionado.
- Pendência externa isolada: o owner do Storage precisa aplicar as policies de `storage.objects` no painel SQL do projeto, caso uploads diretos autenticados pelo navegador sejam necessários; uploads server-side continuam protegidos pelo service role.

## MDH3D 4.3 — recuperação comercial local verificável — 2026-12-12

Esta seção registra somente a rodada executada agora. Ela não substitui a aprovação de produção e não declara os gates externos como concluídos.

### G0/G1 — evidência atual

- Produção responde `https://www.mdh3d.com.br/api/catalog/health` com `200`, `ok=true`, `configuredSource=static`, `servedSource=static`, `fallbackActive=false`, `publicCount=538`, `database.configured=false` e `database.connectable=false`.
- A configuração da Vercel ainda não possui `CATALOG_SOURCE`, `ANIME_PETS`, `PRICING_V2`, `MARKET_INTELLIGENCE`, `PROJECT_STUDIO` ou `CONTENT_STUDIO`; portanto não houve ativação silenciosa de módulos nem troca de fonte de preço.
- A identidade Prisma/Supabase continua não comprovada para o catálogo comercial. As tabelas legadas do projeto Supabase confirmado não são prova de que sejam o banco usado por `DATABASE_URL`; nenhuma migration comercial ou alteração de preço foi executada nesta rodada.
- O gate G1 permanece bloqueado até existir backup restaurado em ambiente isolado, contagens reconciliadas, schema comercial confirmado e teste de leitura/escrita reversível. O catálogo estático é contingência explícita, não fonte dinâmica definitiva.

### G2 — mudança perceptível nas rotas públicas

- A home real `/` recebeu a hierarquia de compra “Escolha com clareza. Leve algo único.”, sinais calculados a partir dos 538 produtos (`pronta entrega`, `personalizáveis`, Pix), CTA de catálogo e CTA de sob medida sem números fictícios.
- `/catalogo` agora exibe a nova hierarquia comercial, resumo real de itens publicados/pronta-entrega/personalizáveis e a mesma superfície visual premium.
- `/busca`, `/catalogo/[slug]`, `/carrinho` e `/checkout` passaram a marcar e utilizar a superfície pública `mdh-commerce-surface`, consolidando fundo grafite, contraste, bordas, foco de teclado, CTA âmbar e estados de hover sem neon excessivo.
- A camada visual foi adicionada em `app/experience.css` com responsividade para telas estreitas, área de toque preservada e `prefers-reduced-motion`; não foi introduzido WebGL, chamada de IA ou efeito que bloqueie a compra.
- Nenhuma avaliação, venda, escassez, desconto, prazo ou métrica foi inventada. Os valores exibidos são os dados atuais do catálogo estático.

### Verificação local reproduzível

- Build de produção local: `npm run build` terminou com `BUILD_EXIT=0`.
- `npm run typecheck`: `0`.
- `npm run lint:check`: `0`.
- `npm run validate:public-regressions`: passou com `538 produtos públicos ativos` e `11 jogos`.
- `npm run validate:industrial-ui`: passou.
- Servidor standalone ativo em `0.0.0.0:3000`; IP LAN detectado nesta máquina: `192.168.1.65`. Rotas `/`, `/catalogo`, `/busca`, `/carrinho` e `/checkout` retornaram `200` e contêm a nova marcação local.
- Smoke Playwright contra o build standalone em `http://192.168.1.65:3000`: `38 passed`, `0 failed`, `50.0s`, cobrindo home, catálogo, PDP, carrinho, checkout, APIs públicas, sitemap, robots e rotas protegidas.
- Uma tentativa anterior contra `next dev` não é aceite como evidência: o processo foi encerrado por `ERR_WORKER_OUT_OF_MEMORY` após os dois primeiros testes. O resultado válido é o smoke acima no servidor standalone, que é o modo usado para produção.

### Comparação com produção e estado de release

- Local contém `mdh-commerce-surface`, a nova copy e o sinal de catálogo; produção ainda não contém esses marcadores porque continua no deployment anterior confirmado pelo endpoint `/api/release`.
- Não houve commit, push, deploy Vercel ou migration Supabase nesta rodada. A produção permanece protegida até o diff ser revisado e o release ser autorizado.
- Para o próximo release: revisar o diff, criar commit rastreável, push para `origin/main`, aguardar deployment `READY`, conferir `/api/release` com o novo SHA e repetir smoke público antes de promover domínio.

### Gates ainda não aprovados

- G1: identidade/backup/restore/schema Prisma e fonte dinâmica única de catálogo/preço.
- G3: pesquisa real de 50 SKUs, três vendedores independentes por SKU elegível, lote aprovado e preço consistente no checkout.
- G4/G5: licenças comerciais de novos modelos, pets profissionais licenciados e MDH-01 com catálogo real.
- G6/G7/G8: Mercado Pago, SMTP, WhatsApp Coexistence, analytics real, axe/Lighthouse/CWV, RLS com usuários reais, rollback e aceite humano de produção.

### Correção final do preview LAN

- O primeiro acesso pelo IP LAN parecia produção porque a canonicalização de domínio redirecionava `192.168.1.65` para `www.mdh3d.com.br`; o middleware agora reconhece hosts privados RFC1918 como desenvolvimento local para essa finalidade.
- O build standalone também aplicava `upgrade-insecure-requests` e HSTS a assets HTTP da LAN, deixando a página sem CSS no navegador. `MDH_LOCAL_PREVIEW=true` desliga somente essas duas diretivas no preview; o build Vercel sem essa variável mantém HTTPS forçado e HSTS.
- O rate limit global agora não penaliza hosts privados do preview, evitando falsos `429` em smoke sequencial; rotas públicas em produção continuam limitadas.
- A versão final foi reconstruída com `MDH_LOCAL_PREVIEW=true`, servida em `0.0.0.0:3000` com `VERCEL_ENV=development` e conferida em `http://192.168.1.65:3000/`. O endereço `.69` não está atribuído a nenhuma interface desta máquina; os IPs detectados foram `192.168.1.65` e `192.168.56.1`.
- Comando reproduzível do preview: `$env:MDH_LOCAL_PREVIEW='true'; $env:VERCEL_ENV='development'; $env:HOSTNAME='0.0.0.0'; $env:PORT='3000'; npm run start`.
- Após essa correção: `npm run build` terminou `0`, `npm run typecheck` terminou `0`, `npm run lint:check` terminou `0`, e o smoke Playwright na LAN terminou `38 passed`, `0 failed`, `30.0s`.

## Release publicado — storefront premium — 2026-12-12

Esta seção atualiza o estado de publicação da rodada acima com evidência independente de GitHub, Vercel e domínio público.

### GitHub e Vercel

- Commit de aplicação: `9257ad1b1ca4ee27138b635707219b8df6ff3675` (`feat: publish premium commerce storefront`).
- `git ls-remote origin refs/heads/main` retornou o mesmo SHA; a árvore local estava limpa no momento do push.
- Deployment Vercel: `dpl_EMu3m5WMvRXZ397yiSpQpkzZDP2N`, projeto `mdh-3d-store`, alvo `production`, branch `main`, estado final `READY`.
- Preview canônico do deployment: `https://mdh-3d-store-i7d8yi6k3-markmathias.vercel.app`.
- O deployment foi iniciado pelo push do GitHub depois que a exigência de commit verificado foi desativada pelo proprietário; nenhum bypass de segurança adicional foi feito.

### Domínio público

- `https://www.mdh3d.com.br/api/release` respondeu `200` com `release=9257ad1b1ca4ee27138b635707219b8df6ff3675` e `branch=main`.
- `/` respondeu `200` e contém `Escolha com clareza` e `mdh-commerce-surface`.
- `/catalogo` respondeu `200` e contém `mdh-commerce-surface`.
- `/api/catalog/health` respondeu `200`, `ok=true`, `servedSource=static`, `fallbackActive=false`, `publicCount=538`, `database.configured=false` e `database.connectable=false`.
- Smoke Playwright público: `38 passed`, `0 failed`, exit `0`, contra `https://www.mdh3d.com.br`, cobrindo home, catálogo, PDP, carrinho, checkout, APIs, sitemap, robots e rotas protegidas.

### Supabase e rollback

- Nenhuma migration, alteração de tabela, bucket, variável, preço ativo, gateway ou WhatsApp foi executada nesta publicação.
- `CATALOG_SOURCE=database` permanece desligado; o catálogo estático preservado continua sendo a fonte pública verificada nesta release.
- Rollback aplicável: promover no Vercel o deployment anterior `bba902a842ae7f55e28c08a4cb4356d2ac779842` ou outro deployment `READY` identificado no histórico, sem reverter banco.
