---
name: nexora-vision-director
description: Diretor criativo em tempo real da NEXORA.AI (google/gemini-2.5-flash via OpenRouter) que lê a imagem limpa e gera cenário único travado, roteiro PT-BR e prompt de 6 blocos sob medida. Use ao mexer em veo_director, roteiros, legenda SEO, comentário fixado ou prompts de vídeo.
---

# NEXORA Vision Director

Código: `veoDirector`, `buildVeoSixBlockPrompt`, `generateNarrationScript` em `functions/api/generate.js`; modelos em `OPENROUTER_MODELS` (principal `google/gemini-2.5-flash`, com fallback).

## O que a visão devolve (JSON)
audience, identity (cada peça, cor, textura, proporção, sem marca), hand, surface (cenário real do nicho, base estável), 4–5 details reais, 3 hashtags, caption, pinnedComment. Sem templates engessados: o banco `prompts-database.js` só inspira.

## Prompt de 6 blocos (inglês, ordem fixa)
1. `Ultra-dynamic vertical 9:16 product showcase commercial for TikTok Shop aimed at [audience],`
2. `fast-paced commercial editing with rapid dry cuts, sharp whip zooms and punch zooms onto product details, crisp visual transitions,`
3. `[single unit description], completely unbranded with zero logos,`
4. `held firmly in a realistic human hand showing natural grip and five natural fingers, OR resting flat on its side / stable wide base on a [surface] — strictly never balanced upright on narrow tips and never floating,`
5. `showcasing 4-5 real macro structural details ..., NO complex mechanical actions like cutting nails, pouring liquids, or assembling small parts,`
6. `natural hand anatomy with five natural fingers per hand, sharp product consistency across every cut, no turntable spinning, no robotic 360 rotation, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos.`

## Roteiro PT-BR (psicologia)
Gancho magnético nos 2 primeiros segundos → contraste dor × alívio → prova de ergonomia/praticidade real → CTA para o carrinho laranja. ZERO preço. Tamanho: 10s≈205 chars, 15s≈308, 20s≈410, 30s≈615.

## Cenário único travado
Mesmo cenário e luz em todas as tomadas do vídeo (derivados da seed da geração); só ângulo e movimento mudam por tomada.
