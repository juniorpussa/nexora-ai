## REGRA ABSOLUTA E INVIOLÁVEL DE EXECUÇÃO

Vale para qualquer agente (Claude Code, Elephant, Antigravity ou outro) que edite este repositório ou gere prompts:

1. **Ler antes de agir.** Antes de editar qualquer código, alterar prompts ou gerar qualquer vídeo, ler por completo: este `CLAUDE.md`, todos os arquivos de `./referencias-mestras/*` — **obrigatoriamente** `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md`, `DOSSIE_SUPERPRODUCAO_NEXORA_9_16.md` e `INDEX.md` — e todas as `.claude/skills/*/SKILL.md` (incluindo `video-reference-auditor`). Os vídeos/PNGs de referência ficam fora do Git (em `../pacote-referencia`).
2. **Funções travadas — nunca alterar:** remoção de fundo `birefnet`; narração PT-BR (60 vozes); legendas dentro da zona segura de 72,5%; login, créditos, checkout e estorno automático; chaves `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **Travas físicas/visuais padrão-ouro dos vídeos de referência (sempre aplicar, conforme `DECUPAGEM_VIDEOS_REFERENCIA.md`):**
   - fidelidade estrutural ao produto: contagem exata de componentes, nenhuma peça inventada, nada de "3 pernas", alças/membros duplicados ou geometria mutante; objeto rígido, sem morphing; proibido micro-textos/glifos alucinados em macro;
   - cadência cinematográfica validada em 10s (4 fases progressivas): Abertura Hero `0.0–1.5/2.0s` (centralizado na zona segura vertical 20%–80%, ocupando 35%–55% do quadro, push-in firme) → Leitura 3D `1.5/2.0–4.0/4.5s` (corte seco para perfil 3/4 lateral + órbita suave) → Macro Extremo `4.0/4.5–6.0s` (lente 100mm ocupando 75%–95% com micro-glide e bokeh raso) → Prova de Uso / Hero Contínuo `6.0–10.0s` (3–4s contínuos com mão em ação funcional real ou retorno ao hero em slow push-in/dolly-out, **nunca** frame congelado);
   - iluminação comercial limpa em 3 pontos: softbox frontal/superior neutra + luz lateral/contraluz escultórica natural + sombra de contato aterrada em superfície tátil real; nunca fundo preto/recorte transparente enviado ao motor de vídeo (sempre RGB opaco ou cenário sólido/3D 720x1280);
   - gravidade real e anatomia funcional: produto apoiado firme em bancada plana ou seguro por mão humana de 5 dedos em ação prática compatível com o produto (proibido gesto de mão ociosa/sem função, equilibrar em ponta fina ou flutuar); nunca interpolar dois ângulos com quiralidade espelhada numa mesma órbita contínua;
   - proibido "sacolinha", "carrinho" e "link abaixo" (prompts, roteiro, SEO, legendas), com filtro regex pós-geração na narração;
   - SEO: remover cercas ```json antes de `JSON.parse` (usar `parseLooseJson`); nunca exibir "JSON inválido";
   - as imagens de anúncio/prints servem só como ficha de texto/especificação, nunca como referência visual;
   - o dossiê e a decupagem são referências de padrão cinematográfico/comercial, nunca lista fechada de produtos.

# NEXORA.AI — padrão do projeto

SaaS de vídeos 9:16 para TikTok Shop. Front: `index.html` + `nexora-cinema-ui.js`; back: Cloudflare Pages Functions em `functions/api/` (`generate.js`, `prompts-database.js`); trilhas reais em `tracks/` (62 faixas `veo-*`). Deploy: `git push origin main` → Cloudflare Pages. Nunca expor nem alterar `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.

## Skills (carregar sob demanda, em `.claude/skills/`)
- `video-reference-auditor` — varredura de `../pacote-referencia` e `./referencias-mestras`, extração 1 fps + áudio via ffmpeg/OpenCV e decupagem multimodal em `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md`.
- `nexora-tiktok-antiban` — Manual de Blindagem (1 unidade, zero logos/preço/marca d'água, física, itens de precisão, 3 hashtags).
- `nexora-vision-director` — diretor Gemini 2.5 Flash, prompt de 6 blocos, roteiro PT-BR, cenário travado.
- `nexora-infinite-matrix` — combinatória >1.000/nicho, seed UUID, anti-repetição, 10/15/20/30s.
- `nexora-qa-gate` — checklist pré-deploy + auditoria 9,8/10 nos 5 pilares com regeração sem cobrar crédito.
- `video-reference-auditor` — extrai frames 1 fps + áudio dos vídeos de referência e regrava a decupagem em `referencias-mestras/`.
- `nexora-cost-router` — cache de links no Supabase, motor mais barato, trilhas locais.

## Regras fixas
- Vale para todos os produtos, nichos e durações; menor custo possível; preservar login, créditos, checkout, estorno automático, 60 vozes PT-BR e zona segura 72,5%.
- Rodar `nexora-qa-gate` (node --check em todos os JS e nos scripts do HTML) antes de cada commit/push.
