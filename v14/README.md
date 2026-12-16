# Nexora V14 • homologação parcial

A base de trabalho é juniorpussa/nexora-ai, branch local v14-homologacao criada no checkpoint-v14-3b4f265, commit 3b4f265d2d473ff5550ce09141e46185e4c5044a. Main remota observada em 308fb5c. Sem push, deploy, migração remota, geração cinematográfica ou gastos. O teto único concedido pelo proprietário é US$ 10 exclusivamente para homologar a Creatina com o filme aprovado.

## Execução e limites

No servidor privado, usar Node 24.5 ou superior, dependências de v14/package.json e FFmpeg com libass, libx264, AAC e ffprobe. Executar node v14/server.cjs a partir da raiz. Usar uma única instância e NX14_ROOT privado persistente fora do diretório publicado. A porta 3000 depende de acesso restrito ao proprietário. O cliente usa o navegador. A importação aceita até oito imagens, MP4 9:16 com áudio e até 200 MiB somados. A URL identifica a fonte. O painel independente não busca páginas externas. Incluir os prints e o conteúdo do anúncio. A ponte em nexora-132.js envia a captura concluída quando os serviços compartilham origem. Essa montagem com o site e as contas do Supabase ainda requer validação.

Sessão aleatória assinada por navegador, válida 30 dias. Perder os cookies exige recuperação administrativa. Não expor como serviço público. A prévia autenticada fornece bytes de mídia ao revisor, que pode copiá-los mesmo antes da liberação formal. O bloqueio controla a rota de entrega. O projeto usa imagens normalizadas para análise e conserva o hash original. O vídeo original permanece intacto. A amostragem de quadros e caixas não exclui oclusões entre amostras. É indispensável assistir a toda a prévia no celular. Novo produto requer importação separada. Não há geração de vídeo no servidor.

A análise multimodal recebe fotos reais e depois quadros com tempos. A pessoa revisora seleciona evidências e confirma o destino. Divergências estruturadas bloqueiam a consolidação. Cada escritor recebe o mesmo contexto. O auditor Opus recebe candidatos sem autoria, com 12 notas e justificativas. É um modelo diferente, da mesma família de um candidato. A ordenação dá prioridade aos elegíveis. Até três rodadas de texto, com feedback. A saída de voz é decodificada em PCM sem mudar o ritmo. Whisper deve devolver tempos por palavra compatíveis com o áudio e o texto, incluindo CTA. O exportador V13.2/V13.4 posiciona uma camada ASS e mistura a voz com a base existente. A prévia só passa a liberada se cada uma das 14 notas humanas alcançar 8.

## Auditoria técnica

- Frontend e APIs. A captura anterior passava contagens e referências. A ponte transporta campos adicionais, prints disponíveis e arquivo aprovado. O serviço V14 aceita apenas transições válidas a partir do estado persistido. Rotas antigas não emitem aprovações V14. O Worker de Pages compilou localmente. Nenhuma rota foi publicada.
- Banco. PGlite local com backup inicial gzip antes do DDL, migrações 134 e 140 transacionais, isolamento por proprietário, RLS e revisões com histórico. O teste reabriu a base, bloqueou acesso de outra sessão e papel authenticated, rejeitou revisão obsoleta e confirmou os dados após rollback. Não há evidência de migração ou compatibilidade remota com contas, créditos e arquivos existentes. Não usar os créditos de produção aqui.
- Custos. Configurar no servidor NX14_PROJECT com o UUID do projeto autorizado, NX14_BUDGET_USD até 10, OPENROUTER_API_KEY, FAL_KEY e NX14_VERIFIED_CAPS com mapa JSON de limites superiores por operação em USD para cada identificador em providers.cjs. Confirmar preços e limites do fornecedor antes de habilitar. A trava reserva antes da chamada. O custo informado pelo OpenRouter substitui a reserva. A fal mantém a reserva até conciliação. Falhas ambíguas exigem conferência da fatura antes de qualquer reenvio. Não zerar o banco nem criar outro orçamento após reinício. Um limite local depende da exatidão dos tetos externos. Não equivale a um limite imposto pelo provedor.
- Segurança. Não há chaves no cliente. Acesso de rede aos catálogos oficiais retornou 403 e a configuração publicada recusou ampliar a lista. Confirmar openrouter.ai, api.fal.ai, fal.run e hosts de mídia fal.media efetivamente usados. Validar contratos JSON, disponibilidade, preços e autorização de envio antes do ensaio real. O banco contém evidências privadas e pode conter URL temporária do áudio. Restringir acesso, retenção e backups.
- Recuperação. Reabrir o projeto na mesma sessão. O cache por hash é por usuário e projeto. Respostas concluídas podem ser reaproveitadas após interrupção. Tarefas pendentes ou incertas ficam bloqueadas. Resta validar recuperação de links expirados, correção seletiva de voz e cenas, revisão de erro de fornecedor e reconciliação financeira real. A automação para clientes depende da homologação humana.
- Escala. FFmpeg síncrono ocupa a instância durante a composição. Antes de ampliar, separar fila e trabalhadores isolados, limitar CPU, memória e armazenamento por conta, aplicar expiração de mídias, testar cancelamento, concorrência e URLs privadas. Não há medição de carga de produção.

## Exportação e alternativas

| Opção | Qualidade, compatibilidade e tempo | Recursos, segurança e manutenção | Economia |
|---|---|---|---|
| WebCodecs com muxer MP4 | Aceleração variável. AAC e PTS exigem testes por dispositivo. O muxer só empacota | Memória e mídia no cliente. Manter matriz de navegadores | Sem tarifa de render remoto |
| WASM e FFmpeg WASM | Possível paridade com os filtros compilados. Risco de lentidão móvel | Memória alta, isolamento entre origens para threads, manter binários | Sem tarifa direta, distribuição do binário |
| Pages e Workers | Adequados à orquestração. Não executam o binário nativo usado | Limites de CPU e memória. Credenciais no servidor | Depende do plano e requisições |
| Node e FFmpeg nativo em container ou VPS | Formato e PTS verificados localmente. Cliente independente do codec de exportação | Volume privado, atualizações, fila e isolamento por tarefa | US$ 0 adicional no ensaio. VPS de valor mensal M custa M/N por vídeo mais tráfego |
| Contêiner sob demanda ou render especializado | Benchmark necessário com ASS e PTS variáveis. Inclui inicialização e upload | Escala por fila, dados saem do ambiente, contrato e descarte a validar | Tempo faturável × tarifa mais armazenamento e saída. Multiplicar pelo volume mensal |

Escolha de homologação baseada em previsibilidade de formato. Lanczos preserva enquadramento e evita reconstrução generativa. Não recupera detalhe nativo. Não há benchmark comparativo de latência nem cotação confirmada de infraestrutura externa.

## Orçamento em USD

Os preços abaixo vêm dos GETs de v14/probe.cjs. Duas execuções com Node 24.22.3 sem NODE_USE_ENV_PROXY validaram o proxy configurado por network.cjs. A configuração é exclusiva da aplicação. Requer HTTP_PROXY ou HTTPS_PROXY do ambiente. Sem segredos em logs. GPT-5.4, Sonnet 4.6, Gemini 3.1 Pro Preview e Opus 4.6 custavam, respectivamente, 2,50/15, 3/15, 2/12 e 5/25 USD por milhão de tokens de entrada/saída. Todos declararam suporte a saídas estruturadas. Escolhemos Gemini 3.1 Pro Preview para visão por aceitar imagens e JSON, pela capacidade multimodal e pelo preço inferior aos demais candidatos desta competição. O vencedor de precisão dependerá de comparação contra rótulos e referências reais.

Cálculo com quatro imagens e 2 + teto(segundos/1,75) quadros, 800 tokens por imagem/quadro, duas análises com 2.000 tokens textuais de entrada e 1.600 de saída cada, 4.000/500 por roteiro e 4.500/900 por auditoria. Cada voz usa 15 caracteres por segundo a USD 0,10 por mil caracteres. Exclui impostos, tentativas extras, créditos mínimos, tráfego e armazenamento. A transcrição é adicional e ainda não cotada. Os subtotais não são limites garantidos.

A usa Gemini e auditor GPT. B usa GPT e auditor Sonnet. C compara os três, com auditor Opus para cada texto e duas vozes. A e B são simulações de planejamento. O painel calcula C com as quantidades efetivamente importadas. Reproduzir com node v14/costs.cjs.

Perfil | s | Visão | Texto | Auditoria | Voz | Subtotal | 100/mês | 1.000/mês
---|---|---|---|---|---|---|---|---
A | 10 | 0.0656 | 0.0140 | 0.0248 | 0.0150 | 0.1193 | 11.9350 | 119.3500
B | 10 | 0.0656 | 0.0175 | 0.0270 | 0.0150 | 0.1251 | 12.5100 | 125.1000
C | 10 | 0.0656 | 0.0510 | 0.1350 | 0.0300 | 0.2816 | 28.1600 | 281.6000
A | 15 | 0.0704 | 0.0140 | 0.0248 | 0.0225 | 0.1316 | 13.1650 | 131.6500
B | 15 | 0.0704 | 0.0175 | 0.0270 | 0.0225 | 0.1374 | 13.7400 | 137.4000
C | 15 | 0.0704 | 0.0510 | 0.1350 | 0.0450 | 0.3014 | 30.1400 | 301.4000
A | 20 | 0.0752 | 0.0140 | 0.0248 | 0.0300 | 0.1439 | 14.3950 | 143.9500
B | 20 | 0.0752 | 0.0175 | 0.0270 | 0.0300 | 0.1497 | 14.9700 | 149.7000
C | 20 | 0.0752 | 0.0510 | 0.1350 | 0.0600 | 0.3212 | 32.1200 | 321.2000
A | 30 | 0.0848 | 0.0140 | 0.0248 | 0.0450 | 0.1685 | 16.8550 | 168.5500
B | 30 | 0.0848 | 0.0175 | 0.0270 | 0.0450 | 0.1743 | 17.4300 | 174.3000
C | 30 | 0.0848 | 0.0510 | 0.1350 | 0.0900 | 0.3608 | 36.0800 | 360.8000

O cadastro de uma chave não autoriza geração. Sem aprovação do orçamento desta rodada, manter bloqueados NX14_APPROVED_QUOTE e NX14_MEDIA_VERIFIED. Após validação externa e aprovação, o operador vincula o primeiro ao digest de authorization em budget.cjs e o segundo ao UUID do projeto cujo acesso a mídia foi comprovado. A autorização inclui o teto, a lista de modelos e as reservas máximas por operação. Nunca ativar com estimativa no lugar do máximo verificado. Confirmar as tarifas e limites antes de cada sessão. Se a fatura divergir acima da reserva, o sistema paralisa novas operações. As reservas são globais no banco de homologação. Não cobrem gastos realizados fora deste servidor. O operador usa store.settle com proprietário, projeto, hash, valor e identificador único da linha de fatura para conciliar valores ausentes. Nenhuma rota web permite ajustar o saldo.

Contrato do Whisper consultado com chunk_level word. A tarifa fal-ai/whisper retornou 404. Wizper custa USD 0,001111111 por segundo de computação e só aceita segment. O acesso de leitura aos exemplos de voz fal.media e v3.fal.media falhou com 403 no túnel, inclusive na repetição autorizada. O catálogo marcou ativos Flux 2 Edit, Nano Banana Pro Edit, Kling 2.6 Pro, Veo 3.1 Image-to-Video, Lyria2, Stable Audio e FFmpeg Extract Frame. Isso não valida inferência. A rota piloto hidden-video também requer GEMINI_API_KEY e Supabase, ausentes aqui. A pós-produção reutiliza o original e não chama essas rotas.

Em todas as durações, reutilizar o cinema custa US$ 0 adicional. Legendas e exportação locais têm tarifa incremental zero neste ambiente. O custo histórico de criação requer fatura. A referência de créditos internos do piloto não comprova preço em dólares. Nenhuma cena nova foi orçada ou autorizada. A reserva total é única e inclui eventuais correções da homologação.

## Evidências e reversão

Na raiz, sha256sum -c --quiet v14/frozen.sha256 validou os 319 arquivos em etapas sucessivas. Os quatro test-hidden passaram com 75, 51, 32 e 39 verificações. As suítes tests/v13.cjs, v132.cjs e v134.cjs passaram com 35, 19 e 30 casos. Também passaram v134-browser, v134-store, v132-media e v134-media.

O teste node tests/v140.cjs usa Playwright Core e Chromium, PGlite, sinais sintéticos e respostas simuladas. Verifica envio no navegador, persistência, concorrência de reserva, bloqueio de operação incerta, contexto idêntico, falha de aprovação vocal, bloqueio de download e cada nota 7,9 isoladamente. O teste injeta respostas na camada de fluxo. A aprovação final e o download usam o navegador. Não há aprovação humana implícita.

Entrada sintética com movimento 360×640, saída 1080×1920 H.264 yuv420p AAC, 240 quadros a 24000/1001 fps, 10,010 s, tolerância por PTS de 2 microssegundos. Mix do sinal de teste −20 LUFS, pico verdadeiro −12,7 dBTP. SHA-256 conferido após o download 9db6940041c66c66541f3da18ddca87798252af010de9adb5cd075d52d055870. Nenhuma nota foi atribuída ao produto real.

Para reverter, interromper o serviço, preservar o volume completo com banco, chave de sessão e mídia e voltar ao checkpoint-v14-3b4f265. O SQL nx_commercial_140_rollback renomeia as três tabelas sem apagar dados. Não reiniciar o migrador antes de restaurar os nomes ou o volume consistente. O backup inicial não inclui mídia posterior. Antes de produção, exigir backup remoto restaurável, teste em cópia, validação do proprietário e autorização separada de migração e publicação.

Pendentes o anúncio verdadeiro, o vídeo aprovado, análises e comparações reais, avaliação humana integral, testes universais posteriores, integração remota e validação publicada.


## Verificação técnica adicional a partir de e24cfea

- Checkpoint local checkpoint-v14-e24cfea e cópia separada do volume antes da atualização. Para reverter só esta rodada, parar o serviço e restaurar essa revisão e a cópia consistente. Não descartar faturas ou reservas posteriores. Não houve migração externa.
- tests/run.js passou 489/489 sem omissões após corrigir o diagnóstico do último quadro retido quando a faixa de áudio continua além do vídeo. O teste isolado UGC passou 29/29. Browser com OCR passou 118/118. RLS passou 15/15. A integração de planejamento passou 29/29. A retomada parcial passou 16/16. Compilação local do Worker aprovada. Benchmark isolado com 450 quadros H.264 em 15,844 s e mixagem de três pistas em 916 ms.
- Com o muxer disponível por proxy, o fluxo legado falhou em e2e-finalize (52 passaram, 32 falharam), e2e-recovery (31/1) e e2e-script (13/5). O Chromium suportou VideoEncoder AVC e recusou AudioEncoder AAC. O fallback VP9/Opus divergiu em cadência, duração, áudio, efeitos e cortes. A correção do caminho V14 é a composição no servidor. O código protegido do legado não foi trocado. Impedir publicação antes de resolver e retestar as regressões.
- tests/v14-budget.cjs passou com valores fictícios em banco descartável. tests/v14-universal.cjs aprovou 96 combinações de três categorias, oito destinos e quatro durações. tests/v140-preview.cjs validou incorporação e cookie em origem simulada. tests/v140.cjs rejeitou base congelada, notas 7,9 nos 14 critérios e em cada uma das 11 comparações. A comparação no painel sincroniza as prévias por tempo, com áudio alternado e acesso aos cortes. A validação de correspondência exata usa PTS no exportador. O teste de congelamento não comprova movimento corporal natural.
- Ensaio local com eSpeak NG pt-br e Whisper Tiny multilíngue via sherpa-onnx 2.0.4, expondo as saídas de atenção do decoder para timestamps. Em seis números isolados, início por token comparado com silencedetect a −38 dB. Erros em ms antes [500,22,66,72,128,139] e depois [0,8,6,8,2,9]. O ajuste usa energia RMS em janelas de 10 ms apenas em pausas isoladas. v14/check-voice.cjs recebe PCM mono 16 kHz s16le e JSON de chunks. Em outro ensaio de dez números houve repetição de nove e perda de dez. Não habilitar Tiny como transcritor comercial. A V14 exige correspondência exata de texto e CTA. O ensaio local não mede o serviço pago nem comprova sincronização em fala contínua.
- Nenhum MP4 aprovado ou anúncio autêntico recuperado nos anexos, histórico local, diretórios compartilhados ou banco V14. Antes dos testes havia zero projetos e valor contabilizado zero. Não usar exemplos dos testes como referência.
