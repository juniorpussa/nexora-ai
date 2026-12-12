# PENDÊNCIAS — COMANDO MESTRE (62 módulos) · NEXORA ABSOLUTE CINEMATIC EXCELLENCE

Arquivo de controle. Atualizado a cada etapa para permitir retomar exatamente do ponto atual.
Build do app (BUILD): V5.7 · chave de cache (VERSION, imutável): V5.5.2 · cache-bust do front: `?v=740` (v5, director, homologação) · `?v=710` (modular) · `?v=670` (demais).
Testes locais: `node tests/run.js` (245 testes, sem rede/créditos; inclui FASHN simulado e Supabase em Postgres real em memória) e `node tests/browser.cjs` (47 testes em Chrome real, inclui OCR Tesseract real se `NX_TESS`/`%TEMP%	ess` existir, incluindo fila/recuperação com API simulada via playwright-core; define `NX_CHROME`/`NX_PW` se necessário).
Banco: aplicar `supabase/nx_v5_jobs.sql` (reversão: `supabase/nx_v5_jobs_rollback.sql`) para habilitar a fila persistente no servidor (o app funciona sem ela). Ferramentas: `tools/audit-mp4.cjs`, `tools/homologar-mp4.cjs` (checklist de 20 critérios), `tests/bench.cjs`.

Legenda: **IT** = Implementado e testado · **IH** = Implementado, aguardando homologação externa (geração real/créditos ou revisão humana) · **PI** = Parcialmente implementado · **NI** = Não implementado · **BD** = Bloqueado por dependência externa.

Regra de honestidade: testes verdes ≠ 62 módulos prontos. "Testado" = coberto por teste automatizado local; qualidade artística real só se prova com MP4 gerado e revisão humana. Nenhuma nota 10/10 automática.

## Histórico de commits desta etapa
| Commit | Conteúdo |
|---|---|
| `0b1e6b6` | Abertura com produto ≤ 1,2 s, `cameraAt`, `abertura_com_produto`, este arquivo |
| `b5e9df9` | Testes em Chrome real, 7 pistas de áudio, `NX_V5.audio`, `coverGeometry` |
| `6e21310` | Legenda inteligente fora do rótulo, fidelidade de cor (consultiva), prompt do Hero, diversidade de superfícies |
| (este) | Fila persistente no servidor, guarda de duplicidade, custo, invalidação de cache por hash, triagem de correção, smoke do `index.html` |

## Prioridade 02 — Abertura com produto (≤ 1,2 s)
| Item | Status | Evidência |
|---|---|---|
| 1º plano = teaser do produto no palco, 0,9–1,0 s (10/15/20/30 s) | **IT** | 4 testes + check `abertura_com_produto` |
| Presença do produto 55–68 % | **IT** | teste |
| Clipe real mostra o produto nos primeiros 1,2 s | **IH** | exige clipe Kling real + `tools/audit-mp4.cjs` |

## Prioridade 03/04 — Câmera, whoosh, testes sem crédito
| Item | Status | Evidência |
|---|---|---|
| Zoom, deslocamento lateral, punch, whip-pan e cortes **renderizados e medidos em pixels** num canvas real (Chrome), com a mesma geometria do renderizador | **IT** | `tests/browser.cjs` §1 (16 planos; erro ≤ 3 px; sem borda preta) |
| Pico do whoosh e do impacto vs. quadro do corte, stems isolados em OfflineAudioContext real | **IT** | `tests/browser.cjs` §2: 16 picos; pior defasagem whoosh 21,5 ms, impacto 4,5 ms (≤ 33,3 ms = 1 quadro) |
| Sincronia do whoosh dentro do MP4 final | **IH** | `tools/audit-mp4.cjs` num MP4 real (análise indicativa; não separa stems) |
| Whoosh mais audível sem ferir trilha/voz | **IT** (ganho da pista whoosh 1,0→1,18; voz/música em 1,0) | teste de ganhos; **IH** (escuta humana) |
| Trilha aprovada (track-008, 140 BPM) preservada | **IT** | pista de música idêntica com e sem cues (diferença 0) + BPM |
| `index.html` real carrega sem erro de execução | **IT** | `tests/browser.cjs` §4 |

## Módulos do motor
| Módulo | Status |
|---|---|
| 7 pistas independentes (voz, música, whoosh, impacto, sfx de uso, ambiente, assinatura sonora) | **IT** (cada pista isolada produz sinal; ambiente ≥ 15 dB abaixo do whoosh; assinatura < 50 % do impacto) · timbre da assinatura **IH** |
| Beat grid / sincronia de cortes | **IT** |
| Export MP4 válido (ftyp), H.264/AAC, 1080×1920, 30 fps | **IH** (assert + auditor; validar em exportação real) |
| Auditoria progressiva por clipe + regeneração seletiva (≤ 2, sem nova cobrança com regenToken) | **IH** |
| Triagem de correção mínima (áudio → re-mixar; edição → re-renderizar; só clipe → regerar) com custo explícito | **IT** (lógica pura; exibida na auditoria final) · acionamento automático da re-mixagem **PI** (botão "Re-mixar" já existe, manual) |
| Fila persistente local (recuperação de job) | **IH** |
| Fila persistente no servidor (`nx_v5_jobs`: grava, lista, marca; sem tocar em débito/estorno) | **IT** (fetch simulado) · migração **IH** (aplicar o SQL no Supabase) |
| Guarda de duplicidade em voo (mesma geração reaproveita; outro produto é recusado) | **IT** |
| Controle de custo (`costReport`: cobrado, reaproveitado, créditos poupados) | **IT** (unidade) · valores reais **IH** |
| Cache invalidado ao trocar a imagem (hash do recorte; antes só o tamanho) | **IT** |
| Concorrência adaptativa (3→2), polling adaptativo, música/voz em paralelo aos clipes | **IH** |
| Painel de etapas com tempos reais / relatório técnico | **IH** |
| Legenda inteligente (fora da zona do rótulo, 18 %–72,5 %; CTA reduz a fonte só o necessário) | **IT** (geometria) · aparência final **IH** |
| Fidelidade de cor do produto vs. foto original (consultiva, nunca reprova nem cobra) | **IT** (sintético) · OCR do rótulo: ver seção v6.5 |
| Planner de atividades por categoria + gate semântico da narração | **IT** |
| Superfícies de apresentação (10 não circulares; palco/estúdio/4 plataformas sempre distintos) | **IT** |
| Premium Product Studio (Sony A7 IV 85 mm f/1.4, label lock), Macro Engine, zoom de rótulo, órbita suave | **IH** (prompts e câmera testados; resultado visual precisa de clipe real) |
| Hero Shot luxuoso com preservação dos detalhes originais | **IH** (prompt testado) |
| Movimento real dos personagens (auditoria de fluxo óptico) | **IH** |
| Otimização do tempo (metas 8→5→3 min) | **PI** — medido localmente (`node tests/bench.cjs`, Chrome headless): mixagem das pistas ≈ 0,4 s; codificação H.264 1080×1920 de 450 quadros ≈ 4,8 s. A montagem local NÃO é o gargalo; o tempo total é dominado pela fila/GPU do fal.ai (só mensurável com geração real). Instrumentação, paralelismo (3→2 jobs), música/voz em paralelo e cache já implementados |
| Funções travadas (birefnet, 60 vozes, zona segura, login/créditos/estorno, chaves) | **IT** (testes de regras travadas; nada alterado) |

## Fase final pré-homologação (v6.4)
| Item | Status | Evidência |
|---|---|---|
| Re-mixagem seletiva automática (ganho por pista, whoosh ±ms, trilha, voz; reaproveita clipes/voz/trilha; 0 créditos) — `NX_REMIX_SELETIVO`, painel de botões, `remixPlan(medidas)` | **IT** (lógica + integração estática) · efeito audível **IH** | tests/run.js; `audit-mp4` imprime o comando com as medidas |
| Recuperação de produção interrompida (local e pelo servidor) | **IT** (API simulada em Chrome: 8 envios, 0 reenvios na retomada, 1 cobrança por passo) | tests/browser.cjs §5 — achou e corrigiu bug real: cancelar apagava o registro do job pendente (erro `ABORTED_RUN` prefixado deixava de ser fatal) |
| Telemetria individual (fila fal, geração Kling, FLUX, fotografia, narração, mixagem, montagem, auditoria, exportação, total, créditos, tentativas/falhas) | **IT** (estrutura/retomada) · valores reais **IH** | `NX_V5.telemetria()`, painel + JSON copiável |
| Relatório de homologação do app + checklist de 20 critérios do MP4 | **IT** (MP4 sintético) | `NX_V5.relatorioHomologacao()`, `tools/homologar-mp4.cjs` |
| SQL `nx_v5_jobs`: revisado (RLS forçado, sem policies, revoke anon/authenticated, checks, função de limpeza, rollback) | **IT** (revisão) · aplicação **BD** (sem acesso ao banco neste ambiente; instruções entregues) | `supabase/` |

## Decisão do dono do produto (v6.5) — nove cenas
- **Implementado (IT):** 15 s = 9 clipes independentes (gancho + 5 ação + 2 produto + Hero), 14 planos, 450 quadros, produto ≈ 9,3 s. Custo extra: **+3 créditos** por comercial de 15 s. Com concorrência 3 não há onda extra (ceil(8/3)=ceil(9/3)=3); com limite 2 passa de 4 para 5 ondas. Tempo real só se mede em produção.

## v6.5 — Diretor Universal, nove cenas, OCR (esta etapa)
| Item | Status | Evidência |
|---|---|---|
| 15 s = **9 cenas independentes** (gancho + 5 ação + 2 produto + Hero), 14 planos, 450 quadros, produto ≈ 9,3 s. Custo **+3 créditos** (sem onda extra de fila com concorrência 3; com limite 2 passa de 4 para 5 ondas) | **IT** · tempo real **IH** | tests/run.js, browser.cjs (9 clipes na fila) |
| **120 nichos** (30 domínios de direção) e **20 formatos** em `nexora-director.js`; antes só existiam 14 perfis + matriz 13 nichos (não havia registro de 120 nichos nem de 20 formatos) | **IT** | tests/run.js: contagem, ids únicos, mapeamento a domínio |
| Classificador (palavras-chave ponderadas; baixa confiança => "inconclusivo", plano neutro, nada inventado) | **IT** (20 produtos sintéticos + desconhecido/vazio) · precisão em anúncios reais **IH** | tests/run.js |
| Seleção automática de formato; formatos 7/8/9 (prova real) NUNCA automáticos e bloqueados sem prova fornecida; formatos incompatíveis bloqueados (ex.: resistência p/ perfume, luxo p/ ferramentas) | **IT** | tests/run.js |
| Planejador de campanha (nicho, formato, conceito, arte, paleta, elenco, figurino, atividades, 9 cenas com câmera/zoom, transições, efeitos, whoosh, música, voz, narração, argumento, demonstração, Hero, CTA, política de giro) | **IT** (planos distintos entre famílias) · a narração do plano é BRIEF/rascunho; a locução final continua sendo gerada pelo gerador existente | `node tools/plano-diretor.cjs` |
| Auditor semântico de compatibilidade por **conceitos** (taxonomia 30 conceitos × domínio), não por lista de produto; 5 regressões exigidas + sinônimos/flexões | **IT** | tests/run.js |
| Integração: `theme()`/`productKind()` usam o diretor; servidor ganhou 6 temas (luxo, alimento, eletrodoméstico, ferramentas, infantil, outdoor) com 6 atividades cada e política `kind` (wear/timepiece/fragrance/rigid) que reescreve só `video_bp`/`video_b3`; créditos/estorno intocados | **IT** (estático + Chrome) · efeito visual real **IH** (precisa de clipe) | tests/run.js, browser.cjs |
| **Limite honesto**: os clipes de ação (b2) são cenas T2I sem o produto real; provador/produto no corpo/pulso com fidelidade exigem modelo de vídeo condicionado ao produto — não existe no motor atual; o diretor evita prometer isso (demonstração marcada como "simulada") | **BD** (capacidade externa) | — |
| OCR local gratuito do rótulo (Tesseract.js sob demanda, `labelOCR`/`ocrCompare`): ok / divergente / **inconclusivo** + revisão visual; nunca inventa palavras; roda em segundo plano nos clipes de produto, consultivo, não reprova nem cobra; aparece na auditoria final e no relatório de homologação | **IT** (Chrome real com Tesseract + canvas sintético) · rótulos reais **IH** | tests/browser.cjs §4b |
| NÃO coberto pelo OCR (só revisão humana): tipografia exata, logotipo, proporções/deformação finas | **IH** | — |
| SQL `nx_v5_jobs`: revisão concluída (ver resposta final); **aplicação no Supabase: BD** | **BD** | supabase/ |


## v6.6 — Integração produto×personagem, roteador de modelos, roteiro único (esta etapa)
**Correção de dado:** o custo do fluxo de 9 cenas é **29 créditos** (5 + 15 + 6 + 3), não 31 como informado antes (verificado contra `V5_CREDITS`/`v5TotalCredits` do servidor por teste).

| Item | Status | Evidência |
|---|---|---|
| Documentação real consultada (2026-12-11): `nano-banana-pro/edit` (image_urls, até 14 refs no total, 9:16), `veo3.1/reference-to-video` (image_urls, 9:16), FASHN try-on v1.6 (US$ 0,075/geração; tops/bottoms/one-pieces), `image-apps-v2/virtual-try-on` (US$ 0,04/imagem), Kling O1 reference-to-video (elements + até 7 refs, 3–10 s, 9:16, US$ 0,112/s). Preços não publicados ficam `null` (nada estimado). Acesso da CONTA a cada endpoint não foi verificado (sem credenciais) | **IT** (registro) · acesso da conta **BD** | `nexora-router.js` `MODELS`, teste confere `inInfra` contra `generate.js` |
| Roteador de modelos por tipo de cena (A produto isolado, B ação, C vestindo, D manipulando, E demonstração, F macro, G hero) com rota, etapas, risco, custo documentado e contingência | **IT** (planejamento, 20 produtos) | tests/router.inc.js, `node tools/plano-producao.cjs` |
| Padrões de cena por produto (vestuário/calçado/óculos/bolsa → C; relógio/joia/perfume → D; ferramenta/eletrônico → D/E; suplemento/casa/pet → B) — nenhum produto usa os 7 tipos | **IT** | tests |
| **Cenas C/D/E (personagem vestindo/manipulando o produto REAL): NÃO ativas no fluxo pago.** Exigem passo pago novo (still integrado por edição multi-referência → validação → vídeo). Sem autorização + homologação, o plano aplica a CONTINGÊNCIA (B + A/F/G; nunca produto inventado, nunca foto estática de personagem). A cobrança/estorno (travados) NÃO foi alterada e não existe preço de crédito para o still integrado | **BD** (autorização de custo + homologação real) | tests (status `pendente_autorizacao`; com autorização simulada a rota fica `pronto`) |
| Try-on dedicado FASHN/image-apps-v2 e Kling O1: documentados, **não** existem na infraestrutura e só entram com autorização | **BD** | — |
| Product Identity Lock em SÉRIE TEMPORAL (`fidelitySeries`/`auditIntegrationClip`): presença, deriva de proporção, salto de área (morphing), cor, OCR; reprova/inconclusiva/aprovada_consultiva; sempre exige revisão humana | **IT** (quadros sintéticos em Chrome) · aplicação em vídeo real **IH** · ligado somente a clipes de integração (inexistentes até a autorização) | tests/browser.cjs §4c |
| **Roteiro = fonte única**: o diretor gera o roteiro (nome, características verificadas, argumento do nicho, gancho, CTA única, janela de duração); o gerador de IA só substitui se o roteiro dele for APROVADO (nicho, duração, nome, CTA, termos proibidos); texto automático reprovado é substituído antes da voz; texto digitado pelo usuário nunca é alterado; suplemento esportivo mantém o manifesto travado | **IT** (lógica + integração estática) · efeito na locução real **IH** | tests (20 produtos × 4 durações), `relatorioHomologacao().roteiroAprovado/roteiroFalado` |
| Medir a duração REAL e re-ajustar: `refitScript` devolve roteiro encurtado/alongado para NOVA validação; a reexecução do TTS depende de acionamento (não automático) | **PI** | tests (lógica) |
| Texto falado = roteiro aprovado: verificação pelo cruzamento Whisper↔script já existente (≥ 97 %) + registro do texto falado no relatório | **IT**/**IH** | `__nxFinalSpokenScript` |


## v6.7 — Locução automática, roteador multimodelos, homologação econômica FASHN, Supabase validado
| Item | Status | Evidência |
|---|---|---|
| **Locução automática completa**: sintetiza → mede a fala real → ajusta o roteiro por LINHAS inteiras (nunca corta palavras) → REVALIDA no diretor → regenera → confere (janela 0,94–1,22x) → legenda/CTA/voz leem o mesmo texto final. Máx. 2 sínteses (+1 crédito de TTS por regeneração, `submit_tts`=1). Texto digitado pelo usuário e manifesto esportivo nunca são alterados; ajuste reprovado NÃO vira texto genérico | **IT** (respostas simuladas: curta, longa, falha, sem convergência, texto incompatível) · com TTS real **IH** | tests/router.inc.js; `NX_DIRECTOR.voiceLoop`; relatório `locucaoAutomatica` |
| Roteador multimodelos com ranking multicritério (fidelidade, interação, custo documentado, referências, estabilidade; velocidade NÃO pontuada por falta de dado oficial): FASHN para tops/bottoms/one-pieces; Nano Banana Pro para composição geral/biquíni/calçado/acessórios; FLUX.2 Edit (US$ 0,012/MP) e Kontext como reservas; Kling 2.6 por padrão (US$ 0,07/s) e Kling 3.0 só com recurso exclusivo (quadro final, multi-plano, elementos, 3–15 s) | **IT** (planejamento) | tests/router.inc.js |
| **Passos de try-on dentro do app (servidor)**: NÃO implementados de propósito — dependem da homologação do FASHN e de definir preço em créditos (cobrança travada). Até lá, cenas C/D usam a contingência (B + A/F/G) | **NI** (intencional) · **BD** | `status: pendente_autorizacao` |
| **Homologação econômica FASHN → 1 clipe Kling** (`tools/homologar-fashn.cjs`): plano com custo exato, 4 etapas, travas (só `--executar` + `--autorizo-usd` ≥ custo; sem FAL_KEY não chama; etapa 3 só após aprovação visual humana; repetir a etapa exige `--refazer`), auditoria temporal local | **IT** (servidor fal simulado, 13 verificações) · execução real **BD** (sua autorização + FAL_KEY + fotos) | tests/fashn.cjs |
| Custo documentado do teste: FASHN US$ 0,075 + Kling 2.6 5 s US$ 0,35 = **US$ 0,425** (Kling 3.0: US$ 0,56 → total US$ 0,635). Exclui foto de modelo (sua), novas tentativas, câmbio/impostos | — | `node tools/homologar-fashn.cjs plano` |
| **Supabase**: o SQL REAL foi executado num Postgres em memória (PGlite) com papéis anon/authenticated/service_role(BYPASSRLS): idempotente, RLS forçado sem policies, service_role grava/lista (caminho autorizado do servidor), anon/authenticated negados, defesa em profundidade se privilégios forem reconcedidos, isolamento entre usuários, upsert sem duplicar, limpeza 7 dias, CHECKs, rollback e reaplicação | **IT** (15 verificações) · aplicação no projeto real **BD** | tests/rls.cjs |

## Pendências externas (não resolvíveis sem créditos/humano)
1. Aplicar `supabase/nx_v5_jobs.sql` (opcional) no Supabase.
2. Gerar 1 comercial real para homologar: abertura (produto em 1,2 s), whoosh audível, rótulo legível, Hero, legenda/CTA fora do rótulo, assinatura sonora, tempos.
3. Rodar `node tools/audit-mp4.cjs arquivo.mp4` nesse MP4 e revisão humana de fidelidade e estética.
4. OCR em produção: o Tesseract.js é baixado do CDN público no navegador do usuário (grátis; ~17 MB de idioma na 1ª vez). Rótulos reais (curvos, brilhantes, pequenos) podem dar "inconclusivo" — só um MP4 real mostra a taxa de acerto.

## Próximos passos locais possíveis
- Medição de custo/tempo em produção após a homologação.
- Acionar a re-mixagem automática a partir da triagem (hoje é sugerida, não automática).

## v7.0 — QUALITY FIRST (comando supremo "Hollywood Absolute Masterpiece")
Checkpoint recuperável: tag git `checkpoint-v6.7-estavel` (= c983cbd). Para voltar: `git checkout checkpoint-v6.7-estavel`.

**Implementado e testado localmente (planejamento, não prova audiovisual):**
- `nexora-quality.js`: matriz de 100 pontos (12 critérios), falha crítica limita a nota a 79, critério sem evidência = 0 ("não avaliado"), nunca 10/10 automático (exige revisão humana nominal); storyboard por cena derivado do plano (campos sem fonte = `a_definir_na_geracao`, nada inventado) + validação Nível 1 (9 cenas, gancho, Hero, repetição, produto protagonista); mapa dos 20 papéis da agência para módulos reais (lacunas marcadas "parcial"); orçamento consolidado de homologação multinicho (só USD documentado). Testes: seção em `tests/quality.inc.js` (10 verificações).
- Ainda NÃO ligado ao index.html/fluxo de produção (módulo isolado até haver evidências reais para alimentá-lo).

**Pendente / bloqueado (não declarado como feito):** auditoria atualizada de modelos externos (Veo, Runway, Seedance, Sora, Luma, Hailuo, Wan, ElevenLabs etc.) com preços/disponibilidade na conta; testes audiovisuais pagos (aguardam autorização financeira: jeans US$ 0,425; demais no `orcamentoHomologacao`); homologação multinicho (5 categorias); whoosh sincronizado ao quadro validado no MP4; revisão auditiva humana; Quality Lock (só após 10/10 humano); fase de otimização de custo (só depois). Etapas 17–24 da ordem dependem de geração real.

## v7.1 — Modo modular universal 5×2s (10 s) + Quality Lock
- `nexora-modular.js` (plano de 5 tomadas de 2,0 s, ângulos distintos, 5ª tomada superior/diagonal sem repetir a abertura; suporte físico inferido da classe do produto; travas universais nos prompts; compliance TikTok Shop; linha do tempo de cortes 2/4/6/8 s) e `tools/montar-modular.cjs` (montagem FFmpeg determinística: cortes secos exatos + whoosh sintetizado localmente sobre a trilha; `gate` = duração 10,0 s, 9:16, áudio, sem quadros corrompidos/congelados, picos nos 4 cortes, matriz técnica parcial). Testes: `tests/modular.inc.js` (clipes sintéticos, 0 custo).
- `index.html`: ramo opt-in em `nxVeoAssemble` (`window.NX_MODULAR_10S === true`, desligado por padrão) + script `nexora-modular.js?v=710`.
- **NÃO feito:** geração dos 5 clipes de 2 s no servidor (`generate.js`) — é chamada paga e a duração mínima aceita pelos modelos (Kling 2.6: 5/10 s; 3.0: 3–15 s) precisa ser confirmada; por isso o modo fica desligado até autorização. Conflito registrado: o CLAUDE.md descreve cadência de 4 fases em 10 s e "levitação permitida"; o modo modular segue a ordem mais recente (sem flutuar, sem repetir plano) e coexiste com o padrão anterior.

## v7.2 — Liberação para produção (ABORTED_RUN rastreável)
- `index.html`: `nxAbortRun(reason)` — toda interrupção da execução (cancelamento, teto de tempo, saldo, uso dos clipes prontos, troca de foto) registra a causa em `window.__nxAbortReason` + console e a mensagem ao usuário informa o motivo e que os clipes concluídos foram preservados (a recuperação de jobs `v5_jobs` já consulta a tarefa original antes de nova chamada). Causa real dos ABORTED_RUN passados NÃO identificada sem logs de produção: agora o próximo caso será identificável.
- Modos disponíveis em produção: Hollywood 15 s (9 cenas, 29 créditos), 10/20/30 s existentes. Modular 5×2s fica OFF (flag `NX_MODULAR_10S`), sem bloquear nada.
- Orçamento do 1º comercial (creatina, 15 s, fluxo atual): 9 clipes de 5 s = 4× Kling 3.0 Pro (US$ 0,56) + 5× Kling 2.6 Pro (US$ 0,35) = US$ 3,99 + Hero PNG/stills (≈ US$ 0,05–0,30; preço FLUX/birefnet da tabela do projeto) ⇒ ~US$ 4,0–4,3; 29 créditos do app; teto proposto US$ 6,00 (inclui 1 regeneração seletiva de 2 clipes).

## v7.3 — Higienização: causa raiz do bloqueio "rótulo alterado pela limpeza (correlação 0.19)"
**Causa raiz (deficiência do algoritmo, não adulteração):** `validateCut` comparava a luminância 24×24 do centro da CAIXA de cada imagem. Foto original com fundo não branco (caixa = quadro inteiro), mão/braço dentro da caixa ou produto reenquadrado ⇒ as duas assinaturas cobriam regiões diferentes (correlação 0,05–0,19 mesmo com rótulo intacto). Segunda causa: a razão de área recorte/original contava o fundo colorido como produto ("perdeu 76% da área").
**Correção (`nexora-v5-commercial.js`, limites 0,2/0,5 INALTERADOS, Product Identity Lock mantido):** `labelAlign`/`labelCorrCore` = correlação na MESMA grade, só pixels do produto (alfa do recorte, erodido 2 px), excluindo pele (mão) nas duas imagens, com busca de deslocamento/escala e 2ª hipótese para recorte reenquadrado; razão de área ignorada só quando a original tem fundo não branco. Rótulo realmente adulterado continua reprovado (teste). Cache-bust do v5 → `?v=730`.
**Testes (`tests/browser.cjs` §7, Chrome real, produto sintético com fundo colorido + mão):** fiel no mesmo quadro (corr 1,00), deslocado (0,83), reenquadrado (0,37) aprovados; adulterado reprovado; regra antiga reprovava (era o bloqueio).
**Créditos:** passos `hand`/`cutout` têm `creditCost = 0` no servidor (só custo fal.ai de FLUX.2 Edit + birefnet, ≈ US$ 0,03+0,01 por tentativa, até 2 tentativas por foto). Nenhum crédito NEXORA é debitado por higienização reprovada; clipes de vídeo é que cobram.
**Pendente (honesto):** troca automática para outra foto da galeria após reprovação NÃO implementada (troca manual funciona: o estado de reprovação é zerado ao enviar nova foto, linha ~11687); OCR como verificação complementar da higienização não implementado (OCR existe só no auditor de clipes). Não testado com a foto real da creatina (não tenho o arquivo): validado com produto sintético que reproduz a falha.

## v7.4 — Correção cinematográfica pós-auditoria do vídeo `nexora-dna-4ad2-3860-15s.mp4` (nota visual do usuário 7,0/10)
**Auditoria técnica local (`tools/audit-mp4.cjs`, 15,019 s, 450 q, 1080×1920, 30 fps, -13,0 LUFS, pico -1,7 dBFS):** whoosh com transiente em 8/10 cortes e sincronia ±1 quadro em 4/8 (mediana -17 ms). Quadros do vídeo (contact sheet): 3 cenas de boxe/luvas, pessoa estática com faíscas, produto "flutuando" em pedestal circular repetido ×5, legendas sobre o produto, starburst exagerado.
**Causas raiz identificadas (com evidência no código):**
1. Narração de suplemento vinha do `NX_SPORT_MANIFEST_SCRIPT` (travado, sem diretor) e a IA recebia `visualDescription` (descrição da embalagem) ⇒ "Pote vibrante e rótulo em alto relevo prateado". 
2. Só ~1/3 dos planos tinha zoom de entrada (regra antiga `zoom_nos_cortes`).
3. Prompts de vídeo/still pediam "light streaks/particles/sparks" (starburst) e partículas/feixe/micro-flash fortes no compositor.
4. Luvas/boxe apareciam em cenas que não eram de combate (nenhum negativo no prompt).
5. Caminhos legados coexistem: o manifesto esportivo v177–v189 (`nxVeoAssemble`, `!nxV5On`) usa STILLS de atletas (foto animada) e Hero 2.5D — viola a regra de personagens em movimento real; NÃO removido nesta versão (ver pendências).
**Implementado e testado (280 + 60 testes, 0 falhas):**
- `nexora-director.js`: biblioteca de superganchos (14 estruturas, 7 tipos, sem repetição por histórico), estrutura em 7 partes, CTA persuasiva variável (1× "sacolinha"), `charRange` (metas do usuário), `approveScript` reprova descrição visual da embalagem e texto sem supergancho; varredura 120 nichos × 4 durações × 3 sementes = 960 roteiros aprovados; corrigidos 2 bugs antigos (pet→"kids", saúde→"kids").
- `index.html`: suplementos passam pelo diretor (manifesto vira contingência), IA sem `visualDescription`, ciclo de locução também para suplementos, partículas 64→14, feixe de luz −65%, micro-flash desligado.
- `nexora-v5-commercial.js`: zoom de entrada em TODO plano (principal 5–12%, produto ≤ 8%, micro 2–4%, 0,10–0,27 s) + verificação; Safe Zone Engine (`safeZone`, `setSafePlatforms`, máscaras versionadas; só margens com fonte).
- `functions/api/generate.js`: prompts sem starburst/flash/faíscas; negativo "NOT a combat sport: no boxing gloves…" fora de combate.
- CLAUDE.md: levitação deixa de ser permitida; regras permanentes v7.4.
**Pesquisa de ganchos (fonte oficial lida: ads.tiktok.com blog "creative best practices"):** proposta de valor logo no início; 90% do impacto de lembrança nos 6 primeiros s; até 15 s tende a render melhor; legendas e respeitar safe zones; som vital; músicas rápidas/energéticas ~2× melhor no Brasil. NÃO consultado: Creative Center/Top Ads/Keyword Insights (exigem sessão/dados de desempenho) ⇒ nenhuma frase foi declarada "mais eficiente"; a biblioteca é de estruturas, não de ranking.
**NÃO feito (pendente real):** remover/trocar os stills de pessoas do manifesto legado e a composição 2.5D do Hero; posição do produto vs. plataforma (produto parece flutuar: `compose` usa base fixa 0,66–0,72 e a plataforma gerada varia) e plataformas circulares repetidas; legenda fora do corpo do produto (hoje só protege a zona do rótulo); avaliação/troca de modelo de voz (ElevenLabs etc.); validação de whoosh ≤ 33 ms no MP4 novo (precisa de nova exportação); regeneração/reedição do vídeo auditado (clipes originais não disponíveis neste ambiente).

## v7.5 — Correção das causas raiz da v7.4 (sem novos módulos; sem chamadas pagas)
**Checkpoint:** tag `checkpoint-v7.4` criada antes desta versão (`git checkout checkpoint-v7.4` recupera o estado anterior). Todas as exigências v7.4, os 62 módulos, 120 nichos/20 formatos e a estratégia Quality First permanecem.
**Corrigido:**
1. **Pessoas estáticas:** manifesto legado agora usa `video_person` (trecho de clipe gerado); `NX_V189_STILL_KEYS` só tem fundos; servidor sem `athlete_*`; `nxIsPersonItem` impede foto/keyframe como contingência de vídeo; auditoria T13 = ZERO fotos de pessoas. V5 (`items`) só emite `type:"video"`.
2. **Produto flutuando:** `compose` deixou de usar altura fixa; `anchorFromRows` (borda única = bancada; duas bordas = topo de pódio) + reenquadramento do fundo para `TARGET_BASE 0,60`; sem evidência ⇒ `studioSurface` (piso conhecido). Zoom do compositor ancorado na base (`mv.anchorY`, `cameraAt` devolve `panY`).
3. **Legenda × produto:** `labelZone` agora é o produto inteiro (topo → sombra de contato) acompanhando zoom/punch; teste em todos os planos de 10/15/20/30 s.
4. **Plataformas repetidas:** superfícies V5 já eram variadas e não circulares (teste existente: palco, estúdio e plataformas sempre distintos); agora o prompt exige UMA borda frontal nítida (ajuda a detecção) e a direção Sony A7 IV 85mm f/1.4 nos 3 cenários.
5. **Zoom/whoosh:** teste sobre `NX_V5.items` (4 durações) — todo plano tem punch 0,10–0,27 s e `sfxKind`; sincronia ≤ 1 quadro já coberta em run.js §1.
6. **Voz:** o servidor já integra `fal-ai/elevenlabs/tts/multilingual-v2` e `minimax/speech-02-hd`; 60 vozes PT-BR travadas; nada contratado/alterado.
**Limites honestos (exigem homologação audiovisual real):** a detecção de superfície foi provada com superfícies sintéticas e no Chrome, NÃO com imagens reais geradas por IA; superfície muito baixa (>~70%) cai no estúdio controlado em vez de reenquadrar; com Instagram Reels Ads (base 35%) a faixa livre sob o produto é de ~5% (legenda reduzida); sem fotos de atleta o caminho legado reutiliza as janelas dos 2 clipes (menos variedade) — o caminho V5 não é afetado; whoosh ≤33 ms e qualidade artística só se comprovam em MP4 real.

## v7.6 — Bloqueio `roteiro_sem_cliche` (emergencial)
**Causa raiz:** (1) a linha "Todo dia conta / Sem atalhos / Cada treino conta" era TEXTO FIXO do auditor (`info`), não a expressão achada; (2) o regex de clichês incluía `monohidratad[ao] em pó` = o NOME do produto ("Creatina Monohidratada em Pó"), logo todo roteiro correto que citava o produto era reprovado (falso positivo sistemático); (3) o gerador do diretor tinha a linha "Disciplina todo dia, sem atalhos…" (suplementos) que o próprio auditor reprova; (4) o roteiro da IA do servidor (faixas 260–290) nunca era reparado — só barrado no gate, DEPOIS da síntese paga de voz (a locução já rodava antes do gate: custo desperdiçado). Divergência UI/servidor/auditor: faixas de caracteres (UI 260–290, servidor 260–290, diretor 220–280) — unificadas.
**Correção:** auditor reporta a expressão exata e ignora o nome do produto; `repairScript` (≤3 passes + diretor) antes da voz/gate; voz não é sintetizada se o roteiro continuar reprovado; roteiro manual respeitado; cache de narração descartado quando o texto muda; metas unificadas (UI, servidor, diretor, homologação); gerador com limite de menções do nome e linha "sem atalhos" trocada.
**Testes (322 + 67):** reprodução do erro, clichê real, falso positivo, reparo, idempotência, gate manual × IA, ordem reparo → voz → gate, metas unificadas e varredura gerador × auditor (nichos × 4 durações × 2 sementes, sem reprovação). Cache-busting `?v=760`.

## v7.6.1 — Validação semântica contextual (produtos com "carrinho" no nome)
**Causa:** filtros de palavra isolada (`carrinho|link abaixo` no auditor V5, diretor, homologação e modular; `carrinho(?!\s+de\s)` no servidor/cliente) reprovavam o próprio nome do produto (ex.: "Carrinho Elétrico Infantil", "Carrinho Porta Temperos") e apagavam o nome dos prompts. **Correção:** `CART_RX`/`cartIssue` contextuais (nome do produto removido antes do teste; só referência comercial bloqueia); mesmo critério no servidor, no cliente e no modular; categoria semântica do V5 agora considera a classificação do diretor (vitaminas/meias esportivas não ficam "generic" — achado da varredura: 4/1440 roteiros do diretor reprovados pelo auditor). **Varredura:** 120 nichos (nenhum excluído) × 4 durações × 3 sementes = 1440 roteiros + 120 planos modulares, 9 produtos "carrinho" × 4 × 3; nenhum nicho cadastrado contém outros termos comerciais sensíveis (estoque, promoção, desconto, preço, oferta, frete, grátis, marketplaces). Testes: 331 + 67. Cache-busting `?v=770` (modular `?v=771`).

## v7.8 — Hollywood Absolute Premium Motion Engine (parcial, sem chamadas pagas)
**Feito:** CTA em tamanho FIXO igual ao da legenda (sem zoom/pop, wrap ≤ 90%, teste real no Chrome); locução mais densa e unificada (150–200 | 260–320 | 340–420 | 500–620 chars; diretor = servidor = UI = homologação); auditoria visual do still de ação (`scene_activity_check`, 0 créditos NEXORA) com 1 regeração contra luvas/boxe fora de combate; zoom tipo B de apresentação 4–8% com giro ≤ 3° (tipo A de transição segue 5–12%); punch de entrada do produto ≤ 5%; whoosh cravado na grade de 30 fps; demo de pó sem nuvem/derramamento; cache-busting `?v=780`.
**Limites honestos (pendentes):** (1) dessincronia de whoosh medida no MP4 real (2/8 ≤ 33 ms) — a correção de grade é hipótese, exige novo MP4 para provar; (2) aspecto de recorte do produto: só relight/sombra local; relight generativo (FLUX.2 Edit/Nano Banana Pro) com colagem protegida precisa de custo apresentado e AUTORIZAÇÃO; (3) produto estático nos clipes Kling, repetição de atividades e persuasão da voz só se provam com nova produção real; (4) testes de dinamismo/OCR/tracking temporal não implementados; (5) nenhuma aprovação editorial declarada.

## v7.9 — Hollywood Premium Product Excellence (parcial, sem chamadas pagas)
**Feito (local):** homologação isolada do mockup (`tools/homologar-mockup.cjs`, custo esperado US$ 0,21; teto consolidado sugerido US$ 0,42); auditoria de dinamismo/consistência temporal (`tools/lib-dinamica.cjs`, `tools/audit-dinamica.cjs`, testada no MP4 real de 15 s); telemetria com caminho crítico; testes `tests/v79.inc.js` (345 + 71 passando); cache-busting `?v=790`.
**Pendente (exige autorização/produção real):** executar a homologação A×B×C com a foto da creatina; só então decidir a técnica de produção e integrá-la; OCR real (tesseract não instalado); validação auditiva do whoosh no MP4 novo; nenhuma aprovação editorial declarada.

### v7.9.1 — Teste 04 (mockup premium) pela rota de homologação autenticada
Sem expor chave: botão "TESTE 04" no painel de homologação (conta em `HOMOLOG_ADMIN_EMAILS`, token HMAC, teto US$ 0,42 no servidor, 0 créditos do app). Passos `t4_nbp` e `t4_flux2` sobre a FOTO ORIGINAL; campo opcional para o mockup atual (lado A). Execução depende da sessão logada do usuário; nenhuma chamada paga foi feita pelo agente.

## v8.0 — Premium Product Cinema Engine (Nano Banana Pro no fluxo real)
**Feito:** passo servidor `mockup:0..3` (Nano Banana Pro; FLUX.2 Edit alternativo), 4 direções + adaptação por tipo de produto; auditoria de fidelidade por visão com 2 tentativas e fallback protegido; evidências em `window.__nxV5Mockups`; testes `tests/v79.inc.js` (355) ; cache-busting `?v=800`.
**Custo adicional previsto por comercial de 15 s:** ~4 mockups × US$ 0,15 = ~US$ 0,60 (pior caso com 2ª tentativa em todos: ~US$ 1,20) + auditorias por visão (centavos), SOMADO ao custo de vídeo já existente.
**Limites honestos:** a fidelidade é auditada por modelo de visão (pode errar) e exige revisão humana do primeiro comercial; o mockup só é provado no comercial real; Kling pode mover/deformar o produto no vídeo (auditoria de clipe existente continua); OCR local indisponível; sem nota 10/10.
**v8.0 — correção de corrida latente:** `syncOnce` marcava a rota como sincronizada antes de terminar; chamadas concorrentes seguiam sem as linhas do servidor e podiam reenviar um clipe já pronto (detectado como falha intermitente em ~1/3 das execuções do teste de recuperação). Agora é uma promessa compartilhada (4/4 execuções estáveis).

## v8.0.1 — Controle de orçamento em US$ + superprodução de homologação
`localStorage.nxUsdCap = "7"` ativa o guard: cada envio pago é recusado ANTES de sair se gasto estimado + custo do passo > teto (erro fatal `USD_BUDGET`). Custos conservadores por passo (flux 0,03; birefnet 0,01; T2I 0,05; mockup NBP 0,15; Kling 3.0 5 s 0,70; Kling 2.6 5 s 0,35). Gasto/estimativa em `NX_V5.telemetria().usd`; tempos por etapa e caminho crítico em `telemetria()`. A geração é disparada pelo usuário na interface logada.

## v8.1 — Viabilidade financeira e operacional
**Servidor:** reserva de orçamento persistente (pool + por produção), fail-closed, liberação em falha, 402 `V5_USD_BUDGET`; ativação por env `V5_USD_BUDGET` / `V5_USD_PER_RUN` (o dono define no Cloudflare; NÃO renovado automaticamente). Requer a tabela `nx_v5_jobs` (supabase/nx_v5_jobs.sql) — sem ela o controle ativo bloqueia (fail-closed) em vez de gastar sem registro.
**Custo estimado 15 s:** ~US$ 4,54 (vídeos 3,50 + mockups 0,60 + imagens 0,29 + auxiliares). Metas US$ 2,00/1,00/0,50 NÃO são atingíveis sem reduzir cenas/clipes ou trocar modelo de vídeo (95% do custo) — decisão do Quality Lock após a homologação.
**Tempo:** gargalo provável = 9 clipes Kling em ondas de 3 jobs; concorrência inicial 5 (recuo para 2 em 429). A medição real depende de `NX_V5.telemetria()` de uma produção — ainda não recebida.
**Limites:** proteção contra duplicidade = jobs recuperáveis + regenToken (já existentes); controle de simultaneidade no servidor não implementado (só no cliente).

## v8.2 — Recuperação persistente e estabilidade (12/12/2026)
**Feito (commit 24b7938 + este):** `ABORTED_RUN` prefixado não derruba mais a montagem e a causa é preservada (`nxV82AbortCause`); o teto global de tempo agora considera a auditoria de fidelidade dos mockups como trabalho ativo (`gs.aux`) — antes ela rodava fora do semáforo e o teto de 900 s podia disparar entre jobs; painel de tempos integrado e recolhível; retomada de 7 dias (`v5_jobs` com `resume:true`, só `done`, só do próprio usuário) + `v5_runs`; botões **Retomar produção interrompida** × **Criar novo comercial original** (retomada de USO ÚNICO; padrão = 30 min como antes; clipes antigos nunca entram sozinhos num comercial novo); regenerações com `salt` registradas em livro separado (`client_run = <run>|regen`), sem sobrescrever o job original.
**Recuperação do comercial de 12/12:** 9/9 clipes `done` baixados e íntegros (ffprobe/decodificação), remontagem LOCAL aproximada de 15 s (sem locução, legendas, CTA, whoosh/zoom do compositor). Locução, mockups e timeline originais NÃO foram recuperados (viviam só no navegador).
**Alerta de auditoria:** `nx_v5_jobs` guarda o PRIMEIRO resultado de cada passo; as regenerações (2 clipes reprovados na auditoria) não eram gravadas. Logo, 2 dos 9 clipes recuperados podem ser os reprovados — conferir visualmente antes de usar.
**Financeiro:** `reserved` = estimativa reservada, não cobrança confirmada (não existe estado "confirmado"; a fal não devolve custo efetivo). 11 reservas de vídeo para 9 clipes e 6 mockups para 4 direções são compatíveis com 2 regenerações `bp` e 2 retentativas estritas de mockup (inferência pelo código/horários, não prova). Os 3 créditos extras (32 × 29) continuam SEM conciliação: exigem o extrato de créditos. Nenhuma reserva foi apagada; orçamento de US$ 7,00 intacto.
**NÃO feito / sem medição:** metas de 5 min / 3 min / 90 s, montagem progressiva, independência da aba do navegador, armazenamento persistente próprio dos clipes (URLs fal.media têm validade desconhecida — copiar para Supabase Storage/R2 é a solução, tem custo de armazenamento e exige decisão) e meta de US$ 0,50–1,00. Nenhuma foi medida; não declarar atingidas.

## v8.3 — Finalização operacional (12/12/2026)
**Implementado e testado (392 testes + 71 de navegador, 0 falhas):** política única de aborto `NX_V5.classifyAbort` (pura) com SIMULAÇÃO do ABORTED_RUN em teste (9/9 prontos → monta; teto/“usar prontos” → monta com os prontos; recurso obrigatório faltando sem teto → continua fatal; cancelamento do usuário → nunca monta sozinho; erro 402 → fatal); validação de cada clipe ao chegar (`validateClipBlob`/`clipMetaOk`, 9:16 e duração plausível; indeterminado nunca bloqueia); manifesto persistente da produção (`v5_manifest`: roteiro, plano, voz, tema, hash, versões; ≤14 KB no `nx_v5_jobs`, sem migração) carregado na retomada; consulta de conciliação `supabase/consulta_extrato_creditos_v83.sql` (usa `credit_ledger`).
**Já existia (verificado):** espera por Web Worker (`NX_WSLEEP`) — polling e esperas não sofrem throttling em aba oculta; download dos clipes em paralelo, à medida que chegam.
**NÃO implementado (sem comprovação, não declarar):** montagem progressiva dentro do compositor (enquadramento/câmera/cortes por clipe antes do fim) — hoje só download+validação são progressivos; OffscreenCanvas/WebCodecs (renderização ainda depende da aba); metas de 5 min / 3 min / 90 s (nenhuma medição real de fornecedor foi feita; o gargalo medido no CSV é fila/GPU dos 9 clipes Kling + 2 regenerações + retentativas de mockup); metas de custo US$ 2,00/1,00/0,50 (≈95% do custo é vídeo Kling; exige trocar modelo/reduzir cenas = só após Quality Lock).
**Impedimentos reais:** (1) locução, mockups e timeline originais de 12/12 não existem em nenhum lugar acessível — só estavam na memória do navegador; (2) guardar binários (locução/mockups/clipes) além da validade das URLs da fal exige bucket do Supabase Storage (ação sua no painel + custo) — não contratado; (3) conciliar os 3 créditos exige rodar a consulta SQL acima e colar o resultado.

## v8.3.1 — Tempo e custo medidos no CSV de 12/12 (cache-busting 833)
**Causa do tempo (medida nos timestamps):** o limite de concorrência 5 forçou 2 ondas de vídeo (1ª: 02:16:40→02:21:35–02:22:23; 2ª: 02:21:36→02:24:38–02:27:59), depois 2 regenerações de produto, cada uma com mockup novo (02:27:22 e 02:27:45) + vídeo `bp` (02:27:49 e 02:28:08). **Corrigido:** concorrência inicial 10 (recuo proporcional 2–5 em 429) e regeneração reaproveita o mockup aprovado (economiza US$ 0,15 + auditoria + ~1 min por regeneração; regeneração de `bp` cai de US$ 0,50 para US$ 0,35). **Ganho de tempo NÃO medido** — depende do limite de concorrência real da conta fal; só uma produção real comprova.
**Orçamento:** pool autorizado US$ 7,00 (env `V5_USD_BUDGET`, Cloudflare), reservado US$ 5,64, saldo US$ 1,36. Custo estimado de 15 s: US$ 4,54 (+ ~US$ 0,70 de margem para 2 regenerações). O saldo na fal (US$ 19,81) NÃO altera o pool do servidor: sem aumentar `V5_USD_BUDGET` (e `V5_USD_PER_RUN` ≥ 5,30), a interface recusa a geração com 402. Valor necessário: `V5_USD_BUDGET` ≥ US$ 11,00. Ação exclusiva do dono; não foi feita.

## v8.3.2 — Orçamento: verificação prévia e simulações (cache-busting 834)
**Falha real:** `video_bp:0` recusado (HTTP 402) com pool reservado US$ 10,83 de US$ 11 (US$ 5,64 de 12/12 anterior + ~US$ 5,19 desta produção); 7/9 clipes salvos. **Por que 4,54 não bastou (provado só em parte):** a estimativa conta 1 chamada por etapa; o servidor reserva CADA tentativa (regeneração, retentativa de mockup, nova tentativa de vídeo). ~US$ 0,65 acima = ≈ 2 chamadas extras; qual exatamente exige o CSV `nx_v5_jobs` (`client_run='usdpool'`) desta produção. Além disso, o pool era compartilhado com os US$ 5,64 da produção anterior.
**Feito:** (1) `v5_budget` (somente leitura) + `preflightBudget`: antes de qualquer chamada paga calcula as etapas PENDENTES (`usdMissing`: vídeos, mockups/stills só se ainda não existem, recorte, margem = 1 regeneração por clipe pendente, máx. 2) e recusa com a lista pendente, o custo e o `V5_USD_BUDGET` mínimo; (2) decisão de reserva extraída para `v5UsdDecide` (pura) — a reserva já era gravada ANTES da soma, então reservas simultâneas só sobre-contam (nunca estouram); testes simulam orçamento insuficiente antes e durante; (3) retomada cobra só o pendente (7 clipes prontos nunca são reenviados).
**Limites:** o orçamento só rastreia a fal (vídeo/imagem/mockup); locução (ElevenLabs) e auditorias por visão (OpenRouter) não entram no pool em US$. O teto POR PRODUÇÃO vale por token de sessão (a retomada abre sessão nova ⇒ novo contador), o pool continua global.

## v8.3.3 — Produção 15|sport|891538-uc302k: 7/9 "salvos" (cache-busting 835)
**Causa (provada pelo código + CSV):** a auditoria progressiva rejeitou os clipes `bp` e, ao regenerar, zera `readyClipUrls[i]` e só restaura depois do `regenOne`. A regeneração de `bp:0` recebeu HTTP 402 (orçamento) — erro fatal — e o restauro não rodava ⇒ 2 clipes pagos ficaram nulos na interface (7/9), enquanto o banco tinha 9/9 `done`. **Corrigido:** falha fatal durante regeneração restaura o clipe pago antes de relançar. **Retomada** agora usa `noRegen` (nenhuma regeneração, nenhum gasto além do pendente). Regeneração `video_bp:1#…` com `charged=0` é por desenho (regenToken: re-sorteio sem cobrar créditos), mas a reserva em US$ (0,35) é feita. Medição real: manifesto 09:06:32 → último clipe 09:12:16 = 5 min 44 s para 9 clipes (concorrência 10).

## v8.3.4 — FINALIZAR MONTAGEM MP4 (cache-busting 836)
**Falha:** a retomada armava os 9 clipes mas o clique em Gerar era recusado por exigir foto/Hero PNG e usava a duração do seletor (10 s). **Feito:** `applyResumeToUI` (duração, produto/nicho, roteiro, voz, legendas a partir do manifesto; informa o que falta), botão **FINALIZAR MONTAGEM MP4** (habilitado só com 9/9; confirmação explícita antes da locução paga; Cancelar = sem locução), `finalizeMode` no clique de Gerar (sem foto/Hero, duração = produção recuperada, sem regeneração, uso único). Testes: 406 + 75 de navegador (retomada 10 s → 15 s em DOM real). **NÃO provado:** a montagem ponta a ponta no compositor real com os clipes de 12/12 (exige navegador do usuário + locução); outros trechos da montagem podem ainda depender da foto do produto — se falhar, a mensagem mostra a etapa exata.

## v8.3.7 — Correção do escopo do FINALIZAR (cache-busting 837)
**Erro (confirmado):** a v8.3.4 inseriu `finalizeMode` em `executeRemoveBackground()` (o mesmo texto "Envie a foto" existe 3×) e o clique de Gerar usava a variável fora do escopo (ReferenceError). **Corrigido:** declaração movida para `btnBuild.addEventListener("click")`. **Achado novo pelo E2E:** sem Hero PNG, `NX_V5.enabled()` era falso ⇒ a retomada cairia no caminho LEGADO pago (Veo). Agora `__nxV5FinalizeActive` libera o V5 só em finalizeMode e há guarda que aborta sem gastar se o V5 não estiver disponível. **Prova:** `tests/e2e-finalize.cjs` (Chrome real, site servido localmente, serviços simulados, 9 clipes sintéticos, sem foto): clica FINALIZAR, exporta MP4 (h264+aac, decodifica sem erro), 0 chamadas pagas, sem ReferenceError; nova produção sem foto continua bloqueada. **Observação:** o MP4 do E2E saiu 720×1280 / ~29,75 fps / 15,38 s (o requisito de produto é 1080×1920 / 30 fps / 15 s) — não alterei o motor; precisa de verificação separada.

## v8.3.8 — Exportação Full HD (12/12/2026)
**Causas (provadas):** (1) o canvas de renderização era 720×1280; o codificador WebCodecs pedia 1080×1920 mas recebia o quadro de 720 reescalado (upscale; clipes de 1080×1920 eram REDUZIDOS antes de codificar). Corrigido: `renderCanvas` nativo 1080×1920. (2) O "720p / 29,75 fps / 15,38 s" do E2E 837 vinha do caminho MediaRecorder (fallback VFR): o E2E servia a página em origem NÃO segura (`nx.test`) e WebCodecs só existe em contexto seguro (HTTPS/localhost). O E2E agora serve em `localhost`. **Prova:** `tests/e2e-finalize.cjs` (retomadas de 10, 15, 20 e 30 s, interface iniciada em 10 s, 0 chamadas pagas, sem foto): MP4 h264 1080×1920, 30/1 constante, 300/450/600/900 quadros, duração = sec exato, AAC (áudio +6 a +19 ms), sem tela preta nem quadro congelado; 64 verificações. **Limite:** navegadores sem WebCodecs/H.264 (ou sem mp4-muxer) caem no MediaRecorder: sai no tamanho do canvas (agora 1080×1920) mas com FPS/duração variáveis — não é garantido 450 quadros; os clipes de origem da fal são 1080×1920 (sem upscale). Voz/CTA: o E2E exporta SEM locução (sem custo); corte de narração/CTA não foi testado aqui.

## v8.4 — Cinematic Excellence Engine (12/12/2026) — nota 7,0/10 do ChatGPT em nexora-dna-eaae-c1db-15s.mp4
**Implementado (textos/prompts/parâmetros; testado sem custo):** (1) 16 superganchos novos sem "Pare tudo/Olha só"; clichês "entra na sua rotina", "olha só", "faça a sua escolha", "pare tudo" na lista ÚNICA (diretor, auditor, servidor); linhas do diretor reescritas (suplementos, ponte, CTA) — varredura 120 nichos × 4 durações × 3 sementes passa; prompt do roteiro exige argumento específico, ritmo de TV e proíbe cortar palavras. (2) Negativos de efeito (feixes amarelos/azuis, flares, partículas) em demonstração/ação/hero e ganchos tech/esporte/beleza sem streaks/flares; negativo de pó derramado/nuvem na demonstração. (3) Movimento do produto: zoom 3–6% e lateral ~4,1% (órbita) / 4,4% (hero); auditor aceita 1,03–1,08. 
**NÃO implementado (sem comprovação; exigem trabalho maior e um MP4 real para validar):** proteção temporal da identidade do produto durante o movimento e correção seletiva de regiões; legenda protegendo a caixa REAL do produto por clipe (hoje usa a altura máxima teórica do produto); 12–16 planos distintos por enquadramento real (hoje zoom digital ainda gera planos); whoosh audível validado no MP4 (loudness e clareza da voz medidos só no teste do ChatGPT: −13 LUFS/−1,8 dBTP); montagem progressiva no compositor; metas de 90 s/US$ 2/1/0,5. Nota 10/10 NÃO declarada: depende de novo MP4 real e avaliação.

## v8.4.1 (gratuito, sem produção paga)
- Feito: prompt do mockup Nano Banana Pro com integração fotográfica (luz compartilhada, light wrap, oclusão, reflexo, sem feixes/flare/partículas/névoa), hero final em mármore superior à abertura; `fidelitySeries` devolve a caixa REAL do produto (`caixa`); `labelZone` usa a altura medida (`measuredZone`) em vez da teórica; progAudit audita a identidade temporal do clipe (10 quadros) e rejeita 1× por clipe se reprovada.
- Testes: run.js 417/0, browser.cjs 79/0 (seção 12 nova: identidade temporal + legenda pela caixa medida), e2e 15 s 16/0.
- NÃO feito / depende de produção real: montagem progressiva no compositor, validação de whoosh/música no áudio exportado, 12–16 planos distintos reestruturados, metas de 90 s e custo; nota 10/10 exige homologação audiovisual humana. Deploy na Cloudflare não confirmável deste ambiente.

## v8.4.2
- Feito: montagem progressiva (preparo na chegada + decodificação paralela na montagem), auditoria `planos_reais_distintos`, `tools/audit-audio.cjs` + autoteste + checagens de áudio no E2E (10/15/20/30 s), `fullCost`, Quality Lock (API), testes novos.
- Medido localmente (sem produção real): E2E 10/15/20/30 s 88/0; áudio exportado −13 LUFS, TP ≈ −1,2 dBTP, sem saturação; whoosh ≥ +6 dB em ≥ 90% dos cortes; sincronia na mixagem ≤ 4 quadros (1 quadro só nas pistas isoladas).
- NÃO medido/atingido: redução de 90% do tempo total (exige produção real; ganho local = decodificação sequencial → paralela/na chegada), custo US$ 2/1/0,50, dependência da aba ativa (renderização continua no navegador), voz/ducking reais no MP4 (E2E sem locução paga), nota 10/10 (homologação humana).

## v8.5
- Feito: motor de movimento independente (cenário travado + camada de produto segmentada), correção das causas-raiz de copy banida e boxe repetido, testes de pixel §14, E2E checa execução do ramo.
- Análise gratuita do MP4 V8.4.2: legendas "Três segundos/Dose confiável/Constância/Sem promessas mágicas" vinham do diretor; boxe em 3 cenas; plano b1 (FLF) mistura rosto+produto (morph do Kling); refletivo espelhado nos packshots (Nano Banana).
- NÃO feito: validação no MP4 real da camada independente (precisa produção), sombra/reflexo acompanhando o movimento, hero/mockups novos (prompt) sem teste visual, 90% de velocidade, custo-alvo, trilha/ducking reais, zonas seguras por plataforma, auditoria de demonstração (pó) além dos negativos de prompt.

## v8.5.1
- Feito: fatias do b1 fora do morph FLF, hero por nicho (sem mármore fixo), sombra acompanhando produto, plausibilidade de pó (auditoria + rejeição 1×), zonas configuráveis, costBreakdown, BPM 135–155. Testes: run 427/0, browser 93/0, e2e 10/15 s 23/0.
- NÃO feito: Web Workers/OffscreenCanvas (sem gargalo local comprovado além da renderização headless: 30 s ≈ 263–308 s), reflexo acompanhando o produto, máscara com bordas refinadas por matting, diversidade de planos além da auditoria, seleção musical por faixa/licença, e todas as validações visuais no MP4 real.

## v8.5.2
- Causa-raiz da volta à higienização: retomada de uso único limpa ao clicar + produção parcial exigia foto/hero (não persistidos) → fluxo novo. Corrigido (persistência, snapshot local, painel, botão parcial).
- Débito de 30 créditos: NÃO comprovado como duplicidade (não há acesso ao banco). Consulta: supabase/consulta_extrato_creditos_v852.sql.
- A produção V8.5.1 já interrompida NÃO tem snapshot (foi criada antes): retomar exige reenviar a MESMA foto (higienização + mockup do pendente).

## V8.5.3 — correção crítica de estabilidade (retomada)
- Causas-raiz: (1) higienização automática disparada ao restaurar a foto (sem gate); (2) retomada parcial pegava a duração do seletor (revertia a 10 s) e consumia os marcadores no clique; (3) painel de retomada só existia junto do painel de tempos; (4) `resumeComplete` era chamado ao fim de `generate()`, antes do MP4 exportado.
- Corrigido: trava paga cliente+servidor, painel permanente + motor de recuperação, duração original, marcadores persistentes, conclusão só após export. Teste: `tests/e2e-recovery.cjs`.
- Pendente/não medido: o snapshot local (foto/hero/mockups) só existe para produções feitas a partir da V8.5.2; produções anteriores exigem reenviar a MESMA foto (higienização + recorte + mockup do clipe pendente, custo informado antes). Custos continuam ESTIMADOS.

## V8.6 — pendências que exigem NOVOS CLIPES (não feitos: sem geração paga nesta etapa)
- Excesso de pó em demonstrações, feixes luminosos artificiais, repetição de composições, supergancho visual fraco e hero final previsível dependem do conteúdo dos clipes; só foram tratadas as partes de edição (transições, whoosh, CTA fora do produto já existente). Registrar para homologação futura.
- Direção vocal (style/emotion) e a qualidade das transições/whoosh no MP4 real exigem validação humana (nenhuma nota artística declarada).
- Direção musical/ducking: mantidos como na V8.5.x (BPM fitness 135–155, ducking existente); nenhuma mudança nova validada nesta etapa.

## V8.7 — o que ainda exige NOVOS CLIPES / validação humana (nada pago executado)
- Supergancho visual forte, excesso de pó, feixes de luz artificiais, packshots/hero repetidos, qualidade do mockup e sobreposição CTA×embalagem na origem: dependem de nova geração.
- Lacunas semânticas roteiro×cena (ex.: "misture" sem clipe de demo) aparecem em `scriptSync().novaCena`; só reordenação/ajuste de cortes foi feito com clipes existentes.
- Direção vocal (style/emotion), 12–16 planos distintos em 15 s e qualidade fotográfica: validação humana/produção real.
- Orçamento de homologação futura: ESTIMATIVA baseada em `V5_USD_STEP` (mockup 0,15; vídeo b1 0,70, demais 0,35; stills 0,05) + voz + OpenRouter; teto por produção US$ 5,98 (V5_USD_PER_RUN). Só com autorização explícita.
