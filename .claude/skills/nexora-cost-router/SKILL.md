---
name: nexora-cost-router
description: Otimização de custo da NEXORA.AI — cache de links TikTok Shop no Supabase por product_id, motores de vídeo por custo/segundo e reaproveitamento das 62 faixas veo-* locais. Use ao mexer em motores de vídeo, scrapers, cache ou trilhas.
---

# NEXORA Cost Router

1. **Cache de links:** `fetchProductLink` consulta `tiktok_link_cache` (Supabase, chave `product_id`, TTL 30 dias) antes de Apify/ScraperAPI/Jina e grava após sucesso. Falha ou tabela ausente = segue sem cache. Criar a tabela com `supabase/tiktok_link_cache.sql` (acesso só via service role).
2. **Motor de vídeo (ordem por custo/segundo):** padrão `h3-max` = `minimax/h3-max/reference-to-video` (US$ 0,05/s; Hero PNG + Ângulo 2 em `reference_image_urls`) → `minimax/h3-max/image-to-video` → `fal-ai/veo3.1/lite`; opção `kling-2.6` = `fal-ai/kling-video/v2.6/pro/image-to-video` (US$ 0,07/s, `generate_audio:false`, `start_image_url`, duração "5"). TETO: `MAX_CLIP_USD_PER_SEC = 0.10` — `allowedClipChain` remove do servidor qualquer modelo acima disso (Seedance 2.5, Veo 3 Fast, Sora). Preços em `CLIP_COST_USD_PER_SEC_DEFAULT` (ajustável por `FAL_CLIP_COSTS_JSON`).
3. **Duração sem custo extra:** 10s=1 tomada, 15s=2, 20s=2, 30s=3; regeração da auditoria não cobra crédito (`auditRetry`, máx. 2).
4. **Trilhas:** usar as 62 faixas `tracks/veo-*.mp3` (custo zero) — nunca gerar música por IA; `selecionarMelhorTrilha` e o seletor do `nexora-cinema-ui.js` priorizam a categoria `veo`.
5. **Visão/LLM:** `google/gemini-2.5-flash` (barato) com fallback em cascata; diretor chamado 1x por vídeo.
