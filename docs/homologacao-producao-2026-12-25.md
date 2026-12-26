# Homologação incremental no site oficial — 25/12/2026

## Escopo
A partir de 25/12, o proprietário autorizou as atualizações pontuais e a
homologação diretamente no site oficial. Base de produção:
`820ede16fc3772381fa8339029b5474833299145`.
A candidata técnica/PR #2 permanece separada e não foi mesclada em bloco.
A mudança desta entrega não toca em geração paga, catálogo e provedores de voz,
autenticação, checkout, Supabase, fila social, configuração ou layout público.

## Entrega
Transporte seletivo da exportação local de vídeo-base de 10 segundos já
homologada na candidata. O Studio importa o vídeo vertical existente, permite
exportar H.264/AAC 1080×1920, 30 FPS, 300 quadros, exige áudio original e
duração válida; preserva a faixa de origem, sem chamada de IA ou consumo de
créditos. A ação não é comercial final narrado. O caminho legado de narração
e legendas fica inalterado. Não promete suporte de codificação em navegadores
sem WebCodecs H.264/AAC. Reuso do módulo da candidata com guarda de leitura de
arquivo e metadados para evitar usar o arquivo anterior.

## Verificação antes da publicação
- Navegação real no site oficial em desktop: página pública abriu; demonstração
  trocou de vídeo, com reprodução e estado de som não silenciado confirmado
  no DOM; não representa teste auditivo humano de todos os vídeos.
- Teste lógico `node tests/import-10s.cjs`: aprovado (300 timestamps,
  10.000.000 µs contínuos, duração e validação de saída/legenda, contrato
  de ausência de API no handler gratuito).
- `node --check`: módulo e todos os 21 scripts inline do HTML sem erros.
- Nenhuma nova narração, chamada paga, publicação social, alteração de
  orçamento ou operação de banco. O teste lógico não substitui a execução
  WebCodecs real no site oficial; precisa validar na sessão autenticada.

## Próxima ação exata
Confirmar deploy efetivo no endereço oficial, autenticar conta autorizada
no Studio e verificar a nova ação de importação. O incidente 409 da única
síntese Roger continua pendente de conciliação com fornecedor e staging;
não reenviar, renovar grant ou ajustar saldo. Depois transportar pós-produção
e legenda local, homologar a composição com locução existente, corrigir
demais bloqueadores com atualização incremental e validar segurança, biblioteca,
agendamentos, dispositivos/custo/checkout. Não liberar comercialmente sem
evidência real.

## Resultado real e correção incremental — 25/12/2026

- Site oficial autenticado abriu as oito ferramentas. A Biblioteca apresentou
  um PNG existente; o botão Atualizar terminou e voltou a habilitar. A página
  de distribuição retornou as quatro conexões como conectadas e histórico
  com sucessos e falhas. Isso não prova validade dos tokens nem novo envio.
  Nenhuma postagem, reagendamento, reconexão ou alteração do saldo executada.
- Importação no Studio do vídeo-base existente: 10 segundos, 1080×1920.
  O próprio botão gratuito iniciou o processamento e recusou a exportação
  com mensagem "MP4 H.264/AAC indisponível no navegador". Não se trata de
  falha da IA nem de cobrança, mas da via de codificação.
- Nova via zero-crédito para exportação BASE sem alterações: o navegador
  deve decodificar vídeo e áudio original. O módulo valida contêiner MP4 não
  fragmentado, metadados, avcC/AVC, AAC (esds), 300 quadros a 30 FPS, duração,
  tamanho e tabela de amostras/endereços dentro de mdat. Reexporta os bytes
  originais, sem recodificação. Formatos que não passam seguem o codificador
  anterior (sem downgrade silencioso). Não habilita a montagem narrada, que
  permanece dependente de pós-produção e homologação separada.
- Testes: contrato anterior, fixture estrutural e casos inválidos, análise
  do vídeo-base real (300 quadros e 470 amostras AAC), FFprobe 10,000 s
  1080×1920 H.264/AAC 30 FPS; sintaxe dos 21 scripts inline e do módulo OK.
  Próximo: confirmar publicação de v3, executar o botão no Studio com o
  mesmo MP4 e verificar o resultado/arquivo; não confundir simulação ou
  inspeção estrutural com execução autenticada.

### Homologação autenticada da v3 — CONCLUÍDA

- Deploy v3 confirmado no domínio oficial. Sessão autenticada abriu o
  Importar Vídeo. O mesmo arquivo já aprovado carregou em 10 s, 1080×1920.
- Clique real no botão gratuito: "Exportação local concluída", resultado
  Full HD H.264/AAC, 300 quadros, 10.000s medidos, original sem recodificação.
  Player confirmou readyState=4, duração 10, dimensões 1080×1920 e sem erro.
- Clique real em Baixar MP4; arquivo baixado lido por FFprobe: H.264,
  AAC, 1080×1920, 30 FPS, 300 quadros e duração 10,000000 s.
  SHA-256 do download igual ao do original; comparação integral byte a byte
  confirmou identidade. Nenhum crédito consumido (saldo visual inalterado).
- Aprovada a exportação local de MP4-base já compatível no site oficial.
  Não declarar que fez montagem narrada, conversão de entradas fora do
  padrão ou suporte de todos os navegadores. Não confundir conexão indicada
  de rede social com teste de token ou envio.
- Próximo P0: integração/validação da pós-produção com áudio original de
  locução já autorizado e reaproveitável; conciliar o incidente 409 antes
  de nova síntese. Não pagar novamente nem alterar catálogo de vozes,
  seguir correções verificadas no site oficial sem merge integral da candidata.


### Integração incremental: narração existente + legenda local

- Montagem de 10 s passou a usar o mesmo Blob da voz original do Studio ou um áudio já salvo. Catálogo e geração de voz originais preservados no módulo Narração PT-BR. Importar Vídeo não solicita síntese nem Whisper pago. Sincronização local explícita em pt/en/es; resposta limitada à origem loopback 127.0.0.1:8765, janela e nonce, SHA-256 do áudio e tempos/duração verificados; JSON da mesma voz também aceito.
- A montagem exige base 9:16 de 10 s, voz decodificada que caiba integralmente, ligação da legenda ao áudio, revisão quando a transcrição divergir do roteiro, 300 quadros, H.264/AAC e zona segura. Sem recodificação apenas na exportação base pré-aprovada; a montagem narrada precisa do codificador real. Não há WebM disfarçado, looping, aceleração nem nova voz de fallback. Reaplicação de estilo reutiliza os mesmos dados.
- Testes de contrato e sintaxe: executados antes de promoção. Homologação audiovisual completa não declarada: requer a narração original já aprovada (sem nova síntese), serviço local Faster-Whisper ativo no notebook e codificação H.264/AAC compatível. Não altera grants, créditos, catálogo de vozes, banco, checkout, publicação externa ou design aprovado.

- Produção confirmada no próprio domínio oficial, após propagação do commit `663c5c3`. Sessão autenticada: tela Importar Vídeo apresenta upload de narração, seletor de idioma, botão de sincronização local e montagem grátis. Clique real sem narração apresentou mensagem de pré-requisito; clique de montagem sem base apresentou mensagem de importação, sem chamada paga. Abertura do catálogo por botão real exibiu 60 vozes, Roger/Brian e gerador original; retorno ao Importar Vídeo normal. Saldo visual 3054 antes e depois. Pré-requisitos/UI homologados; transferência a partir de um resultado real, sincronização de uma locução original e exportação narrada assistida NÃO foram executadas nesta etapa. Não repetir o teste base já aprovado nem sintetizar novamente para cumprir a homologação.


### 26/12 — Sincronização local real no notebook (produção)
- Usuário abriu site oficial, importou o MP4-base de relógio aprovado e WAV de teste `NEXORA-VoiceLab-02-M03.wav` (não é escolha de locutor comercial). Motor de recorte V7 (porta loopback 8765) iniciado. Bridge local previamente estava fixada em staging; somente o trecho de legenda foi ajustado no notebook com backup para aceitar https://nexora-ai-czd.pages.dev. Ambiente .venv-caption preparado em 25/12; faltava o vocabulário da revisão fixada Systran/faster-whisper-small 536b0662742c02347bc0e980a01041f333bce120f. Em 26/12, baixado apenas `vocabulary.txt` (460 KB) do mesmo modelo. Corrigir o instalador V7 em futura redistribuição: incluir e verificar `vocabulary.txt`, não apenas vocabulary.json. Nenhum novo modelo/voz/API paga.
- Execução autenticada no notebook: popup local exibiu 16 palavras sincronizadas sem cobrança; envio ao Studio exibiu 16 palavras sincronizadas e saldo visual 3054. Roteiro estava vazio; a montagem anterior exigia texto, apesar de possuir a transcrição. Correção incremental: preencher roteiro vazio pelo reconhecimento local validado quando voz importada, conservar roteiro informado/voz do Studio; também aceitar texto do JSON validado na montagem quando roteiro estiver vazio. Alteração de texto não invalida timestamps da mesma voz importada, mas mantém revisão de divergências e vínculo por hash na montagem. Não declarar render final homologado antes da execução real. 


### 26/12 — MP4 narrado real e revisão de mix
- Após atualização do roteiro, usuário exportou `nexora-legendado-10s.mp4` no site oficial: FFprobe confirma 300 quadros H.264, 1080×1920, 30 FPS, vídeo 10.000 s, AAC estéreo 48 kHz (10.005333 s no contêiner), 9.051.121 bytes. Legendas visíveis; roteiro automático de 106 caracteres e 16 palavras. Voz M03 de teste, não aprovada para uso comercial. Saldo anterior à montagem 3054; pós-exportação não foi mostrado.
- Avaliação auditiva do usuário: whooshes altos, música ausente, roteiro curto. Importação misturava somente áudio original e voz. Correção: ganho padrão original 0.525 (70% do antigo 0.75); efeitos já embutidos não são separáveis, toda faixa original sofre esse ganho (voz importada intacta). Trilha adicional independente, selecionável, oriunda do catálogo local CC0 do projeto: Hit and Run (track-008, aprovada) ou Funky House (track-005), opção sem trilha adicional. Validação de seção audível de 10s, ducking durante a locução, fade final, erro explícito se ausente; teste-base e exportação original não alterados. Nenhuma geração paga automática.
- Guia de roteiro 195–215 caracteres, alvo 205; ritmo padrão do catálogo de locução 1.18×, sem alterar provedores, identificadores ou vozes pagas. Duração de cada locução ainda exige validação real, sem corte/aceleração artificial na montagem. Próxima prova audiovisual no site oficial, primeiro reutilizando o WAV para validar o mix, depois locução paga atual apenas após autorização. Não declarar qualidade sonora homologada antes de ouvir o resultado.


### 26/12 — Ritmo de locução comercial rápido
- MP3 pago do usuário medido: 9,61 s (roteiro 198 caracteres); cerca de 0,94 s em duas pausas internas detectadas. Sem nova síntese.
- Meta editorial proporcional: 21–23 caracteres/s, alvo 22; 10s=220, 15s=330, 20s=440, 30s=660. Não completar com afirmações inventadas. Duração medida, não garantida pela contagem.
- Padrão de síntese 1,20x dentro do limite existente. Provedores, vozes, preços e créditos preservados. Studio prepara áudio localmente: encurta pausas internas prolongadas e acelera por WSOLA (máximo 1,18x adicional, sem reamostragem da voz). Se exceder o limite, preserva original e bloqueia transferência incompatível; nenhuma síntese automática adicional.
- Para Importar Vídeo: botão gratuito de calibrar uma narração já salva, prévia local e invalidação de legendas antigas quando mudam os bytes do áudio. Usa WAV PCM apenas quando modificado. Superprodução mantém o áudio original porque sua transcrição remota ainda depende da URL do provedor; não usa tempos antigos no áudio calibrado. Montagem estrita segue homologação de 10 s.
- Homologação auditiva pendente no notebook; teste técnico de duração/continuidade não substitui a aprovação da voz, trilha e efeitos pelo usuário.

- Ajuste solicitado após primeira escuta: ritmo local dinâmico de 1,07× para 1,12× (mais 4,67% em relação à calibração anterior). Mantidos limite 1,18×, pausas, meta 22 caracteres/s, voz paga e sincronização posterior. Homologação auditiva ainda depende do usuário.


### 26/12 — Segunda revisão do comercial real
- Usuário aprovou ritmo de voz 1.12x local. MP4 `nexora-legendado-10s (1).mp4` recebido: 1080×1920, AVC, 300 quadros/30fps, duração visual 10.000s, AAC estéreo 48kHz, pico medido -0.9 dBFS, -15.0 LUFS integrados. Usuário reprovou legenda pequena, whooshes e música fortes. Capturas confirmam fonte antiga 23px em Full HD e CTA que desaparece após aproximadamente 7.5–8s.
- Em Importar Vídeo: ganho padrão original 0.525 × 0.40 = 0.21 (redução de 60% em relação ao último teste; whooshes já embutidos e demais sons da faixa original não são isoláveis); trilha adicional × 0.60 em ambos os níveis (redução de 40%), fade final 0.40s; voz, algoritmo de velocidade, sincronismo de palavras e fornecedores inalterados. Não extrapolar a atenuação em ganho para valores de dB/LUFS percebidos após compressor.
- Padrão visual local: 56px Full HD (48/68 alternativas), Montserrat negrito, contraste, palavras destacadas, no máximo duas linhas, margem direita de 18%, esquerda 7%, centro vertical 67%. Na presença de CTA final real “clique/ clica/ toque na sacolinha [aqui] embaixo”, manter frase integral somente após acabar a fala até o último quadro, substituindo a legenda, sem inventar texto. Outras frases seguem timestamps reais. Sem mudança de clipes nem da Superprodução nesta etapa; validar montagem real antes de transpor ao fluxo de geração.
- Teste de regressão lógico passou com o MP4 enviado (300 quadros, 469 amostras de áudio, H.264/AAC) e verificação dos ganhos/área/CTA; sem consumo de crédito. Nova renderização audiovisual pelo usuário e aprovação de áudio/legendas ainda pendentes.


## 26/12 — revisão 6 (feedback do vídeo real enviado)
- Fonte padrão 50 px (antes 56); compacta 42, grande 56; mesma zona segura 67%. Blocos de até duas palavras, sem revelar palavras futuras, destaque apenas na janela real de fala, nenhuma reapresentação de CTA após a última palavra. Mantém a ligação dos timestamps à narração já calibrada; precisão do Faster-Whisper continua dependendo do reconhecimento real e precisa de conferência auditiva.
- Efeito aprovado preservado em `assets/432922__sksemi__transition-whoosh-sound.wav`, WAV fornecido pelo usuário, 48 kHz estéreo, 0,493292 s, SHA-256 `2f87cf2321fd8a8d26dd19d27c10e8775ce6d353232659f798c0b7221e7a4a78`, origem [SKsemi / Freesound 432922](https://freesound.org/people/sksemi/sounds/432922/) (CC0). Não confundir com licenciamento de faixas do CapCut. Pico alvo conservador 0,185 (21% do pico de referência -1,1 dB); não aplicar novamente redução cumulativa. Modo padrão substitui todo o áudio-base para evitar duplicidade; preservar original é opção independente. Trilha mantém redução de 40%, voz paga inalterada.
- Detecção conservadora de cortes por diferença RGB em quadros reduzidos antes da legenda; abertura + picos isolados, sem empilhar efeitos a menos de 0,5s. Verificado no arquivo homologado: 0 / 1,3 / 2,6667 / 4,1 / 5,6333 / 7,2667 s. Corte por análise visual é heurística, não homologação universal. Clip enviado 1080×1920, 300 quadros, H264/AAC, 10s, mix global -17 LUFS e pico -2,9 dBFS. Testes Node e sintaxe JS aprovados. Validação real do MP4 final permanece no site oficial, usando vídeo-base sem legendas, narração existente e sincronização local; nenhuma API paga usada nesta correção.


### Revisão 7 — 26/12/2026 (pedido do titular)
- Efeito exclusivo: arquivo `1213(3).mp4` enviado pelo titular, convertido para WAV PCM estéreo a 48 kHz, 0,417979 s, sem sintetizar nem substituir o efeito. Ganho alvo RMS +30% em relação ao efeito anterior, limitado a pico de 0,32 antes da compressão de mixagem. Aplicado na abertura e cortes reais; música e voz mantidas.
- Legenda padrão 45 px em Full HD, centro horizontal real x=540, y=67%, margens simétricas; uma palavra ativa por vez, sem reservar largura de palavras invisíveis, sem repetir CTA ou retornar a palavra anterior após sobreposição. As legendas usam os mesmos tempos locais verificados pelo hash da narração; amostragem pelo meio do quadro reduz a quantização a aproximadamente meio quadro (16,7 ms), não corrige erros intrínsecos de reconhecimento.
- Licença comercial do novo efeito a confirmar pelo titular antes de disponibilizar a terceiros; não herda a licença do efeito anterior.
- Validação lógica e de arquivo; a aprovação audiovisual definitiva depende de nova montagem real no site com a narração existente, sem nova geração paga.


### 26/12 — Auditoria final do comercial real (revisão 7) — APROVADO PELO TITULAR
- Resultado recebido do site oficial: `nexora-legendado-10s (4).mp4`. Titular declarou "pra mim ficou perfeito" e solicitou corrigir eventuais erros identificados. FFprobe: 10,000 s de vídeo, 300 quadros, 30 FPS, 1080×1920, H.264; AAC estéreo 48 kHz, 469 pacotes, duração 10,005333 s (arredondamento de pacote AAC); arquivo 13.588.901 bytes. Decodificação integral por FFmpeg sem erros. Áudio final medido -17,2 LUFS integrados e pico verdadeiro -2,9 dBTP, sem saturação observada.
- Amostras visuais a 1, 2, 3, 4, 6, 8, 8,5, 9 e 9,5 s: legenda centralizada na zona segura de 67%, uma palavra de cada vez quando ativa, amarelo na locução e verde no CTA final. CTA não reaparece nas amostras finais após a última palavra. A validação auditiva do ritmo/mix e do sincronismo percebido é a aprovação do titular; esta auditoria não fez escuta independente nem comparação palavra a palavra com áudio.
- Testes de regressão do contrato do módulo de importação aprovados. Nenhum novo defeito audiovisual reproduzido nesta verificação. Congelar o padrão aprovado (45 px, centro x=540, y=67%, ritmo local 1,12×, trilha no ganho atual e efeito EXATO fornecido pelo titular); não modificar parâmetros criativos sem novo motivo comprovado. Nenhuma nova geração paga solicitada. Nenhuma alteração de código ou assets nesta etapa, somente registro de homologação.
- Aprovação restrita a este comercial e ao fluxo real Importar Vídeo de 10 s; não implica homologação universal da Superprodução, outras durações, navegadores, idiomas ou publicação externa. Pendências comerciais: comprovar licença de redistribuição do efeito CapCut fornecido e das trilhas; incluir/verificar vocabulary.txt no instalador de legendas antes de redistribuí-lo; validar a integração com a Superprodução usando os mesmos parâmetros aprovados, sem repetir a rodada já aprovada.


### 26/12 — Integração da pós-produção aprovada à Superprodução (rev. 8)
- Aplicados no compositor real da Superprodução os mesmos helpers da Importação v7 (sem modificar os defaults deste fluxo): legenda 45 px/centro 67%, uma palavra real de cada vez, sem retenção/reaparição final; horários remapeados pelo relógio da voz e revisão explícita em caso de divergência. Sem fallback de legendas estimadas neste compositor. Duração de projeto 10/15/20/30 s. Quadro a quadro H.264/AAC Full HD; sem fallback de áudio antigo quando a montagem narrada falha, materiais recuperáveis pelo retry de montagem.
- Mixer unificado com a faixa original CapCut `1213(3).mp4` já autorizada para teste pelo titular, abertura e cortes da timeline de quadros (sem empilhar efeitos a menos de 0,5 s; nenhum whoosh sintetizado). Ganho e ducking da trilha aprovados, ganho de voz 1,16, sem o antigo reforço de -13 LUFS; redução de pico apenas se necessário. Trilha local Hit and Run torna-se o default provisório para esse fluxo, sem chamada de geração musical nem reutilização de áudio nativo do vídeo; opção de trilha própria e mudo preservadas. Licenças de redistribuição continuam pendentes.
- Envio do Estúdio de Narração PT-BR para Superprodução permite levar o áudio calibrado já existente e o reconhecimento local verificado pelo hash (sem nova síntese, sem reutilizar timestamps do arquivo original não calibrado); o compositor não reaplica alterações de ritmo a esse buffer. Faixa de roteiro já proporcional a alvo 22 caracteres/s (220/330/440/660). Vozes e fornecedores pagos não alterados. Fluxo de geração direta ainda usa sua locução e reconhecimento legados; não declarar que todo o fluxo é gratuito ou que a calibração local se aplica automaticamente à voz direta.
- Testes de contrato Node da Importação preservados e estendidos às quatro durações, áudio simulado, alinhamento, efeito e rejeição de tempos inválidos; sintaxe dos 21 scripts inline aprovada. Nenhuma API paga chamada nesta revisão. Evidência ainda não inclui render completo da Superprodução autenticada com clipes reais. Validar diretamente no notebook/site oficial, usando voz/clipes existentes se possível, antes de homologar o novo fluxo ou disponibilizá-lo comercialmente.


### 26/12 — Auditoria do resultado econômico real e correção da barreira de formato
- Origem real recuperada: H3 Max Turbo, 768x1344, 24 fps, 10.125s. A aba de produção oficial mostrava "A base não atende 9:16 e 10s", antes de liberar a etapa de voz. A antiga validação absoluta de razão 0,005 rejeitava essa saída ligeiramente diferente de 9:16; o compositor existente já faz cover sem esticar a imagem. Foi permitido *somente* no fluxo econômico de fonte do provedor um desvio relativo máximo de 2%, com duração capaz de cobrir 300 quadros e dimensões mínimas. As importações comuns e a inspeção final H.264/AAC 1080x1920/300 quadros continuam estritas. A base real exige aparar aproximadamente 12 pixels horizontais de 768; o compositor usa 10s e 30 FPS. Nenhuma nova geração automática e nenhuma flexibilização do teto.
- O arquivo final aprovado pelo titular foi reconstruído fora do fluxo oficial que havia bloqueado: NEXORA-relogio-10s-trilha-mais-25porcento(1).mp4. FFprobe: 10.000s vídeo/áudio, H.264, 1080x1920, 300 quadros/30fps, AAC estéreo 48kHz, 6.546.820 bytes. Decodificação integral sem erros, -16.0 LUFS e -2.2 dBTP. A comparação por correlação de forma de onda com o efeito 1213(3).mp4 mostra picos alinhados aos cortes em 0.833, 2.467, 4.167, 5.533 e 7.967s, além de evidência na abertura. Legendas amostradas estão centralizadas e a última amostra não repete CTA. A escuta da trilha/voz foi aprovada pelo titular, não houve nova avaliação auditiva independente; o arquivo local não prova que o provedor de voz foi pago nesta produção. Trilha original e nível aprovados no artefato precisam ser reproduzidos no fluxo econômico, cuja seleção ainda é fixa na faixa cadastrada. Licença de redistribuição do efeito CapCut permanece pendente.
- Testes Node de importação/exportação e de contrato aprovados, incluindo regressão real dos metadados, rejeição de bases horizontais/curtas/inválidas/recorte excessivo e preservação da importação estrita; sintaxe de 21 scripts inline aprovada. Não se afirma render real no navegador autenticado após a correção até verificar a retomada do mesmo job.
- Custo de referência em 26/12: tarifa pública H3 Max Turbo 768p US$0.04/s × 10 = US$0.40; voz ElevenLabs Multilingual v2 US$0.10 por 1000 caracteres, exemplo do roteiro de 227 caracteres = US$0.0227, total estimado US$0.4227, margem de US$0.1773. O backend rejeita cotações acima de US$0.46 vídeo + US$0.06 voz = US$0.52 e não repete automaticamente uma etapa reservada. Exibir cotação autorizada na recuperação do job, distinguindo de faturamento efetivo. Custos de infraestrutura, tributos, licenciamento, novas tentativas e dólar de cobrança não estão incluídos. Cobrança real deve ser conciliada com o extrato da FAL.AI (painel não autenticado na sessão consultada); não declarar US$0.4227 como cobrança efetiva. URLs: https://fal.ai/models/minimax/h3-max-turbo/image-to-video/api e https://fal.ai/models/fal-ai/elevenlabs/tts/multilingual-v2.


### 26/12 — Conciliação de faturamento FAL.AI: extrato real
- Titular forneceu o CSV de utilização de 26/12/2026 (00:00–23:59 UTC), extraído às 17h53 de Brasília, e captura da tela oficial. Dois registros agregados, sem desconto ou sobretaxa: `minimax/h3-max-turbo/image-to-video`, 19:00 UTC (16:00 BRT), 16 segundos faturáveis × US$0.025 = US$0.400; `fal-ai/elevenlabs/tts/multilingual-v2`, 12:00 UTC (09:00 BRT), 0.19 mil caracteres × US$0.10 = US$0.019. O painel arredonda total US$0.419 para US$0.42 e mostra saldo US$1.09, fatura pendente US$0.00. A quantidade faturável de 16s não equivale à duração física do arquivo de 10.125s.
- Total real de uso no período até a extração: US$0.419; diferença aritmética para o teto de US$0.60: US$0.181 (30.17%). Os horários são distintos e a agregação não contém request_id/runId: não afirmar que ambas as cobranças correspondem ao mesmo comercial automático. A locução ocorreu antes do teste do vídeo; a tentativa de Superprodução bloqueou antes da voz. Estimativa de um vídeo deste mesmo custo com roteiro de 227 caracteres: US$0.400 + US$0.0227 = US$0.4227, antes de infraestrutura/licenças/tributos/novas tentativas. Não extrapolar os 16s faturáveis para outros trabalhos sem nova conferência.
- Faturamento da FAL do período comprovado pelo extrato; conciliação por produção, finalização automática no site oficial e licença do efeito CapCut permanecem pendentes. Nenhuma geração ou alteração de créditos, dados do banco ou configuração do projeto nesta verificação. O extrato não deve ser incluído no repositório, pois contém identificadores de autenticação.

### 26/12 — Decisão do titular sobre o whoosh
- O titular rejeitou a substituição pelo efeito CC0 e solicitou manter o som exato anteriormente fornecido (`1213(3).mp4`, convertido no projeto em `assets/whoosh-capcut-1213.wav`, duração 0.417979s). Conferido `nexora-import-10s.js` em main: `loadWhoosh` já usa esse arquivo; a Superprodução econômica e a Importação o reutilizam pelo mesmo helper. Preservar os ganhos aprovados, detecção de cortes, abertura e limite de picos; não sintetizar nem introduzir outro efeito, nem gastar API para esse áudio. Não houve mudança de código ou mídia nesta revisão.
- Download gratuito e ausência de cobrança de API não comprovam direito de disponibilizar o efeito da biblioteca CapCut como recurso de uma plataforma de terceiros. A origem/licença específica e autorização de redistribuição comercial continuam pendentes; não registrar como homologação jurídica nem declarar liberação comercial antes da confirmação. Manter o material fornecido como referência de edição/teste do titular.
