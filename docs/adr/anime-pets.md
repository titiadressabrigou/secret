# ADR — AnimePetEngine com direitos verificáveis

Data: 2026-12-11
Status: implementado localmente, flag de produção desligada

## Decisão

Usar três personagens originais em SVG, criados para a MDH3D, como primeira biblioteca do `AnimePetEngine`: Mochi, Kira e Byte. Eles não reproduzem franquias, não dependem de download externo e ficam registrados com `ORIGINAL_MDH`. A camada só pode ser ativada por `ANIME_PETS=true` e por configuração administrativa persistida.

O engine usa Pointer Events, CSS transforms, `requestAnimationFrame` e uma máquina de estados pequena. Não usa Three.js, chamadas de IA ou Supabase para comportamentos comuns. A preferência do cliente fica em `localStorage`.

## Pesquisa de ativos externos

- A documentação oficial do Unity Asset Store exige que o fornecedor tenha os direitos necessários para distribuir o asset e prevê EULA próprio; encontrar um asset em uma loja não é prova suficiente de que a MDH3D possa redistribuí-lo em um site público: <https://unity.com/legal/provider> e <https://unity.com/legal/as-terms>.
- Um pacote de sprites anunciado como CC0 foi encontrado em <https://riclmbr.itch.io/pixel-anime-characters-150-animated-sprites-48x48>. Ele permanece apenas como candidato de pesquisa; não foi baixado, incorporado ou publicado antes de uma conferência de licença, origem, integridade do pacote e adequação ao uso web.
- Resultados de marketplaces com a frase “commercial use” não foram tratados como autorização geral. O cadastro administrativo exige URL da origem, URL da licença, evidência textual e revisão humana antes de `APPROVED`.

## Guardrails comerciais

- Máximo inicial de três pets em ponteiro fino e um em toque.
- Pets não aparecem em checkout, pagamento, login, cadastro, conta, admin, orçamento, personalização ou rastreio.
- Container não captura ponteiro; apenas o botão efetivo do personagem captura clique/arraste.
- `prefers-reduced-motion`, pausa, ocultação, tamanho e seleção persistem localmente.
- Produtos, preço, estoque, frete, checkout e MDH-01 permanecem independentes.
- Ativos externos começam como `DRAFT/PENDING_REVIEW`; aprovação exige `ORIGINAL_MDH` ou `VERIFIED`.

## Rollback

Desligar `ANIME_PETS`, desabilitar `AnimePetSettings` ou reverter o componente dinâmico. Nenhuma migration remota foi aplicada nesta implementação.
