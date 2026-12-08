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
Gancho magnético nos 2 primeiros segundos → contraste dor × alívio → prova de ergonomia/praticidade real → Fecho final (TikTok Shop) com a CTA padrão "clique na sacolinha aqui embaixo" (ex.: "Garanta o seu agora, clique na sacolinha aqui embaixo!"); PROIBIDO "carrinho", "link abaixo", "link na bio" e falsa escassez (sanitização pós-geração remove qualquer sentença com esses termos e garante a CTA padrão); "sacolinha" só nessa CTA final e nunca em prompts de imagem/vídeo; não repetir na CTA expressões da abertura (ex.: "em segundos").: "em segundos"). Mínimo de 1 plano de uso prático real (10s) e 2 (15s+) com mão humana usando o produto. ZERO preço. Tamanho: 10s≈205 chars, 15s≈308, 20s≈410, 30s≈615.

## Universo travado, micro-ambiente variável por corte
- **Travado (identidade):** o produto da Hero PNG — forma, cor, peças, proporções — é idêntico em todos os cortes (bloco PRODUCT LOCK). Zero troca de produto, zero fundo cinza liso, gravidade natural (deitado/base larga em repouso, ou empunhado em uso).
- **Âncora do vídeo:** o cenário do diretor (`singleUnifiedStudioScene`/`lockedEnvironmentPrompt`) define só o universo, a paleta e o clima do nicho.
- **Variável por corte (1,5–2,0s):** enquadramento/câmera E micro-ambiente 3D mudam a cada tomada dentro do mesmo nicho, como nas superproduções de referência: `frontal_hero` = plano aberto na bancada iluminada; `lateral_detail` = superfície brilhante com reflexo comercial; `macro_closeup` = macro com luz de estúdio e bokeh; `ergonomic_demo` = ambiente real de uso; `elevated_reveal` = vista elevada; `low_angle_orbit` = contra-plongée com reflexo. Variantes vêm de `CENARIOS_NICHO[nicho].cenarios` (índice muda por tomada). Implementação: `microByRole`/`sceneSet` em `functions/api/generate.js`.

## 5 Hard Constraints + 7 camadas do prompt de clipe
- **HC1 Fidelidade/Perfil oposto:** Ângulo 2 = vista traseira-lateral 135°–180° (`opposite rear-side 3/4 profile view…`), 1 unidade isolada; produto rígido e estático — NUNCA gira como pião, só a câmera (ou a mão humana) se move.
- **HC2 Modo limpo:** prompt de vídeo sem legenda/gibberish/marca d'água/preço/voz; "9:16" só como parâmetro `aspect_ratio`, nunca no texto. Toggle de legenda desligado = mp4 sem legenda queimada.
- **HC3 Zero efeito IA:** sem anéis neon, raios, partículas, flares, contorno branco, hexágono/retângulo/círculo luminoso nem motion blur destrutivo; luz natural de estúdio/bancada apenas.
- **HC4 Movimento contínuo:** cortes de 1,4–2,0s cobrindo 100% do áudio, sem frame congelado.
- **HC5 Demonstração + fecho:** ≥1 plano (10s) / ≥2 (15s+) com mão de 5 dedos usando o produto; fecho com a CTA padrão "clique na sacolinha aqui embaixo" (nunca "carrinho" ou "link abaixo") sem repetir expressão da abertura.
- **Camadas:** 1 sujeito/geometria · 2 ação/demonstração · 3 câmera · 4 cenário/luz · 5 ritmo/continuidade · 6 Clean Mode Lock · 7 negativo blindado (≤900 chars).

## Diretriz de fidelidade e modo limpo (prompt final)
- A imagem/PNG de referência é a ÚNICA fonte de verdade: mesma silhueta, proporções, cores, acabamento, botões, engrenagens, tampas, encaixes; proibido inventar peças, mudar cor ou número/formato de dentes; 1 única unidade limpa.
- Ordem do prompt: (1) produto exato ancorado na referência → (2) ação contínua + cortes curtos 9:16 com a mesma peça intacta → (3) NEGATIVE: altered product shape, extra parts, wrong colors, frozen last frame, black cutout background, neon rings, glowing outlines, burned-in subtitles, text, gibberish, watermark, embedded voice.
- Camada bruta limpa: sem legenda/voz/preço/logo/"sacolinha"/"link abaixo" na imagem; movimento contínuo até o último frame; sem recorte com fundo preto chapado.

## Dossiê Superprodução 9:16 (10s em 4 cortes) — pacote-referencia
- **4 fases:** OPENING 0:00–0:02 (produto nítido, snap-zoom/push-in controlado que estabiliza sem distorcer) → 3D READ 0:02–0:04 (corte limpo para lateral/3-4 com orbit/pan sutil: espessura, volume, acabamento) → DETAIL 0:04–0:06 (materiais, encaixes, reflexos, interação próxima) → PROOF OF USE 0:06–0:10 (uso real ou movimento fluido, termina em movimento contínuo, NUNCA frame congelado). No servidor: `SUPER_PHASE_BY_ROLE` rotula cada tomada (frontal_hero→OPENING, lateral_detail→3D READ, macro_closeup→DETAIL, ergonomic_demo→PROOF OF USE).
- **Decupagem por nicho (`SUPER_NICHE_DIRECTION`):** relógios/óculos = superfície escura/metal/pedra, luz lateral, fecho heroico lento; perfumes/beleza = mármore/vidro, reflexos naturais, detalhe do aplicador, afastamento suave; saúde/suplementos = estúdio limpo de alto contraste, rótulo real intocado; moda/calçados = ambiente claro, caimento real do tecido, cortes geral↔detalhe; demais (ferramentas, casa, tech, auto, brinquedos, pet, universal) = bancada real de uso com interação clara. Sem produto fixo: vale para qualquer item.
- **Trava de fidelidade:** o PNG enviado é a única referência física; 1 única unidade limpa; ângulos Hero e Perfil Oposto do mesmo produto (ex.: roda estrelada/botão do lado oposto visível) preservam cor, peças e nº de dentes.
- **Formato de resposta por produto:** (1) Diagnóstico do produto e nicho (partes críticas imutáveis, cenário/luz); (2) Roteiro visual 10s em 4 cortes 0:00–0:02, 0:02–0:04, 0:04–0:06, 0:06–0:10; (3) Prompt final em inglês técnico, modo limpo 9:16, com NEGATIVE (peças extras, geometria alterada, congelamento, anéis/contornos, texto/legenda, gibberish, marca d'água, voz embutida).
- Modo limpo: nada de legenda, preço, CTA gráfico, gibberish, marca d'água ou voz embutida; sem fundo preto recortado, sem motion blur que esconda o produto.

## Regra de ouro: o dossiê é referência, não lista fechada
- Todos os exemplos, fases, superfícies, luzes, ações e grupos de nicho do dossiê (relógios, cosméticos, suplementos, moda, utilidades, alicate de unha etc.) servem **apenas como referência de qualidade e de arquitetura**. Nunca tratar como catálogo fechado nem copiar literalmente.
- Para QUALQUER produto de QUALQUER nicho (inclusive os não citados): identificar o item na foto, escolher cenário/superfície/luz coerentes com o uso real, definir a ação de demonstração pela função real do produto e destacar os detalhes físicos que ele realmente tem (partes, encaixes, materiais), seguindo a mesma estrutura de 4 fases.
- A adaptação NUNCA quebra as travas: fidelidade ao PNG (1 unidade, mesmas peças/cores/geometria), modo limpo 9:16 (sem texto/legenda/preço/marca d'água/voz embutida/anéis/contornos) e movimento contínuo até o último frame.
- No servidor, `SUPER_NICHE_DIRECTION` é só ponto de partida e o prompt diz "quality reference only; adapt scene, action and details to this exact product".

## Arquitetura Google Veo 3.1 Contínuo + Matriz Combinatória + Pipeline Econômico (v117)
- **Endpoints oficiais na fal.ai:**
  - **Padrão Econômico (`veo-3.1`):** `fal-ai/veo3.1/fast/image-to-video` com `aspect_ratio: "9:16"`, `duration: "8s"` (4s/6s/8s) e **`generate_audio: false`** (reduz custo pela metade e garante Modo Limpo absoluto sem voz/áudio embutido). Fallback: `fal-ai/veo3.1/lite/image-to-video` → `minimax/h3-max/*`.
  - **Modo Ultra Opcional (`veo-3.1-ultra`):** `fal-ai/veo3.1/image-to-video` com `aspect_ratio: "9:16"` e **`generate_audio: false`**.
- **Imagem de entrada (nunca canal alfa cru):** nunca enviar PNG transparente ao Veo 3.1; enviar sempre **1 única unidade isolada composta sobre superfície/cenário limpo** (RGB opaco 720×1280 via FLUX 3 Edit / `NX_FLATTEN_OPAQUE`), eliminando fundo preto chapado e variações múltiplas.
- **Prompt único contínuo 9:16 full-bleed (`montarPromptContinuoVeo31` em `functions/api/prompts-database.js`):**
  1. Direção visual, iluminação de estúdio/cenário real e enquadramento vertical full-bleed (frame 0 a 100% opacidade, zero ghosting);
  2. Âncora exata do produto da imagem de referência (1 única unidade, cor, silhueta, contagem exata de componentes e partes reais);
  3. Ação contínua por faixas de tempo até o último segundo (`0.0s–2.5s` → `2.5s–5.5s` → `5.5s–8.0s`, escalado para 4s/6s/8s), sem cortes picotados, sem legendas queimadas e sem frame congelado no final;
  4. `negative_prompt` objetivo em campo separado (`VEO31_NEGATIVE_PROMPT`): `no burned text, no subtitles, no extra parts, no extra legs, no mutated product, no static camera, no frozen frame, no black cutout background, no embedded voice`.
- **Matriz Combinatória por Nicho (`MATRIZ_COMBINATORIA_VEO31` + `sortearCombinacaoVeo31`):** 8 grupos leves (`casa_cozinha`, `beleza_cuidados`, `saude_suplementos`, `eletronicos`, `automotivo`, `moda_acessorios`, `utilidades`, `universal`) cruzando **cenário × movimento de câmera × iluminação × ritmo** com entropia real (`crypto.getRandomValues`) + anti-repetição (`usedDirectionSignatures`), garantindo vídeos distintos para anunciantes diferentes do mesmo produto sem arquivos estáticos gigantes.
- **Proteção Física por Categoria (`detectarProtecaoFisicaProduto`):**
  - `frasco_cosmetico`: órbitas fluidas, reflexos de luz naturais, micro-gotas/névoa coerentes, base firme.
  - `ferramenta_articulado_precisao`: movimentos suaves, estáveis e rígidos preservando geometria exata, proibindo corte simulado, peças extras, pernas adicionais, apoios falsos ou desmontagem incoerente.
  - `suplemento_embalagem`: alto contraste preservando rótulo real intocado sem gibberish.
  - `vestuario_acessorio_solido`: uso/apresentação natural aterrada com 5 dedos reais e rigidez estrutural.
- **Pipeline Econômico preservado:** `remove_bg` com `birefnet` intacto; narração PT-BR (60 vozes preservadas + rota econômica `fal-ai/kokoro/brazilian-portuguese` quando `economicTts`/`ttsMode:"economic"` ou voz Kokoro); filtro anti-bloqueio (zero `"sacolinha"`/`"carrinho"`); legendas leves na zona segura de 72,5%.

## Travas de fidelidade estrutural, fundo e gravidade (auditoria crítica)
- **Contagem exata de componentes:** a Visão (veo_director `identity`) deve informar a CONTAGEM EXATA de cada componente (ex.: exatamente 2 alças, 3 botões). O prompt do motor de vídeo traz "100% faithful to input product geometry, exact component count, no extra handles, no third leg, no duplicated parts, no mutated structure, rigid solid object, no morphing" e o negativo bloqueia extra handles / third leg / duplicated parts / mutated structure.
- **Prints do anúncio = só texto** (ficha técnica e roteiro). Nunca entram como imagem de referência (Hero PNG, ângulo 2 ou vídeo).
- **Nunca PNG transparente no motor de vídeo:** alpha vira fundo preto. O cliente achata (`NX_FLATTEN_OPAQUE`) Hero/keyframe/ângulo 2 sobre fundo sólido branco de estúdio antes de enviar.
- **Hero PNG:** timeout de 25s com fallback para a foto original; "Gerar Vídeo" fica bloqueado até a imagem de referência terminar.
- **Gravidade real:** produto apoiado sólido na bancada ou firme na mão, sem equilibrar em ponta fina, sem flutuar, ambiente consistente em todos os cortes.
- **SEO:** parser tolerante de JSON (`parseLooseJson`: remove cercas markdown, vírgulas finais, aspas tipográficas e fecha JSON truncado) + retry automático no cliente.
