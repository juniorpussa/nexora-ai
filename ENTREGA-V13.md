# NEXORA.AI V13.0 • Etapa A

Repositório juniorpussa/nexora-ai. Branch local v13.0-primeira-entrega. O commit desta entrega pode ser consultado com `git log -1 -- ENTREGA-V13.md`. Checkpoints locais checkpoint-v13 (work e969db9) e checkpoint-v13-remoto (main 308fb5c110da63a63d412ab2c785fa7701a8e88e). A segunda referência inclui a V11.3. A revisão ativa do Cloudflare não foi confirmada. Nenhum push, deploy, mudança de segredo ou consumo de fornecedor.

## Diagnóstico e rastreabilidade

- hidden-prompt-engine.js usa gemini-2.5-flash para briefing e dispõe de fallback local. functions/api/hidden-video.js solicita gemini-omni-1.2-flash em 9:16, 720p. Não há prova da taxa original de 23,98 FPS no material entregue. A matriz de referências inclui hero, macro e ação. Não há evidência de execução dos 12 formatos nem verificação visual de movimento, identidade ou repetição nesta etapa.
- functions/api/hidden-narration.js coordena a seleção gratuita. hidden-narration-engine.js mantém buildScript legado e planNarration. hidden-aida-engine.js e hidden-persuasion-10s.js têm reescritores e validadores próprios. A biblioteca AIDA usa 9–9,7 s. O relaxamento anterior já aceitava 8,92 s. A comparação de 75% da CTA podia perder o verbo e só bloqueava em parte dos ajustes. O P10 ordenava por proximidade e semente e permitia modelos sem evidência. O fallback AIDA podia mascarar falha do P10.
- functions/api/generate.js fornece submit_tts via fal. ElevenLabs multilingual-v2 usa estabilidade, similaridade, estilo e velocidade até 1,2. MiniMax speech-02-hd usa emoção, pitch, volume, Portuguese e velocidade 0,7–1,5. Kokoro brazilian-portuguese usa voz e velocidade 0,75–1,35. Whisper versão 3 recebe pt e timestamps por palavra. São caminhos identificados no código. Nenhum modelo remoto foi chamado.
- hidden-compose.js gravava canvas de 720×1280 a 6 Mbps. captureStream(30) não garante CFR. O ASS e o canvas usavam o centro fixo (480,1290). tracks/catalog.json lista 88 trilhas. DUCK define −3 dB, ataque 20 ms, soltura 260 ms, base −1 dB e whoosh −4 dB. O comentário de −9 dB estava desatualizado.

## Mudanças e uso futuro

1. POST /api/hidden-narration com profile=aida, engine=v13, durationSec=10. O exemplo executável em tests/v13.cjs usa brief.platform, destination, source, facts e evidence. opening e objective aceitam IDs P01–P10. O perfil gera alternativas, exige benefício e característica revisados e restringe promoção a dados declarados confirmados. Os dados são declarativos. Verificar manualmente página, preço, cenas, público, categoria e destino. SCRIPT_REJECTED pede revisão. FAILED_TIMING encerra após três tentativas informadas. O plano não chama TTS. A interface anterior continua sem ativação automática da V13.
2. finalizeNarration com v13=true aceita 8,92 s e fala curta completa a partir de 6,5 s, sinaliza abaixo de 8,5 s, reserva 0,3 s e limita ajuste a 4% para cima. O objetivo editorial é 8,5–9,2 s. Não confundir estimativa com ASR. CTA ausente pede nova voz, transcrição parcial ou incerta pede revisão. A classificação lexical não comprova presença física. FALA_FORA_DA_JANELA continua impedindo montagem inválida.
3. Para composição futura fornecer v13=true, profile=aida, approvedHash SHA-256 da base, platform, cta e scenes contínuas com start, end em segundos e boxes [esquerda,topo,direita,base] em 1080×1920. Proteger produto, rosto, logo e ação. N.position escolhe a primeira faixa livre durante todo o bloco. TikTok usa Y 1290/1080/860/620, Instagram 1240/1030/820/600, Facebook 1260/1050/840/600 e YouTube 1210/1000/790/580. X 480, largura 660, Montserrat Bold 36, contorno 4, até duas linhas e cinco palavras por bloco. CTA substitui o bloco anterior. Validar interface real e métricas da fonte. Sem espaço livre, interromper. O hash informado não substitui registro de aprovação. native=true preserva o mix consolidado, com ducking também nos efeitos. Trilha separada permite whooshes independentes.
4. O canvas grava intermediário 1080×1920 a 14 Mbps solicitados. O perfil final separado em tools/export-v13.cjs usa FFmpeg, H.264 CRF 17, limite 20 Mbps, Lanczos, 30 CFR, AAC 192 kbps 48 kHz, MP4 faststart, yuv420p. Recusa sobrescrita e proporção divergente. Após aprovação da etapa E, usar `node tools/export-v13.cjs intermediario.webm final.mp4`. ffprobe verifica streams e PTS. Uma fonte 720p exige escala de 1,5×, sem recuperar textura ou movimento. Inspecionar artefatos e sincronismo após a dupla codificação. Não há exportação V13 nesta entrega.

## Evidência local

Node 24.22.3. Executar individualmente com node. tests/v13.cjs 35/35, test-hidden-aida.js 75, test-hidden-narration.js 51, test-hidden-p10.js 32, test-hidden-prompt.js 39. Todos com saída 0. node --check e git diff --check passaram. O teste de mix usa números simulados e sinaliza pico ≥ 0 dB ou trilha mais de 20 LU abaixo da voz. Não mede loudness de uma campanha. O arquivo histórico 05_NEXORA_ffprobe.json falhou no perfil por yuvj420p.

A suíte adicional tests/run.js foi interrompida com 260 verificações positivas. Por erro de escopo, executou testes que geraram padrões e clipes sintéticos temporários via FFmpeg, inclusive uma montagem modular de teste sem produto. Os arquivos foram removidos. Em um desses testes ffprobe registrou MP4 isom, 1080×1920, H.264 yuv420p, 30/1, AAC 48000 e o validador conferiu 300 PTS. Isto valida a leitura de um controle externo, sem certificar o compositor V13. Nenhuma base de cliente foi processada. A comparação git diff --quiet com 308fb5c retornou 0 para hidden-prompt-engine.js, functions/api/hidden-video.js, functions/api/generate.js, tracks e index.html.

## Etapa B • propostas editoriais

Hipótese de TikTok Shop com sacolinha vinculada ao SKU. Propostas manuais sem alegações de desempenho. Confirmar porções, ingredientes e oferta antes de gravar. Estimativa de 2,65 palavras/s, incluindo CTA, sem TTS.

- P08 • comparação de rendimento — 24 palavras, 9.06 s. Qual creatina rende mais por pote? Compare o número de porções da Creatina Hardcore com o da sua marca atual. Clica agora na sacolinha!

- P02 • objeção de preço — 23 palavras, 8.68 s. Pote maior custa menos? Divida o preço da Creatina Hardcore pelo número de porções e compare o custo por dose. Clica na sacolinha!

- P05 • descoberta de ingredientes — 24 palavras, 9.06 s. O que vem na sua creatina? Confira os ingredientes da Creatina Hardcore e escolha sabendo exatamente o que vai consumir. Clica agora na sacolinha!

## Custos e decisão

Roteiro local, testes simulados, composição comercial e renderização comercial sem gastos externos. Voz e ASR com zero tentativas reais. A tabela de generate.js define 1 crédito por submit_tts e 0 por transcribe_words antes de isenções. Previsão de 1 crédito para uma amostra ou 3 para três, sem repetição. Tarifas do fornecedor em USD, latências e eventual cobrança mínima não foram confirmadas. Obter cotação antes de solicitar autorização financeira. A medição por etapa, deduplicação persistente, cache aprovado, integração automática da exportação, registro imutável de aprovação e revisão completa da matriz continuam pendentes.

Escala editorial preliminar individual para as propostas, 0 a 10. Gancho 2/2, benefício de compra 2/3, clareza 2/2, adequação 1/3 totalizam 7/10 em persuasão. Faltam fatos diferenciais e correspondência com a primeira cena. CTA escrita 8/10 pela ação e indicação do destino, condicionada à interface. Para a CTA final sonora, resolução, posição, legibilidade, voz, energia, mixagem, sincronismo, fidelidade e cinematografia, a nota fica em aberto sem mídia aprovada. Nenhum critério está homologado. Não há dados de conversão. Manter a etapa C bloqueada até aprovação dos roteiros e do gasto.
