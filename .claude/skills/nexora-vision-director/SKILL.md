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
Gancho magnético nos 2 primeiros segundos → contraste dor × alívio → prova de ergonomia/praticidade real → Fecho final direto de TikTok Shop com SACOLINHA ou benefício (ex.: "Garanta o seu direto na sacolinha aqui embaixo!" ou "Garanta o seu e tenha acabamento profissional em casa!"); PROIBIDO "link abaixo", "link na bio", "carrinho laranja", "sacolinha laranja" e falsa escassez; não repetir na CTA expressões da abertura (ex.: "em segundos").: "em segundos"). Mínimo de 1 plano de uso prático real (10s) e 2 (15s+) com mão humana usando o produto. ZERO preço. Tamanho: 10s≈205 chars, 15s≈308, 20s≈410, 30s≈615.

## Universo travado, micro-ambiente variável por corte
- **Travado (identidade):** o produto da Hero PNG — forma, cor, peças, proporções — é idêntico em todos os cortes (bloco PRODUCT LOCK). Zero troca de produto, zero fundo cinza liso, gravidade natural (deitado/base larga em repouso, ou empunhado em uso).
- **Âncora do vídeo:** o cenário do diretor (`singleUnifiedStudioScene`/`lockedEnvironmentPrompt`) define só o universo, a paleta e o clima do nicho.
- **Variável por corte (1,5–2,0s):** enquadramento/câmera E micro-ambiente 3D mudam a cada tomada dentro do mesmo nicho, como nas superproduções de referência: `frontal_hero` = plano aberto na bancada iluminada; `lateral_detail` = superfície brilhante com reflexo comercial; `macro_closeup` = macro com luz de estúdio e bokeh; `ergonomic_demo` = ambiente real de uso; `elevated_reveal` = vista elevada; `low_angle_orbit` = contra-plongée com reflexo. Variantes vêm de `CENARIOS_NICHO[nicho].cenarios` (índice muda por tomada). Implementação: `microByRole`/`sceneSet` em `functions/api/generate.js`.

## 5 Hard Constraints + 7 camadas do prompt de clipe
- **HC1 Fidelidade/Perfil oposto:** Ângulo 2 = vista traseira-lateral 135°–180° (`opposite rear-side 3/4 profile view…`), 1 unidade isolada; produto rígido e estático — NUNCA gira como pião, só a câmera (ou a mão humana) se move.
- **HC2 Modo limpo:** prompt de vídeo sem legenda/gibberish/marca d'água/preço/voz; "9:16" só como parâmetro `aspect_ratio`, nunca no texto. Toggle de legenda desligado = mp4 sem legenda queimada.
- **HC3 Zero efeito IA:** sem anéis neon, raios, partículas, flares, contorno branco, hexágono/retângulo/círculo luminoso nem motion blur destrutivo; luz natural de estúdio/bancada apenas.
- **HC4 Movimento contínuo:** cortes de 1,4–2,0s cobrindo 100% do áudio, sem frame congelado.
- **HC5 Demonstração + fecho:** ≥1 plano (10s) / ≥2 (15s+) com mão de 5 dedos usando o produto; fecho com sacolinha/benefício (nunca "link abaixo") sem repetir expressão da abertura.
- **Camadas:** 1 sujeito/geometria · 2 ação/demonstração · 3 câmera · 4 cenário/luz · 5 ritmo/continuidade · 6 Clean Mode Lock · 7 negativo blindado (≤900 chars).
