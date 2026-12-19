## REGRA ABSOLUTA E INVIOLÁVEL DE EXECUÇÃO

Vale para qualquer agente (Claude Code, Elephant, Antigravity ou outro) que edite este repositório ou gere prompts:

1. **Ler antes de agir.** Antes de editar qualquer código, alterar prompts ou gerar qualquer vídeo, ler por completo: este `CLAUDE.md`, todos os arquivos de `./referencias-mestras/*` — **obrigatoriamente** `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md`, `DOSSIE_SUPERPRODUCAO_NEXORA_9_16.md` e `INDEX.md` — e todas as `.claude/skills/*/SKILL.md` (incluindo `video-reference-auditor`). Os vídeos/PNGs de referência ficam fora do Git (em `../pacote-referencia`).
2. **Funções travadas — nunca alterar:** remoção de fundo `birefnet`; narração PT-BR (60 vozes); legendas dentro da zona segura de 72,5%; login, créditos, checkout e estorno automático; chaves `OPENROUTER_API_KEY`, `APIFY_TOKEN`, `FAL_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
3. **Travas físicas/visuais padrão-ouro dos vídeos de referência (sempre aplicar, conforme `DECUPAGEM_VIDEOS_REFERENCIA.md`):**
   - fidelidade estrutural ao produto: contagem exata de componentes, nenhuma peça inventada, nada de "3 pernas", alças/membros duplicados ou geometria mutante; objeto rígido, sem morphing; proibido micro-textos/glifos alucinados em macro;
   - cadência cinematográfica validada em 10s (4 fases progressivas): Abertura Hero `0.0–1.5/2.0s` (centralizado na zona segura vertical 20%–80%, ocupando 35%–55% do quadro, push-in firme) → Leitura 3D `1.5/2.0–4.0/4.5s` (corte seco para perfil 3/4 lateral + órbita suave) → Macro Extremo `4.0/4.5–6.0s` (lente 100mm ocupando 75%–95% com micro-glide e bokeh raso) → Prova de Uso / Hero Contínuo `6.0–10.0s` (3–4s contínuos com mão em ação funcional real ou retorno ao hero em slow push-in/dolly-out, **nunca** frame congelado);
   - iluminação comercial limpa em 3 pontos: softbox frontal/superior neutra + luz lateral/contraluz escultórica natural + sombra suave de contato (aterrada em superfície tátil real quando houver apoio; sombra de contato real sob o produto (nunca flutuando)); nunca fundo preto/recorte transparente enviado ao motor de vídeo (sempre RGB opaco ou cenário sólido/3D 720x1280);
   - estabilidade física e anatomia funcional: produto rígido, parado e estável — produto SEMPRE apoiado em superfície real com sombra de contato (v7.4: levitação/produto flutuante é PROIBIDO, substitui a permissão antiga), apoiado firme em superfície ou seguro por mão humana de 5 dedos em ação prática compatível com o produto (proibido gesto de mão ociosa/sem função, tombar, balançar, girar, deformar ou equilibrar precariamente em ponta fina); nunca interpolar dois ângulos com quiralidade espelhada numa mesma órbita contínua;
   - proibido "carrinho" e "link abaixo" (prompts, roteiro, SEO, legendas), com filtro regex pós-geração na narração; **"sacolinha" é liberada somente no modo TikTok Shop e somente na CTA final padronizada "clique na sacolinha aqui embaixo"; desde a v188 também é permitida a variante "Toque na sacolinha e garanta a sua!" (modo esportivo/suplementos, com o bloco de tela "ESCOLHA <MARCA>. TOQUE NA SACOLINHA!")** (últimos 2s da narração e da legenda; grafia "embaixo"), nunca em prompts de imagem/vídeo; a abertura (2 primeiros segundos) deve ser um gancho de impacto imediato (quebra de padrão/dor resolvida na hora), nunca abertura morna;
   - SEO: remover cercas ```json antes de `JSON.parse` (usar `parseLooseJson`); nunca exibir "JSON inválido";
   - as imagens de anúncio/prints servem só como ficha de texto/especificação, nunca como referência visual — **exceção exclusiva do Creative Studio (`studio.html`, `studio-engine.js`, `functions/api/creative-studio.js`):** anúncios de biquíni enviados pelo proprietário servem como referência de qualidade visual (direção artística, composição, iluminação, realismo, tipografia e persuasão), descritos em texto ao motor; a fotografia original do produto continua sendo a única imagem de entrada obrigatória da geração, e nenhuma imagem de anúncio é enviada ao modelo;
   - o dossiê e a decupagem são referências de padrão cinematográfico/comercial, nunca lista fechada de produtos.
4. **Blindagem absoluta do importador de links (1 única unidade + 2 ângulos PNG — nunca remover ou afrouxar):**
   - ao importar qualquer link de anúncio (TikTok Shop ou outro), analisar **TODAS** as imagens da galeria (até 12 fotos) antes de escolher a imagem principal;
   - descartar automaticamente qualquer foto com múltiplas unidades/cores lado a lado, mosaico de variações, kit com várias cores juntas ou colagem promocional, priorizando sempre a foto individual mais limpa de **APENAS 1 ÚNICA UNIDADE**; nunca preencher o preview principal nem `NX_LISTING_REF_IMAGES` com foto multi-variação se existir foto individual na galeria;
   - quando o anúncio possuir apenas fotos com múltiplas variações, isolar automaticamente a unidade principal (central/destaque) via **FLUX 3 Image Edit (`blackforestlabs/flux-3/edit-image`) + `birefnet`** antes de exibir/concluir o Hero PNG frontal e o 2º ângulo PNG limpos (720×1280 sem fundo), sem exigir troca manual de foto pelo usuário;
   - **bloquear obrigatoriamente** o disparo da geração de vídeo (`NX_ARE_DUAL_ANGLES_READY()`) enquanto o **Hero PNG frontal + 2º ângulo PNG de 1 única unidade** não estiverem ambos prontos.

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

## Regras permanentes v7.4 (prevalecem sobre instruções antigas em caso de conflito)
- Narração: estrutura de comercial de TV (supergancho → identificação → produto → argumento verificado → diferencial real → emoção → CTA); gancho da biblioteca `NX_DIRECTOR.HOOKS` (sem repetir expressão), metas de caracteres 10 s 130–175 • 15 s 220–280 • 20 s 290–370 • 30 s 430–550; descrição visual da embalagem (pote/rótulo/relevo/cor) NUNCA entra no texto de venda; o diretor aprova o texto (inclusive suplementos).
- Todo plano cinematográfico começa com zoom de entrada (cortes principais 5–12%, produto ≤ 8%, microcortes 2–4%, 0,10–0,27 s) e whoosh no corte; sem micro-flash branco; efeitos contidos (sem starburst/explosões).
- Zonas seguras: `NX_V5.safeZone`/`setSafePlatforms` (TikTok 72,5%; Reels Ads 14%/35%/6%; plataformas sem margem oficial verificada ficam como "não verificadas"). Sem legenda superior, sem 2 camadas de texto, CTA substitui a legenda no final.
- Atividades: só a cena de combate pode ter luvas/boxe; nunca repetir atividade/categoria; pessoas sempre em vídeo real (nunca foto animada).
- Higienização: correlação de rótulo alinhada e mascarada (limites 0,2/0,5 inalterados).

## Regras permanentes v7.5 (prevalecem sobre instruções antigas em caso de conflito)
- **Pessoas só em VÍDEO gerado.** Foto estática de pessoa (still/keyframe/Hero 2.5D) nunca é cena final nem contingência de vídeo; stills servem só como referência para gerar clipes. O caminho legado (`NX_V189_SCENES`) usa `video_person`; `NX_START_SPORT_STILLS` gera só fundos `bg_*`; o servidor não aceita `athlete_*`; `nxIsPersonItem` bloqueia o fallback por keyframe. Falha de clipe ⇒ regerar/abortar, nunca animar foto.
- **Produto ancorado na superfície real.** `compose` detecta a(s) borda(s) da superfície (`anchorFromRows`), reenquadra o fundo para o apoio cair em `TARGET_BASE = 0,60` e, sem detecção segura (ou reenquadramento >1,45×), usa o estúdio controlado (`studioSurface`). Altura vertical fixa é proibida. O zoom do compositor é ancorado na base (`cameraAt` → `panY` com `anchorY`), então a linha de contato não se move.
- **Legenda/CTA nunca sobre o produto inteiro** (`labelZone` = topo da embalagem → sombra de contato), sempre em 18%–72,5% (ou interseção das plataformas escolhidas). Sem espaço ⇒ corrigir a composição (base-alvo e altura máx. do produto 40%).
- Mockup luxuoso: direção Sony A7 IV, 85mm f/1.4, softboxes + contraluz no prompt de cenários; o produto original é ativo protegido (nunca redesenhado).
- Zoom de entrada + whoosh em TODO plano (verificado por teste sobre `NX_V5.items`); validação perceptiva em MP4 real continua obrigatória (`tools/audit-mp4.cjs`).
- Testes anti-regressão: `tests/v75.inc.js` (run.js) e §9 de `tests/browser.cjs`.

## Regras permanentes v7.6 (prevalecem sobre instruções antigas em caso de conflito)
- **Gerador e auditor de roteiro nunca divergem:** lista ÚNICA de clichês em `NX_DIRECTOR.CLICHE_RX`; o nome comercial do produto NUNCA é clichê; a mensagem de bloqueio cita a(s) expressão(ões) EXATA(s) encontrada(s) (nunca uma lista fixa de exemplos).
- **Correção automática antes de qualquer chamada paga:** `NX_V5.repairScript` (máx. 3 passes + 1 substituição pelo roteiro do diretor) roda antes da locução e do gate; o texto corrigido volta ao campo da tela (fonte única) e descarta narração/legenda salvas do texto antigo. Roteiro DIGITADO pelo usuário é respeitado (clichê/repetição = aviso; proibidos/incoerência continuam bloqueando). Roteiro reprovado não dispara a síntese paga de voz. A auditoria nunca é desligada.
- Metas de caracteres únicas (diretor = servidor = interface = homologação): 10 s 130–175 • 15 s 220–280 • 20 s 290–370 • 30 s 430–550; a duração real da locução (voiceLoop) é o critério final. Nome de 2+ palavras: no máx. 1 menção (≤17 s), 2 (≤24 s), 3 (30 s).
- **v7.6.1 — validação contextual:** "carrinho" só é proibido como referência COMERCIAL (adicione/coloque/clique no carrinho, carrinho laranja/amarelo, ícone/botão do carrinho, link abaixo/na bio). Produtos legítimos (carrinho de bebê/brinquedo/ferramentas/compras, carrinho infantil) e o nome do produto nunca são bloqueados. Fonte única: `NX_DIRECTOR.CART_RX/cartIssue` (servidor e cliente usam a mesma regra). A categoria semântica do auditor V5 respeita a classificação do diretor.

## Regras permanentes v7.8 (prevalecem sobre instruções antigas em caso de conflito)
- **CTA final:** tamanho FIXO = tipografia da legenda, camada independente, sem zoom/pop/pulso, dentro da zona segura (teste §10 de `tests/browser.cjs`).
- **Zooms:** tipo B (apresentação do produto) 4–8% progressivo e suave, giro ≤ 3°; tipo A (transição de corte) 5–12% em 0,10–0,27 s com whoosh; punch de entrada do produto ≤ 5%.
- **Whoosh** cravado na grade de quadros de 30 fps; validação final é sempre no MP4 exportado (`tools/audit-mp4.cjs`).
- **Metas de caracteres:** 10 s 150–200 • 15 s 260–320 • 20 s 340–420 • 30 s 500–620 (fonte única).
- **Still de ação** passa por `scene_activity_check` (luvas/boxe fora de combate, anatomia) antes do vídeo. Demo de pó sem nuvem/derramamento.
- Chamadas pagas (relight generativo, regeração) só com custo apresentado e autorização.

## Regras permanentes v7.9 (prevalecem sobre instruções antigas em caso de conflito)
- **Mockup premium:** nenhuma técnica de "recorte colado" é aceita como padrão final. A técnica de produção só muda após homologação ISOLADA (`tools/homologar-mockup.cjs`: A atual × B Nano Banana Pro Edit × C FLUX.2 Edit, sempre a FOTO ORIGINAL, Sony A7 IV 85mm f/1.4, identidade protegida) com aprovação visual humana. Não se gasta crédito em 9 cenas/vídeo enquanto a apresentação do produto não for aprovada.
- **Chamadas pagas:** só com custo apresentado e autorização consolidada explícita (`--autorizo-usd`); o orçamento antigo de US$ 6,00 não é renovado.
- **Auditoria temporal:** `tools/audit-dinamica.cjs` (estáticos, movimento residual × câmera, consistência da região central, OCR se houver tesseract). Resultado "inconclusivo" exige revisão humana; passar nunca aprova artisticamente.
- **Telemetria:** `caminhoCritico` (paralelismo × sequencial) + identificação/mockup/download; otimização de tempo só depois da aprovação editorial 10/10, sem reduzir resolução, cenas, fidelidade ou modelos.

## Regras permanentes v8.0 (prevalecem sobre instruções antigas em caso de conflito)
- **Mockup premium = Nano Banana Pro Edit** (aprovado 9,2/10 vs FLUX.2 Edit 8,5/10 no Teste 04), integrado ao fluxo real: supergancho (dir. 0), produtos (dir. 1/2 alternadas), hero final (dir. 3). Entrada: SEMPRE a foto original higienizada (`cache.mockSrc`), nunca recorte. FLUX.2 Edit segue disponível (`engine: "flux2"`).
- **Fidelidade:** `mockup_fidelity_check` (visão: texto/marca/formato/cores/componentes/texto inventado/recorte colado/flutuação) → reprovou: 2ª tentativa em modo de identidade estrita → reprovou de novo: volta ao quadro composto protegido. Resultado inconclusivo exige revisão humana. Desligável com `localStorage.nxPremiumMockup = "0"`.
- Direção por tipo de produto (`V5_MOCKUP_KIND`): relógio/joia, perfume, roupa, embalagem — nunca a mesma luz/cenário para tudo.
- Aprovação estética ≠ aprovação de fidelidade; nenhuma nota 10/10 antes do comercial real.

## Regras permanentes v8.1 (prevalecem sobre instruções antigas em caso de conflito)
- **Orçamento em US$ é controlado NO SERVIDOR** (`v5UsdReserve`): env `V5_USD_BUDGET` (pool global) e `V5_USD_PER_RUN` (por produção); reserva persistente em `nx_v5_jobs` (`client_run="usdpool"`) ANTES do débito de créditos e da chamada à fal; fail-closed; falha no envio libera a reserva; recarregar a página/limpar localStorage não renova. O `localStorage.nxUsdCap` é só uma segunda camada no navegador. Só o dono renova o pool. Preços/planos de créditos não são alterados.
- Custos são ESTIMADOS (`V5_USD_STEP`); o custo efetivo cobrado pela fal não é lido de volta.
- Otimizações sem perda de qualidade já ativas: palco/estúdio T2I só se o mockup premium falhar; mockups aprovados (fidelidade ok, não inconclusivos) em cache de 24 h por produto; concorrência inicial 5 (recuo a 2 em 429); sync de jobs sem corrida.
- Troca de modelo, redução de cenas/clipes ou de mockups só depois do Quality Lock (aprovação editorial do comercial real + registro de modelos, parâmetros, custo e tempo reais).

## Regras permanentes v8.2 (prevalecem sobre instruções antigas em caso de conflito)
- **ABORTED_RUN:** o erro chega prefixado pelo passo (`mockup:2 → ABORTED_RUN`); sempre casar com `/(^|→ )ABORTED_RUN$/`, nunca por igualdade. A causa original (motivo, passo, clipes prontos) fica em `window.__nxV82AbortCause` e `localStorage.nxV82AbortCause`. Aborto por teto de tempo / "usar prontos" / todos os clipes obrigatórios prontos segue para a montagem (nada pago é descartado); cancelamento do usuário e falta de recurso continuam tratados. Teste: `tests/v82.inc.js`.
- **Painel de tempos** (`#nxV5TimePanel`) é seção integrada e recolhível abaixo do preview; nunca `position:fixed`.
- **Reservas em US$ (`nx_v5_jobs`, `client_run="usdpool"`) só têm os estados `reserved`/`failed`** por desenho: "reserved" = estimativa reservada, NÃO cobrança confirmada (a fal não devolve o custo efetivo). Nunca apagar/liberar reserva cujo faturamento seja desconhecido; o orçamento de US$ 7,00 não é renovado nem aumentado.
- **Recuperação:** jobs `done` em `nx_v5_jobs` guardam `video_url` (fal.media, acessível ≥ várias horas após a produção). Exportar via SQL (`select client_run, step, state, charged, video_url ...`), baixar e validar com ffprobe; nunca versionar URLs nem os MP4 recuperados. Checkouts Windows com `core.autocrlf=true` quebram regexes de `tests/run.js` (rodar os testes numa cópia LF).
- Ainda NÃO medido/atingido: meta de 90 s por comercial e custo US$ 0,50–1,00 (exigem medições reais; não declarar antes).
- **Retomada × novo comercial (v8.2):** retomada = explícita, de uso único, só jobs `done` do mesmo usuário/produção, janela de 7 dias (`v5_jobs` `resume:true`, `v5_runs`); novo comercial nunca reaproveita clipes antigos sozinho (padrão 30 min). Regenerações (`salt`) vão para `client_run="<run>|regen"`; o job original nunca é sobrescrito. O teto global de tempo conta `gs.aux` (auditoria de fidelidade) como trabalho ativo.
- **v8.3:** a política de aborto é única e pura (`NX_V5.classifyAbort`, testada por simulação em `tests/v82.inc.js`); cada clipe é validado ao chegar; o manifesto da produção (texto ≤14 KB) é gravado em `nx_v5_jobs` (`step="manifest"`, coluna `regen_token`) — binários NÃO são persistidos (sem Storage contratado). Conciliação de créditos: `supabase/consulta_extrato_creditos_v83.sql`.

## Regras permanentes v8.4.2 (prevalecem sobre instruções antigas em caso de conflito)
- **Montagem progressiva:** todo clipe aprovado na auditoria é decodificado/enquadrado na chegada (`NX_PREP_CLIP`); a montagem decodifica os demais em paralelo e consome o pronto (`NX_TAKE_CLIP`). Nunca voltar ao laço sequencial `await loadVideoElement`. Tempo medido em `NX_V5.mark` ("preparo de clipe").
- **Planos:** `auditPlan` exige `planos_reais_distintos` (zoom digital sobre a mesma janela de um clipe NÃO conta como plano). Categoria única de atividade por comercial tem prioridade sobre qualquer preferência de enquadramento (`v5ShotSize` só classifica).
- **Áudio do MP4:** `tools/audit-audio.cjs` (+ `tests/audio-selftest.cjs`, sinais sintéticos) mede saturação, whoosh nos cortes (≥ +6 dB), sincronia, fim abrupto, lacuna/término da fala e ducking. Sincronia de 1 quadro é validada nas pistas ISOLADAS (`tests/browser.cjs`); na mixagem exportada o teto é 4 quadros (a trilha contamina o grave). Métrica técnica ≠ aprovação artística.
- **Custo completo:** `NX_V5.fullCost(sec)` = fal (pool) + contingência + voz + OpenRouter; a auditoria temporal de 10 quadros é local (0 chamadas pagas). Pool US$ (`V5_USD_BUDGET`) só cobre a fal; reservas nunca são apagadas nem o orçamento renovado automaticamente.
- **Quality Lock:** `NX_V5.qualityLockApprove(nota,"human:<nome>")` só grava com aprovação humana; `qualityLockCheck` recusa troca de modelo/cenas sem comparação objetiva não inferior.

## Regras permanentes v8.5 (prevalecem sobre instruções antigas em caso de conflito)
- **Movimento independente do produto:** em planos de produto V5 (`act.product`) o compositor desenha o cenário TRAVADO (`drawCroppedCover` escala 1, sem pan/giro, sem whip) e só a camada do produto (`NX_V5.drawProductLayer`: máscara por cor contra o recorte original, limpeza do cenário atrás do produto por interpolação horizontal, zoom 3–6% ancorado na base + deslocamento lateral) se move. Sem recorte/máscara confiável ⇒ cenário estático (nunca balançar o quadro). Proibido voltar a aplicar `cameraAt` global em plano de produto. Rotação digital desativada (zoom digital não é rotação física). Limitação conhecida: sombra de contato/reflexo do cenário permanecem estáticos (deslocamento máx. ~2–4%).
- **Causas-raiz achadas no MP4 (V8.4.2):** (1) bancos de texto do diretor (`dom.n` de suplementos e `EXTRA_LINES`) ainda emitiam "dose confiável/constância/sem promessas mágicas" e o gancho "Três segundos" — removidos e adicionados à lista única de clichês (diretor e `SCRIPT_CLICHE_RX`); (2) o sorteio de atividades, ao esgotar categorias, ignorava a categoria do gancho (boxe repetido) — corrigido e ampliado (`sp_run`, `sp_squat`).
- Teste real da camada independente: `tests/browser.cjs` §14 (pixels: cenário ≤ 2/255 de diferença, base fixa, sem ghost). Validação final no MP4 real continua humana.

## Regras permanentes v8.5.1 (prevalecem sobre instruções antigas em caso de conflito)
- **Morph do FLF:** o clipe b1 (Kling FLF) funde a imagem inicial (gancho/pessoa) com a final (palco do produto) entre ~33%–58% do clipe. As fatias do plano usam só 0–25% (gancho) e ≥ 62% (produto/teaser); nunca exibir a zona de fusão (teste §15).
- **Hero por nicho:** `V5_HERO_MATERIALS` (14 temas × 3 variantes) substitui o mármore preto fixo; manter variedade de materiais.
- **Camada de produto:** sombra de contato suave acompanha a base do produto em movimento.
- **Pó:** `demoPlausibility` reprova (1×) demonstração de pó com nuvem/derramamento súbito (heurística local; aprovação é só consultiva).
- **Zonas seguras:** `NX_V5.setPlatformZone(key,{top,bottom,side})` configura plataformas sem especificação verificada (YouTube Shorts, Facebook Reels…); nada é inventado.
- **Custos:** `NX_V5.costBreakdown` separa estimado × reservado (não é cobrança) × cobrado confirmado × não conciliado × fornecedor. Limites financeiros inalterados.
- Fitness: BPM 135–155.

## Regras permanentes v8.5.2 (prevalecem sobre instruções antigas em caso de conflito)
- **Retomada parcial:** `window.__nxV5ResumeRun` NÃO é mais descartada ao clicar em Gerar (causa-raiz: o estado de uso único se perdia no primeiro erro/HTTP 402 e o app caía no fluxo de novo comercial → higienização/hero). Só `NX_V5.resumeComplete()` (todos os clipes prontos) ou "Criar novo comercial" a limpam. Persistida em `localStorage nxV5ResumePersist` (7 dias) e restaurada sozinha ao carregar.
- **Snapshot local:** ao fim/erro de cada geração o navegador grava (IndexedDB `rsm_v5_snap` — o nome NÃO pode casar `/nexora|nx|prod|vault/i`, pois o index.html apaga esses bancos a cada carregamento) hero + mockups/quadros + `cutCheck`. Na retomada isso evita higienização (`hand`/`cutout`), mockups e hero.
- **Painel:** recuperados, pendentes, recursos recuperados, ausentes indispensáveis, custo adicional (US$ e créditos) e botões RETOMAR SOMENTE ETAPAS PENDENTES / FINALIZAR MONTAGEM MP4; confirmação com custo antes de qualquer chamada paga. Sem snapshot: reenviar a MESMA foto (custo informado).
- Teste: `tests/e2e-resume.cjs` (8 prontos + 1 pendente, 402, recarga) e `tests/browser.cjs` §16.

## Regras permanentes v8.5.3 (prevalecem sobre instruções antigas em caso de conflito)
- **Nenhuma chamada paga sem autorização explícita.** Trava no navegador (primeiro script do `<head>`, `window.NX_PAID`: gesto confiável nos últimos 120 s ou lease aberta por clique confiável em Gerar/Retomar/Finalizar após confirmação) e no servidor (`NX_PAID_INTENT` exige `x-nx-intent: user`, senão 412 `PAID_NOT_AUTHORIZED`). Recarregar, login, restaurar formulário/foto, carregar produção interrompida ou mudança automática de duração NUNCA autorizam gasto.
- **Higienização automática (`NX_AUTO_CLEAN_TRIGGER`)** só roda após gesto confiável recente (90 s) e sem retomada pendente; caso contrário é adiada (`__nxAutoCleanDeferred`) e passa a ser etapa da produção autorizada em Gerar.
- **Painel permanente de recuperação (`#nxRecBar`, logo abaixo do header)** independe do preview e do painel de tempos; varredura gratuita (v5_start/v5_runs/v5_jobs/v5_manifest/v5_budget; `resumeRun(key, true)` não arma nada); mostra produto, duração ORIGINAL, clipes feitos/pendentes, recursos, ausentes, custo adicional e orçamento. Motor: `scanning → ready|none|blocked|error → running → done`; só retoma com confirmação com custo e orçamento suficiente para TODAS as etapas pendentes (senão não inicia parcialmente). API de teste: `NX_V5_REC`.
- **Retomada:** duração = a da produção original (`nxRR0.sec`, nunca o seletor); `__nxV5PartialGo/FinalizeGo` NÃO são consumidos no clique; clipes antigos só entram em retomada explícita; `resumeComplete()` somente após o MP4 exportado (`renderResultStage`), nunca ao fim de `generate()`.
- Teste obrigatório: `tests/e2e-recovery.cjs` (15 passos com fornecedores simulados e contagem de chamadas por rede; falha se recurso pronto for regerado ou chamada paga ocorrer antes da autorização). Limites financeiros inalterados (V5_USD_BUDGET 21,80 / V5_USD_PER_RUN 5,98).

## Regras permanentes v8.6 (prevalecem sobre instruções antigas em caso de conflito)
- **Whoosh:** causa-raiz do "whoosh o tempo todo" = whoosh + sub-drop em TODO corte + cama de ruído contínua (`auAmbient`) + riser de 2 s. Agora: timeline ÚNICA (`NX_V5.cueTimeline`, derivada de `mv.tr`) lida pela imagem e pelo áudio; whoosh só em transições que o pedem (150–300 ms, nível variável, intervalo ≥ 0,85 s, cobertura ≤ 25%); impacto grave só em abertura/virada de bloco/fecho; sem ruído contínuo; riser ≤ 0,9 s. Eventos cravados na grade de 30 quadros.
- **Transições (12):** `NX_V5.TR_LIB` + `assignTransitions` (nicho/energia/tipo de plano; nunca repete em cortes seguidos; 3–9 quadros; plano de produto só com efeitos que preservam o cenário travado; efeito digital não conta como plano).
- **Copy:** ≥ 30 superganchos (`NX_DIRECTOR.HOOKS`), ≥ 30 CTAs em 6 plataformas (`CTA_ENGINE/pickCta`; "sacolinha" só no TikTok Shop, exatamente 1), estrutura 0–3/3–6/6–12/12–15 s, metas de palavras, `scoreScript/selectBest` = avaliação EDITORIAL heurística (nunca "taxa de conversão"), `claimIssues` bloqueia urgência/depoimento/superlativo inventados. Servidor: 5 ganchos + 3 roteiros alternativos numa chamada; seleção por `v86ScoreScript`.
- **Voz:** `v86VoiceDirection` usa apenas parâmetros suportados (ElevenLabs stability/style/speed; MiniMax emotion/speed). Efeito real só validável com 1 síntese autorizada.
- **Reedição:** `#nxRecBar` → REEDITAR COMERCIAL EXISTENTE reaproveita os clipes retidos (7 dias, `nxV86LastProd`) sem chamar fal; roteiro alterado ⇒ custo da nova locução informado separadamente. Teste: §8 de `tests/e2e-recovery.cjs`, `tests/browser.cjs` §17, `tests/v86.inc.js`.

## Regras permanentes v8.7 (prevalecem sobre instruções antigas em caso de conflito)
- **Roteiro manual é imutável:** edição humana (input confiável) marca `autoGen="0"` + `nxManual`; refinamento assíncrono, reparo e diretor nunca o substituem; alegações proibidas/trechos removíveis pedem confirmação (nunca remoção silenciosa); `__nxApprovedLock` = fonte única texto = locução = transcrição = legendas = CTA (`expandPtBrUnitsForSpeech(raw, keepText)` não reescreve texto manual). Possessivos finais ("garanta a sua!") nunca são cortados.
- **Sincronismo roteiro×cena:** `NX_V5.scriptSync` usa timestamps reais de palavras (whisper), alinha cortes às frases, preserva duração/1º plano/hero, nunca reduz a presença do produto e lista em `novaCena` o que exigiria clipe novo (nenhuma geração automática).
- Teste real: `tests/e2e-script.cjs` (HTML real + export MP4 + detecção de cortes + áudio), `tests/browser.cjs` §18, `tests/v86.inc.js`. Sem 10/10 declarado.

## Regras permanentes v9.0 (prevalecem sobre instruções antigas em caso de conflito)
- **Plano único cliente×servidor:** o cliente envia o plano (`kind:variant`) em `v5_start`; o servidor valida (`v5LayoutFromPlan`) ANTES de qualquer chamada paga, grava o `layout` no token e recusa incompatibilidade com 400 `V5_PLAN_MISMATCH` (charged 0). Layout 2 = produto protagonista (V8.8+, padrão); layout 1 = ≤ V8.7. Retomada usa o plano/layout ORIGINAL do manifesto. Nunca alterar contagens de produto/ação só de um lado.
- **Validação única pré-deploy:** `node tools/predeploy.cjs` (node --check + run, browser, integration-plan [handler REAL com serviços externos simulados], e2e-recovery/resume/script/finalize, audio-selftest); saída em tempo real com tempo e código por teste. Em cópia sem `.git`, definir `NX_REPO` para o teste reproduzir o defeito da V8.8.
- **v9.0.1 (retomada):** `NX_V5.resumeCache` é a fonte única do cache da execução (retomada explícita com snapshot ADOTA o cache restaurado, nunca o descarta por divergência de chave); o painel (`pendingPlan`) e o pré-voo (`usdMissing`) usam o mesmo cache. `NX_V5.resumePreflight` (gratuito) roda no Gerar ANTES do Hero PNG/2º ângulo (`generate_angle` = 1 crédito cada, fora do V5) e de qualquer chamada paga. Teste: `tests/regress-v901.cjs`.
- **v9.1 (ordem do proprietário — produção sem bloqueio artificial para o administrador):** `v5IsAdmin` (ADMIN_EMAIL/ADMIN_EMAILS/e-mail comercial padrão, mesma lista de `me.js`) dispensa o teto de pool/produção (`V5_USD_BUDGET`/`V5_USD_PER_RUN`) no servidor — sem alterar variáveis no Cloudflare nem redeploy; `v5_start` devolve `admin`, `v5_budget` devolve `enabled:false`, e o cliente zera `usdCap`. O livro de reservas continua gravado; proteção contra cobrança duplicada (token, regenToken, clientRun, guarda de duplo clique), custo previsto antes da geração e créditos da plataforma permanecem. Usuários comuns continuam sujeitos ao teto. Otimização de custo/velocidade só após a aprovação 10/10 do proprietário.
- **v10.0 (auditoria de mão/pele):** a cor NUNCA reprova sozinha. `handVerdict` = classificador estrito (matiz 0–38°, sat 0,16–0,62) + exclusão da paleta do produto + textura + análise temporal (8 quadros; objeto estático nas bordas = inconclusivo) + 2ª análise visual independente (`hand_presence_check`, servidor). Resultados: `clean` | `hand` (confirmada) | `unverified` (inconclusivo/falha técnica: NÃO aprova automaticamente, NÃO regenera, clipe preservado). Só `hand` confirmado regenera (1×). Clipes reprovados vão para `cache.quarantine` + `localStorage nxV5Quarantine` (URL preservada no servidor por 7 dias). Teste: `tests/regress-v100-hand.cjs`. Sem aumentar tolerância.

## Regras permanentes v9.3 (prevalecem sobre instruções antigas em caso de conflito)
- **Narração nunca descreve rótulo/ficha técnica nem usa tom de locutor.** Lista única `NX_DIRECTOR.LABEL_RX`/`labelHits` (também no servidor: `SCRIPT_LABEL_RX` → `descricao_de_rotulo`; e em `nexora-ugc.js`): bloqueia "conheça…", "inscrição", "há também informações sobre…", "gramas de", medidas (g/kg/mg/ml), tabela nutricional, ficha técnica, "na embalagem", "porções por". `scriptFor` regenera sozinho (até 8×) antes de exibir; `approveScript` reprova. Isto substitui a regra V8.7.2 de "fatos do anúncio no roteiro" (composição/quantidade/porções não entram mais).
- Abertura direta na dor/curiosidade/benefício (nunca "Oi"/apresentação); PT-BR coloquial; faixa de caracteres da duração respeitada e locução ≤ 1,22x (`wcap` no gerador).


## Regras permanentes v9.4 (Etapa 2 — vídeo oculto, PILOTO 8 s; prevalecem sobre instruções antigas em caso de conflito)
- **Rota isolada `functions/api/hidden-video.js`** (POST cria job e responde 202 na hora; GET `?id=` = polling 5–10 s; `&download=1` = MP4 via servidor). Prompt oculto (`hidden-prompt-engine.js`, régua 8 s = 5 cortes/5 blocos) montado SÓ no servidor e guardado SÓ em `nx_hidden_jobs` (RLS forçado, sem policy); nunca vai ao cliente nem aos logs.
- **Nenhuma chamada paga sem autorização:** `x-nx-intent: user` (senão 412 `PAID_NOT_AUTHORIZED`) E `HIDDEN_VIDEO_ENABLED=1` no Cloudflare (padrão DESLIGADO ⇒ 403 `HIDDEN_VIDEO_DISABLED`). Preço (`HIDDEN_VIDEO_CREDITS`, padrão 6) é PLACEHOLDER a confirmar pelo proprietário. Débito antes do envio; estorno automático UMA vez (reivindicação atômica); 1 job ativo por usuário; job > 20 min ⇒ TIMEOUT com estorno.
- O adaptador do fornecedor (Gemini Omni Flash, Interactions API: `omniSubmit/omniPoll/omniVideo`) NÃO foi verificado contra a API real (a documentação não descreve `background=true`/polling); validar no 1º teste autorizado. Veo 3.1 foi desativado pelo fornecedor. Escala >8 s (10–30 s) = montagem V5, etapa futura.
- Testes: seção "Etapa 2" de `tests/ugc-server.cjs` (fornecedor e Supabase simulados), `test-hidden-prompt.js`. SQL: `supabase/nx_hidden_jobs.sql` (+ rollback) — aplicar só quando for habilitar o piloto.

## Regras permanentes v10.2 — CTA inteligente com redirecionamento (AD Studio, Preview; prevalecem sobre instruções antigas em caso de conflito)
- Destino comercial em `anuncio/cta-engine.js` (funções puras): WhatsApp (DDI editável, padrão 55, DDD + número, mensagem opcional, `wa.me`) e links de Instagram, Facebook, TikTok Shop, YouTube ou outro (validação: somente http/https, sem credenciais, sem espaços; domínio fora da plataforma é aviso, não bloqueio).
- A URL e o contato NUNCA entram no prompt do motor de imagem (teste em `tests/ad-cta.cjs`). Metadados (plataforma, texto, logotipo, contato, URL) ficam separados da imagem e são exportados em JSON.
- Número comercial só entra no texto da CTA se o cliente autorizar, e vale apenas para a próxima geração (sem regerar a imagem). Trocar destino ou link NÃO consome créditos.
- Logotipos reutilizados de `studio-assets/icons/` (somente na interface e nos metadados; NÃO são desenhados na imagem, pois sobreposição por canvas/HTML é proibida).
- Preferências (contato, link, plataforma) salvas só neste navegador (`localStorage nxCtaPrefs`), sem credenciais. Sincronização entre dispositivos depende de tabela própria (pendente).
- Teste de link abre o endereço em nova aba (ação do usuário); não há verificação de rede do link pelo servidor (pendente).

## Regras permanentes v10.3 — CTA + texto por IA + homologação tipográfica (AD Studio, Preview; prevalecem sobre instruções antigas em caso de conflito)
- **Homologação oficial NEXORA-PREMIUM-TYPOGRAPHY-V1** (aprovada pelo proprietário em 2026-12-18): evidência, hashes e metodologia em `anuncio/evidencia-aprovada/premium-typography-v1/MANIFESTO.json`; proteção em `tests/ad-premium-v1.cjs` (hashes, dimensões e snapshot do prompt). Nenhuma nova geração foi feita para registrar isto.
- **OCR local** (`tools/ocr-validate.cjs`, tesseract.js fora do repositório): resultado real INCONCLUSIVO (título estilizado não lido; complemento e CTA ok). Campo inconclusivo NUNCA é aprovado automaticamente.
- **Sugestão de textos por IA** (`action: suggest`, OpenRouter, `google/gemini-3.1-flash-lite`, validado no catálogo e na disponibilidade do modelo ANTES de qualquer reserva; falha HTTP do provedor libera a reserva; `GET /api/ad-studio` mostra o status dos modelos sem custo): exige `x-nx-intent: user`, orçamento reservado (tipo `vision`, estimativa US$ 0,01) antes do envio; sugestões passam pelas mesmas regras de texto; nada entra na peça sem o clique do cliente. Testada com provedor simulado; **não executada com o provedor real** (custo).
- **Validação do texto renderizado por IA** (`action: verify`): visão, consultiva, estimativa US$ 0,02, mesma trava. Resultado `DIVERGENCIA` / `INCONCLUSIVO` / `APROVADO_IA`. **Não executada com o provedor real.**
- **Logotipo como referência** (`logos`, PNG até 1 MB): enviado como 2ª imagem (`image[]`) somente quando o cliente incluir. **A sintaxe `image[]` com o modelo homologado NÃO foi verificada contra a API real**: validar antes de depender dela.
- **Links seguros:** `validateTexts` bloqueia URL e telefone no texto da arte, e `sacolinha` fora do TikTok Shop (regras v7.5/v188 reforçadas).
- **Preferências por cliente** (`functions/api/ad-prefs.js`, tabela `nx_ad_cta_prefs`): RLS por `auth.uid()`; o dono vem sempre do token. **O SQL `supabase/nx_ad_cta_prefs.sql` precisa ser aplicado no Supabase**; sem ele a rota responde 503 `PREFS_TABLE_MISSING` e o navegador guarda só localmente.
- **Clique real:** a peça gerada fica dentro de um link para o destino (nova aba, sem URL visível). Testado no Chrome headless por `tests/browser-ad-cta.cjs` (`node tests/browser-ad-cta.cjs`).
- Correção: `lastReport.overflow` sem guarda (erro de JS desde 4273b8a) corrigida; a imagem e o prompt aprovados não mudam (`ad-regression` 8/0).
- **Pendências reais:** aplicar o SQL de preferências; validar `image[]` e a verificação por IA com uma chamada autorizada; confirmar `OPENROUTER_API_KEY` no Preview; validação de fidelidade do logotipo na imagem (exige geração autorizada).
## Regra permanente de entrega de imagens (AD Studio, V26; prevalece sobre instruções antigas em caso de conflito)
Toda correção que produzir uma imagem termina OBRIGATORIAMENTE com: (1) geração da imagem final corrigida; (2) publicação automática no Preview; (3) verificação HTTP 200, formato PNG e resolução; (4) apresentação do link direto, completo e clicável; (5) commit e custo efetivo da execução. É proibido encerrar com imagem gerada sem o link de visualização e download. O usuário não deve precisar pedir o link novamente.
- **Motor tipográfico (`anuncio/typo-engine.js`, V26):** arco universal ∩ (1,5% da largura), inclinação −4°, espaçamento entre linhas proporcional (`gap = S·0.49`, medido ≥ 15 px), headline 64/94 px no 9:16, largura útil 87% (margem lateral ≥ 6%), topo do texto ≥ 10%. Fontes reais verificadas antes do desenho (`fonts/`, OFL).
- **Validação de composição (gratuita):** `studio-homolog/ad-run/render-v24.cjs final` mede margens, espaço entre linhas e faixas de tinta em pixels. Cópia de evidência em `anuncio/evidencia-vNN/`.
- **Atualização (validação real no Preview):** migração e GRANT aplicados no staging. Leitura, gravação, atualização e releitura de `/api/ad-prefs` retornam 200 com o token de teste; WhatsApp, DDI, DDD, mensagem, plataforma e URL persistem e voltam após recarregar (`NX_BASE=<preview> node tests/browser-ad-cta.cjs`, 16/16). Isolamento real entre clientes: **pendente** (não há segunda conta de teste disponível).

## REGRA SUPREMA DA NEXORA (V27; prevalece sobre instruções antigas em caso de conflito)
- A NEXORA tem como objetivo ser a melhor plataforma de inteligência e produção publicitária do planeta. Toda implementação persegue excelência visual, diversidade criativa, universalidade, inteligência comercial, estabilidade e eficiência operacional.
- Meta criativa interna: 12/10. Meta estética mínima: 9,5/10, sujeita à avaliação humana do proprietário.
- Excelência visual e excelência comercial são avaliações INDEPENDENTES. Conversão, CTR, retenção, CPA, ROAS e desempenho comercial só são afirmados com dados reais, testes A/B e benchmarking competitivo.
- Antes do lançamento comercial é obrigatória a AUDITORIA FINAL DE EXCELÊNCIA MUNDIAL, com correção das deficiências e submissão à aprovação definitiva do proprietário.
- É proibido declarar superioridade mundial, nota ou homologação sem evidências. Nenhuma nota é inventada pelo sistema; notas citadas pelo proprietário são registradas como declaração dele.

## Referência visual congelada (V26 — NEXORA CREATIVE STUDIO — REFERÊNCIA VISUAL V1.0)
- Checkpoint: commit `2e2c501` (congelamento), tag `nexora-studio-v26-referencia-visual-v1.0`; conteúdo em `53e0fe5`. Manifesto com hashes: `anuncio/evidencia-v26/MANIFESTO.json`; teste de integridade: `node tests/v27-freeze.cjs`.
- Proibido alterar qualquer característica visual aprovada da V26 (9:16). Formatos novos não reexportam o 9:16.

## Multiformato (V27)
- 4:5, 1:1 e 16:9 só são homologados quando passarem em avaliação visual humana. Emendas de fundo, faixas artificiais, caixas de foto, produto pequeno demais ou moldura de borda são reprovação.
- Sem máscara confiável do produto independente de cor (ou extensão generativa autorizada), a composição por posicionamento NÃO elimina emendas. Essas limitações ficam registradas em `anuncio/evidencia-v27/MANIFESTO.json`.
- Segmentação por cor do produto é proibida como critério de homologação.

## EXECUTION MASTER V1.0 — protocolo permanente de execução (prevalece sobre instruções antigas em caso de conflito)
1. Investigar previamente requisitos, dependências, acessos, sessões, credenciais e custos de cada tarefa.
2. Identificar impedimentos possíveis antes de começar e preparar alternativas seguras.
3. Executar autonomamente todas as etapas dentro do escopo autorizado.
4. Resolver falhas técnicas, executar testes e fazer autocorreções sem depender de novos comandos do proprietário.
5. Reutilizar recursos existentes e evitar chamadas pagas redundantes.
6. Preservar integralmente funcionalidades e referências aprovadas (V26 congelada).
7. Não interromper por problemas que possam ser resolvidos autonomamente.
8. Quando a intervenção humana for indispensável, reunir todas as pendências numa única solicitação objetiva.
9. Não repetir tentativas improdutivas nem consumir recursos indefinidamente.
10. Entregar automaticamente os resultados finais: links verificados, commits, testes, custos e limitações.
- Teto financeiro é verificado ANTES da chamada: reserva estimada acima do teto autorizado bloqueia a chamada (não se gasta para testar).
- Sessões: só a conta de teste dedicada do staging, renovada pelo procedimento existente (`studio-homolog/refresh-session.cjs`), e só para homologação autorizada. Nunca conta real, credenciais de cliente ou produção. Tokens nunca são impressos.
