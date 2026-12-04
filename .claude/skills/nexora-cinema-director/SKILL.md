---
name: nexora-cinema-director
description: Manual de Blindagem Anti-Banimento TikTok Shop + engenharia de prompts (6 blocos) e DNA do Vídeo 2 (nota mínima 9,8/10) para o pipeline Veo 3.1 da NEXORA.AI. Use ao mexer em prompts de vídeo, diretor comercial IA, auditoria pré-entrega, legendas/hashtags ou trilhas.
---

# NEXORA Cinema Director — Blindagem TikTok Shop + DNA do Vídeo 2

Nota mínima de entrega: **9,8/10**. Regra universal: vale para TODOS os produtos, nichos e durações (10/15/20/30s), sem caixas fixas que distorçam o produto, com o menor custo.

## 1. Higiene da imagem de referência
- Usar **1 única imagem/PNG limpa** do produto isolado (1 unidade, 1 cor).
- Descartar/limpar colagens, setas, diagramas, textos em inglês/chinês e selos de marketplace via `fal-ai/flux-pro/kontext` antes de gerar vídeo.
- Os "6 Ângulos 3D" são ferramenta MANUAL opcional (aba Imagens); nunca bloqueiam nem encarecem o vídeo.

## 2. Arquitetura modular obrigatória do prompt (inglês, 6 blocos, nesta ordem)
1. **Formato e Público-Alvo:** "Ultra-dynamic vertical 9:16 product showcase commercial for TikTok Shop aimed at [target audience]".
2. **Dinâmica, Ritmo e Áudio:** "fast-paced editing with rapid dry cuts, sharp whip zooms and punch zooms onto product details, crisp visual effects and punchy sound effects, driving high-energy upbeat soundtrack".
3. **Identidade Física do Produto:** cada peça visível, cor, textura, proporções e acabamento (4–5 detalhes técnicos reais). Proibido qualquer logotipo/marca registrada no produto e em objetos secundários.
4. **Gravidade, Apoio e Física:** "always held steadily in a [natural hand] or resting flat on its side / stable base on a [contextual niche surface] — never standing upright on narrow tips and never floating".
5. **Escopo de Demonstração Segura (ZERO alucinação mecânica):** foco 100% em close-ups estruturais reais, brilho e ergonomia. PROIBIDO simular mecânica complexa em que a IA deforma o item (inserir/cortar unhas, despejar líquidos, encaixar peças milimétricas).
6. **Anatomia e Blindagem Negativa:** "Natural hand anatomy with five natural fingers per hand, sharp product consistency, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos."

## 3. Auditoria pré-entrega (5 pilares)
1. Sem marca d'água/logo nos cantos. 2. Fidelidade ao produto. 3. Física/gravidade real. 4. Cinco dedos naturais. 5. Ritmo dinâmico.
Reprovou em qualquer pilar → regerar a tomada (estorno automático de créditos em caso de falha de API).

## 4. Legenda e hashtags blindadas
- Gerar na interface e no SEO **exatamente 3 hashtags**, ordenadas do **menor para o maior volume de busca** (nicho → categoria → ampla).
- Sem spam, sem promessas enganosas, sem preço na fala; legenda na zona segura (72,5% da altura).

## 5. Motores e custo (Veo 3.1 via FAL_KEY)
- Padrão econômico: `fal-ai/veo3.1/lite/image-to-video` (fallback `fast` com `generate_audio:false`), 9:16, 8s; áudio = trilha real de `tracks/` + whoosh + narração PT-BR com auto-ducking.
- Cinema Nativo: `fal-ai/veo3.1/fast/image-to-video` com `generate_audio:true` (trilha+SFX sem fala) + ducking na narração.
- Duração: 10s = 1 tomada (velocidade 0,85–0,90x); 15s = 2 tomadas; 20s/30s = 2–3 tomadas, mesmo cenário travado, corte seco nas batidas.
