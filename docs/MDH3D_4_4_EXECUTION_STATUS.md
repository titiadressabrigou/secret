# MDH3D 4.4 — Status de execução verificável

Atualizado em 2026-12-12. Este relatório registra implementação, teste, homologação e produção separadamente. Fonte de requisitos: contrato 4.4 enviado nesta conversa; o arquivo `MDH3D_4_4_PROMPT_FULL_STACK_CODEX.md` não existe na raiz deste checkout.

## Repositório, dados e segurança

- Checkout: `M:\loja\mdh3d`; branch local/remota `codex/mdh3d-44-continuity`; base e `main` confirmada: `ff0275bf5866fe66792a5adedfe88fd921ec5c5c`.
- A branch remota foi criada no SHA-base para configurar Preview isolado. Ainda não contém o commit desta candidata; nenhum deployment foi criado.
- Produção anteriormente confirmou o SHA-base. Nenhuma migration remota, alteração de preço, promoção ou configuração de produção foi feita.
- Supabase `jimhpbvmvhgkfrtprvfs` respondeu `ACTIVE_HEALTHY`; consulta somente leitura encontrou 8 migrations e 10 tabelas públicas com RLS, incluindo esquema legado de pedidos/orçamentos. Isso não comprova compatibilidade com o schema comercial Prisma.
- Prisma remoto permanece não identificado: `DATABASE_URL`/`DIRECT_URL` e host não foram expostos nem validados; o `P1001` anterior em `127.0.0.1:5432` não comprova conexão comercial. Fallback implícito para localhost foi removido.
- Antes do push, foram criados oito overrides de Preview restritos somente a esta branch: `DATABASE_URL`, token de Blob, `EDGE_CONFIG`, segredo webhook Mercado Pago e três variáveis WhatsApp ficam vazios; `CATALOG_SOURCE=static`. Production e os valores genéricos das demais branches não foram alterados. Verificação retornou os oito nomes no escopo correto, sem ler valores.
- O arquivo raiz do contrato 4.4 está ausente; não afirmo tê-lo lido. O texto integral do contrato foi fornecido pelo proprietário na conversa e guiou esta execução.

## Gates

| Gate | Estado | Evidência verificável | Falta para avançar |
| --- | --- | --- | --- |
| G0 — baseline | TESTED | `main`/produção na base confirmada; baseline isolado capturado em 40 combinações (8 rotas × 5 viewports), sem respostas diferentes de 200. | Capturas correspondentes da candidata no build final e comparação visual. |
| G1 — Prisma/dados | BLOCKED | `prisma:validate` e `prisma:generate` passam sem banco; teste confirma falha clara sem configuração. Schema remoto Supabase foi inspecionado em leitura. | Conexões de homologação `DATABASE_URL` e `DIRECT_URL`, identidade do banco comercial, backup/restauração isolados e schema reconciliado. Nenhuma migration remota aplicada. |
| G2 — storefront | IN_PROGRESS | Homepage, catálogo, busca, coleções, PDP, carrinho, checkout e suporte; filtros/paginação server-side (18 por página), quick view, categorias e projeção pública sem campos de custo/margem. E2E integral passou; axe 12 combinações desktop/mobile com 0 violações; Lighthouse 5 rodadas por rota. | Capturas atuais da candidata; favoritos permanecem locais; personalização e compra/pagamento de ponta a ponta não homologados; aprovação visual do proprietário. |
| G3 — market/pricing | IN_PROGRESS | CSV/JSON inclui 50 SKUs reais; pesquisa individual documentada para 10, com fontes e decisão de comparabilidade. Apenas 1 SKU reuniu 3 referências próximas, ainda com diferenças; 0 SKUs elegíveis para alteração. | 40 SKUs ainda sem pesquisa individual; custos completos, comparáveis independentes e aprovação administrativa ausentes. Nenhum preço ativo foi alterado. |
| G4 — discovery/licenças | IN_PROGRESS | 10 oportunidades pesquisadas com declaração pública de permissão comercial; 4 condicionais e 4 excluídas. Cruzamento nominal/por uso com catálogo. | Meta de 30 não atingida; geometria, licença arquivada, arquivo, impressão, custo e cadastro não homologados. Nenhum produto novo foi publicado. |
| G5 — pets/MDH-01 | IN_PROGRESS | AnimePetEngine teve correções de pausa/aba oculta/reduced-motion; E2E direcionado passou 2/2. Candidatos de sprites e licenças documentados em `reports/mdh44/research/anime-pet-license-candidates.md`. | Nenhum ativo profissional foi adquirido/baixado/licenciado; engine não homologado em todos os gestos/dispositivos; MDH-01 não passou benchmark de 50 perguntas nem homologação real. |
| G6 — operação/CI | IN_PROGRESS | Três causas reais de workflows reprovados identificadas nos logs; runner e sequência build→E2E ajustados sem retirar gates. Suíte local atual: 98 passed, 7 skipped (105 total). | Workflows remotos ainda não reexecutados; estoque persistente, pagamentos, SMTP, WhatsApp e pedido real não homologados. |
| G7 — performance/aquisição | IN_PROGRESS | 20 referências públicas, 12 roteiros originais, 3 planos de captação e revisão SEO/AEO em `reports/mdh44/research/g7-marketing-seo.md`. 5 medições Lighthouse por rota em laboratório. | Não há filmagem própria identificada nem vídeo publicado; sem Search Console/analytics de campo. Corrigir inconsistências de copy/alegações de mercado apontadas no relatório. |
| G8 — release | IN_PROGRESS | Branch remota e variáveis seguras desta branch prontas; produção intacta. | Commit/push, Vercel Preview READY, smoke, endpoint `/api/release` no SHA final e screenshots da candidata. Não promover a produção. |

## Verificações locais

- `npm test -- --reporter=line` — PASS: 98 passed, 7 skipped (1m 18s).
- `npm run prisma:validate` — PASS; `npm run prisma:generate` — PASS após pausar os servidores que compartilhavam a DLL por junction.
- `npm run typecheck`, `npm run lint:check` — PASS.
- `npm run security:validate-patched-dependencies` e `npm run security:audit:production` — PASS; audit de produção sem vulnerabilidades reportadas.
- `npm run security:scan-secrets` — PASS: 0 findings novos de alta confiança; 64 achados históricos herdados permanecem fora desta alteração.
- `npm run test:images` — PASS: 538 produtos públicos; `npm run validate:assets:fs` — PASS: 248 assets.
- axe — PASS em 12 combinações de rota/viewport: 0 violações; skip link/teclado verificados.
- Lighthouse (laboratório, 5 rodadas por rota; não são Core Web Vitals p75 de usuários): baseline → candidata: homepage performance 70→81 e LCP 5039→4961 ms; categoria 100→79 e LCP 1217→5593 ms com grande variação; PDP 95→99 e 1892→1885 ms; catálogo 69→100 e 4317→1210 ms; checkout 89→89 e 3632→3622 ms. A candidata melhora catálogo, mantém PDP e não atinge LCP ≤2,5 s na homepage/checkout; categoria está instável e precisa nova medição.
- Rotas `/`, `/catalogo`, `/carrinho`, `/checkout`, `/api/release` responderam 200 na candidata local; LAN `192.168.1.68:3000` respondeu 200. Endpoint ainda refletia SHA-base antes do commit. A geração Prisma exigiu pausar os servidores; ambos estão temporariamente parados até rebuild e serão reiniciados ao final.
- `git diff --check` — PASS.

## Evidências e próximos estados

- Comparação baseline: `reports/mdh44/visual/baseline-final/manifest.json`; screenshots correspondentes em `reports/mdh44/visual/baseline-final/`.
- Pesquisa de mercado: `reports/mdh44/market/market-evidence-50.csv` e `.json`; somente 10 SKUs têm pesquisa individual até agora.
- Pesquisa de novos produtos, sprites e marketing: diretório `reports/mdh44/research/`.
- Relatórios de cinco medições: `reports/mdh44/lighthouse-repeats/baseline/summary.md` e `reports/mdh44/lighthouse-repeats/candidate-final/summary.md`.
- Segredos comerciais e banco de produção não foram usados nos testes Preview; pagamentos, WhatsApp e Blob estão desligados no escopo desta branch.
- Preview ainda não existe. G8 só será marcado `STAGING_VERIFIED` após READY, smoke remoto e `/api/release` confirmar exatamente o SHA implantado. Produção exige aprovação separada.
