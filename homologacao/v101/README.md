# Validação local da NEXORA

[Registro das verificações](testes.txt) · [MP4 sintético](validacao.mp4) · [FFprobe](ffprobe.json) · [Plano do worker](plano.json) · [Publicação e limites](PUBLICACAO.md)

Foram aprovadas 809 verificações contabilizadas pelas suítes, além de cinco testes específicos de sessão, SQL, renderizador, interface de nuvem e serviço do worker. Os resultados foram reunidos durante o desenvolvimento, com novas execuções das suítes afetadas. Não houve uma execução integral única no commit final.

| Suíte | Aprovações |
|---|---:|
| run.js, incluindo isolamento SQL | 460 |
| browser.cjs, incluindo OCR real | 118 |
| integration-plan.cjs | 32 |
| regress-v901 e regress-v100-hand | 18 |
| e2e-recovery, e2e-resume e e2e-script | 70 |
| audio-selftest | 11 |
| e2e-finalize | 100 |

## Exportação com serviços simulados

| Duração | Quadros | Vídeo | Áudio | Verificações |
|---|---:|---|---|---:|
| 10 s | 300 | H.264, 1080×1920, 30 fps | AAC, 10 s | 25/25 |
| 15 s | 450 | H.264, 1080×1920, 30 fps | AAC, 15 s | 25/25 |
| 20 s | 600 | H.264, 1080×1920, 30 fps | AAC, 20 s | 25/25 |
| 30 s | 900 | H.264, 1080×1920, 30 fps | AAC, 30 s | 25/25 |

No Chromium sem codificador AAC nativo, o teste inicial de 10 s produziu apenas 4 quadros e falhou em 8 verificações. A correção inclui AAC por software e o muxer local. Com outras suítes disputando CPU, o primeiro teste longo chegou ao quadro 829/900 aos 421 segundos e falhou em duas verificações. O reteste de 30 s, com os mesmos limites e todos os 13 clipes distintos, alcançou o resultado em 281,717 s. O teste de 10 s foi repetido após a otimização da trilha e levou 192,215 s com prioridade reduzida. Estes tempos variam com a carga e excluem geração externa.

O teste de recuperação detectou seis reenvios ao descartar recibos de arquivos pendentes de revisão. A correção preservou o identificador da fila separado do aceite do arquivo. O reteste confirmou zero reenvios após limpar o armazenamento local. A simulação do banco usada pelo teste de integração passou a representar também a nova tabela de reservas. Os códigos 503 registrados no console pertencem ao ambiente de serviços simulados e não representam chamadas de produção.

## Worker

O teste cloud-browser carregou o aplicativo e restaurou o Hero na biblioteca, enviou o plano, a mixagem e os vídeos ao armazenamento simulado e fechou o navegador antes da montagem. O MP4 anexo levou 34,573 s para renderizar e validar. FFmpeg mediu −13,0 LUFS e pico verdadeiro de −4,3 dB. A decodificação completa não indicou preto contínuo de 250 ms nem congelamento de 700 ms. O teste worker-service repetiu o processo com a API REST simulada, do recebimento à publicação condicional do resultado. O banco foi testado à parte em PostgreSQL via PGlite.

Os quadros contêm padrões sintéticos. O MP4 não avalia fidelidade de embalagem, atuação, persuasão da voz, presença real do produto, conformidade editorial nem qualidade comercial. A meta de tempo de ponta a ponta continua em aberto.

## Reprodução

Execute `bash tools/validar-v101.sh` na raiz. O script usa Node 24, Chromium, Playwright, PGlite, Tesseract local, FFmpeg e FFprobe. Aceita NX_CHROME, NX_PW, NX_PG, NX_TESS e NX_LOGS. As suítes rodam em sequência, com log ao vivo e limite externo de 650 segundos por processo. Falha, timeout ou teste pulado interrompe a execução.
