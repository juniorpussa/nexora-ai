---
name: nexora-cinema-director
description: Manual de Blindagem TikTok Shop + Padrão Ouro Vídeo 2 (nota mínima 9,8/10) para o pipeline Veo 3.1 da NEXORA.AI. Use ao mexer em prompts de vídeo, diretor comercial IA, auditoria com regeração, cenários por nicho ou trilhas.
---

# NEXORA Cinema Director — Blindagem TikTok Shop + Padrão Ouro Vídeo 2 (≥ 9,8/10)

Vale para TODOS os produtos, nichos e durações (10/15/20/30s), com o menor custo.

## Proibições absolutas (no pipeline de vídeo)
- Rotação em eixo / turntable / giro 360° robótico / "spinning in place" — nunca pedir; só aparecem como NEGATIVO no bloco 6.
- Produto equilibrado em ponta fina ou flutuando.
- Simulação mecânica complexa: cortar unhas, despejar líquidos, encaixar peças pequenas.
- Qualquer marca d'água, logo, texto na tela, legenda queimada ou voz falada no clipe do Veo.
- Mais de 1 unidade ou 1 cor do produto; colagens, setas, selos chineses/promocionais na imagem hero.

## Exigências
- **Imagem hero:** 1 única unidade, 1 única cor, limpa via `fal-ai/flux-pro/kontext` quando necessário. Os "6 Ângulos" são só ferramenta opcional de imagem.
- **Cenário real contextual do nicho:** bancada de manicure com esmaltes desfocados, cozinha gourmet, painel automotivo, mesa tech, etc. (banco em `functions/api/prompts-database.js`).
- **Apoio físico seguro:** mão humana realista com 5 dedos naturais OU produto deitado de lado / base larga estável.
- **Edição dinâmica:** `rapid dry cuts`, `whip zooms`, `punch zooms`.

## Prompt de 6 blocos (inglês, nesta ordem, texto base fixo)
1. `Ultra-dynamic vertical 9:16 product showcase commercial for TikTok Shop aimed at [niche target audience],`
2. `fast-paced commercial editing with rapid dry cuts, sharp whip zooms and punch zooms onto product details, crisp visual transitions,`
3. `[exact single unit description, color, finish and proportions], completely unbranded with zero logos,`
4. `held firmly in a realistic human hand showing natural grip and five natural fingers, OR resting flat on its side / stable wide base on a [authentic contextual niche surface] — strictly never balanced upright on narrow tips and never floating,`
5. `showcasing 4-5 real macro structural details, metallic/matte textures and ergonomics through dynamic camera angles — strictly NO complex mechanical actions like cutting nails, pouring liquids, or assembling small parts,`
6. `natural hand anatomy with five natural fingers per hand, sharp product consistency across every cut, no turntable spinning, no robotic 360 rotation, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos.`

## Auditoria e regeração
5 pilares por tomada (nota 0–10): sem marca d'água, fidelidade ao produto, física/gravidade real, 5 dedos, ritmo dinâmico. Média < 9,8 ou qualquer pilar < 9 → regerar até 2x com seed nova e correção do pilar no prompt (sem cobrar crédito de novo); entregar a melhor nota.

## Motores
Econômico (padrão): `fal-ai/veo3.1/lite/image-to-video` → fallback `fast` sem áudio, 9:16, 8s. Cinema Nativo: `fast` com `generate_audio:true`. 10s=1 tomada, 15s=2, 20s=2, 30s=3; mesmo cenário travado.
