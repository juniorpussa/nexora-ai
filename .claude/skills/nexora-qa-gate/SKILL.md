---
name: nexora-qa-gate
description: Verificação obrigatória pré-deploy da NEXORA.AI (sintaxe, rotas Cloudflare Pages Functions, auditoria de código legado de vídeo, cache-busting). Use antes de qualquer commit/push.
---

# NEXORA QA Gate (antes de `git push origin main`)

1. **Sintaxe:** `node --check` em `functions/api/generate.js`, `functions/api/prompts-database.js`, `functions/api/*.js`, `nexora-cinema-ui.js`, `nexora-saas.js`, `tracks/catalog.js`; extrair cada `<script>` inline do `index.html` e checar também.
2. **Rotas Cloudflare Pages Functions:** cada arquivo em `functions/api/` exporta `onRequestPost`/`onRequestGet`/`onRequestOptions` conforme o uso; nenhum import quebrado (`prompts-database.js` deve exportar tudo que `generate.js` importa).
3. **Código legado de vídeo:** `grep -i "turntable|360 rotation|spinning in place"` — só pode restar o texto NEGATIVO do bloco 6 do prompt. Nenhum fluxo de vídeo pode exigir "6 ângulos"; a Galeria 6 Ângulos é só ferramenta opcional de imagem.
4. **Cache-busting:** `index.html` referencia `nexora-theme.css`, `nexora-saas.js` e `nexora-cinema-ui.js` com `?v=104` (subir o número a cada release).
5. **Preservados:** `tracks/` + `catalog.js` + `catalog.json`; variáveis do Cloudflare (`OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) nunca expostas nem alteradas; estorno automático de créditos; Importar Vídeo Pronto; Removedor de Fundo; 60 vozes PT-BR; zona segura 72,5%.
6. Só então: `git add`, `git commit`, `git push origin main` e conferir o deploy.

## Gate de blindagem TikTok Shop (nota mínima 9,8/10)
Auditoria em 5 pilares, cada um 0–10 (média ≥ 9,8 e nenhum pilar < 9; senão regerar até 2x com seed nova e correção no prompt, sem cobrar crédito de novo):
1. **Blindagem TikTok Shop:** zero marca/logo de terceiros, zero preço/desconto/selo, zero marca d'água nos 4 cantos, zero texto/legenda sintética, sem voz falada no clipe.
2. **Fidelidade do Produto:** 1 única unidade e cor, idêntico à imagem limpa.
3. **Física/Estabilidade:** nunca flutua nem se equilibra na ponta fina; apoio natural ou empunhadura.
4. **Anatomia:** 5 dedos naturais, sem deformação.
5. **Dinâmica/Retenção:** cortes secos, whip/punch zooms.
- Produtos de precisão milimétrica (cortador de unha, tips, alicate, pinça, lâmina): proibido simular corte/encaixe; apenas super-closes da construção real.
- Higiene do input: colagens, infográficos e fotos com várias unidades/cores são descartados; isolar 1 unidade antes de gerar cenas.
- Testar também: a mesma semente repete cenário/luz entre tomadas; sementes diferentes geram vídeos diferentes.
