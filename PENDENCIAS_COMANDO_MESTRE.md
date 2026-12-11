# PENDÊNCIAS — COMANDO MESTRE (62 módulos) · NEXORA ABSOLUTE CINEMATIC EXCELLENCE

Arquivo de controle. Atualizado a cada etapa para permitir retomar exatamente do ponto atual.
Versão do app (BUILD): V5.7 · chave de cache (VERSION, imutável): V5.5.2 · cache-bust do front: `?v=600`.
Último commit publicado antes desta etapa: `76cf05c` (v5.9).

Legenda: **IT** = Implementado e testado · **IH** = Implementado, aguardando homologação externa (precisa de geração real/créditos ou revisão humana) · **PI** = Parcialmente implementado · **NI** = Não implementado · **BD** = Bloqueado por dependência externa.

Regra de honestidade: nenhuma nota automática 10/10. "Testado" = coberto por `node tests/run.js` (62 testes) ou `tools/audit-mp4.cjs`; qualidade artística real só se prova com MP4 gerado e revisão humana.

## Prioridade 02 — Abertura com produto (≤ 1,2 s)
| Item | Status | Evidência |
|---|---|---|
| 1º plano = teaser do produto no palco, 0,9–1,0 s (10/15/20/30 s) | **IT** | testes "1º plano mostra o produto reconhecível e dura ≤ 1,2 s" ×4; check `abertura_com_produto` em `auditPlan` |
| Presença do produto 55–68 % do tempo | **IT** | teste "produto reconhecível 55–68%" |
| Clipe real mostra o produto nos primeiros 1,2 s | **IH** | depende do clipe Kling gerado; auditar com `tools/audit-mp4.cjs` num MP4 real |

## Prioridade 03/04 — Câmera, whoosh, testes sem crédito
| Item | Status | Evidência |
|---|---|---|
| Câmera como função pura `NX_V5.cameraAt` usada pelo renderizador | **IT** | 3 testes (zoom z0→z1, punch/whip, settle) |
| Prova de renderização real de zoom em canvas (browser) | **PI** | falta `tests/browser.cjs` (playwright-core + Chrome do sistema) |
| Pico do whoosh = quadro do corte (≤ 33 ms), 8 timbres, stems independentes | **IT** | testes com WebAudio simulado (1600 amostras/quadro) |
| Prova por stem isolado em OfflineAudioContext real (browser) | **NI** | exige expor `__nxMixMaster` + browser headless |
| Whoosh mais audível sem ferir trilha/narração | **PI** | ganho de whoosh ainda não ajustado; precisa de medição por stem |
| BPM da trilha aprovada (track-008, 140 BPM) | **IT** | teste com ffmpeg |
| Planejamento estruturado quadro a quadro + gate pré-geração + matriz parcial | **IT** | `planoCinematografico`, `gatePreGeracao`, `matrizQualidade` |
| Auditoria técnica de MP4 exportado | **IT** | `tools/audit-mp4.cjs` (sintaxe testada; execução real depende de um MP4) |

## Prioridade 01 — Módulos do motor (agrupados)
| Módulo | Status |
|---|---|
| Export MP4 válido (ftyp), H.264/AAC, 1080×1920, 30 fps | **IH** (assert + auditor; validar em exportação real) |
| Mixagem multi-stem (voz, música, whoosh, impacto, sfx), ducking, master -13 LUFS | **IT** parcial: 5 stems; 7 stems (ambiente + assinatura sonora) **NI** |
| Beat grid / sincronia de cortes | **IT** |
| Auditoria progressiva por clipe + regeneração seletiva (≤2) | **IH** |
| Fila persistente local (recuperação de job) | **IH** |
| Fila persistente no servidor (Supabase `nx_v5_jobs`) | **NI** |
| Concorrência adaptativa (3→2), polling adaptativo | **IH** |
| Painel de etapas com tempos reais (`NX_STAGE`) / relatório técnico | **IH** |
| Cache inteligente por chave imutável; invalidação por troca de imagem/variante | **PI** (invalidação explícita **NI**) |
| Controle de custo (`__nxV5Cost`) e guarda de duplicidade em voo | **NI** |
| Planner de atividades por categoria + gate semântico da narração | **IT** |
| Superfícies de apresentação variadas (10 não circulares) | **IT** (teste de diversidade stage/studio/platform **NI**) |
| Premium Product Studio (Sony A7 IV 85 mm f/1.4, label lock) nos prompts | **IH** |
| Macro Engine / zoom de rótulo / lateral shift + órbita suave | **IH** |
| Hero Shot luxuoso | **IH** |
| Posição inteligente da legenda evitando marca/rótulo (geometria) | **PI** |
| Verificação de fidelidade do rótulo vs foto original | **NI** |
| Regeneração seletiva só de áudio/edição | **NI** |
| Otimização de tempo de produção (metas 8→5→3 min) | **PI** (instrumentação feita; meta não medida em produção) |
| Funções travadas (birefnet, 60 vozes, zona segura, login/créditos/estorno, chaves) | **IT** (testes de regras travadas; nada alterado) |

## Pendências externas (não resolvíveis sem créditos/humano)
- Gerar 1 comercial real para homologar: abertura, whoosh audível, rótulo legível, Hero, tempos.
- Revisão humana de fidelidade do produto e qualidade artística.

## Próximos passos (ordem)
1. `tests/browser.cjs` (playwright-core + Chrome): zoom renderizado e stems isolados.
2. 7 stems + ajuste do whoosh.
3. Geometria da legenda × rótulo; fidelidade do rótulo; custo/duplicidade; fila no servidor.
