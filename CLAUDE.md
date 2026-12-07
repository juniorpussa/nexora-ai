## REGRA ABSOLUTA E INVIOLÁVEL DE EXECUÇÃO

Vale para qualquer agente (Claude Code, Elephant, Antigravity ou outro) que edite este repositório ou gere prompts:

1. **Ler antes de agir.** Antes de editar qualquer código ou gerar qualquer prompt, ler por completo: este `CLAUDE.md`, todos os arquivos de `./referencias-mestras/*` (dossiê `DOSSIE_SUPERPRODUCAO_NEXORA_9_16.md`, `DECUPAGEM_VIDEOS_REFERENCIA.md` — leitura obrigatória antes de qualquer alteração ou geração de vídeo — e `INDEX.md`) e todas as `.claude/skills/*/SKILL.md`. Os vídeos/PNGs de referência ficam fora do Git (em `../pacote-referencia`).
2. **Funções travadas — nunca alterar:** remoção de fundo `birefnet`; narração PT-BR (60 vozes); legendas dentro da zona segura de 72,5%; login, créditos, checkout e estorno automático; chaves `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **Travas físicas/visuais padrão-ouro dos vídeos de referência (sempre aplicar):**
   - fidelidade estrutural ao produto: contagem exata de componentes, nenhuma peça inventada, nada de "3 pernas", alças/membros duplicados ou geometria mutante; objeto rígido, sem morphing;
   - nunca fundo preto/recorte transparente enviado ao motor de vídeo: sempre RGB opaco ou cenário sólido/3D 720x1280;
   - gravidade real: produto apoiado firme em bancada plana ou seguro por mão humana; nunca equilibrado em ponta fina nem flutuando;
   - proibido "sacolinha", "carrinho" e "link abaixo" (prompts, roteiro, SEO, legendas), com filtro regex pós-geração na narração;
   - SEO: remover cercas ```json antes de `JSON.parse` (usar `parseLooseJson`); nunca exibir "JSON inválido";
   - as imagens de anúncio/prints servem só como ficha de texto/especificação, nunca como referência visual;
   - o dossiê é referência de qualidade, nunca lista fechada de produtos.

# NEXORA.AI — padrão do projeto

SaaS de vídeos 9:16 para TikTok Shop. Front: `index.html` + `nexora-cinema-ui.js`; back: Cloudflare Pages Functions em `functions/api/` (`generate.js`, `prompts-database.js`); trilhas reais em `tracks/` (62 faixas `veo-*`). Deploy: `git push origin main` → Cloudflare Pages. Nunca expor nem alterar `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Skills (carregar sob demanda, em `.claude/skills/`)
- `nexora-tiktok-antiban` — Manual de Blindagem (1 unidade, zero logos/preço/marca d'água, física, itens de precisão, 3 hashtags).
- `nexora-vision-director` — diretor Gemini 2.5 Flash, prompt de 6 blocos, roteiro PT-BR, cenário travado.
- `nexora-infinite-matrix` — combinatória >1.000/nicho, seed UUID, anti-repetição, 10/15/20/30s.
- `nexora-qa-gate` — checklist pré-deploy + auditoria 9,8/10 nos 5 pilares com regeração sem cobrar crédito.
- `video-reference-auditor` — extrai frames 1 fps + áudio dos vídeos de referência e regrava a decupagem em `referencias-mestras/`.
- `nexora-cost-router` — cache de links no Supabase, motor mais barato, trilhas locais.

## Regras fixas
- Vale para todos os produtos, nichos e durações; menor custo possível; preservar login, créditos, checkout, estorno automático, 60 vozes PT-BR e zona segura 72,5%.
- Rodar `nexora-qa-gate` (node --check em todos os JS e nos scripts do HTML) antes de cada commit/push.
