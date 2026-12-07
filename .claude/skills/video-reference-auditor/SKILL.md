---
name: video-reference-auditor
description: Auditoria multimodal permanente de vídeos (.mp4/.mov) e imagens de referência em ../pacote-referencia e ./referencias-mestras. Extrai frames a cada 1s (00:00, 00:01...) e trilha de áudio via ffmpeg/OpenCV, analisa via API multimodal do Gemini (GEMINI_API_KEY) ou visão nativa em lotes, e grava a decupagem técnica em ./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md. Use sempre que novos vídeos/referências entrarem no projeto ou antes de alterar prompts de vídeo.
---

# NEXORA Video Reference Auditor

Skill oficial e permanente para leitura, extração de frames (1 fps) + áudio e decupagem cinematográfica/comercial de todos os vídeos e imagens de referência do projeto NEXORA.

## 1. Pré-requisitos (Windows / macOS / Linux)

Verificar se `ffmpeg`/`ffprobe` ou Python (`opencv-python-headless`) estão instalados:

```powershell
# Windows (PowerShell)
Get-Command ffmpeg, ffprobe, node, python -ErrorAction SilentlyContinue
```

Se `ffmpeg` não estiver disponível, instalar via `winget` (Windows) ou usar fallback OpenCV:

```powershell
winget install Gyan.FFmpeg -e --accept-source-agreements --accept-package-agreements
# ou fallback Python:
pip install opencv-python-headless
```

## 2. Escopo da Varredura

Varrer automaticamente e recursivamente:
1. `../pacote-referencia` — vídeos `.mp4`, `.mov` (incluindo `ssstik.io_*.mp4` e arquivos UUID), imagens `.png`, `.jpg`, `.jpeg`, `.webp`, dossiês `.md`/`.txt` e arquivos de prompt.
2. `./referencias-mestras` — dossiês, índices, prompts e eventuais mídias versionadas.

> **Regra do repositório:** Vídeos `.mp4`/`.mov` e imagens brutas de `../pacote-referencia` NUNCA são copiados para dentro do Git. Apenas os documentos de decupagem em texto (`./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md`) são versionados.

## 3. Pipeline de Extração e Decupagem

O script oficial da skill está em `.claude/skills/video-reference-auditor/scripts/audit-reference-videos.mjs` (Node.js ESM sem dependências externas).

### Modo A — Execução automática via API Multimodal do Gemini (`GEMINI_API_KEY`)

Quando `GEMINI_API_KEY` estiver configurada no `.env` ou nas variáveis de ambiente:

```powershell
node .claude/skills/video-reference-auditor/scripts/audit-reference-videos.mjs
```

O script executa automaticamente:
1. **Varredura e deduplicação SHA-256** de todos os `.mp4`, `.mov`, imagens e dossiês em `../pacote-referencia` e `./referencias-mestras`.
2. **Metadados via `ffprobe`**: duração exata, resolução, aspect ratio, FPS, codec, bitrate e presença de trilha de áudio.
3. **Extração 1 fps para pasta temporária** (`%TEMP%\nexora-video-audit-<timestamp>`):
   - Frames individuais a cada 1 segundo (`frame_00m00s.jpg`, `frame_00m01s.jpg`, `frame_00m02s.jpg`...) com resolução máx. 720px de altura e alta nitidez (`-q:v 3`);
   - Folha de contato (`contact_sheet.jpg`) com carimbo de tempo `00:00`, `00:01`... em cada quadro;
   - Trilha de áudio extraída (`audio.mp3`, mono 64kbps) quando presente;
   - Detecção objetiva de cortes de cena (`ffmpeg -vf scdet=threshold=10`) e medição de áudio (`volumedetect` / `silencedetect`).
   - Fallback automático para `python` + `cv2` caso `ffmpeg` não esteja no PATH.
4. **Decupagem via Gemini Multimodal (`gemini-2.5-flash`)**: envia os frames 1 fps + `audio.mp3` para `generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent` exigindo análise minuciosa dos 7 eixos obrigatórios.
5. **Geração do documento oficial**: grava `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md` e limpa a pasta temporária (use `--keep-temp` para preservar os arquivos extraídos).

### Modo B — Extração local + Visão Multimodal Nativa do Agente (sem `GEMINI_API_KEY` local)

Se `GEMINI_API_KEY` não estiver exportada no ambiente local (ex.: chave apenas no Cloudflare Pages):

```powershell
node .claude/skills/video-reference-auditor/scripts/audit-reference-videos.mjs --extract-only --out-dir "$env:TEMP\nexora-video-audit"
```

1. O script gera `manifest.json`, todos os frames 1 fps, `contact_sheet.jpg`, `audio.mp3` e os timestamps exatos de corte (`scdet`) para cada vídeo e lista todas as imagens e dossiês.
2. Para preservar a janela de contexto, dividir os vídeos em lotes de 3–4 itens e delegar a subagentes com capacidade de leitura multimodal (`read_file` nos frames/contact sheets e `audio.mp3`).
3. Consolidar todas as fichas individuais e a síntese transversal do Padrão Ouro em `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md`.
4. Remover a pasta temporária após concluir.

## 4. Os 7 Eixos Obrigatórios da Decupagem Técnica

Para cada vídeo analisado, documentar obrigatoriamente:
1. **Enquadramento e Composição 9:16**: tipos de plano (ECU, Macro, Close-Up, Médio, Plano Geral), posição do produto na zona segura (central/vertical), profundidade de campo (bokeh vs. nitidez total) e proporção do sujeito no quadro.
2. **Movimentação de Câmera**: sequência exata segundo a segundo (`00:00` → `00:09`) — push-in, snap-zoom, whip-pan, órbita/arc, tilt, tracking manual, micro-handheld ou câmera fixa com ação física.
3. **Ritmo de Cortes (em segundos)**: timestamps exatos dos cortes, duração média por plano (ASL — Average Shot Length), tipo de transição (corte seco, speed-ramp, whip transition, match-cut) e movimento contínuo no último frame.
4. **Iluminação, Paleta e Cenário**: luz principal (softbox, natural lateral, rim light, contraluz, especular), temperatura de cor, reflexos em superfície, textura de bancada/ambiente real e contraste sujeito-fundo.
5. **Física do Produto e Anatomia**: rigidez estrutural, gravidade real (base apoiada / empunhadura), interação com mão humana (5 dedos naturais), ausência de morphing/peças duplicadas/flutuação, dinâmica de fluidos/tecidos/partículas reais.
6. **Áudio e Trilha Sonora**: tipo de trilha (eletrônica, lo-fi, trap, pop comercial, ambient), presença ou ausência de voz/narração/SFX (whoosh, cliques, sprays, impactos), intensidade e sincronia com os cortes.
7. **Estilo de Demonstração Comercial e Estrutura de Prompt Transferível**: função narrativa de cada bloco (Hook 0–2s, Leitura 3D 2–4s, Detalhe Macro 4–6s, Prova de Uso/Fecho 6–10s) e fórmula cinematográfica/comercial reutilizável para **qualquer produto** (sem copiar o produto específico do vídeo).

## 5. Checklist de Conclusão

- [ ] Todos os `.mp4`, `.mov` e imagens de `../pacote-referencia` inventariados (duplicatas identificadas por SHA-256).
- [ ] `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md` gerado/atualizado com fichas individuais + síntese do Padrão Ouro + diretriz de prompt transferível.
- [ ] `./referencias-mestras/INDEX.md` atualizado citando `DECUPAGEM_VIDEOS_REFERENCIA.md`.
- [ ] `CLAUDE.md` mantém a exigência de leitura obrigatória de `./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md` antes de qualquer edição ou geração de vídeo.
- [ ] Pasta temporária de frames removida (nunca commitar frames ou `.mp4`).
