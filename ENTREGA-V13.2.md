# V13.2 • Pós-produção sobre base aprovada

Referência 0174a7f51fb783ce91e7b4187f52a4b94b3d5b08 em juniorpussa/nexora-ai, branch local v13.0-primeira-entrega. Consulte o commit com `git log -1 -- ENTREGA-V13.2.md`. Nenhum deploy.

## Proteção

O diff V13.1 não publicado foi revisado. Saíram a interceptação da montagem e da voz, o canvas com amostragem fixa em 30 FPS e suas dependências. hidden-compose.js voltou byte a byte à referência. O motor original continua disponível sem alteração. O painel separado em index.html lê uma base selecionada localmente e calcula seu SHA-256. Não modifica o arquivo, não captura quadros nem aciona geração. nexora-cinema-ui.js apenas transporta dados da ficha.

O teste tests/v132.cjs compara arquivos protegidos com o Git, inclusive index.html descontadas apenas as inserções de ficha e painel. Para conferir toda a música e os geradores, executar `git diff --exit-code 0174a7f -- tracks hidden-prompt-engine.js hidden-compose.js functions/api/hidden-video.js functions/api/generate.js nexora-director.js`.

## Texto e voz

O utilitário legado enviava facts vazio e p10. A página descartava atributos, preço e restrições ao guardar o contexto. O perfil v13.2 da rota hidden-narration agora recebe ficha e revisão separadas. O usuário confirma fonte, diferencial, benefício, destino e descrição da cena. Não há OCR ou análise visual automática. A veracidade da declaração continua sob revisão humana. Não usar o utilitário legado para executar a V13.2.

O painel oferece estratégias P01–P10 conforme as evidências, exige mínimo individual de 8, mede a relação textual com a abertura e impede aprovação sem dados. O auditor é heurístico. Os pesos são 25%, 25%, 20%, 20% e 10% para gancho, benefício, desejo, CTA e fluidez. O cache e o registro de aprovação ficam no navegador. Os dez textos editoriais incluídos em persuasion-132.cjs são propostas de campanha para revisão, sem fatos de SKU adicionais. Nenhum é liberado para TTS. Para rodar o painel é necessário login e hash da base. O botão de geração comercial anterior é independente.

Voz proposta após autorização separada de custo e texto aprovado — ElevenLabs multilingual-v2 via fal, PT-BR, velocidade solicitada 1,10. No perfil esportivo o servidor usa multiplicador 1,06, teto 1,2, estabilidade 0,32, similaridade 0,8 e estilo 0,55. Alternativas existentes MiniMax speech-02-hd e Kokoro PT-BR. Não foi feita comparação auditiva. Whisper v3 fornece palavras temporizadas. Conferir pronúncia de Hardcore, ritmo e fechamento no áudio real. Estimativa interna por amostra de 1 crédito para submit_tts e 0 para transcribe_words antes de isenções. Tarifa do provedor pendente.

## Exportação independente

Em máquina local com Node, FFmpeg com libx264 e libass, e ffprobe. O comando de resolução é `node tools/post-132.cjs base.mp4 saida.mp4 SHA256_APROVADO`. Não usar o perfil anterior tools/export-v13.cjs, que fixa a taxa de quadros. O novo exportador não pressupõe FFmpeg em Cloudflare Pages. Não há serviço remoto de exportação.

A saída exige vídeo vertical 9:16 sem rotação, pixels quadrados, uma faixa de vídeo SDR e uma de áudio compatível. A escala Lanczos usa o quadro inteiro, H.264 CRF 16 e yuv420p. Sem interpolação, corte ou regeneração. O código verifica hash de entrada, quantidade de quadros, cada PTS e duração. No modo resolução copia o áudio comprimido e compara seu hash. Uma divergência impede entrega. Não recupera detalhes ausentes da fonte.

Para sobreposição, após as aprovações, acrescentar ao comando os argumentos `aprovacao.json voz.wav`. Usar o manifesto salvo no painel com version, approvedHash, script, cta, platform e destination. Exige ainda scriptApproved, voiceApproved e mixApproved verdadeiros, voiceHash SHA-256, words com word/start/end em segundos e scenes contínuas com start/end e boxes de áreas protegidas [esquerda, topo, direita, base] na escala 1080×1920. São declarações locais, sem assinatura digital. Em dúvida de ASR, usar uncertain=true para bloquear. Nunca estimar timestamps em produção.

Para a voz, o início deve estar nos primeiros 300 ms e o fim pelo menos 300 ms antes do encerramento. A fala deve ter pelo menos 6,5 s e caber sem cortes. Não se retoca a velocidade da base. A mixagem usa a faixa original consolidada, ganho de −3 dB durante a fala, entrada 20 ms e saída 260 ms. A voz entra a ganho unitário. A recodificação AAC 192 kbps é exclusiva do modo com voz. O filtro atrim limita a saída à duração original do áudio para remover preenchimento do decodificador. O medidor EBU R128 bloqueia pico verdadeiro igual ou superior a 0 dBFS. A redução afeta música e efeitos juntos. Não há criação de whooshes.

Legendas em fonte Nexora Caption Bold, derivada de Montserrat Latin 700 do pacote @fontsource/montserrat 5.3.1, convertida em TTF e renomeada sob OFL. Estilo ASS nominal 44, contorno 4, até três palavras e duas linhas, destaque dourado. Posição por cena, sem modificar a imagem para criar espaço. O mapa deve incluir rostos, rótulos e interface. Sem área segura, revisar manualmente.

## Evidência reproduzível

- Com Node, test-hidden-aida.js 75, test-hidden-narration.js 51, test-hidden-p10.js 32, test-hidden-prompt.js 39, tests/v13.cjs 35 e tests/v132.cjs 19. Total 251 verificações.
- node tests/v132-media.cjs usa exclusivamente padrões e tons temporários, removidos ao final. A escala de 720×1280 para 1080×1920 manteve 24 quadros em 1,001 s a 24000/1001 e 30 quadros em 1 s a 30/1. Áudio comprimido idêntico em ambos.
- Sobreposição sintética com tom de 8,92 s sobre padrão de 10 s. 240 quadros a 24/1, −20,0 LUFS integrados e pico verdadeiro −12,7 dBFS. Não representa a qualidade da fala ou do comercial real.
- Bundle local da rota com esbuild concluído. Nenhuma validação em produção. Faltam SKU, cena aprovada, destino confirmado, autorização financeira e homologação humana de todos os critérios.
