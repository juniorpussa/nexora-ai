# NEXORA.AI — padrão do projeto

SaaS de vídeos 9:16 para TikTok Shop. Front: `index.html` + `nexora-cinema-ui.js`; back: Cloudflare Pages Functions em `functions/api/` (`generate.js`, `prompts-database.js`); trilhas reais em `tracks/` (62 faixas `veo-*`). Deploy: `git push origin main` → Cloudflare Pages. Nunca expor nem alterar `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Skills (carregar sob demanda, em `.claude/skills/`)
- `nexora-tiktok-antiban` — Manual de Blindagem (1 unidade, zero logos/preço/marca d'água, física, itens de precisão, 3 hashtags).
- `nexora-vision-director` — diretor Gemini 2.5 Flash, prompt de 6 blocos, roteiro PT-BR, cenário travado.
- `nexora-infinite-matrix` — combinatória >1.000/nicho, seed UUID, anti-repetição, 10/15/20/30s.
- `nexora-qa-gate` — checklist pré-deploy + auditoria 9,8/10 nos 5 pilares com regeração sem cobrar crédito.
- `nexora-cost-router` — cache de links no Supabase, motor mais barato, trilhas locais.

## Regras fixas
- Vale para todos os produtos, nichos e durações; menor custo possível; preservar login, créditos, checkout, estorno automático, 60 vozes PT-BR e zona segura 72,5%.
- Rodar `nexora-qa-gate` (node --check em todos os JS e nos scripts do HTML) antes de cada commit/push.
