---
name: nexora-infinite-matrix
description: Motor combinatório infinito da NEXORA.AI (>1.000 variações por nicho, seed crypto.randomUUID, histórico anti-repetição) para vídeo, narração e legenda em 10/15/20/30s. Use ao alterar variações, nichos, ganchos, CTAs, luzes, ângulos ou seeds.
---

# NEXORA Infinite Matrix

- **Banco:** `functions/api/prompts-database.js` — 14 nichos (13 + Universal), `LUZES`, `ANGULOS`, `MOVIMENTOS`, `GANCHOS_PTBR`, `CTAS_PTBR`; `variacaoPorSemente(seed, tomada, nicho)` e `contarCombinacoes(nicho)` (manicure = 460.800).
- **Seed:** o cliente cria `crypto.randomUUID()` por geração (`window.__nxVariationSeed`) e envia `variationSeed`. Vídeo/diretor usam a seed da geração (cenário/luz travados entre tomadas; ângulo/movimento por tomada). Roteiro e SEO recebem UUID novo a cada chamada.
- **Histórico:** o cliente envia `usedDirectionSignatures`, `usedCopyAngles`, `previousScripts` e `idsJaUsados`; o servidor evita repetir ângulo de copy e frases anteriores. Ao adicionar pools, manter o produto cartesiano > 1.000 por nicho.
- **Durações:** 10s=1 tomada de 8s, 15s=2, 20s=2, 30s=3; todas usam a mesma matriz.
- **Teste:** mesma seed ⇒ mesmo cenário/luz entre tomadas; seeds diferentes ⇒ vídeos diferentes.
