---
name: nexora-tiktok-antiban
description: Regras do Manual de Blindagem Anti-Banimento TikTok Shop para a NEXORA.AI (1 unidade limpa, zero logos/preços/selos/marcas d'água/legendas sintéticas, física realista, itens de precisão, 3 hashtags). Use ao criar/alterar prompts, auditorias, SEO ou qualquer geração de imagem/vídeo.
---

# NEXORA TikTok Anti-Ban

## Higiene do input
- Usar 1 única unidade e 1 única cor, produto isolado. Colagens, infográficos, setas, textos CN/EN, selos de marketplace e fotos com várias unidades/cores são descartados; isolar com `fal-ai/flux-pro/kontext` ANTES de gerar ângulos ou cenas.

## Proibido em qualquer geração
- Logos/marcas registradas de terceiros (no produto e em objetos secundários).
- Preços, descontos, selos, marcas d'água (4 cantos), texto/legenda sintética, voz falada no clipe (`no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos`).
- Rotação robótica/turntable/360°; produto flutuando ou equilibrado na ponta fina.
- Preço, escassez falsa e promessas enganosas na narração e na legenda.

## Física e anatomia
- Apoio natural: deitado de lado / base larga numa superfície real do nicho, ou empunhadura firme com 5 dedos naturais.

## Produtos de precisão (cortador de unha, tips, alicate, pinça, tesoura, lâmina, estilete)
- Proibido simular corte/encaixe/fechamento (a IA deforma o objeto). Só super-closes da construção real: materiais, disco numerado, lâmina, acabamento. Código: `ehProdutoDePrecisao` / `CLAUSULA_PRECISAO` em `functions/api/prompts-database.js`.

## Publicação
- Exatamente 3 hashtags do nicho, do MENOR para o MAIOR volume de busca, sem spam (#fyp, #viral). Código: `finalThreeHashtags` em `functions/api/generate.js`.
