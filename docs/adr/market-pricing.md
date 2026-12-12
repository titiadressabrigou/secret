# ADR: Market Intelligence como evidência do Pricing Engine PRO

- **Status:** aceito para implementação incremental em dry-run
- **Data:** 2026-12-11
- **Escopo:** MDH3D 4.0 / G2

## Decisão

O MDH Market Intelligence não terá um segundo motor de preço. Ele produzirá observações comparáveis, evidência e decisões de simulação que passam pelo `src/lib/pricing/batch-service.ts` e pelo Pricing Engine PRO já existente.

O valor recomendado será calculado em centavos inteiros:

1. reunir pelo menos três vendedores independentes com produto, material, dimensões, quantidade, frete e data comparáveis;
2. calcular a mediana `M` somente de observações válidas e recentes;
3. propor a faixa `[M - 200, M - 100]`;
4. aplicar `max(alvo, pisoDoPricingEngine)`;
5. retornar `SEM_COMPARAVEL` quando a evidência for insuficiente;
6. retornar `CONFLITO_MARGEM` quando o piso superar `M - 100`;
7. nunca publicar alteração automaticamente.

Observações guardam origem, vendedor/merchant, momento, variante, material, dimensões, quantidade, preço, moeda, frete, validade, hash e confiança. O hash serve para deduplicação; não substitui verificação de origem.

## Limites

- Não fazer scraping de login, CAPTCHA ou fonte que proíba a coleta.
- Não inventar vendedor, preço, disponibilidade, avaliação ou licença.
- CSV/entrada manual assinada é o fallback para fonte sem API.
- Pesquisa de modelos 3D fica separada de preço: licença física/digital e duplicidade precisam ser validadas antes de qualquer rascunho.
- A decisão fica em `DRAFT/PENDING_APPROVAL`; apenas um administrador autorizado pode aprovar um lote e a publicação segue a mesma validação de margem.

## Consequências

- O primeiro patch pode ser testado sem banco remoto, com fixtures sintéticas explicitamente marcadas como teste.
- O armazenamento persistente e as filas exigem migration aditiva, backup e homologação Supabase identificada.
- O rollback é a rejeição/versão anterior do lote; pedidos existentes mantêm snapshots históricos.

## Base técnica consultada

- Context7 `/vercel/next.js`, documentação de Route Handlers e revalidação on-demand.
- Context7 `/supabase/supabase`, documentação de migrations e RLS.
- Context7 `/prisma/web`, documentação de transações interativas e valores monetários.

Essas fontes orientam a forma de integrar o próximo patch; não são prova de que qualquer integração externa está configurada neste ambiente.
