---
name: nexora-cost-router
description: Otimização de custo da NEXORA.AI — cache de links TikTok Shop no Supabase por product_id, motores de vídeo por custo/segundo e reaproveitamento das 62 faixas veo-* locais. Use ao mexer em motores de vídeo, scrapers, cache ou trilhas.
---

# NEXORA Cost Router

1. **Cache de links:** `fetchProductLink` consulta `tiktok_link_cache` (Supabase, chave `product_id`, TTL 30 dias) antes de Apify/ScraperAPI/Jina e grava após sucesso. Falha ou tabela ausente = segue sem cache. Criar a tabela com `supabase/tiktok_link_cache.sql` (acesso só via service role).
2. **Motor de vídeo (ordem por custo/segundo):** HOJE implementado: `fal-ai/veo3.1/lite` → `veo3.1/fast` (`VIDEO_ENGINE_CHAINS`). Candidatos possivelmente mais baratos (MiniMax Hailuo 2.3 Fast, Seedance 1.5 Pro via fal.ai/OpenRouter/Replicate) só entram na cadeia após validar endpoint, preço e qualidade (nota ≥ 9,8) e conforme as chaves configuradas; preços em `CLIP_COST_USD_PER_SEC_DEFAULT` (ajustável por `FAL_CLIP_COSTS_JSON`).
3. **Duração sem custo extra:** 10s=1 tomada, 15s=2, 20s=2, 30s=3; regeração da auditoria não cobra crédito (`auditRetry`, máx. 2).
4. **Trilhas:** usar as 62 faixas `tracks/veo-*.mp3` (custo zero) — nunca gerar música por IA; `selecionarMelhorTrilha` e o seletor do `nexora-cinema-ui.js` priorizam a categoria `veo`.
5. **Visão/LLM:** `google/gemini-2.5-flash` (barato) com fallback em cascata; diretor chamado 1x por vídeo.
