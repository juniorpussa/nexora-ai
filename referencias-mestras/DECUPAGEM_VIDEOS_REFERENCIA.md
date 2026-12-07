# DECUPAGEM TÉCNICA DOS VÍDEOS DE REFERÊNCIA (PADRÃO OURO) — NEXORA.AI

Gerado em 2026-12-07 pela skill `video-reference-auditor` (modo B: extração local ffmpeg 1 fps + cortes `scdet` + `volumedetect`, análise visual dos contact sheets por agentes multimodais; sem `GEMINI_API_KEY` local). Fonte: `../pacote-referencia` (19 .mp4, 1 duplicata exata por SHA-256 → 18 vídeos únicos; 2 PNG). Mídias NÃO versionadas.

Limites honestos: movimentos de câmera foram inferidos de quadros a 1 fps; o detector de cenas subestima cortes suaves/zoom contínuo; o conteúdo do áudio (voz/trilha) não foi verificado, apenas presença e volume (todos têm áudio, média −10 a −32 dB).

Todos os vídeos: 720x1280, ~10,0 s, 24 fps, h264+aac.

## SÍNTESE TRANSVERSAL — PADRÃO OURO (vale para qualquer produto/nicho; nunca copiar o produto específico)

1. **Arco de 10 s em 4 blocos:** hero limpo (0–2 s) → leitura 3D 3/4/orbit (2–4 s) → macro do detalhe-assinatura (4–6 s) → prova de uso/pull-back (6–10 s) que **volta ao enquadramento do hero** como fecho estável, em loop.
2. **Cadência:** 1 a 6 cortes em 10 s; ASL ≈ 1,5–2,5 s, com um bloco mais longo (3–5 s) para o macro. Cortes secos ou por movimento (push-in, orbit, rack focus, whip), sem efeitos de transição artificiais.
3. **Câmera nunca para:** push-in, orbit curto, dolly baixo, rack focus suaves; o fecho termina com movimento lento ou calmaria com partículas, nunca frame morto.
4. **Composição:** produto centralizado ocupando ~35–55% da altura no hero (45–60% no fecho), profundidade rasa, fundo em bokeh, partículas/pétalas/gotas em primeiro plano em nichos de beleza.
5. **Luz:** low-key com contraste frio/quente e **um acento de cor por vídeo**; cenário temático ao nicho (mármore, pedestal, piso reflexivo, bancada real); luz lateral marcando volume e brilho.
6. **Física:** produto é uma unidade isolada, rígida, sem morphing e sem peças duplicadas.
7. **Riscos recorrentes a bloquear** (observados em parte das referências): mão/dedos sintéticos, deriva de cor/rodas/detalhes entre planos, texto de mostrador/legenda corrompido, preço/escassez e marcas nas legendas (conflita com o Manual Anti-Ban), fecho com CTA gráfico.
8. **Fórmula transferível:** manter o produto idêntico e trocar só o cenário/ação por nicho (vídeos 02 e 05 usam o mesmo relógio com cenário trocado).

## INVENTÁRIO DE IMAGENS
- Duas PNG do mesmo alicate de unhas postiças rosa, espelhadas horizontalmente (Ângulo 1 e Ângulo 2), sobre fundo branco: referência de produto limpo, unidade única, geometria exata a travar.

## FICHAS INDIVIDUAIS (7 eixos por vídeo)

### Fichas de referência 01–06 (analisadas por contact_sheet 1 fps; todos 720x1280, ~10,0 s, 24 fps, h264, com áudio aac)

Nota geral: sceneCuts do manifest é detector automático (limiar) e subdetecta; movimentos de câmera rápidos/whip entre frames de 1 s aparecem como "salto" no contact sheet mesmo sem corte detectado. Marco abaixo [manifest] o que vem do detector e [visual] o que vi nos frames.

---
## 01 — 0dc2a4b0 | Perfume spray de vidro com tampa dourada ("BROX SPLASH 50Z/8ml"), nicho beleza/fragrância
Manifest: cortes 1,46 / 2,96 / 4,46 / 6,00 / 7,42 s; hasAudio=true, meanVolume -30 dB, max -7 dB (áudio baixo, quase só ambiente/efeito; conteúdo não verificado).

1. Enquadramento: abre em plano aberto/médio, frasco pequeno e central (~25% da altura) sobre pedestal de mármore escuro, bokeh de pétalas e gotas em primeiro plano e fundo. Alterna para macro extremo (tampa dourada ocupando ~60% da largura), plano médio-baixo (rótulo), macro do pedestal com frasco cortado à direita, e volta ao plano aberto centrado. Produto sempre eixo central ou com leve deslocamento; profundidade forte (partículas fora de foco à frente e atrás).
2. Câmera: 0s plano aberto estático/leve push, jato de spray à esquerda; 1s push-in/macro na tampa; 2s macro mantido com jato saindo do bico; 3s tilt/dolly mostrando corpo e rótulo (câmera sobe e se aproxima); 4–5s câmera baixa rente ao pedestal, frasco deslocado à direita (travelling lateral baixo); 6s macro do bico com arco-íris/flare; 7–9s pull-back para plano aberto frontal, estabilizando (termina quase estático, flutuação leve de pétalas).
3. Ritmo: 5 cortes [manifest], ASL ≈ 1,7 s (segmentos 1,46/1,5/1,5/1,54/1,42/2,6). Cortes duros regulares a cada ~1,5 s; último plano mais longo (~2,6 s) e termina em calmaria, não em movimento de câmera (só partículas).
4. Luz/paleta: fundo escuro cinza-chumbo/azul-petróleo, contraluz quente com rim light dourado na tampa, highlights especulares nas gotas, bokeh quente. Paleta: preto/grafite + dourado + rosa-pétala + cinza prata. Cenário: pedestal de mármore escuro com veios, estúdio cinematográfico abstrato.
5. Física: frasco rígido, sem deformar; vidro transparente e refração coerentes; spray, pétalas e gotas flutuando (semi-gravidade, efeito "cinematográfico" suspenso), gotas escorrendo no pedestal; sem mão; rótulo estável (texto "BROX SPLASH 5OZ/8ml" legível, mas é marca visível). Sem morphing aparente do frasco.
6. Áudio: hasAudio=true, média -30 dB (baixa), pico -7 dB. Tipo de som: não verificado.
7. Demonstração: "hero product + ação sensorial" (spray ativo com partículas) em ciclo plano aberto > macro de detalhe > macro do mecanismo > volta ao plano aberto. Fórmula transferível: [plano aberto do produto com efeito do uso] -> [macro do detalhe premium 1,5 s] -> [macro da função/ação] -> [ângulo baixo mostrando rótulo/corpo] -> [macro com flare] -> [pull-back para hero shot estável]; partículas do universo do produto (pétalas = perfume) em primeiro plano para profundidade; corte a cada ~1,5 s.

---
## 02 — 19bbdbb7 | Relógio cronógrafo triangular preto/ouro rosé com pulseira de borracha, nicho relógios masculinos
Manifest: cortes 2,00 / 4,38 / 6,92 s; hasAudio=true, mean -18 dB, max 0 dB. Áudio: tipo não verificado.

1. Enquadramento: produto centralizado, vertical, plano médio com pulseira para baixo sobre pedestal circular com luz branca na base (0–1 s, ocupa ~40% da altura); em 2–3 s plano de 3/4 em corredor sci‑fi com neon vertical, produto ~60% do quadro; 4–6 s macro extremo no mostrador (ponteiros vermelhos, subdials), preenche o quadro; 7–9 s volta ao plano médio frontal no pedestal (~55% altura). Profundidade com fundo desfocado (bokeh de painéis).
2. Câmera: 0s plano com leve push-in; 1s aproximação (dolly in) e leve orbit; 2–3s orbit lateral lento mostrando o lado, pulseira e coroa (rotação do relógio ou da câmera ~30°); 4–6s dolly/push-in macro com rack focus sobre ponteiros e data "8" (movimento muito lento); 7–9s pull-back para hero shot, praticamente estático no final.
3. Ritmo: 3 cortes [manifest]; segmentos ~2,0/2,4/2,5/3,1 s, ASL ≈ 2,5 s. Estrutura simétrica: hero > ambiente 3/4 > macro > hero (volta ao quadro inicial, loop). Termina estático, quase com o mesmo enquadramento do início (fecha loop).
4. Luz/paleta: azul-petróleo escuro + luz branca fria do pedestal, depois bronze/âmbar quente no corredor; reflexos especulares no vidro e bisel preto; ouro rosé + preto + vermelho (ponteiros). Cenário: câmara sci‑fi/hangar futurista com faixas de luz.
5. Física: relógio rígido, flutuando/apoiado sobre pedestal; pulseira de borracha com rigidez estável; ponteiros coerentes (segundos vermelho gira de um frame a outro); sem mão; sem morphing visível entre planos (mesmos subdials e data).
6. Áudio: hasAudio=true, média -18 dB, pico 0 dB (mais alto). Conteúdo não verificado.
7. Demonstração: "hero rotativo + macro de acabamento". Fórmula: [hero frontal centrado em pedestal luminoso] -> [3/4 em ambiente temático com orbit] -> [macro 3 s de detalhe-prova (mostrador/acabamento)] -> [pull-back ao hero], sem mão; cenário temático alinhado ao produto (sci‑fi para relógio de linhas agressivas).

---
## 03 — 208a8f41 | Relógio cronógrafo amarelo/preto com pulseira de borracha amarela (marca "SENNA / Formula 1"), nicho relógios esportivos
Manifest: sem cortes detectados (0); hasAudio=true, mean -13,5 dB, max 0 dB (mais alto do lote). Áudio: não verificado.

1. Enquadramento: abre com túnel de energia circular (relógio minúsculo no centro, ~10% do quadro, vórtice simétrico); 1–2 s plano médio centralizado com o relógio flutuando (~45% altura) sobre portal; 3 s super-close no mostrador/ pulseira amarela cheia; 4–5 s macro mostrador cortado nas bordas; 6 s macro lateral da caixa e pulseira (ângulo 3/4 extremo, produto à esquerda); 7–9 s plano médio-aberto 3/4 flutuando, produto levemente à direita. Profundidade: raios, fumaça e faíscas em primeiro e segundo plano.
2. Câmera: 0s zoom-in vertiginoso a partir do túnel (push-in rápido); 1–2s estabiliza com leve orbit; 3s push-in forte até o mostrador; 4–5s macro lento com rotação sutil; 6s orbit lateral descobrindo a lateral; 7–9s pull-back/orbit suave com relógio girando em torno, termina com câmera ainda se movendo lentamente.
3. Ritmo: sem corte detectado [manifest], mas os frames mostram mudança brusca de escala (0→1 s, 2→3 s, 5→6 s, 6→7 s): são transições por movimento de câmera/zoom contínuo (fluxo único tipo "one-take" de produto). ASL tratado como plano contínuo de 10 s; mudanças de "plano" a cada ~1,5–3 s por movimento. Termina em movimento (relógio girando levemente, raios).
4. Luz/paleta: ciano/turquesa elétrico (raios) contra preto e grafite, faíscas laranja, amarelo vibrante do produto como contraste complementar. Cenário: reator/câmara industrial futurista com plataforma de luz na base, fumaça azul.
5. Física: relógio rígido, flutuando (levitação intencional); mostrador legível e estável (SENNA, 17 data, subdial verde/amarelo/azul), pulseira mantém forma; raios passam por trás e à frente sem deformar o produto; sem mão; leve variação entre frames no texto do mostrador (marca visível no produto).
6. Áudio: hasAudio=true, média -13,5 dB, pico 0 dB. Tipo não verificado.
7. Demonstração: "levitação em portal de energia + zoom contínuo". Fórmula: [entrada por túnel/portal com zoom no produto minúsculo] -> [produto flutuando no centro com efeitos de marca (raios)] -> [push-in para macro do mostrador] -> [orbit lateral na caixa/pulseira] -> [volta ao produto flutuando em 3/4]. Cor do produto = cor de contraste ao efeito de fundo.

---
## 04 — 229dc373 | Relógio digital/analógico esportivo preto com bisel prata (WR 5 BAR), nicho relógios outdoor/robustos
Manifest: cortes 1,46 / 4,46 / 6,00 s; hasAudio=true, mean -17,1 dB, max -1,8 dB. Áudio: não verificado.

1. Enquadramento: 0s plano médio-aberto frontal centrado, relógio ~35% altura, sobre pedra escura molhada com névoa; 1–2s macro lateral em 3/4 mostrando botões e coroa (produto cortado à esquerda, fundo bokeh cinza); 3s macro frontal bisel/escala numérica preenchendo o quadro; 4–5s relógio no pulso de um homem, braço horizontal entrando da esquerda (plano médio, POV-ish); 6–9s plano médio frontal do relógio sobre a rocha, dedo e mão entram por cima apontando/tocando a rocha (6–7 s), depois sai; fumaça no fundo.
2. Câmera: 0s estática; 1s dolly lateral para macro; 2s leve avanço; 3s push-in frontal macro; 4–5s câmera segue o braço (leve handheld/estabilizado) pouco movimento; 6–7s estática com mão entrando; 8–9s estática, fumaça sobe.
3. Ritmo: 3 cortes [manifest] + variações visuais não detectadas (3→4 s, 5→6 s); segmentos ~1,5/3,0/1,5/3,5 s, ASL ≈ 2,5 s. Termina estático em plano médio frontal.
4. Luz/paleta: baixa chave, cinza-chumbo, preto e prata, toque de vermelho (arco no mostrador) e verde LCD; chuva/gotas na pedra; céu nublado azulado ao fundo nos planos do pulso. Cenário: rocha vulcânica molhada, névoa, atmosfera "survival/outdoor".
5. Física: relógio rígido, assentado sobre a rocha com gravidade coerente; no pulso bem ajustado; mão humana presente: dedo apontando é a única interação (mão entra e sai, dedo apoiado perto da rocha); riscos: mostrador com dígitos que mudam de valor (12:14 → 12:15?) e mão/dedo parecem pouco naturais (dedo longo sem contato com produto). Sem morphing do corpo do relógio.
6. Áudio: hasAudio=true, média -17,1 dB, pico -1,8 dB. Não verificado.
7. Demonstração: "prova de robustez + uso no pulso". Fórmula: [hero na rocha] -> [macro dos botões/coroa] -> [macro do bisel] -> [no pulso (prova de uso e escala)] -> [hero final com atmosfera (fumaça)]. Mão só para mostrar uso/escala, nunca segurando o produto.

---
## 05 — 2a0b54d9 | Relógio cronógrafo triangular preto/ouro rosé (mesmo modelo do 02) em loja neon, nicho relógios masculinos
Manifest: cortes 4,46 / 6,92 s; hasAudio=true, mean -16,4 dB, max 0 dB. Áudio: não verificado.

1. Enquadramento: 0s plano médio frontal, produto ~45% altura em pedestal de carbono hexagonal; 1s mais fechado (~65%); 2–3s 3/4 lateral mostrando pulseira de perfil com reflexo rosa no vidro; 4–6s macro extremo no mostrador e coroa (data "8"), produto fatiado pelas bordas; 7–9s volta ao plano médio frontal (~55% da altura). Fundo: loja neon ciano/magenta desfocada, ótimo bokeh.
2. Câmera: 0s estática; 1s push-in lento; 2–3s orbit lateral (rotação) mantendo foco; 4–6s push-in macro com rack focus lento nas agulhas; 7–9s pull-back para hero shot e leve drift. Termina quase estático.
3. Ritmo: 2 cortes detectados [manifest], mas visualmente 4 blocos (0–1, 2–3, 4–6, 7–9). ASL ≈ 2,5–3 s no visual; estrutura espelha o vídeo 02 (hero > 3/4 > macro > hero).
4. Luz/paleta: neon ciano e magenta, preto carbono, ouro rosé com reflexos rosa; contraste frio/quente. Cenário: vitrine/loja cyberpunk com pedestal de carbono.
5. Física: relógio rígido flutuando levemente sobre o pedestal (sem contato claro com o pedestal nos planos 3/4); pulseira com orifícios coerente; ponteiros e data estáveis (data "8" em 4–6 s); reflexo do neon no vidro coerente; sem mão; sem morphing.
6. Áudio: hasAudio=true, média -16,4 dB, pico 0 dB. Não verificado.
7. Demonstração: igual ao 02 com cenário trocado. Fórmula: [hero frontal] -> [orbit 3/4] -> [macro mostrador/coroa] -> [pull-back hero]; troca de cenário (sci-fi/neon) por nicho/estética sem alterar o produto.

---
## 06 — 5026e47d | Pote de suplemento preto com rótulo turquesa ("AlwaysFit PRO3 Magnésio", 60 cápsulas), nicho suplementos/saúde
Manifest: cortes 0,04 / 1,96 / 2,33 / 2,83 / 2,88 / 8,38 / 8,96 s; hasAudio=true, mean -15,6 dB, max 0 dB. Áudio: não verificado.

1. Enquadramento: 0s vórtice de água/moléculas com pote minúsculo no centro (~12% do quadro) girando; 1s plano médio frontal levemente inclinado (pote ~65% altura) com feixes de luz; 2s macro extremo da tampa com gotas (rótulo cortado); 3–6s plano médio centrado flutuando (pote ~35–45% altura) com explosão radial de raios; 7s plano mais próximo (~65%), rótulo legível; 8s macro da tampa com splash de água; 9s plano médio frontal centrado (~50%).
2. Câmera: 0s zoom-in a partir do vórtice; 1s dolly com feixe de luz cruzando; 2s macro na tampa descendo (tilt); 3–6s câmera quase fixa com pote levitando e raios expandindo (zoom lento); 7s push-in leve; 8s macro com splash (tilt para baixo da tampa); 9s pull-back/estabilização. Termina em calma relativa (partículas ainda em movimento).
3. Ritmo: muitos cortes [manifest]: 0,04, 1,96, 2,33, 2,83, 2,88 (cluster de microcortes ≈ flash transition ou whip), 8,38, 8,96. Segmentos: 2,0 / 0,4 / 0,5 / 5,5 (3–8 s, longo) / 0,6 / 1,0. ASL ≈ 1,4 s se contar tudo, mas o miolo é um plano longo de 5,5 s. Transições por flash/whip e partículas; termina em plano estável.
4. Luz/paleta: turquesa/ciano neon sobre preto-petróleo, cristais e moléculas flutuando, bolhas e gotas, rótulo branco/turquesa contrastando com tampa preta fosca. Cenário: abstrato aquático-científico com raios de luz radiais (sem pedestal definido, produto levita).
5. Física: pote rígido, com rótulo legível e estável em todos os planos (texto PRO3 MAGNÉSIO, 60 cápsulas 500 mg etc.); gotas escorrem na tampa de modo coerente; produto levita (sem gravidade, estilo "hero floating"); sem mão; sem morphing perceptível no pote. O rótulo traz marca e texto regulatório (no anúncio original), não é limpo.
6. Áudio: hasAudio=true, média -15,6 dB, pico 0 dB. Não verificado.
7. Demonstração: "levitação + energia radial + macro de textura (gotas)". Fórmula: [entrada em vórtice com zoom no produto] -> [plano médio com luz cruzando] -> [macro da tampa/textura com gotas 1 s] -> [produto levitando 5 s com explosão de partículas do universo do produto] -> [macro com splash] -> [hero final centrado]. Partículas temáticas (moléculas para suplemento) reforçam o benefício sem texto sintético.

---
### Padrões em comum
- Estrutura quase fixa: hero shot centralizado (produto 35–55% da altura) -> macro de detalhe premium -> orbit/3/4 -> macro de função -> pull-back para hero estável no final.
- Câmera sempre em movimento suave (push-in, orbit, dolly baixo, rack focus); final quase estático e frequentemente repete o enquadramento inicial (fecha loop).
- Ritmo: ASL ~1,5–2,5 s; cortes ou saltos de escala a cada 1,5–3 s; um bloco longo (3–5 s) para o macro; detector subestima mudanças feitas por zoom contínuo.
- Cenário temático por nicho (mármore+pétalas, sci-fi, neon, rocha+névoa, vórtice aquático), baixa chave com contraste frio/quente, bokeh forte e partículas em primeiro plano; produto isolado, 1 unidade, rígido, sem morphing, flutuando ou apoiado; mão só no vídeo 04 (pulso/dedo, sem segurar).
- Todos têm áudio (-13 a -30 dB média, picos 0 a -7 dB); tipo de som não verificado. Rótulos/marcas aparecem nos produtos (referência original; para NEXORA, usar produto do cliente sem logos adicionais).

### Fichas 07 a 12 (análise visual por contact_sheet, 1 fps; sceneCuts/áudio do manifest)

Observação geral: análise feita pelos contact sheets (10 quadros a 1 fps). Movimentos entre quadros são inferidos pela diferença de enquadramento; o detector de cortes do manifest costuma perder "cortes" suaves feitos por push-in/orbit/whip, então onde manifest e visual divergem isso está dito.

---
## 07 - 53620a1b (10,01s, 720x1280, áudio sim, média -14,7 dB, pico 0 dB; sceneCuts: 1,96)
Produto/nicho: relógio de pulso preto fosco com mostrador de caveira 3D em relevo e coroa com detalhe vermelho (relógios masculinos / moda).

1) Enquadramento: 0s plano médio frontal centralizado, relógio inteiro sobre pedestal cilíndrico preto, ocupa cerca de 60% da altura; 1s macro do mostrador (caveira preenche o quadro); 2s macro vertical da pulseira de elos; 3-4s macro lateral 3/4 da caixa e coroa, bokeh forte do fundo; 5-9s volta ao plano médio, relógio girado 3/4 e depois frontal, pedestal visível embaixo, reflexo no piso. Profundidade rasa nos macros, fundo desfocado com neon ciano.
2) Câmera: 0s estático/leve push; 0-1s push-in até macro do mostrador; 1-2s deslize/tilt descendo para a pulseira; 2-3s orbita lateral até a coroa; 3-4s quase parada em macro lateral; 4-5s pull-back com o relógio girando (3/4); 5-9s relógio gira de 3/4 para frontal e a câmera quase parada, leve aproximação. Termina quase estático (estabiliza em plano frontal de herói).
3) Ritmo: manifest acusa 1 corte em 1,96s; visualmente há 4 "blocos" (0-1, 1-2, 2-4, 5-9) ligados por movimento contínuo (push/orbit), sem corte seco evidente. ASL aproximada 2-4s. Termina em plano de herói estável (não em movimento forte), fecho de "packshot".
4) Luz/paleta: preto + ciano elétrico, tubos de neon em formato de chevron atrás, rim light ciano nas bordas, detalhe vermelho na coroa e no ponteiro de segundos como único ponto quente. Cenário: palco escuro futurista, pedestal cilíndrico, piso espelhado.
5) Física: corpo rígido, sem deformação visível; a pulseira mantém elos e fecho coerentes durante a rotação; o relógio gira sobre o pedestal sem mão. Pequena inconsistência provável: o fundo/neon "atravessa" a pulseira translúcida no quadro 5s (reflexo ciano sobre o vidro). Sem morphing evidente no mostrador.
6) Áudio: hasAudio=true, média -14,7 dB, pico 0 dB. Conteúdo (voz/trilha): não verificado.
7) Estilo: "cinematic product reveal" sem pessoa: abertura herói, macros do detalhe diferencial (relevo da caveira, pulseira, coroa), volta ao herói. Fórmula: [herói frontal em pedestal] -> [push-in no detalhe-assinatura] -> [macro de material/acabamento] -> [macro lateral do mecanismo/botão] -> [pull-back com rotação 3/4] -> [packshot frontal estável com reflexo]. Cor de acento única (vermelho) contra paleta fria.

---
## 08 - 70b2c575 (10,01s, áudio sim, média -15 dB, pico 0; sceneCuts: 1,5 / 3,92 / 6,92)
Produto/nicho: relógio de silicone preto estilo retangular/tonneau com mostrador esqueleto dourado de elmo samurai e coroa vermelha (relógios masculinos / luxo streetwear).

1) Enquadramento: 0s close do mostrador cortado nas bordas (produto maior que o quadro); 1s macro um pouco mais aberto com caixa e parafusos; 2-3s perfil lateral em 3/4, relógio à esquerda, grande vazio preto à direita (espaço negativo), pulseira em arco; 4-6s macro extremo do elmo dourado (ocupa tudo, foco raso); 7-9s plano médio frontal centralizado, relógio inteiro sobre base de mármore preto com veios, ocupa cerca de 55-60% da altura.
2) Câmera: 0-1s push/rack-focus no mostrador; 2-3s deslizamento lateral lento (quase parado, leve orbit) na caixa+coroa; 4-6s push-in lento sobre o elmo com rack focus (ponteiros nítidos, elmo suave); 7-9s pull-out para plano frontal e parada. Termina estático em packshot.
3) Ritmo: cortes em 1,5s, 3,92s, 6,92s (4 blocos: ~1,5 / 2,4 / 3,0 / 3,1s; ASL ~2,5s). Transições: cortes secos entre escalas (macro -> lateral -> macro extremo -> plano geral). Finaliza em plano geral estável, quase 3s de hold.
4) Luz/paleta: preto, dourado quente, vermelho da coroa; fundo preto com leve gradiente âmbar e mármore escuro. Low-key com luz de borda dourada, brilho especular suave no relevo.
5) Física: produto rígido; pulseira de silicone com vazados mantém forma no perfil 3/4; relevo do elmo permanece coerente entre os macros (mesmo desenho). Texto minúsculo do mostrador ("WODE MADE") ligeiramente distorcido/ilegível: risco de texto sintético. Sem mão. Sem morphing perceptível.
6) Áudio: hasAudio=true, -15 dB média, pico 0. Conteúdo não verificado.
7) Estilo: produto-herói "luxury macro". Fórmula: [macro do mostrador, produto maior que o quadro] -> [perfil 3/4 com espaço negativo] -> [macro extremo da arte do mostrador com rack focus] -> [pull-out para packshot frontal sobre pedestal de pedra]. Cor única de metal + acento quente.

---
## 09 - 72619916 (10,01s, áudio sim, média -21,2 dB, pico -0,2; sceneCuts: 3 / 4,46 / 6)
Produto/nicho: relógio digital-analógico esportivo/tático de aço preto com marcadores luminosos verdes, mostrador "WR 5 BAR" (relógios esportivos/tático).

1) Enquadramento: 0s close lateral com mão (polegar) segurando/girando o relógio, fumaça, produto fora do centro; 1-2s macro frontal 3/4 do mostrador com pulseira, bokeh; 3s macro lateral da coroa/botões; 4-5s plano do pulso (braço entrando pela esquerda) em rua noturna com bokeh de cidade, depois plano médio do relógio no pulso, centralizado; 6-9s plano médio frontal do relógio sobre bloco de pedra negra com fumaça, ocupando cerca de 45%, espaço vazio em volta.
2) Câmera: 0s handheld/lateral estático; 1-2s push-in lento; 3s orbita para o lado da coroa; 4-5s plano de pulso parado, depois leve push; 6-9s estático com fumaça em movimento; mão entra e aponta em 6-8s (dedo apontando para o relógio, sai ~8s). Termina estático.
3) Ritmo: manifest 3 / 4,46 / 6s (4 blocos: 3,0 / 1,5 / 1,5 / 4,0s; ASL ~2,5s). Cortes secos entre ambientes; o fecho tem hold de 4s. Fumaça dá movimento ambiente no hold final.
4) Luz/paleta: preto/cinza escuro frio, verde neon dos LEDs e luminova como acento, fumaça cinza, rua noturna com bokeh branco/azul. Low-key, luz de contorno.
5) Física: produto rígido; porém a mão em 6-8s é anatomicamente estranha (dedos longos que apontam sem tocar, mão sem corpo/antebraço claro) e o pulso em 4-5s tem proporções duvidosas. Mostrador com leitura de LED presente; no 5s o relógio no pulso parece coerente. Risco de morphing/mão sintética. Sem queda; relógio sobre o bloco permanece estável.
6) Áudio: hasAudio=true, média -21,2 dB (mais baixo do lote), pico -0,2. Conteúdo não verificado.
7) Estilo: mistura de "hero shot atmosférico" + "lifestyle no pulso" + gesto de apontar. Fórmula: [close com toque da mão] -> [macros 3/4 do mostrador e botões] -> [uso real no pulso em ambiente noturno de cidade] -> [packshot sobre pedra com fumaça + gesto de apontar]. Acento verde luminoso como cor da marca.

---
## 10 - 76321501 (10,1s, áudio sim, média -13,8 dB, pico 0; sceneCuts: 0,73 / 2,03 / 2,1 / 4,03 / 6,43 / 6,5)
Produto/nicho: relógio cronógrafo dourado (rosé) com mostrador azul e pulseira de silicone branca, formato tonneau (relógios masculinos, anúncio estilo "lote chegando").

1) Enquadramento: 0s corredor de armazém, caixa de papelão sendo cortada (plano baixo, caixa em primeiro plano, perspectiva forte); 1s caixa aberta vista de cima com cerca de 12 relógios enfileirados; 2s mão tira um relógio de plástico bolha (POV, primeiro plano); 3s relógio na mão, plano médio-fechado; 4-6s macros do mostrador azul/coroa (6s desfoque extremo de movimento); 7-9s apresentador (homem de jaqueta) em plano médio no armazém, relógio no pulso à frente, apontando para a câmera, olhando para a lente.
2) Câmera: 0s dolly-in baixo; 1s tilt/push sobre caixa; 2-3s handheld POV; 4-5s push-in macro; 6s whip/blur de zoom (transição por movimento); 7-9s quase estático com leve push-in no rosto. Termina em plano de pessoa falando, relativamente parado.
3) Ritmo: manifest muitos cortes (0,73; 2,03; 2,1; 4,03; 6,43; 6,5): ~6 cortes em 10s, ASL ~1,6s, ritmo rápido; whip-blur em 6s como transição para a cena do apresentador. Fecha com hold de ~3,5s no apresentador.
4) Luz/paleta: armazém industrial com luz fria de teto e prateleiras azul/laranja; relógio rosé + azul como cor quente/viva; pele e jaqueta escura para o apresentador. Realismo documental, luz difusa.
5) Física: caixa e plástico bolha plausíveis; relógio rígido nas macros. Pontos de atenção: relógio na mão (3s) aparece com pulseira branca e fecho coerente, mas a caixa de 12 relógios mostra detalhes de mostrador repetidos de forma estranha; mão do apresentador em 8-9s com dedo apontando levemente deformado; relógio no pulso do apresentador tem pulseira branca muito longa. Legendas queimadas no vídeo ("LIBERARAM O ÚLTIMO LOTE COM PREÇO...", "DIRETO PRO TIKTOK", "QUEM PEGAR ESSE MODELO AGORA GARANTIU", "QUEM DEMORAR VAI PAGAR O DOBRO", "COMPRA ESTÁ LIBERADO") com letras com erros/ruído (ex.: "ÚLTIMO" e "PREÇO" corrompidos) e uma seta amarela no canto em 9s: texto sintético com falhas e menção a preço, o que conflita com o Manual de Blindagem.
6) Áudio: hasAudio=true, média -13,8 dB, pico 0 dB (mais alto do lote, provável voz + música). Conteúdo exato: não verificado.
7) Estilo: "UGC de urgência / unboxing de armazém" com apresentador falando para a câmera e legendas de urgência. Fórmula: [gancho de bastidor: abrir caixa do lote] -> [prova de quantidade] -> [tirar 1 unidade do plástico] -> [macros do detalhe] -> [whip] -> [apresentador aponta para a câmera com CTA de escassez]. Útil como estrutura de roteiro, mas o texto na tela e a escassez de preço não são transferíveis ao padrão anti-ban.

---
## 11 - 7f5fec45 (10,01s, áudio sim, média -17,9 dB, pico -0,2; sceneCuts: 2,92 / 4,46 / 5,92 / 7,38 / 8,46)
Produto/nicho: carrinho de controle remoto acrobático (stunt car) com rodas translúcidas que acendem em LED colorido, carroceria vermelha/azul/branca (brinquedos infantis).

1) Enquadramento: 0-2s produto-herói em plano médio-aberto no piso de mármore escuro, centralizado/ligeiramente abaixo do centro, com anéis de luz vermelho/azul em volta; 3s cena de lifestyle: pai e filho sorrindo, criança segurando controle remoto (plano médio, fundo de sala clara); 4s plano médio do carro parado em perfil; 5s carro em salto/giro com rastro de luz espiral; 6s carro de lado sobre rodas; 7s macro das mãos da criança no controle com pai desfocado; 8s carro virado de lado em movimento, close; 9s carro girando com halo de luz azul/vermelha.
2) Câmera: quase estática/baixa (altura do piso) com leve push em 0-2s; corte para handheld suave em 3s; 4-6s câmera baixa fixa seguindo o carro; 7s rack focus/push nas mãos; 8-9s plano baixo, leve follow. Termina em movimento (carro rodando com efeito de halo).
3) Ritmo: manifest 5 cortes (2,92; 4,46; 5,92; 7,38; 8,46): blocos de ~2,9 / 1,5 / 1,5 / 1,5 / 1,1 / 1,5s; ASL ~1,7s. Cortes secos alternando produto e pessoa (3s, 7s). Termina em movimento.
4) Luz/paleta: fundo azul-marinho/preto, piso de mármore reflexivo, LEDs rosa/azul/verde nas rodas, rastros de luz vermelho/azul; cenas de família em luz natural quente e neutra (sala clara, bege). Contraste "show de luz" versus "lifestyle doméstico".
5) Física: o carro muda de proporção/design entre quadros (cor do chassi no 1s e 6s aparece azul-escura enquanto em 0s e 2s é vermelha/prata; o número de rodas visíveis muda; no 5s as rodas parecem múltiplas): risco de morphing. A gravidade é parcialmente ignorada nos giros (carro "flutua" no 5s em meio ao rastro de luz). A mão da criança no controle parece plausível (7s), com a antena do controle em 3s coerente. Rodas translúcidas com brilho dinâmico bem executado.
6) Áudio: hasAudio=true, média -17,9 dB, pico -0,2. Conteúdo não verificado.
7) Estilo: "demo de ação + emoção familiar". Fórmula: [produto em ação com halo de luz] -> [pessoa(s) usando, sorrindo] -> [produto fazendo o truque-assinatura] -> [macro da mão no controle] -> [trick final com efeito de luz]. Funciona para brinquedos/eletrônicos com truque visual; exige travar identidade do produto (cor/rodas) em cada quadro.

---
## 12 - 801b9dbb (10,01s, áudio sim, média -15,6 dB, pico 0; sceneCuts: 3,96)
Produto/nicho: relógio esportivo resistente cinza-grafite estilo "G-Shock" analógico-digital com display 10:28:45 (relógios esportivos/tático).

1) Enquadramento: 0-1s plano frontal médio, relógio centralizado e inclinado levemente, ocupa cerca de 55% da altura, sobre placa de aço xadrez, fundo de hangar com faixas amarelas/pretas e luzes âmbar desfocadas; 2-3s relógio de pé em 3/4, de lado, pulseira em arco aberta (como um anel); 4-5s macro do mostrador (display e ponteiros), grande foco raso; 6-9s volta ao plano frontal, relógio um pouco mais próximo, quase centrado, fundo em bokeh.
2) Câmera: 0-1s estático/leve push; 2-3s plano parado enquanto o relógio gira para 3/4 (ou orbita leve); 3-5s push-in até o macro; 5-6s pull-back; 6-9s push lento até chegar ao plano frontal e parar. Termina quase estático com leve movimento.
3) Ritmo: manifest um único corte em 3,96s (lento); visualmente há blocos de ~0-1, 2-3, 4-5, 6-9s ligados por movimento (provável orbit/push contínuo e variações de plano), ASL ~2-4s (ritmo mais lento do lote). Fecho com 3-4s de hold.
4) Luz/paleta: cinza-grafite + laranja âmbar das luzes de fundo + branco do display; textura metálica do piso com brilho especular; ambiente industrial. Contraste forte entre produto cinza e fundo âmbar.
5) Física: produto rígido; em 2-3s a pulseira forma um arco aberto sobre o piso (plausível, relógio de pé), o display mantém 10:28:45 constante em todos os quadros (relógio "parado", sem avançar o tempo: pequena falta de realismo) e as mãos do mostrador mudam sutilmente de posição entre 4s e 6s (ponteiros em posição similar com leve variação). Sem mão e sem morphing grave.
6) Áudio: hasAudio=true, média -15,6 dB, pico 0. Conteúdo não verificado.
7) Estilo: packshot cinematográfico "tático/industrial" sem pessoa. Fórmula: [plano frontal em cenário temático] -> [giro 3/4 mostrando estrutura/pulseira] -> [macro do display e ponteiros] -> [volta ao frontal com bokeh]. Cenário temático combinado com a personalidade do produto (hangar para relógio robusto).

---
### Padrões em comum (07-12)
- Estrutura "herói -> macro do detalhe-assinatura -> perfil/3/4 -> retorno ao herói": 5 de 6 vídeos (07, 08, 09, 12, 10 parcial) terminam em plano médio frontal centralizado com produto a 45-60% da altura.
- Ritmo: 1-6 cortes em 10s; ASL 1,6-4s; transições majoritariamente por movimento (push-in, orbit, rack focus, whip) em vez de efeitos; o fecho tem hold estático de 3-4s (exceto 11, que termina em movimento).
- Luz low-key com 1 acento de cor (ciano/vermelho em 07, dourado em 08, verde em 09, âmbar em 12) e cenário temático ao produto; fundos escuros com bokeh, reflexos no piso/pedestal.
- Física: produto rígido na maioria; riscos recorrentes em mãos (09, 10), em identidade do produto entre quadros (11), em texto minúsculo do mostrador/legendas sintéticas (08, 10) e em preço/escassez nas legendas (10).
- Áudio: todos com hasAudio=true, média -13,8 a -21,2 dB, picos de 0 a -0,2 dB (provável mastering forte); conteúdo de voz/trilha não verificado.

### Fichas 13 a 18 (análise visual por contact_sheet 1 fps + manifest)

Nota de método: análise feita sobre o contact_sheet (10 frames, 1 fps) de cada vídeo mais sceneCuts/audioStats do manifest. Movimentos intra-segundo são inferidos da diferença entre frames; só o que aparece nos frames é afirmado.

## Imagens PNG do pacote-referencia (produto: alicate/cortador de unhas postiças rosa)
Arquivos '...121255.937.png' e '...121301.323.png' (720x1280, 9:16): o MESMO produto em espelho horizontal, um do outro.
- Produto: alicate cortador de tips (unhas postiças) em rosa pink neon fosco/semi-brilho, empunhadura curva longa em "A" invertido, pino/rebite redondo na articulação, disco giratório rosa de 5 pontas (seletor de curvatura/tamanho) com parafuso central e marcações gravadas minúsculas, guia/cúpula de acrílico transparente no topo com lâmina metálica visível dentro.
- Ângulo: 3/4 de cima para baixo, produto vertical inclinado levemente, topo (guia transparente) no terço superior, cabos abrindo para baixo. Ocupa ~75% da altura; centralizado.
- Fundo: branco puro, recorte (cutout) sem sombra de contato, sem cenário, sem texto, sem mão.
- Luz: difusa suave de estúdio, highlight macio nas curvas do cabo, vermelho mais escuro no vão interno do cabo; sem reflexo duro.
- Travar: cor exata (rosa neon), forma de A invertido assimétrico (um cabo mais grosso e curvo, outro fino), disco de 5 pontas com o parafuso central, cúpula transparente com lâmina, rebite redondo; 1 unidade; espelhamento horizontal é variação (a versão 2 é espelho da 1, então lado do disco/cúpula troca: não pode reinventar a geometria, só espelhar inteira); não adicionar logo/texto.

---

## 13 (8643485a) Relógio dourado retangular digital/analógico (aço dourado), nicho relógios masculinos/luxo
Manifest: 10,07 s, 720x1280, 30 fps, hasAudio=true, meanVolume -9,9 dB, max 0 dB. sceneCuts 3,47 / 5,57 / 7,67.
1) Enquadramento: plano médio-fechado do produto centralizado, ocupando 60-75% da largura em 0-2 s (relógio inclinado, herói), recua para plano mais aberto em 3-5 s (relógio ~65% da largura, apoiado em pedra escura polida com reflexo), plano médio em pulso com terno 6-7 s, retorno ao produto frontal grande 8-9 s com reflexo no chão. Profundidade: fundo desfocado (bokeh dourado), produto nítido.
2) Câmera: 0 s relógio inclinado, 3/4 frontal; 1 s relógio de lado mostrando pulseira aberta (rotação do produto/órbita); 2 s vista traseira (fundo do case, fecho); 3-5 s câmera quase estática, leve push/dolly mínimo e partículas douradas flutuando; 6-7 s estática no pulso, leve avanço; 8-9 s frontal, estático, linhas de luz douradas em arco ao fundo. Termina estático (não em movimento).
3) Ritmo: cortes em 3,47 / 5,57 / 7,67 = ~4 planos de ~2,1 s (ASL ~2,5 s contando a abertura de 3,5 s com rotação contínua). Transições: cortes secos (score ~24). Abertura 0-3,5 s é uma única tomada com o produto girando (frente, perfil, verso).
4) Luz/paleta: dourado + preto + laranja/vermelho incandescente (cenário "planeta em chamas" abrindo), depois preto-carvão com bokeh dourado e brilho de partículas, depois hall de luxo desfocado quente. Alto contraste, specular forte no metal.
5) Física: produto rígido; pulseira de elos mantém forma; sem morphing visível na rotação 0-2 s (mostrador levemente muda de texto entre planos, "SHANSAUIE DGIN" visível, leve variação das letras = risco de deriva de gravação). Sem mão no produto; na cena de pulso o relógio está bem assentado no pulso, camisa/terno estáveis. Partículas são fundo, não tocam o produto.
6) Áudio: hasAudio=true, volume médio -9,9 dB (alto, comprimido, pico 0 dB). Conteúdo (voz/trilha): não verificado.
7) Estilo: showroom cinematográfico com legendas karaokê grandes em PT-BR na parte inferior (ex.: "OLHA A PRESENÇA", "DOURADO DIGITAL", "GARANTA O SEU!"), palavra-chave destacada em cor (amarelo/verde). Fórmula transferível: [gancho com cenário épico + produto girando 360 em 3 s] > [produto em pedestal estável, detalhe/brilho 2 s] > [produto em uso no corpo, 2 s] > [herói frontal limpo + CTA 2 s]. Legendas a ~1/3 inferior.

## 14 (902bb3f7) Relógio cronógrafo triangular preto e ouro rosé em pulso masculino, nicho relógios de luxo/esportivos
Manifest: 10,01 s, 720x1280, 24 fps, hasAudio=true, mean -21,8 dB, max -1,3 dB. sceneCuts 0,63 / 3,46.
1) Enquadramento: 0 s plano geral/médio de homem de terno preto em hall de concreto (produto minúsculo no pulso, ~3% do quadro); 1 s plano fechado do pulso (relógio ~40% da largura); 2 s close lateral do case (coroa e botões); 3-5 s macro extremo do mostrador (preenche o quadro); 6-9 s volta ao plano do pulso, relógio ~35% da largura, fundo desfocado de arquitetura. Profundidade rasa.
2) Câmera: 0 s estático/leve reenquadramento enquanto ele ajeita o punho; 0,6 s corte para push-in rápido ao pulso; 2 s travelling lateral (órbita curta); 3 s zoom/whip com motion blur forte entrando no mostrador; 4-5 s macro lento, leve deslocamento; 6-9 s dolly-in lento e estável sobre o pulso, termina com leve aproximação (movimento lento contínuo).
3) Ritmo: cortes em 0,63 e 3,46 (outros planos são morph/zoom contínuos: 1-2 s e 3-5 s); ASL ~3,3 s. Transição principal: whip-zoom desfocado (3 s) que cola macro. Termina em movimento lento (dolly-in).
4) Luz/paleta: preto, ouro rosé, vermelho do ponteiro dos segundos, cinza arquitetônico frio/fosco; luz natural difusa suave, contraste médio, sem estourar. Cenário minimalista de casa de concreto/vidro.
5) Física: relógio rígido e preso ao pulso, sem escorregar; mostrador mantém layout (cronógrafo, janelinha de data "7") entre 4 e 5 s; ponteiro de segundos vermelho avança coerente. Pequena variação do desenho do mostrador entre o macro e o plano do pulso (subdials ligeiramente diferentes) = risco leve de morphing de detalhes; ótica do macro com blur forte no 3 s mascara a transição. Mão apenas ajeitando o punho no começo; sem mão no produto depois.
6) Áudio: hasAudio=true, mean -21,8 dB (baixo/moderado), pico -1,3 dB. Conteúdo: não verificado.
7) Estilo: aspiracional "lifestyle premium" sem legendas na tela. Fórmula: [homem no ambiente, gesto natural de olhar o relógio] > [pulso fechado] > [detalhe do case] > [macro do mostrador com whip] > [retorno ao pulso, estável]. Transferível a qualquer produto vestível/detalhado: contexto > uso > detalhe > macro > uso limpo.

## 15 (ae652e21) Dois relógios esportivos digital/analógico (preto e prata), nicho relógios tático/esportivos, "WR 5 BAR"
Manifest: 10,01 s, 720x1280, 24 fps, hasAudio=true, mean -16,1 dB, max -1,3 dB. sceneCuts 4,5 / 6,0.
1) Enquadramento: 0 s plano médio dos 2 relógios lado a lado centrados (cada ~30% da largura) sobre bloco preto, muito espaço preto em cima; 1 s close de 3/4 de um relógio; 2-4 s close crescente até o mostrador; 5 s plano em mãos segurando os 2 relógios em rua desfocada (único cenário diurno); 6 s plano médio-fechado dos 2 em bancada; 7-9 s plano aberto com os 2 sobre blocos de ardósia, mão entrando.
2) Câmera: 0 s estático; 1 s dolly-in com órbita lateral; 2-4 s push-in contínuo (zoom lento) do aro ao mostrador; 5 s corte para mão em rua (estático, handheld leve); 6 s retorno com rack focus (frente nítida, atrás desfocada); 7-9 s recuo (pull-back) até plano aberto, termina estático.
3) Ritmo: cortes 4,5 e 6,0 (+ transições internas fluidas 0-1 s, 1-2 s); ASL ~3,3 s. 0-4,5 s é um push-in contínuo (planos fundidos). Transições: cortes secos com troca de ambiente; fim estático.
4) Luz/paleta: fundo preto studio, rim light frio nas bordas do metal, verde neon dos LCD, detalhe vermelho; metal escovado cinza/prata. Rua desfocada fria azulada/cinza no 5 s. Alto contraste, estilo comercial tech.
5) Física: rígido; o mostrador muda os dígitos LCD entre quadros (normal de relógio) mas há diferenças entre planos (estilo dos subdials/posição do vermelho muda entre 1 s, 2 s, 3 s; marcações do bezel "55,60,05,10" coerentes só em parte): drift de detalhes. No 5 s as mãos seguram os relógios de forma plausível (dedos presos à pulseira), mas ambos aparecem como pulseira aberta/pendurada. No 7-9 s os relógios estão apoiados num suporte curvo preto em blocos de pedra; a mão que aponta em 8-9 s indica o bloco (dedo estendido) sem tocar produto.
6) Áudio: hasAudio=true, mean -16,1 dB, pico -1,3 dB. Conteúdo: não verificado.
7) Estilo: "unboxing/hero shots" tech sem legendas. Fórmula: [par de produtos em palco preto] > [close crescente 4 s] > [mão segurando em contexto urbano] > [retorno ao palco e pull-back com dedo apontando para o CTA/seleção]. Transferível para linhas com 2 variações (cores/modelos) de qualquer produto.

## 16 (d4c318fa) Sutiã preto sem costura/bojo (bra) mostrado dentro de vestido branco longo costas nuas, nicho moda íntima/lingerie (produto aparece só em 4-5 s)
Manifest: 10,01 s, 720x1280, 24 fps, hasAudio=true, mean -16,8 dB, max 0 dB. sceneCuts 1,46 / 4,46 / 6,00 / 6,04.
1) Enquadramento: 0 s plano geral em camarim de luxo com espelho: modelo de costas + reflexo frontal (modelo ~35% da altura); 1-2 s close das costas (modelo preenche o quadro, zíper do vestido no centro-inferior); 3 s plano inteiro dela caminhando; 4-5 s top-down/45 graus do produto (sutiã preto) numa bandeja de veludo preto sobre bancada, ocupa ~40% do quadro e fica no quarto superior direito; 6-9 s plano médio da modelo girando e sorrindo para a câmera, centrada.
2) Câmera: 0 s estático; 1-2 s dolly-in lento nas costas; 3 s steadicam recuando/seguindo; 4-5 s pan lento sobre a bandeja (levíssimo brilho/estrela no 5 s); 6-9 s câmera estável, leve push-in com modelo rodando, termina com pouco movimento.
3) Ritmo: cortes 1,46 / 4,46 / 6,0 (o 6,04 é duplicata). Planos: 1,5 s, 3 s, 1,5 s, 4 s; ASL ~2,5 s. Transições: cortes secos.
4) Luz/paleta: tons quentes champanhe/creme/dourado, lâmpadas de camarim em bokeh, pele iluminada suave, vestido branco satinado, bandeja preta de veludo para contraste. Cenário luxo íntimo.
5) Física: tecido do vestido cai com peso e movimento coerente (saia sendo segurada, balançando); pele com detalhe realista; Atenção: o produto (sutiã) aparece SEM ser usado, só 2 s, isolado; não há demonstração do produto em uso. Pequena inconsistência: o vestido costas nuas dispensa sutiã, narrativa fraca. Rosto/penteado consistentes entre planos. Sem mão no produto.
6) Áudio: hasAudio=true, mean -16,8 dB, pico 0 dB. Conteúdo: não verificado.
7) Estilo: editorial/comercial de moda, sem legendas. Fórmula: [cenário aspiracional + modelo] > [detalhe do corpo/costas] > [produto em close sobre superfície] > [modelo satisfeita e girando]. Para transferir: garantir que o produto apareça >= 4 s e em uso (aqui o produto fica escondido, ponto fraco).

## 17 (f1e754b0) Relógios skeleton coloridos (silicone amarelo, verde, laranja, bege, vermelho), nicho relógios esportivos/estilo "RM"
Manifest: 10,01 s, 1080x1920 (9:16), 30 fps, hasAudio=true, mean -12,8 dB, max 0 dB. sceneCuts 1,57 / 1,60 / 3,0 / 6,07.
1) Enquadramento: 0 s relógio amarelo centralizado pequeno (~35% da largura) sobre pedestal preto, fundo showroom neon; 1 s close amarelo preenchendo ~75%; 2 s pulso com relógio verde (~55% da largura); 3 s laranja grande; 4 s macro desfocado laranja (rack focus, quase preenche); 5 s bege sobre pedestal de acrílico (~50%); 6-9 s relógio vermelho em pulso, homem desfocado ao fundo, relógio ~40% da largura, centro. Produto sempre centralizado.
2) Câmera: 0 s estático; 1 s push-in rápido; 2 s plano em pulso estático; 3 s push-in; 4 s zoom/rack focus; 5 s pan leve; 6-9 s estático com leve respiro. Termina estático.
3) Ritmo: cortes 1,57, 3,0 e 6,07; interno mais dois em 2 s e 4-5 s detectados por troca de cor; ~7 planos em 10 s, ASL ~1,4 s nos 6 primeiros s. Cada troca = nova cor. Transição seca. Últimos 4 s estáticos sobre o vermelho.
4) Luz/paleta: showroom escuro com neon colorido (roxo/laranja) em 0-1 s, rim light e glow amarelo; luz externa difusa; cada plano colore o ambiente de acordo com o relógio; produto saturado (amarelo, verde, laranja, bege, vermelho). Alto contraste.
5) Física: caixa e pulseira rígidas, parafusos do bezel e movimento skeleton consistente entre planos; ponteiros/engrenagens variam levemente entre cores (aceitável por serem variações). Em pulso o relógio está bem fixo; sem morphing evidente. Uma mão/braço masculino, pulseira de silicone com recortes consistente.
6) Áudio: hasAudio=true, mean -12,8 dB (alto), pico 0 dB. Conteúdo: não verificado.
7) Estilo: anúncio de variantes com legendas karaokê PT-BR e emoji (ex.: "QUAL DESSAS CORES COMBINA MAIS COM VOCÊ", "ESQUELETO TEM SEIS OPÇÕES EXCLUSIVAS", "TOQUE NA SACOLA E ESCOLHA A... ANTES QUE ACABE O ESTOQUE"), palavra destacada em azul. Fórmula: [pergunta-gancho] > [desfile de variantes, 1,5-2 s cada, alternando pedestal e pulso] > [escolhe a final em pulso] > [CTA de escassez]. Transferível para qualquer produto com cores/variações.

## 18 (fd845197) Relógio skeleton prateado com pulseira de couro marrom (automático/skeleton), nicho relógios clássicos
Manifest: 10,03 s, 720x1280, 24 fps, hasAudio=true, mean -32,3 dB, max -8,9 dB. sceneCuts 2,5.
1) Enquadramento: 0 s relógio deitado, plano médio, ~60% da largura, diagonal, em ardósia; 1-2 s aproxima (~85%); 3-7 s macro ocupando todo o quadro com mostrador esqueleto (volante dourado e engrenagens, bezel prata); 8-9 s recua para plano médio, relógio inclinado a ~55% da largura. Fundo desfocado de objetos antigos e ardósia cinza.
2) Câmera: 0 s estático com leve deriva; 1-3 s push-in lento e contínuo, com ligeira órbita; 3-7 s macro com deslocamento mínimo (respiração/deslizamento lateral lento); 8-9 s dolly-out recuando. Termina em movimento lento (recuo).
3) Ritmo: 1 corte detectado em 2,5 s (provavelmente mudança de escala dentro do mesmo plano); basicamente uma tomada longa contínua, 2 planos, ASL ~5 s. Sem transições bruscas.
4) Luz/paleta: cinza ardósia frio, prata e castanho do couro, dourado do mecanismo; luz de estúdio lateral suave, reflexos controlados no vidro, contraste médio; ambiente de relojoaria.
5) Física: produto totalmente rígido e apoiado em ardósia por gravidade, sem mão; ponteiros e engrenagens parecem avançar; detalhes do mostrador estáveis (números romanos, subdials) entre 3-7 s; pequena variação de bezel/mostrador entre plano médio inicial e macro (escala), sem morphing grave.
6) Áudio: hasAudio=true, mean -32,3 dB (muito baixo), max -8,9 dB. Conteúdo: não verificado (provavelmente ambiente/música suave, mas não verificado).
7) Estilo: "macro de relojoaria", sem texto, produto sozinho. Fórmula: [produto deitado em superfície mineral] > [push-in contínuo] > [macro no mecanismo 4 s] > [recuo para plano médio]. Transferível para produtos de precisão/detalhe: uma única tomada longa com variação de escala, sem mão, baixa edição.

