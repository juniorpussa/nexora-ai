# Índice das referências mestras

Fonte: `../pacote-referencia` (pasta ao lado do repositório). Aqui ficam versionados apenas os arquivos de TEXTO/metodologia. Vídeos (.mp4) e imagens (.png) de referência NÃO são copiados para o Git (peso e regra do projeto); permanecem na pasta de origem.

## Arquivos de texto versionados
- `DOSSIE_SUPERPRODUCAO_NEXORA_9_16.md` — dossiê de superprodução 9:16 (4 fases em 10s, decupagem por nicho, travas, formato de saída).
- `DECUPAGEM_VIDEOS_REFERENCIA.md` — decupagem técnica completa segundo a segundo (1 fps + cortes `scdet` + áudio + câmera + iluminação + física + fórmula transferível) de todos os 19 vídeos `.mp4` (18 únicos + 1 duplicata) e 2 imagens `.png` de `../pacote-referencia`, gerada pela skill `.claude/skills/video-reference-auditor/SKILL.md`.

## Mídias de referência (não copiadas)
- `0dc2a4b0-d4e4-4118-93e3-954abc0e87c6.mp4`
- `19bbdbb7-700b-49c5-94fc-249dbf40c591.mp4`
- `208a8f41-76fe-4278-bacd-a4e66d3db653.mp4`
- `229dc373-b9e2-4e79-969b-805a47d88c40.mp4`
- `2a0b54d9-99c2-4f0d-89cd-82d5727d400f.mp4`
- `5026e47d-7b0b-41c3-ac48-333e57e4c1b0.mp4`
- `53620a1b-a087-402d-924b-423e279a4337.mp4`
- `70b2c575-6630-4531-b05c-81e9307a65b2.mp4`
- `72619916-8274-416f-b626-732ad39f0670.mp4`
- `76321501-867e-4705-b7d0-c79925812df8.mp4`
- `7f5fec45-ba22-426f-8946-c1e024ebbfba.mp4`
- `801b9dbb-4886-4b87-83d2-e340274e47d8.mp4`
- `8643485a-ccf8-4ff2-a21c-f442da44a3d1.mp4`
- `902bb3f7-0455-46fe-9a47-1dde24e720b5.mp4`
- `ae652e21-c100-485a-9a96-0c325854c776.mp4`
- `d4c318fa-ceda-4512-8220-6f108eded1cf.mp4`
- `f1e754b0-25ed-4a5b-82cc-b5b99bef3e08.mp4`
- `fd845197-8dc8-4a78-86c9-78957dfe8e54.mp4`
- `fe1bd7cd-3fd2-4a0b-8f76-6da376af0cc2.mp4`
- `download - 2026-12-07T121255.937.png`
- `download - 2026-12-07T121301.323.png`

As imagens PNG mostram o mesmo produto (alicate de unha rosa com roda estrelada) em dois ângulos opostos: referência do Ângulo 1 (frontal) e Ângulo 2 (perfil oposto).

## Decupagem dos vídeos (gerada pela skill `video-reference-auditor`)
- `DECUPAGEM_VIDEOS_REFERENCIA.md` — síntese do padrão ouro + fichas de 18 vídeos únicos (7 eixos). Regenerar com `node .claude/skills/video-reference-auditor/scripts/audit-reference-videos.mjs` sempre que entrarem novos vídeos.
