# DECUPAGEM TÉCNICA DOS VÍDEOS DE REFERÊNCIA — NEXORA.AI

> **Documento oficial gerado pela skill permanente `.claude/skills/video-reference-auditor/SKILL.md`.**
> **Leitura obrigatória** antes de qualquer edição de prompt, direção visual ou motor de vídeo (conforme `CLAUDE.md`).
> **Escopo auditado:** 19 arquivos `.mp4` (18 vídeos únicos + 1 duplicata binária exata) e 2 imagens `.png` multi-ângulo de `../pacote-referencia`, extraídos a **1 fps (`00:00` → `00:09`)** com `ffmpeg`/`ffprobe`, detecção objetiva de cortes (`scdet`), extração de áudio (`audio.mp3` + `volumedetect`) e inspeção multimodal completa (imagem + áudio).

---

## 1. INVENTÁRIO COMPLETO DE `../pacote-referencia`

| # | Arquivo | Duração | Resolução | FPS | Cortes `scdet` (s) | Áudio (RMS / Pico) | Arquétipo / Nicho |
|---|---|---:|---|---|---|---:|---|
| 01 | `0dc2a4b0-d4e4-4118-93e3-954abc0e87c6.mp4` | 10.03s | 720×1280 | 24 | `1.46, 2.96, 4.46, 6.00, 7.42` | -30.0 / -7.0 dB | Perfumaria/Cosméticos — Sensorial High-Speed |
| 02 | `19bbdbb7-700b-49c5-94fc-249dbf40c591.mp4` | 10.01s | 720×1280 | 24 | `2.00, 4.38, 6.92` | -18.0 / 0.0 dB | Relojoaria Tech-Futurista — 4 Atos Editoriais |
| 03 | `208a8f41-76fe-4278-bacd-a4e66d3db653.mp4` | 10.03s | 720×1280 | 24 | `0` (one-shot speed-ramp) | -13.5 / 0.0 dB | Esportivo/Motorsport — One-Shot Motion-Control |
| 04 | `229dc373-b9e2-4e79-969b-805a47d88c40.mp4` | 10.01s | 720×1280 | 24 | `1.46, 4.46, 6.00` | -17.1 / -1.8 dB | Tático/Outdoor — Estúdio Molhado + Prova na Chuva |
| 05 | `2a0b54d9-99c2-4f0d-89cd-82d5727d400f.mp4` | 10.01s | 720×1280 | 24 | `~2.00*, 4.46, 6.92` | -16.4 / 0.0 dB | Luxo Urbano-Boutique — 4 Atos em Showroom |
| 06 | `5026e47d-7b0b-41c3-ac48-333e57e4c1b0.mp4` | 10.03s | 720×1280 | 24 | `0.04, 1.96, 2.33, 2.83, 2.88, 8.38, 8.96` | -15.6 / 0.0 dB | Suplemento/Saúde — Bio-Performance CGI |
| 07 | `53620a1b-a087-402d-924b-423e279a4337.mp4` | 10.01s | 720×1280 | 24 | `1.96 (+ ~2.5*, ~4.5*)` | -14.7 / 0.0 dB | Dark Luxury — Macro-to-Hero em Estúdio |
| 08 | `70b2c575-6630-4531-b05c-81e9307a65b2.mp4` | 10.01s | 720×1280 | 24 | `1.50, 3.92, 6.92` | -15.0 / 0.0 dB | Luxo Black & Gold — 4 Atos Progressivos |
| 09 | `72619916-8274-416f-b626-732ad39f0670.mp4` | 10.01s | 720×1280 | 24 | `~0.8*, 3.00, 4.46, 6.00` | -21.2 / -0.2 dB | Tático Noturno — Ativação + Uso Real + Pedra |
| 10 | `76321501-867e-4705-b7d0-c79925812df8.mp4` | 10.10s | 1080×1920 | 30 | `0.73, 2.03/2.10, 4.03, 6.43/6.50` | -13.8 / 0.0 dB | Direct-Response UGC — Unboxing Galpão + Apresentador |
| 11 | `7f5fec45-ba22-426f-8946-c1e024ebbfba.mp4` | 10.01s | 720×1280 | 24 | `2.92, 4.46, 5.92, 7.38, 8.46 (+ ~6.5*)` | -17.9 / -0.2 dB | Brinquedo Tech — Ação Estúdio × Reação Familiar |
| 12 | `801b9dbb-4886-4b87-83d2-e340274e47d8.mp4` | 10.01s | 720×1280 | 24 | `~1.8*, 3.96, ~5.8*` | -15.6 / 0.0 dB | Industrial/EDC Rugged — Bunker + Whip-Zoom-Out |
| 13 | `8643485a-ccf8-4ff2-a21c-f442da44a3d1.mp4` | 10.07s | 720×1280 | 30 | `3.47, 5.57, 7.67` | -9.9 / 0.0 dB | Direct-Response Luxo Acessível — 4 Atos + CTA |
| 14 | `902bb3f7-0455-46fe-9a47-1dde24e720b5.mp4` | 10.01s | 720×1280 | 24 | `0.63, 3.46 (+ ~5.5*)` | -21.8 / -1.3 dB | Quiet Luxury Editorial — Arquitetura + Luz Natural |
| 15 | `ae652e21-c100-485a-9a96-0c325854c776.mp4` | 10.01s | 720×1280 | 24 | `~0.9*, ~2.8*, 4.50, 6.00` | -16.1 / -1.3 dB | Comparativo Estúdio + POV Urbano + Gesto Final |
| 16 | `d4c318fa-ceda-4512-8220-6f108eded1cf.mp4` | 10.01s | 720×1280 | 24 | `1.46, ~2.9*, 4.46, 6.00/6.04` | -16.8 / 0.0 dB | Moda/Lingerie — Resultado → Produto → Giro 360° |
| 17 | `f1e754b0-25ed-4a5b-82cc-b5b99bef3e08.mp4` | 10.01s | 1080×1920 | 30 | `~0.9*, 1.57/1.60, 3.00, ~4.5*, 6.07` | -12.8 / 0.0 dB | Direct-Response Carrossel — Estúdio ↔ Uso Real |
| 18 | `fd845197-8dc8-4a78-86c9-78957dfe8e54.mp4` | 10.03s | 720×1280 | 24 | `2.50` (scale match-cut) | -32.3 / -8.9 dB | Alta Relojoaria ASMR — Dolly-In → Macro → Dolly-Out |
| 19 | `fe1bd7cd-3fd2-4a0b-8f76-6da376af0cc2.mp4` | 10.03s | 720×1280 | 24 | *(duplicata exata do #06)* | -15.6 / 0.0 dB | Duplicata binária SHA-256 `1D1C472FB80B` do Vídeo 06 |

*\*Cortes adicionais em cenas dark-on-dark identificados pela leitura visual frame a frame além do limiar `scdet=10`.*

**Imagens PNG Multi-Ângulo:**
- `download - 2026-12-07T121255.937.png` — 720×1280 RGBA transparente (perfil 3/4 esquerdo, produto ocupando 74,7% da altura × 60,0% da largura).
- `download - 2026-12-07T121301.323.png` — 720×1280 RGBA transparente (perfil 3/4 oposto direito, 74,7% × 64,4%).

---

## 2. PADRÃO OURO CONSOLIDADO (EXTRAÇÃO TRANSVERSAL PARA O `generate.js`)

Esta síntese reúne **apenas o padrão cinematográfico e comercial comprovado empiricamente nos 18 vídeos únicos**, filtrado pelas travas absolutas da NEXORA.AI (100% Modo Limpo sem texto/legenda/preço/marca d'água/voz embutida, sem VFX neon/anéis/contornos artificiais, gravidade real e fidelidade geométrica absoluta — nunca preso a produto específico).

### 2.1 Cadência e Ritmo de Cortes (O Padrão Real de 10s)
1. **Arquitetura dominante em 4 fases progressivas (comprovada em 14/18 vídeos):**
   - **Fase 1 — OPENING HOOK (`0.0s–1.5s/2.0s`):** Plano herói frontal limpo com `push-in` firme/decisivo (`01, 02, 04, 05, 08, 12, 16`) ou ação tátil de gancho (`09, 10, 14`). Produto imediatamente reconhecível e centralizado no núcleo 20%–80% vertical da zona segura 9:16.
   - **Fase 2 — 3D READ / LATERAL PROFILE (`1.5s/2.0s–4.0s/4.5s`):** Corte seco (*hard cut*) para ângulo 3/4 lateral ou perfil oposto com **órbita suave** revelando espessura, chanfros, botões, encaixes e volume tridimensional real (`02, 04, 05, 07, 08, 09, 12, 14, 15`), permitindo varredura natural de brilho especular sobre superfícies lisas/metálicas/vidro.
   - **Fase 3 — EXTREME MACRO DETAIL (`4.0s/4.5s–6.0s/6.5s`):** Corte seco (ou *scale match-cut* limpo como no Vídeo 18) para **macro 100mm preenchendo 75%–95% da largura vertical**, com **micro-glide diagonal ou horizontal** (`02, 05, 08, 09, 10, 12, 14, 15, 18`) e profundidade de campo ultra-rasa (*creamy bokeh*), destacando textura tátil autêntica (escovado, fosco, costura, gotículas, encaixe mecânico).
   - **Fase 4 — PROOF OF USE & CONTINUOUS HERO CLOSING (`6.0s–10.0s`):** Bloco final propositalmente mais longo (`2.6s–4.0s`, presente em 16/18 vídeos!) dedicado a **prova de uso real com anatomia humana natural** (empunhadura, uso real no ambiente do nicho) e/ou **consagração heroica sobre superfície tátil real** em `slow push-in` ou `silky dolly-out` (Vídeo 18).
2. **Duração Média por Plano (ASL):**
   - **Alta retenção / dinâmico:** `1.45s–1.70s` por corte nos primeiros 6s (Vídeos `01, 10, 11, 17`), fechando com bloco final contínuo de `2.6s–3.9s`.
   - **Editorial / luxo:** `2.00s–2.50s` por corte em 4 atos progressivos (`1.5–2.0s` → `2.0–2.5s` → `2.0–2.5s` → `3.0–4.0s`).
3. **Regra de Ouro 18/18 (100% dos vídeos):** **NUNCA terminar em frame congelado.** Todos os 18 vídeos encerram em movimento contínuo (dolly/push-in lento, dolly-out suave, movimento natural da mão/corpo ou micro-varredura de luz natural sobre o produto).

### 2.2 Enquadramento e Composição Vertical 9:16
- **Zona segura empírica:** Produto principal ancorado entre **20% e 80% da altura vertical** (centro óptico em `40%–65%`), garantindo leitura limpa mesmo quando o app aplica legendas externas na zona segura de 72,5% e sob UI do TikTok/Reels.
- **Alternância geométrica comprovada:**
  - *Hero shots* (abertura e fechamento): **simetria central absoluta** com respiro lateral limpo;
  - *Macros e detalhes* (`01, 04, 05, 14, 18`): **regra dos terços ou composição diagonal** com bokeh cremoso de primeiro e segundo plano;
  - *Lifestyle / uso real* (`04, 09, 10, 11, 14, 15, 16, 17`): sujeito/mão cruzando o núcleo central contra fundo real em bokeh profundo (linhas de fuga arquitetônicas, luz natural de janela ou bokeh urbano).

### 2.3 Iluminação, Superfícies e Micro-Ambientes Reais
- **Tríade de iluminação comercial observada nos melhores vídeos (`01, 04, 09, 12, 14, 15, 16, 18`):**
  1. **Softbox frontal/superior neutra (key light controlada):** preserva 100% da cor real do produto e evita estouro em rótulos/superfícies claras;
  2. **Luz lateral/contraluz escultórica natural (side/back sculpting light):** desenha volume, chanfros, vidro, transparências e bordas metálicas com reflexo especular suave (*specular roll-off*);
  3. **Sombra de contato aterrada (*grounded contact shadow*):** ancora fisicamente o peso do objeto sobre a superfície.
- **Superfícies táteis reais (zero fundo liso/chapado):** mármore escuro ou claro com veios (`01, 08, 16, 18`), ardósia/pedra vulcânica (`04, 09, 15, 18`), chapa metálica/concreto arquitetônico (`12, 14`), bancada doméstica/ambiente real iluminado por luz natural de janela (`11, 14, 16, 17`).
- **Contraste híbrido Estúdio ↔ Uso Real:** Os vídeos de maior retenção (`04, 09, 10, 11, 15, 16, 17`) alternam planos de estúdio de alta definição (para clareza estrutural do produto) com planos de uso real no ambiente natural do nicho (para prova de escala e desejo).

### 2.4 Física, Anatomia e Antídotos contra Falhas de IA Observadas nas Referências
A auditoria revelou **6 falhas reais recorrentes** nos vídeos de referência que o motor NEXORA deve bloquear preventivamente:
1. **Mutação de detalhes entre cortes** (V07 ponteiros somem em `00:00–00:01`; V08 mostrador muda de design no macro; V13 layout muta no plano 2) → **Antídoto:** `PRODUCT LOCK` absoluto + contagem exata de componentes + âncora única do Hero PNG em cada corte.
2. **Micro-textos alucinados (*gibberish*) em macro** (V03 `"MIEAH 30 FRAGE"`, V06 `"EN CÁPSULAS"`, V08 `"WODE MADE"`, V13 `"SHJANSAUIE OQNI"`, V18 `"IIIG"`) → **Antídoto:** proibir micro-gravações/textos inventados e preservar qualquer marcação real apenas se nítida na referência.
3. **Mão entrando sem função prática** (V04 `00:06–00:07`, dedo desce e sobe sem acionar o produto) → **Antídoto:** toda mão humana em cena deve segurar, apresentar ou operar o produto com propósito funcional real e 5 dedos anatômicos.
4. **Incoerência funcional produto × demonstração** (V16 sutiã preto com alças sob vestido branco frente-única costas nuas) → **Antídoto:** cena de prova de uso deve respeitar 100% a cor, formato e função real do produto enviado.
5. **Conflito de quiralidade em Multi-Ângulo (PNG 1 vs PNG 2):** ambas as PNGs mostram o disco seletor voltado para a frente em lados opostos (espelhamento 3/4 esquerdo vs 3/4 direito, não verso 180° real). **Antídoto:** nunca interpolar dois ângulos espelhados numa mesma órbita contínua de 180° (causa morphing impossível); usar cortes secos entre ângulos ou gerar vista traseira-lateral verdadeira.
6. **Contaminação de camada bruta por VFX/overlays** (V03/V06/V11/V13 com neon/faíscas/anéis; V10/V13/V17 com legendas queimadas, seta CTA, marca d'água `Ai` e fala embutida) → **Antídoto:** manter rigorosamente o **Clean Mode Lock (HC2 + HC3)** na camada de vídeo gerada, deixando narração PT-BR e legendas 72,5% exclusivamente para o compositor limpo da NEXORA.

---

## 3. FICHAS INDIVIDUAIS DE DECUPAGEM (19 VÍDEOS + 2 PNGs)

### Vídeo 01 — `0dc2a4b0-d4e4-4118-93e3-954abc0e87c6.mp4`
- **Metadados:** `10.03s` | `720×1280` | `24fps` | Cortes `scdet`: `1.46s, 2.96s, 4.46s, 6.00s, 7.42s` (6 planos, **ASL 1.67s**) | Áudio: `-30.0 / -7.0 dB` (SHA-256 `B006995DF00A`).
- **Arquétipo/Nicho:** Beleza, Perfumaria e Cosméticos Líquidos — demonstração sensorial high-speed/slow-motion.
- **Timeline:** `00:00` plano herói frontal em pedestal de mármore escuro com névoa e pétalas → `00:01–00:02` macro frontal do borrifador dourado disparando névoa → `00:03` close do corpo com gotículas escorrendo em contraluz → `00:04–00:05` detalhe da base no terço direito sobre mármore molhado com ondulações d'água à esquerda → `00:06` macro extremo lateral do bico com dispersão prismática na névoa → `00:07–00:09` plano herói frontal (2.61s) com névoa dissipando e micro pull-out contínuo.
- **Enquadramento & Câmera:** Simetria central nos planos herói + regra dos terços nos macros deixando espaço negativo para o jato/gotas; câmera estabilizada com leve push-in nos macros e sutil pull-out no final; bokeh orgânico muito raso; zero texto/overlays.
- **Iluminação & Física:** Forte contraluz/rim quente-neutro esculpindo vidro e névoa + fill frontal difuso preservando rótulo; apoio sólido no mármore molhado com reflexo real na água; sem humanos.
- **Áudio:** Zero voz; trilha etérea minimalista (pads/chimes) + Foley sincronizado de borrifadas ("psssht") e gotas na água.
- **Padrão Transferível (EN):** `9:16 luxury sensory commercial in 6 rhythmic hard-cut shots (~1.5s ASL, 2.6s closing hero): centered hero on dark veined marble → frontal macro textures → rule-of-thirds base detail on wet reflective surface → extreme side macro with backlit fine mist → centered hero with gentle continuous pull-out; warm-neutral backlight, soft frontal key, ultra-shallow bokeh, zero overlays.`

### Vídeo 02 — `19bbdbb7-700b-49c5-94fc-249dbf40c591.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes `scdet`: `2.00s, 4.38s, 6.92s` (4 planos: `2.0s / 2.4s / 2.5s / 3.1s`, **ASL 2.50s**) | Áudio: `-18.0 / 0.0 dB` (SHA-256 `5A09B5B82F38`).
- **Arquétipo/Nicho:** Relojoaria / Acessórios Tech-Futuristas de Luxo — 4 Atos Editoriais.
- **Timeline:** `00:00–00:01` push-in frontal herói sobre pedestal circular iluminado em câmara metálica → `00:02–00:03` órbita lenta 3/4 em corredor metálico com faixas LED branco-quente → `00:04–00:06` macro extremo full-frame deslizando lateralmente sobre textura e acabamento metálico escovado → `00:07–00:09` retorno ao plano herói frontal com órbita/push-in contínuo.
- **Enquadramento & Câmera:** Centralização simétrica nos 4 atos; push-in → órbita 3/4 → macro lateral pan → push-in final; zero texto/overlays.
- **Iluminação & Física:** Softbox superior preservando metal escovado + barras lineares criando recorte limpo nas bordas; sem humanos (nota: no plano 2 há levitação estilizada com suporte em C — na NEXORA manter apoio físico real).
- **Áudio:** Locução masculina grave em inglês + trilha sci-fi/orquestral atmosférica com swells sutis.
- **Padrão Transferível (EN):** `9:16 luxury commercial in 4 progressive hard-cut acts (2.0s / 2.4s / 2.5s / 3.1s): decisive frontal hero push-in → slow 3/4 orbital arc revealing side thickness and hardware → extreme full-frame macro horizontal glide over brushed textures → return to grounded hero surface with slow continuous push-in; clean overhead softbox key, crisp edge sculpting, shallow bokeh, zero overlays.`

### Vídeo 03 — `208a8f41-76fe-4278-bacd-a4e66d3db653.mp4`
- **Metadados:** `10.03s` | `720×1280` | `24fps` | Cortes `scdet`: `0` (plano-sequência 10.03s com *speed-ramping*) | Áudio: `-13.5 / 0.0 dB` (SHA-256 `50DB39B28F9D`).
- **Arquétipo/Nicho:** Esportivo / Motorsport High-Energy — One-Shot Motion-Control.
- **Timeline:** `00:00–00:02` hyper push-in simétrico acelerado → `00:03–00:05` desaceleração dramática em macro frontal total → `00:06` whip-arc orbital rápido para perfil lateral fechado → `00:07–00:09` pull-out dinâmico em ângulo heroico 3/4 contínuo.
- **Enquadramento & Câmera:** Transição contínua sem cortes: Extreme Wide → Medium → Extreme Macro → Tight Profile → Hero 3/4; curvas de aceleração/desaceleração (speed-ramp) substituem cortes secos; zero texto/overlays.
- **Iluminação & Física:** Alto contraste com key neutra preservando cor vibrante do produto; (observação crítica: VFX elétricos/faíscas e levitação são bloqueados por HC3 na NEXORA, mas a coreografia de câmera *push-in → slow macro hold → rapid side orbit → hero pull-out* é altamente transferível).
- **Áudio:** Zero voz; sound design híbrido épico com risers, whooshes e impactos sub-bass sincronizados às curvas de velocidade.
- **Padrão Transferível (EN):** `9:16 single-take motion-control commercial paced by camera speed-ramps: energetic push-in into centered hero → brief slow-motion extreme frontal macro hold showcasing authentic textures → brisk orbital sweep to tight shallow-DOF side profile → smooth dynamic pull-out to commanding 3/4 hero view ending in continuous motion.`

### Vídeo 04 — `229dc373-b9e2-4e79-969b-805a47d88c40.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes `scdet`: `1.46s, 4.46s, 6.00s` (4 planos: `1.46s / 3.00s / 1.54s / 4.01s`, **ASL 2.50s**) | Áudio: `-17.1 / -1.8 dB` (SHA-256 `F019A6CD8B2E`).
- **Arquétipo/Nicho:** Tático / Outdoor / Resistente à Água — Híbrido Estúdio Elemental + Prova Real na Chuva.
- **Timeline:** `00:00–00:01` frontal herói sobre basalto preto molhado sob chuva fina → `00:01–00:03` órbita macro do perfil direito para 3/4 com varredura de reflexo especular branco no cristal → `00:04–00:05` prova real de uso no pulso masculino sob chuva em ambiente montanhoso → `00:06–00:09` retorno ao estúdio sobre rocha preta com vapor ao fundo e micro push-in final.
- **Enquadramento & Câmera:** Alternância entre packshot centralizado, macro diagonal em órbita e inserção lifestyle horizontal centrada no quadro 9:16; zero texto/overlays.
- **Iluminação & Física:** Luz fria difusa (*overcast*) casando perfeitamente estúdio molhado e externa chuvosa; física da água escorrendo na pele e metal impecável. *(Alerta de auditoria: em `00:06–00:07`, dedo entra e sai sem função prática — evitar gestos ociosos na NEXORA.)*
- **Áudio:** Zero voz; trilha épica orquestral de ação (cordas ostinato, percussão grave, metais).
- **Padrão Transferível (EN):** `9:16 rugged durability commercial in 4 hard cuts (1.5s / 3.0s / 1.5s / 4.0s): grounded hero on wet dark stone → slow macro orbit from side hardware to 3/4 with clean specular light sweep → tight real-world outdoor use shot with natural weather physics → grounded hero return with subtle continuous push-in; cool overcast diffused light, shallow DOF, zero overlays.`

### Vídeo 05 — `2a0b54d9-99c2-4f0d-89cd-82d5727d400f.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `~2.00s (visual), 4.46s, 6.92s` (4 planos, **ASL 2.50s**) | Áudio: `-16.4 / 0.0 dB` (SHA-256 `683032981A9E`).
- **Arquétipo/Nicho:** Luxo Urbano-Boutique — 4 Atos em Showroom.
- **Timeline:** `00:00–00:01` push-in frontal sobre pedestal hexagonal de fibra de carbono em boutique moderna → `00:02–00:03` órbita lenta em ângulo 3/4 lateral esquerdo → `00:04–00:06` macro extremo diagonal descendente sobre acabamento escovado, relevo e coroa recartilhada contra fundo escuro limpo → `00:07–00:09` retorno ao hero frontal com push-in lento contínuo.
- **Enquadramento & Câmera:** Repete exatamente a arquitetura vencedora de 4 atos do Vídeo 02; diagonal forte no macro; bokeh arquitetônico limpo; zero texto/overlays.
- **Iluminação & Física:** Key light neutra frontal garantindo fidelidade do metal + luz lateral de recorte desenhando bordas; nitidez macro exemplar.
- **Áudio:** Zero voz; eletrônica cinematográfica moderna (arpejo synth-piano + pads) com whooshes suaves nas transições.
- **Padrão Transferível (EN):** `9:16 sleek boutique commercial in 4 crisp hard-cut acts (~2.0s / 2.5s / 2.5s / 3.1s): frontal hero push-in on matte textured surface against soft architectural bokeh → slow 3/4 lateral orbit showing full silhouette → diagonal extreme macro dolly gliding smoothly over brushed and micro-textured craftsmanship → grounded hero return with continuous slow push-in.`

### Vídeo 06 — `5026e47d-7b0b-41c3-ac48-333e57e4c1b0.mp4` *(e duplicata #19 `fe1bd7cd-...mp4`)*
- **Metadados:** `10.03s` | `720×1280` | `24fps` | Cortes `scdet`: `0.04s, 1.96s, 2.33s, 2.83s, 2.88s, 8.38s, 8.96s` (**ASL ~2.0s** nos blocos principais) | Áudio: `-15.6 / 0.0 dB` (SHA-256 `1D1C472FB80B`).
- **Arquétipo/Nicho:** Suplementos / Saúde / Bio-Performance — CGI Hero Showcase.
- **Timeline:** `00:00–00:01` aproximação espiral até plano médio frontal sobre pedra escura úmida → `00:02` macro extremo de gotículas de condensação na tampa e ombro do pote → `00:03–00:07` plano hero centralizado com rótulo limpo e nítido → `00:08` insert rápido plongée 3/4 da tampa molhada com splash de água limpa → `00:09` plano hero frontal final em slow push-in.
- **Enquadramento & Câmera:** Produto rigidamente centralizado na zona segura (35%–55% largura, 22%–82% altura); zero texto/overlays externos.
- **Iluminação & Física:** Key light frontal limpa preservando legibilidade do rótulo + rim lateral forte; *(alerta: evitar levitação e neon/laser na NEXORA; manter apoio real e checar micro-texto de rótulo contra typos como "EN CÁPSULAS").*
- **Áudio:** Zero voz; rock eletrônico/hard rock enérgico com whooshes sincronizados.
- **Padrão Transferível (EN):** `9:16 crisp studio health/nutrition showcase: decisive establishing push-in on clean dark stone → extreme macro of crisp surface texture and natural condensation droplets → clean centered hero framing preserving exact real label legibility → quick elevated 3/4 cap/top detail insert → steady centered hero closing with subtle continuous push-in.`

### Vídeo 07 — `53620a1b-a087-402d-924b-423e279a4337.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `1.96s` (`scdet`) + `~2.5s`, `~4.5s` (visuais) (4 planos, **ASL 2.50s**) | Áudio: `-14.7 / 0.0 dB` (SHA-256 `16CEAEB5DBF5`).
- **Arquétipo/Nicho:** Dark Luxury / Streetwear Premium — Macro-to-Hero Showcase.
- **Timeline:** `00:00–00:01` push-in rápido do plano médio para macro do relevo central → `00:02` macro vertical deslizando pelos elos escovados → `00:03–00:04` macro lateral 3/4 de perfil/coroa → `00:05–00:09` revelação contínua de 5s girando de 3/4 para frontal com varredura diagonal de reflexo no cristal.
- **Enquadramento & Câmera:** Eixo vertical rigorosamente centrado; push-in rápido → micro-tilt macro → drift de perfil → revelação contínua 3/4→frontal; zero overlays.
- **Iluminação & Física:** Low-key controlado com softbox zenital desenhando volumes foscos + luz lateral recortando chanfros. *(Alerta crítico: ponteiros ausentes em `00:00–00:01` e surgindo em `00:03` — reforça trava de consistência absoluta de componentes.)*
- **Áudio:** Zero voz; trilha cinematográfica dark sci-fi grave com impactos metálicos.
- **Padrão Transferível (EN):** `9:16 dark luxury studio showcase: frontal hero pushing swiftly into central sculpted detail → vertical macro gliding over brushed matte material → 3/4 side-profile macro of machined hardware → continuous 4-5s orbital camera reveal gliding from 3/4 to centered frontal hero with clean diagonal specular light sweep across the surface.`

### Vídeo 08 — `70b2c575-6630-4531-b05c-81e9307a65b2.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes `scdet`: `1.50s, 3.92s, 6.92s` (4 planos: `1.50s / 2.42s / 3.00s / 3.09s`, **ASL 2.50s**) | Áudio: `-15.0 / 0.0 dB` (SHA-256 `EEC35F00190B`).
- **Arquétipo/Nicho:** Luxo Black & Gold — 4 Atos Progressivos (desaceleração intencional).
- **Timeline:** `00:00–00:01` push-in frontal fechado → `00:02–00:03` macro lateral 3/4 com luz dourada quente marcando parafusos e coroa → `00:04–00:06` macro extremo inclinado sobre relevo metálico → `00:07–00:09` plano médio-aberto hero sobre cubo de mármore Nero Marquina com micro-movimento contínuo.
- **Enquadramento & Câmera:** Cadência progressivamente mais lenta (1.5s → 2.4s → 3.0s → 3.1s) elevando percepção de valor; zero overlays.
- **Iluminação & Física:** Chiaroscuro quente de luxo + bloco de mármore preto com veios brancos no encerramento. *(Alerta crítico: no plano 3 o design interno muta completamente e gera texto `"WODE MADE"` — reforça `LAW ZERO FIDELITY`.)*
- **Áudio:** Zero voz; dark trap cinematográfico com 808 encorpado e impactos nos cortes exatos (`1.50s, 3.92s, 6.92s`).
- **Padrão Transferível (EN):** `9:16 prestige luxury commercial with progressively slower 4-act pacing (1.5s / 2.4s / 3.0s / 3.1s): tight frontal push-in → warm side-lit 3/4 profile macro → angled extreme macro gliding across authentic textured relief → centered hero closing on dark veined marble block in continuous slow motion.`

### Vídeo 09 — `72619916-8274-416f-b626-732ad39f0670.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `~0.8s (visual), 3.00s, 4.46s, 6.00s` (5 planos, **ASL 2.00s**) | Áudio: `-21.2 / -0.2 dB` (SHA-256 `55F4B96B8C44`).
- **Arquétipo/Nicho:** Tático / Funcional — Demonstração Causa-e-Efeito + Uso Real Urbano Noturno.
- **Timeline:** `00:00` polegar humano realista aciona botão/coroa → `00:01–00:02` close 3/4 revelando display ativado → `00:03` macro extremo lateral de coroa recartilhada e botões → `00:04–00:05` giro natural de pulso (*wrist-roll*) em rua noturna com bokeh circular cremoso → `00:06–00:09` hero de 4s sobre pedra ardósia bruta com fumaça sutil e saída orgânica de dedo.
- **Enquadramento & Câmera:** Excelente arco narrativo sem voz (Ação → Resultado → Engenharia → Uso Real → Hero); zona segura impecável; zero overlays.
- **Iluminação & Física:** Anatomia humana muito natural (polegar, antebraço, veias, iluminação prática na pele); baixa distorção geral.
- **Áudio:** Zero voz; eletrônica minimalista limpa (`-21.2 dB` dinâmica) + clique tátil de botão no início e whooshes sutis.
- **Padrão Transferível (EN):** `9:16 cause-and-effect product demo in 5 hard cuts (~2.0s ASL, 4.0s closing): close-up of natural human thumb activating a real feature → 3/4 close-up showing the active result → extreme side macro of tactile hardware → real-world lifestyle wrist/hand motion against creamy urban bokeh → grounded 4-second studio hero on textured natural stone with continuous atmospheric motion.`

### Vídeo 10 — `76321501-867e-4705-b7d0-c79925812df8.mp4`
- **Metadados:** `10.10s` | `1080×1920` (Full HD) | `30fps` | Cortes `scdet`: `0.73s, 2.03/2.10s, 4.03s, 6.43/6.50s` (5 blocos, **ASL 2.02s**) | Áudio: `-13.8 / 0.0 dB` (SHA-256 `457726558732`).
- **Arquétipo/Nicho:** Direct-Response UGC / Social Commerce de Alta Conversão — Unboxing POV + Macro + Uso Real.
- **Timeline:** `00:00` POV tátil de gancho (`0.73s`) abrindo embalagem → `00:01` revelação do produto na caixa → `00:02–00:03` mãos em POV desembrulhando e erguendo uma unidade contra corredor com linhas de fuga e bokeh → `00:04–00:05` super macro nítido em pan horizontal sobre acabamento e botões → `00:06` whip-pan rápido → `00:07–00:09` plano contínuo de 3.6s em uso real com push-in sutil.
- **Enquadramento & Câmera:** Linhas de fuga fortes criando profundidade 3D imediata; alternância ultra-eficaz de POV tátil → macro de estúdio → uso humano real.
- **Iluminação & Física:** Luz prática realista de ambiente real + macro de estúdio limpo; anatomia de mãos (5 dedos) muito natural. *(Filtros NEXORA: NÃO replicar lote de múltiplas unidades, legendas queimadas, seta amarela CTA, selo `Ai` nem fala embutida — aproveitar apenas a cadência POV → Macro → Whip-pan → Prova Real.)*
- **Áudio:** Locução PT-BR persuasiva + trap enérgico + Foley nítido de estilete e plástico-bolha.
- **Padrão Transferível (EN):** `9:16 30fps tactile unboxing-to-proof commercial (5 beats, ~2.0s ASL): 0.7s POV tactile hook → natural hands lifting ONE single unit in a realistic deep-perspective environment with creamy bokeh → razor-sharp studio macro gliding horizontally across authentic material finish and side hardware → crisp clean transition into 3.6s continuous real-use human demonstration with gentle push-in; clean frame, zero text or overlays.`

### Vídeo 11 — `7f5fec45-ba22-426f-8946-c1e024ebbfba.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes `scdet`: `2.92s, 4.46s, 5.92s, 7.38s, 8.46s` (+ `~6.5s` visual → 7 planos, **ASL ~1.43s**) | Áudio: `-17.9 / -0.2 dB` (SHA-256 `06B373E6B7A9`).
- **Arquétipo/Nicho:** Brinquedos Tech / Utilidades Cinéticas — Montagem Paralela Ação × Reação Humana.
- **Timeline:** Alterna cortes rápidos (~1.5s) entre ação cinética do produto em estúdio escuro com piso reflexivo (`00:00–00:02, 00:04–00:06, 00:08–00:09`) e planos claros em luz natural de janela mostrando pai e filho sorrindo e operando o controle em close das mãos (`00:03, 00:07`).
- **Enquadramento & Câmera:** Low-angle tracking dinâmico no produto vs handheld quente emocional nos humanos; zona segura 20%–80%; zero texto/overlays.
- **Iluminação & Física:** Contraste visual fortíssimo entre estúdio escuro reflexivo e sala doméstica em luz natural de janela; mãos infantis com 5 dedos bem proporcionados (`00:07`). *(Filtro NEXORA: omitir fitas/rastros neon VFX artificiais; preservar a montagem paralela Ação do Produto ↔ Uso Humano.)*
- **Áudio:** Zero narração; pop-rock enérgico + sons de ação/whooshes + risada infantil diegética em `00:03`.
- **Padrão Transferível (EN):** `9:16 high-energy action-reaction crosscut (~1.5s rhythmic hard cuts): dynamic low-angle tracking of the product actively performing its real function on a clean reflective studio surface, intercut rhythmically with warm natural window-lit close-ups of real hands operating it naturally; crisp continuous final motion, zero text or overlays.`

### Vídeo 12 — `801b9dbb-4886-4b87-83d2-e340274e47d8.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `~1.8s (visual), 3.96s (scdet), ~5.8s (visual)` (4 planos, **ASL 2.50s**) | Áudio: `-15.6 / 0.0 dB` (SHA-256 `47D4D7858079`).
- **Arquétipo/Nicho:** Industrial / Ferramentas / EDC Rugged — Tabletop Cinematográfico.
- **Timeline:** `00:00–00:01` hero frontal sobre chapa metálica antiderrapante (*diamond plate*) em hangar desfocado → `00:02–00:03` perfil 3/4 lateral destacando espessura e botões serrilhados → `00:04–00:05` corte seco em `3.96s` para macro oblíquo de textura → `00:06–00:09` pullback rápido estabilizando em hero frontal com varredura suave de luz especular sobre a face.
- **Enquadramento & Câmera:** Centralização absoluta (25%–80% vertical); profundidade rasa transformando o ambiente industrial em bokeh quente/frio; zero texto/overlays.
- **Iluminação & Física:** Soft overhead key neutra modelando superfícies foscas + pontos quentes âmbar no fundo para separação; fidelidade estrutural excelente.
- **Áudio:** Zero voz; sound design cinematográfico de trailer (sub-bass, impactos metálicos, whoosh no pullback).
- **Padrão Transferível (EN):** `9:16 rugged industrial tabletop showcase (4 beats, ~2.5s ASL): centered front hero resting solidly on textured steel/industrial workbench against rich warm-cool architectural bokeh → 3/4 side profile showing sturdy build → hard cut at 4s to oblique extreme macro push-in over matte/machined textures → brisk clean pullback settling into grounded hero with subtle overhead specular light sweep.`

### Vídeo 13 — `8643485a-ccf8-4ff2-a21c-f442da44a3d1.mp4`
- **Metadados:** `10.07s` | `720×1280` | `30fps` | Cortes `scdet`: `3.47s, 5.57s, 7.67s` (4 planos: `3.47s / 2.10s / 2.10s / 2.40s`, **ASL 2.52s**) | Áudio: `-9.9 / 0.0 dB` (SHA-256 `A307C77CB2FF`).
- **Arquétipo/Nicho:** Direct-Response Acessórios / Moda Masculina — 4 Atos de Conversão.
- **Timeline:** `00:00–00:02` apresentação em pedra vulcânica → `00:03–00:05` produto deitado em 3/4 sobre ardósia escura → `00:06–00:07` prova social no pulso com roupa social e bokeh quente → `00:08–00:09` packshot final sobre mármore preto reflexivo com slow zoom-in.
- **Auditoria Crítica (O que absorver vs o que BLOQUEAR):**
  - *Absorver:* progressão comercial clara em 4 atos (Impacto → Detalhe em Superfície Escura → Uso Real Lifestyle → Hero Final) e posicionamento de zona segura (~72% altura).
  - *Bloquear na NEXORA:* turntable girando como pião (`00:00–00:02`), anéis luminosos/estrelas/partículas falsas, mutação do produto no plano 2, texto corrompido (`"SHJANSAUIE OQNI"`), barra preta na base, legendas queimadas e "toque no carrinho".
- **Áudio:** Locução PT-BR de alta compressão (`-9.9 dB`) + batida dark trap moderna.
- **Padrão Transferível (EN):** `9:16 30fps commercial conversion arc in 4 clean hard cuts (~2.5s ASL): dramatic hero establishing shot on textured dark volcanic stone → angled 3/4 beauty shot resting flat on matte slate → tailored real-world lifestyle close-up against warm interior bokeh → clean centered hero closing on dark reflective marble with continuous slow push-in; strictly no spinning turntable, no star glints, no glowing rings, no burned-in text.`

### Vídeo 14 — `902bb3f7-0455-46fe-9a47-1dde24e720b5.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `0.63s, 3.46s (scdet)` + `~5.5s (visual)` (4 blocos, **ASL ~2.50s**) | Áudio: `-21.8 / -1.3 dB` (SHA-256 `6F63997C263F`).
- **Arquétipo/Nicho:** Quiet Luxury Editorial / Moda & Acessórios — Arquitetura Minimalista em Luz Natural.
- **Timeline:** `00:00` hook editorial ultra-curto (`0.63s`) de contexto humano em sala de concreto e vidro → `00:01–00:02` close frontal deslizando em órbita para perfil macro 3/4 → `00:03–00:05` macro extremo de textura e detalhe mecânico com movimento sutil real → `00:06–00:09` plano contínuo contemplativo de 4.5s de uso real com micro-rotação natural do punho deixando a luz natural deslizar sobre o acabamento.
- **Enquadramento & Câmera:** Desaceleração editorial elegante; bokeh arquitetônico natural `f/2.0–2.8`; zero texto/overlays. *(Alerta: manter continuidade estrita de figurino/botões entre cortes e sem borda arredondada no frame 0.)*
- **Iluminação & Física:** **Referência máxima de luz natural difusa (`soft overcast skylight`)** — sem sombras duras, revelando metais escovados e texturas escuras sem estourar.
- **Áudio:** Zero voz; piano/synth minimalista + tique-taque mecânico delicado e whoosh suave.
- **Padrão Transferível (EN):** `9:16 quiet-luxury editorial film in soft overcast natural daylight inside a minimalist concrete-and-glass architectural space: brief 0.6s contextual human hook → smooth close-up orbiting to an extreme 3/4 macro showcasing brushed grain and tactile finish → razor-sharp detail macro → 4.5s continuous hero real-use close-up with slow natural hand/product movement letting soft daylight glide across the surface; zero overlays.`

### Vídeo 15 — `ae652e21-c100-485a-9a96-0c325854c776.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes: `~0.9s, ~2.8s (visuais), 4.50s, 6.00s (scdet)` (5 planos, **ASL 2.00s**) | Áudio: `-16.1 / -1.3 dB` (SHA-256 `40C49DC266DC`).
- **Arquétipo/Nicho:** Estúdio Dark + Validação POV Urbana + Fecho com Interação Humana.
- **Timeline:** `00:00` hero simétrico de estúdio → `00:01–00:04` macros orbitais de perfil e detalhes metálicos → `00:05` corte seco (`4.50s`) para POV diurno em rua urbana com mão segurando o produto para prova de escala real → `00:06–00:09` corte seco (`6.00s`) retornando ao estúdio com pull-out + rack-focus sobre pedra ardósia e entrada de mão humana nos últimos 2s.
- **Enquadramento & Câmera:** Pull-out com *rack focus* em `00:06→00:07` dá acabamento de comercial de TV; zona segura exemplar; zero overlays. *(Filtro NEXORA: manter sempre 1 única unidade e 1 única cor por vídeo, conforme regra anti-banimento.)*
- **Iluminação & Física:** Contraste limpo entre dark studio (overhead key + rim frio) e luz diurna nublada urbana; anatomia de mãos muito convincente.
- **Áudio:** Zero voz; pop-rock comercial moderno enérgico com riff de guitarra e batida pulsante.
- **Padrão Transferível (EN):** `9:16 studio-to-street commercial in 5 hard cuts (~2.0s ASL): centered dark-studio hero → smooth orbital extreme macros highlighting material finish and hardware → hard cut at 4.5s to bright overcast urban street POV with a natural human hand holding ONE single unit for real-world scale → hard cut at 6.0s back to textured dark slate studio with quick pull-out rack-focus settling into grounded hero motion.`

### Vídeo 16 — `d4c318fa-ceda-4512-8220-6f108eded1cf.mp4`
- **Metadados:** `10.01s` | `720×1280` | `24fps` | Cortes `scdet`: `1.46s, ~2.9s (visual), 4.46s, 6.00/6.04s` (5 planos, **ASL 2.00s**) | Áudio: `-16.8 / 0.0 dB` (SHA-256 `09821415FAC3`).
- **Arquétipo/Nicho:** Moda / Vestuário / Beleza — Narrativa "Resultado → Detalhe → Produto → Confiança (Giro 360°)".
- **Timeline:** `00:00` plano inteiro em camarim/closet quente com espelho → `00:01–00:02` close de prova visual do caimento/acabamento sem marcas → `00:03` caminhada fluida com caimento real do tecido → `00:04–00:05` insert em plongée 45° do produto sobre bandeja de veludo em bancada de mármore → `00:06–00:09` plano contínuo de 4s com giro fluido 360° e bokeh dourado de lâmpadas ao fundo.
- **Enquadramento & Câmera:** Alternância impecável entre plano geral, close tátil, packshot editorial 45° e plano médio-americano contínuo; zero texto/overlays.
- **Iluminação & Física:** Luz quente de camarim (~3000K) ultra-lisonjeira para pele e tecido com bokeh circular quente. *(Alertas: garantir 100% compatibilidade funcional/cor entre produto e uso real, e omitir sparkle sintético em `00:05`.)*
- **Áudio:** Zero voz; electronic pop / future bass elegante e aspiracional.
- **Padrão Transferível (EN):** `9:16 warm editorial lifestyle commercial in 5 hard cuts (~2.0s ASL, 4.0s closing): wide establishing shot in a warm softly lit interior → intimate close-up proving clean real fit/result → fluid tracking movement → 45-degree slow-glide macro insert of the single hero product neatly resting on a luxury vanity/marble surface → continuous 4-second graceful human motion closing shot against warm circular bokeh; zero text or artificial sparkles.`

### Vídeo 17 — `f1e754b0-25ed-4a5b-82cc-b5b99bef3e08.mp4`
- **Metadados:** `10.01s` | `1080×1920` (Full HD) | `30fps` | Cortes: `~0.9s, 1.57/1.60s, 3.00s, ~4.5s, 6.07s` (6 segmentos, **ASL 1.67s**, bloco final contínuo **3.94s**) | Áudio: `-12.8 / 0.0 dB` (SHA-256 `1DDCDEAF2F04`).
- **Arquétipo/Nicho:** Direct-Response High-Retention — Estúdio ↔ Uso Real em Alta Cadência.
- **Timeline:** `00:00–00:01` packshot 3/4 + close rápido em showroom moderno → `00:02` corte seco para uso real sob luz natural externa diurna → `00:03–00:04` push-in macro acelerado em estúdio escuro → `00:05` plano limpo em superfície neutra de estúdio → `00:06–00:09` plano-âncora contínuo de ~4s de uso humano em primeiro plano com fundo neutro desfocado.
- **Enquadramento & Câmera:** Ritmo acelerado (`~1.5s`) nos primeiros 6s seguido de âncora humana contínua de `4s` no centro do quadro para sustentação de CTA. *(Filtros NEXORA: manter 1 única cor/unidade por geração e 100% Clean Mode sem legendas queimadas, emojis CTA nem "sacola".)*
- **Iluminação & Física:** Alto contraste nítido alternando estúdio com daylight natural externo; pele e pulso extremamente realistas.
- **Áudio:** Locução PT-BR rápida + trap comercial moderno + whooshes rítmicos.
- **Padrão Transferível (EN):** `9:16 30fps high-retention commercial alternating studio precision and real daylight proof (~1.5s cuts across 0-6s, 4.0s anchor closing): sleek studio hero → bright natural daylight handheld/worn close-up → rapid studio macro push-in on structural detail → clean minimal surface reveal → 4-second continuous real-use human foreground presentation with soft neutral bokeh leaving clean lower-third breathing room; single unit, zero text overlays.`

### Vídeo 18 — `fd845197-8dc8-4a78-86c9-78957dfe8e54.mp4`
- **Metadados:** `10.03s` | `720×1280` | `24fps` | Cortes `scdet`: `2.50s` (1 *scale match-cut*, 2 planos, **ASL 5.02s**) | Áudio: `-32.3 / -8.9 dB` (SHA-256 `A20E64F12223`).
- **Arquétipo/Nicho:** Alta Relojoaria / Artesanato Premium — Macro Contemplativo ASMR (Arco Simétrico In → Inspect → Out).
- **Timeline:** `00:00–00:02` dolly-in suave em 3/4 elevado sobre placa de ardósia preta em mármore escuro → `00:03–00:05` *scale match-cut* (`2.50s`) para macro extremo 100% do quadro com micro-drift contemplativo → `00:06–00:09` dolly-out contínuo e sedoso retornando ao enquadramento inicial.
- **Enquadramento & Câmera:** Arco simétrico perfeito (**Dolly-In → Macro Inspect → Dolly-Out**) formando quase um loop infinito; zero humanos; zero texto/overlays.
- **Iluminação & Física:** **Referência máxima de softbox grande de estúdio** — gradientes acetinados contínuos sem reflexos estourados; produto deitado horizontalmente com gravidade 100% real sobre pedra de ardósia. *(Alerta: macro extremo não deve inventar algarismos/micro-textos corrompidos como `"IIIG"`.)*
- **Áudio:** Zero voz; tique-taque mecânico ASMR em primeiro plano sobre textura ambiente minimalista (`-32.3 dB`).
- **Padrão Transferível (EN):** `9:16 ultra-luxury macro craftsmanship study (symmetrical In-Inspect-Out arc): hero product resting solidly horizontally at a subtle 3/4 angle on textured dark slate atop dark veined marble, illuminated by a large diffused overhead softbox; 0-2.5s smooth steady dolly-in → 2.5s seamless same-angle scale match-cut to full-frame extreme macro with subtle drift highlighting genuine materials → 5.5-10s silky continuous dolly-out back to hero framing; zero text or overlays.`

### Vídeo 19 — `fe1bd7cd-3fd2-4a0b-8f76-6da376af0cc2.mp4`
- **Status:** Duplicata binária exata do **Vídeo 06** (`5026e47d-7b0b-41c3-ac48-333e57e4c1b0.mp4`, `7.252.065 bytes`, SHA-256 `1D1C472FB80B`).

### Imagens PNG Multi-Ângulo (`download - 2026-12-07T121255.937.png` e `download - 2026-12-07T121301.323.png`)
- **Especificações:** Ambas `720×1280` (9:16), PNG 32-bit RGBA com **fundo ~81% transparente** (exigindo achatamento RGB opaco antes de enviar ao motor de vídeo para não virar fundo preto). Ocupação central de ~74,7% da altura × 60%–64% da largura, dentro da zona segura.
- **Iluminação:** Softbox frontal-lateral neutra produzindo reflexos especulares alongados no plástico brilhante e transparência cristalina no acrílico.
- **Contagem estrutural exata (modelo de auditoria para qualquer produto):** 2 cabos assimétricos (1 principal longo + 1 alavanca fina), 1 pivô circular, 1 disco seletor com 5 batentes salientes + 1 pino central, 1 capa/coletor acrílico transparente em "D", 1 lâmina metálica interna, 0 molas externas.
- **Achado geométrico crítico (Quiralidade):** As duas PNGs mostram perfil 3/4 esquerdo vs 3/4 direito com o disco seletor voltado para a câmera em ambos (inversão lateral, não verso real de 180°). **Regra incorporada:** nunca usar dois ângulos com quiralidade espelhada como início/fim de uma órbita 180° contínua no mesmo take; usar cortes secos entre ângulos ou gerar perfil traseiro-lateral verdadeiro (135°–180°).

---

## 4. DIRETRIZ EXECUTÁVEL PARA O `functions/api/generate.js`

Ao montar prompts de vídeo e keyframes no `generate.js`, aplicar sempre o padrão extraído desta decupagem (adaptado dinamicamente ao produto/nicho real, nunca preso a produto específico):
1. **Cadência empírica de 4 atos (10s):**
   - `OPENING 0.0–1.5/2.0s` (Hero frontal centralizado na zona segura 20%–80%, push-in firme);
   - `3D READ 1.5/2.0–4.0/4.5s` (Corte seco para perfil lateral 3/4 + órbita suave + varredura natural de reflexo especular);
   - `DETAIL 4.0/4.5–6.0s` (Corte seco ou *scale match-cut* para macro 100mm ocupando 75%–95% do quadro com micro-glide diagonal/horizontal e bokeh raso);
   - `PROOF OF USE & CLOSING 6.0–10.0s` (Bloco contínuo de 3–4s com uso humano funcional de 5 dedos e/ou consagração heroica em slow push-in ou silky dolly-out — **nunca frame congelado**).
2. **Iluminação comercial de 3 pontos limpos:** `soft neutral overhead/frontal studio softbox key` (fidelidade de cor) + `gentle directional side/back sculpting light` (volume, chanfros e reflexo natural) + `grounded contact shadow` sobre superfície tátil real (mármore, ardósia, concreto, madeira, bancada do nicho) — nunca fundo cinza/preto chapado.
3. **Blindagem das 6 falhas de IA detectadas nos vídeos de referência:**
   - Contagem exata de componentes + `PRODUCT LOCK` absoluto em todos os cortes;
   - Zero micro-texto/glifos alucinados em macro;
   - Mãos apenas em ação funcional real (nunca dedo/mão ociosa entrando e saindo);
   - 100% compatibilidade física entre produto e demonstração;
   - Cortes secos entre ângulos distintos (sem interpolar espelhamentos quirais);
   - 100% Clean Mode Lock (zero legendas/preço/CTA/marca d'água/voz embutida/anéis neon/faíscas falsas/turntable).
