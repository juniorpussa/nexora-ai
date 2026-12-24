# NEXORA.AI — checkpoint operacional, 23/12/2026

## LEIA PRIMEIRO — retomar deste ponto, não recomeçar

Ordem expressa de José: verificar/implantar todos os recursos sem cobrança por
API já auditados; teste decisivo de comercial completo 10s; qualidade/vendas,
custo real inclusive infraestrutura, margem e só então checkout nacional e
internacional. Não repetir amostras, não abrir pesquisa/laboratório, não enviar
comandos para copiar quando agente puder agir. Preservar vozes atuais e layout.
Nenhum gasto sem autorização específica. Não promover main.

Repositório: juniorpussa/nexora-ai; PR #2 draft;
candidata `nexora-release-candidate-20261222`, prévia
https://nexora-release-candidate-202.nexora-ai-czd.pages.dev/.
Main verificada 7905b838ba37d2eff32a08099111482a00ae2d19, preservada.
Checkpoint anterior b2e1fcef25b47099b11d45212891d5472de8c653, Cloudflare success.
Este checkpoint acompanha a revisão seguinte: conferir HEAD/check-runs no GitHub.
Produção https://nexora-ai-czd.pages.dev/ não recebeu os novos recursos candidatos.

Histórico vinculante: Comando Mestre NEXORA-AI-Comando-Mestre-Lancamento-2026-12-23(1).txt
na Library, libfile_bba179186f0c8191b7aff51c592381f0. Checkpoint histórico
docs/launch-audit-2026-12-23.md, docs/homologacao-checkpoint-2026-12-22.md e
docs/local-{image,background}-homologacao-2026-12-23.md. Manter os materiais
anteriores, sem criar novas demonstrações.

## Evidências e estado real do fluxo gratuito

| Recurso | Evidência | Estado |
|---|---|---|
| Importação da foto | index.html helper autoAnalyzeUploadedProduct, NX_AUTO_CLEAN_TRIGGER: não chamam IA automaticamente | Código/deploy candidato b2e1fce; navegador recarregado mostrou controles novos, teste autenticado pendente |
| Roteiro persuasivo | nexora-ugc.js, hidden-aida-engine.js, buildAidaScript; geração local existente | Implementado, uso real no comercial ainda a homologar; entradas específicas factuais |
| Nitidez conservadora | nexora-local-image.js, btnLocalEnhance direto no Studio, motor 1x/2x aprovado anteriormente | Código/deploy b2e1fce, DOM publicado confirmou botão, falta clique real autenticado |
| Fundo BiRefNet | local-background motor CPU, novo nexora-local-cut.js, botão normal de recorte não chama mais removeBgWithTripleFallback | Novo transporte de ida/volta para motor instalado no notebook (origens fixas, janela e nonce, token local não é transferido); PNG revisado e aplicado como referência, não auto Hero; teste navegador/notebook completo pendente. Não é SaaS sem instalação |
| Legendas Faster-Whisper | tools/caption-local.py offline, nexora-local-caption.js, entrada áudio/JSON vinculados por SHA-256 | Importação/edição local no Studio publicada b2e1fce. Transcrição automática ainda NÃO implementada no site; V5 conserva código comercial transcribeWordsWithWhisper; gate candidato bloqueia a API paga. Próximo: motor local único sem comandos + locução atual real |
| Fidelidade OCR/OpenCV | tools/fidelity/fidelity.py preservado da auditoria; pesos fixados no script, controles anteriores de cor/forma/rótulo | Triagem experimental local, NÃO ligada ao servidor/Studio. Não prometer OCR universal |
| Efeitos, mixagem, FFmpeg | tools/montar-modular.cjs, tools/montar-ugc.cjs, V5 audio/stems, SoundLab-02 arquivo aprovado na Library libfile_bc7919928bc48191869ccc7df72e894f | Whoosh aprovado, montagem browser e CLI disponíveis em código; FFmpeg do SoundLab não é runtime Cloudflare, falta integração de pós real completa e licença de áudio terceiro |
| Cache, orçamento, qualidade | nexora-router.js, nexora-smart-cache.js, nexora-quality.js, middleware, gate | Implementado em parte; reuso e isolamento real a testar; não prometer gratuidade de infraestrutura |
| Composição por máscara/cenário | abordagem auditada, produto original e efeito local, não simular pessoas estáticas | Ainda não fluxo universal SaaS. Não gerar nova imagem de demonstração |
| Geração de clipes inéditos realistas | nenhum motor aberto de movimento foi homologado em produção | BLOQUEADOR. Executor CPU, não há GPU NVIDIA comprovada; não inventar gratuidade ou qualidade |
| Narração | catálogo atual preservado; Kokoro/Qwen reprovados | Usar gravação original; só voz paga se autorizada futuramente, não encontrada locução isolada aprovada neste workspace |
| Real-ESRGAN híbrido e modelos candidatos | ensaio anterior; clássico aprovado, híbrido seletivo experimental | Não substituir detalhe/letra; não aprovado como padrão, não implantar às cegas |

## Mudanças e testes realizados nesta retomada

- Prévia real aberta no navegador, recarregada, DOM comprovou botão nitidez,
  inputs de áudio/JSON, botão aplicar voz/legendas locais, scripts correspondentes
  e atalho do recorte. Sessão estava deslogada; NÃO fizemos teste autenticado nem
  acionamos geração. Main preservada; não confundir presença DOM com funcionamento.
- Recorte: substituir ação paga do botão normal pelo fluxo de janela loopback
  com origem exata e nonce. Detectar alfa de verdade. Manter original; nenhum Hero
  liberado automaticamente. Pacote Windows regenerado com ponte. Sem CORS aberto,
  sem exposição do token local, sem chamadas pagas, sem publicação.
- Teste novo do contrato de integração: 6 verificações de integridade e 13 guardas;
  gate testado utilizando **os PNGs de recorte já aprovados** de três fotos, sem
  inferir novamente: 269897, 1184423 e 265337 pixels opacos comparados, 0 alterações
  com diferença superior a 2 níveis RGB; não é teste de browser/Windows nem
  aprovação de geometria/rótulo/ausência de mão. Foram usados bytes RGBA decodificados.
- Verificação anterior: 523 regressões aprovadas, 0 falhas, 1 pulado.
  14 gates release, 15 verificações integração de caption. Não repetir isolados.
- SoundLab existente: FFprobe 1080x1920, 30fps, 10.000s, sem fala reconhecida pelo
  Faster-Whisper. Não sintetizar voz gratuita rejeitada nem fabricar legenda.
- SQL Stripe: migration aplicada em staging, teste rollback aprovado sem
  duplicidade e saldo original preservado. Pausar checkout/preços, não repetir.
- Nenhuma chamada tarifada de IA; nenhum ativo demonstrativo novo.

## RETOMAR EXATAMENTE AQUI (P0)

1. Conferir check-run Cloudflare do HEAD atual e abrir a prévia. Autenticar conta
   de homologação via fluxo seguro se necessário, nunca pedir senha no chat.
2. Validar integração real do botão de recorte com o motor local previamente
   homologado (já existe pacote Windows, não é runtime SaaS), usando arquivo
   original/PNG existentes, sem refazer recorte apenas para demonstrar qualidade.
   Testar seleção/aplicação e biblioteca; resolver qualquer erro antes de marcar
   integração concluída. O teste de comunicação ainda não foi confirmado em navegador.
3. Integrar transcrição local ao fluxo principal sem upload manual de JSON/comandos
   e sem fallback Whisper comercial; usuário não deve ser obrigado a instalar
   Python em uso SaaS. Consolidar fidelidade e pós-produção no executor já existente
   ou decidir arquitetura comprovada sem abrir pesquisa. Falta arquivo de locução
   aprovada (reutilizar áudio da Biblioteca se acessível; pedir um MP3 só se necessário).
4. Validar um comercial real 10s com vídeos existentes e voz original primeiro
   para pós-produção; sem declarar geração de novos clipes gratuitos antes de
   comprovar movimento/qualidade e executar motor de vídeo viável. FFprobe resolução,
   30fps, duração, áudio, CTA, sem quadros repetidos/freeze, produto fiel, nota humana.
5. Medir custo operacional integral incluindo computação/armazenamento/tráfego,
   licenças, voz (se autorização), retries; somente então margem e checkout.
   Não configurar cobrança agora.

A cada avanço atualizar este arquivo. Em nova conversa ler este checkpoint e
o HEAD em vez de pedir ao José para recontar a história. Não há promessa de
atividade em segundo plano e nenhuma disponibilidade SaaS confirmada só por deploy.

### Confirmação posterior ao deploy 201019d
Cloudflare Pages concluiu com success no commit
201019d8e20c51c7c418572dc5d1d7ca03af3bfb. O navegador recarregado confirmou
os botões de recorte local nas duas entradas e os três scripts locais
`nexora-local-image.js`, `nexora-local-caption.js` e `nexora-local-cut.js`.
A autenticação segura foi retomada, mas o Supabase respondeu "Invalid login
credentials". Não foi possível entrar no Studio com a conta de teste. Não
repetir automaticamente o login nem pedir senha no chat; solicitar ao proprietário
acesso válido à conta de homologação através do formulário seguro. Requisições
observadas no endpoint /api/generate retornaram 403, nenhum job tarifado iniciado
por esta auditoria. A etapa 1 acima está concluída quanto ao deploy e pendente
quanto à autenticação; o próximo teste começa dentro do Studio autenticado.

### Conta do proprietário — decisão de continuidade
O proprietário confirmou sessão ativa no endereço de PRODUÇÃO em captura da tela
do Studio. A conta de produção possui créditos reais e não deve receber teste de
geração, upload que acione análise antiga ou alterações de cobrança. Aproveitar a
sessão exclusivamente para localizar/reutilizar conteúdo já existente em Minha
Biblioteca (narração original aprovada ou comercial com voz). O navegador remoto
não compartilha a sessão do notebook. Próxima ação do proprietário: abrir Minha
Biblioteca e mostrar o acervo, sem gerar novos ativos. Se houver áudio aprovado,
usar no teste integrado local; não promover main nem reconectar staging ao banco
de produção. O deploy candidato continua separado.

### Resultado da consulta à biblioteca da conta de produção
O proprietário abriu Minha Biblioteca, filtro Todos, e confirmou 1 item salvo:
um PNG sem fundo, sem link de origem. Nenhum vídeo de narração aprovado foi
encontrado nesse acervo, e não existe filtro de áudio nessa tela. Isso não
comprova perda dos outros arquivos: verificar persistência e escopo da conta antes
de emitir diagnóstico. Não refazer recorte nem consultar biblioteca repetidamente.
O material SoundLab existente já foi recuperado e não contém fala reconhecível.
Próxima ação única: recuperar do notebook um MP3 da voz atual aprovada ou MP4
já exportado com locução, preferindo narração isolada. Se não existir, a necessidade
de uma única síntese atual com teto explícito será tratada separadamente, sem
autorizar custo automaticamente. Manter preview separado e saldo real preservado.

### 23/12/2026 — decisão definitiva do proprietário: narração paga intacta
Esta decisão SUBSTITUI a próxima ação de procurar/recuperar MP3 indicada acima.
Não solicitar ao proprietário que procure, baixe ou copie arquivos de voz.
Manter os provedores, catálogo, IDs, seleção, velocidade e fallback atuais da
narração comercial, exatamente como estavam. A narração continua paga, incluindo
as vozes atuais de ElevenLabs/MiniMax; não substituir por Kokoro/Qwen, não abrir
teste de voz nem repetir homologações. A autorização de manter o provedor não
é autorização automática para iniciar geração tarifada no ambiente de testes.

Correção no candidato: a saída original de generateVoiceWithTripleFallback
é reutilizada como Blob pelo botão "Usar esta mesma voz no vídeo importado".
Nenhuma nova síntese é exigida para aproveitar o resultado. A sincronização
Faster-Whisper usa o mesmo motor CPU local do recorte, uma rota exclusiva
/transcribe, token, origem/Host estritos e validação de SHA-256 e duração;
entrada manual áudio/JSON fica apenas opcional. A transcrição usa a revisão
small já homologada, offline, sem provider externo. O pacote local contém
preparação opcional das dependências; não houve novo download ou síntese.
A geração de narração e o fluxo principal V5 não tiveram troca de provedor nem
liberação do gate pago. Nenhuma modificação em main ou na cobrança.

Evidência desta etapa: Node verificou as 43 seções de script inline,
a transferência do Blob original, ausência de síntese/transcrição paga na
ponte e o contrato da legenda. Python compilou o servidor/CLI; ZIP verificado.
Não confundir com homologação de execução autenticada: o workspace anteriormente
preparado com pesos locais deixou de estar disponível nesta sessão. O novo
endpoint não foi validado com inferência real aqui e o instalador Windows não
foi executado. A integração permanece piloto local no candidato, não SaaS
comercial. Não gastar nem pedir novo teste de voz para compensar essa limitação.

Próxima ação EXATA: auditar o que já está implantado e ligar os recursos
gratuitos homologados ao fluxo real de 10 s do Studio, incluindo recorte,
fidelidade, roteiro, montagem/render e trilha/efeitos. Validar apenas as
integrações faltantes; manter a voz paga original. Depois, com autorização
específica para uma eventual síntese paga e custo máximo, homologar um único
comercial de 10 s, medir custos completos e então definir checkout. Sem novo
laboratório, sem redesign, sem geração de demonstrações, sem comandos para o
proprietário quando executável diretamente.

### 23/12/2026 — Superprodução: narração original, trilhas e legendas locais
HEAD anterior 33a6530f5b7b4e52ac6d85046824642d744b73c1 confirmado no
PR #2 draft e check-run Cloudflare Pages success. Main continuou
7905b838ba37d2eff32a08099111482a00ae2d19; produção não foi alterada.
A função generateVoiceWithTripleFallback do candidato foi comparada byte a byte
com o HEAD anterior: idêntica. A narração paga vigente continua intacta.

- Superprodução e remix: novo atalho para o próprio módulo de voz e botão de
  sincronização local usando o módulo já instalado; não procurar MP3 ou JSON.
  O resultado original de síntese é preservado em memória. Legendas ficam
  vinculadas ao mesmo ArrayBuffer e roteiro após validação SHA-256/duração.
  Troca de seleção de voz ou edição do roteiro invalida o vínculo. Se as
  legendas forem solicitadas, o preflight ocorre antes do Hero e da geração;
  falta de transcrição não dispara Whisper comercial nem síntese automática.
  Não modificar vozes ou velocidade selecionada. Render/retomada recusam
  ausência de tempos reais quando legendas solicitadas.
- Trilha: a Superprodução, remix e ponte legada reutilizam diretamente o
  motor procedural do Studio e o catálogo CC0 declarado no repositório,
  mantendo os estilos/presets existentes. Sem gerar novas faixas demonstrativas
  nem chamar Lyria/Stable Audio; se faixa manual faltar, falhar sem trocar por
  outra. A faixa local não é substituída na finalização. Rótulos de licença no
  catálogo não constituem verificação jurídica independente da licença.
- Servidor: bloqueia submit_music/music e transcribe_words/transcribe/subtitles
  antes de autorização, débito ou rede, inclusive se a futura configuração
  mudar para live. Não alteradas as travas de orçamento, Stripe ou TTS.
- Evidência: teste novo tests/free-studio-integration.cjs executou 7 aliases no
  handler real com transporte interditado, 6 verificações de vínculo/estado
  para o preflight, caminho procedural e recusa da faixa sem licença
  declarada via funções reais com dependências simuladas. 43 scripts inline
  e scripts alterados passaram verificação sintática. Nenhuma nova inferência,
  nenhum gasto e nenhuma demonstração. O motor local Faster-Whisper ainda
  depende de instalação no notebook; teste autenticado e inferência pelo
  endpoint não foram executados. A qualidade acústica, o MP4 comercial e a
  conversão não foram homologados por esses testes.
- BLOQUEADOR COMERCIAL: não há motor gratuito de clipes inéditos com movimento
  homologado nem worker de inferência SaaS. Recorte/legendas locais continuam
  piloto de notebook. OCR/OpenCV é triagem e não é gate SaaS; não aprovar
  fidelidade automaticamente. Não declarar que todo o site é gratuito ou
  completo. Ainda não existe valor medido do comercial de 10 s; manter checkout
  suspenso até o teste decisivo e contabilizar voz paga, compute, tráfego e
  armazenamento. A conta de produção não é a conta do ambiente candidato.

Próxima ação EXATA: conferir deploy deste commit e ligar a triagem de fidelidade
ao fluxo de referência/resultado, sem fazer nova pesquisa ou refazer amostras.
Validar a rota de transcrição/recorte e montagem no ambiente autenticado
usando recursos existentes (não pedir MP3 ou alterar voz). Para o teste
decisivo, só usar uma síntese das nossas vozes atuais com teto explicitamente
autorizado se necessária; para novos clipes, declarar o bloqueador de compute
e custo antes de qualquer chamada paga. Não promover main.

### 23/12/2026 — Triagem de fidelidade incorporada ao Studio candidato
HEAD anterior ebb70d02e1706c467257d3806c09afa1bd4384b8: PR #2 draft,
Cloudflare Pages success. Main permanece 7905b838ba37d2eff32a08099111482a00ae2d19.

- OCR RapidOCR PP-OCRv5 e comparador OpenCV homologados anteriormente:
  incorporados ao mesmo motor loopback e pacote Windows, sem novo laboratório.
  Comparação opcional de referência carregada (foto otimizada, não raw) e
  resultado de recorte/nitidez/Hero, com marca/peso informados e geometria/cor
  apenas quando o usuário confirma máscaras e ângulo comparável. O navegador
  vincula a resposta aos hashes das duas imagens, popup/origem/nonce exatos;
  nenhum token exposto ao Studio. O endpoint valida Host, Origin, token,
  tamanho, MIME, imagem decodificável, dimensões, pesos fixados e timeout;
  arquivos temporários são removidos. Alertas prevalecem sobre revisão.
- A referência pode ser restaurada. Uma comparação iniciada e pendente,
  reprovada, inconclusiva sem revisão, falha ou invalidada bloqueia as entradas
  principais de Hero/Superprodução. Alerta não pode ser liberado por simples
  aprovação visual. Trocar a imagem ou critérios invalida resultado; modificar
  imagem derivada após alerta exige nova triagem. Resultado sem alerta/revisão
  aceita não certifica o Hero, não libera a limpeza e não garante ausência
  de mãos. Não é gate de segurança SaaS e não substitui análise humana.
- Motor opcional Windows Preparar-Fidelidade.cmd empacotado, com dependências
  fixadas e hashes dos modelos. Instalador/pesos não executados neste passo.
  Nenhuma chamada comercial nem alteração de provedor, catálogo, voz, fallback,
  política de pagamentos ou design geral do Studio. Não foi criada demonstração.
- Evidência nova: tests/local-fidelity-integration.cjs OK (vínculo/hash,
  precedência, estado inválido/pendente, revisão, restauração, preflight);
  tests/local-fidelity-route.py OK (12 requisições HTTP no handler real,
  incluindo autenticação/origem, limites, entradas inválidas, pesos ausentes/
  corrompidos, resposta vinculada às imagens e limpeza de temporários; OCR
  substituído por fixture de protocolo, não inferência real). 21 scripts
  inline, JS e Python alterados passaram sintaxe. ZIP validado e sem pesos.
  Nenhum teste anterior homologado foi repetido. Não houve gasto novo.
- BLOQUEADOR: Windows/conta autenticada precisam de validação do fluxo real
  com motor instalado. O site comercial ainda não tem worker de inferência
  SaaS nem gerador gratuito homologado de clipes inéditos com ação/movimento.
  Não simular uma sequência estática como vídeo cinematográfico. O pipeline
  gratuito candidato (recorte/melhoria/triagem, trilha local, quem já foi
  homologado em whoosh/render/legendas) ainda não comprova a cadeia integral.
  Não há aferição real do custo final nem motivo para alterar checkout.

Próxima ação EXATA: verificar check-run do commit deste checkpoint. Parar de
expandir ferramentas: testar no Studio candidato autenticado com uma
referência e material de vídeo JÁ existente e narração paga original, usando
o mesmo motor local, validar saída 1080x1920/30fps/10s e qualidade.
As contas da produção e do candidato não são intercambiáveis. Não repetir
testes unitários aprovados, não pedir comandos/MP3 nem gerar novas demos.
Para clipes novos ou síntese necessária, informar o custo/teto e obter
autorização específica antes de chamada paga; sem worker e geração de
movimento validados, não afirmar lançamento comercial. Calcular custo de
uma produção real completa incluindo voz, computação/armazenamento e tráfego
antes de precificar. Main continua intacta.

### 23/12/2026 — Retomada autenticada no notebook; regra absoluta de transferência

Código implantado e confirmado: 750cfe85f788e6d51e85b272dedfedbc50d99599,
PR #2 candidato, check-run Cloudflare Pages success. Main permanece
7905b838ba37d2eff32a08099111482a00ae2d19. Prévia:
https://nexora-release-candidate-202.nexora-ai-czd.pages.dev/.

Evidências reais compartilhadas pelo proprietário (horário Brasília):
- 09:45, acesso autenticado na prévia; saldo 20 créditos. Conta de produção
  distinta (não confundir créditos nem ambiente).
- 09:54, importação de NEXORA-SoundLab-Homologacao-02.mp4: UI confirmou
  10 segundos, 1080x1920; saldo ainda 20. Material previamente homologado,
  não gerar outro vídeo demonstrativo. Não foi verificado o FPS desse arquivo
  nesta sessão nem executada exportação final pelo fluxo atualizado.
- 10:01, inicialização exigia Python 3.12 x64, ausente; instalado 3.12.10 x64
  no notebook para homologação. Dependências do recorte instaladas. 10:20,
  pesos BiRefNet (214 MiB) verificados, modelo carregado em CPU, serviço
  iniciado em http://127.0.0.1:8765/ e página local abriu. Não reinstalar.
- 11:05, Preparar-Fidelidade.cmd concluiu, dependências OpenCV/RapidOCR e
  ambos os modelos OCR verificados. Preparação validada; não declarar nova
  inferência ou aprovação do produto sem teste real.
- 11:13, Preparar-Legendas.cmd instalou Faster-Whisper 1.2.1 e dependências;
  modelo local (~486 MB) em download. Aviso de HF_TOKEN não é falha por si só.
  Conclusão ainda não observada. O motor anteriormente aberto usa o ambiente
  antigo; reiniciar somente após a mensagem de conclusão para selecionar o
  ambiente de legendas. Preservar a aba do Studio e o vídeo importado.

**Próxima ação EXATA:** aguardar "Legendas locais preparadas"; encerrar a janela
anterior do motor local e abrir novamente Iniciar-NEXORA-Recorte.cmd, sem baixar
BiRefNet de novo. No Studio candidato, manter o vídeo existente, usar a voz paga
original pelo módulo Narração PT-BR. Se não houver narração disponível, obter
antes autorização específica e teto de custo de uma única síntese vigente;
nenhuma troca de voz ou solicitação de MP3. Validar sincronização local e
exportação de 10 s, qualidade, ausência de nova cobrança de edição e saldo.
A instalação local não é o worker SaaS. Não publicar em main nem configurar
checkout antes de medir o custo real completo.

Desafio do proprietário registrado: conclusão até 31/12/2026 e estreia
comercial em 01/01/2027 como meta condicionada à qualidade, segurança e
funcionamento. 23–24: integração; 25–26: resolver movimento/worker SaaS;
27: custo integral (meta <= US$0,60/10 s); 28: checkout internacional;
29: segurança, biblioteca, idiomas e publicação; 30: homologação PC/mobile;
31: auditoria go/no-go. Não prometer sucesso ou liderança sem evidências.

REGRA ABSOLUTA de continuidade: seguir AGENTS.md, seção transferência integral.
Manter toda documentação cumulativa anterior e referenciar todos os artefatos
existentes. Ao trocar de conversa, produzir o Comando Mestre atualizado,
verificar o checkpoint e carregar os documentos e artefatos relevantes. Não
inventar que a memória automática transferiu todos os detalhes. Nenhuma perda
silenciosa, nenhum reinício, nenhum teste aprovado repetido. Este checkpoint
não altera o site, o pipeline, vozes, código de pagamento ou produção.

### 23/12/2026 11:36 BRT — Preparação do Faster-Whisper concluída no notebook

Captura de tela do proprietário confirma 3/3 arquivos, download/reconstruction
100%, ~486 MB, pesos presentes e mensagem final "Legendas locais preparadas.
As vozes pagas originais nao foram alteradas." BiRefNet, OCR/OpenCV e
Faster-Whisper estão preparados; não reinstalar ou baixar modelos novamente.
Instalação não comprova ainda inferência integrada ou exportação comercial.

Próxima ação EXATA: pressionar uma tecla para fechar o instalador, fechar
somente o terminal do motor antigo e iniciar Iniciar-NEXORA-Recorte.cmd
na mesma pasta. Isso selecionará o ambiente de legendas preparado. Preservar
a aba autenticada do Studio candidato com NEXORA-SoundLab-Homologacao-02.mp4,
10 s, 1080x1920 e saldo inicial 20. Após motor pronto, verificar se existe
narração vigente disponível; se não, apresentar teto e pedir autorização
específica antes de uma única síntese paga. Não alterar vozes nem pedir MP3.
Só depois executar sincronização local e exportação; não gerar novos clipes.
Não confundir preparação local com implantação SaaS. Nenhuma alteração de
código, produção ou checkout neste checkpoint.

### 23/12/2026 11:50 BRT — Motor reiniciado e catálogo de vozes aberto

11:40: UI local 127.0.0.1:8765 abriu depois do reinício. 11:50: prévia
autenticada exibiu catálogo original 60 vozes, Roger selecionado, 10 s,
ritmo 1,14x, player vazio, saldo 20. Não existe narração carregada nessa sessão.
SoundLab de 10 s previamente transcrito não contém fala reconhecida; não usar
trilha como narração. Falta uma síntese da voz original para testar legendas.
Auditoria de código: ACTION_CREDIT_COSTS.submit_tts=1 por solicitação;
functions/_middleware.js mantém submit_tts fora da allowlist pilot-v5;
V5 USD guard não protege TTS. Fallback existente pode fazer várias tentativas;
não liberar indiscriminadamente ou confundir 1 crédito com custo em dólares.
Preço de lista consultado em 23/12/2026 para fal-ai/elevenlabs/tts/multilingual-v2:
US$ 0,10 por 1.000 caracteres, https://fal.ai/models/fal-ai/elevenlabs/tts/multilingual-v2.
Estimativa de ~200 caracteres: US$ 0,02; teto proposto US$ 0,03 para uma única
síntese, ainda NÃO autorizado nem tecnicamente garantido. Pode diferir da fatura.
Nenhuma chamada paga executada; o catálogo e fallback globais permanecem intactos.

Próxima ação EXATA: obter autorização específica do proprietário para uma
única síntese com teto de US$ 0,03. Antes de executar, corrigir a liberação
restrita do teste TTS com fail-closed, reserva/limite de custo e idempotência,
sem mudar catálogo, modelo/voz ou fallback global. Manter o restante bloqueado,
sem alterar main. Testar transporte simulado, sem gasto; só habilitar a síntese
real após confirmação de limite e autorização. Em seguida usar a própria saída
da voz no vídeo importado, sincronizar Faster-Whisper local e exportar.


### 23/12/2026 — Ordem corrigida pelo proprietário: imagem, PNG, legendas (gratuitos)

José reafirmou a sequência obrigatória: **primeiro criação de imagens sem
cobrança por API, depois retirada de fundo PNG, depois criação/sincronização
de legendas gratuitas.** As 60 vozes atuais, ElevenLabs/MiniMax e o catálogo,
provedores e fallback permanecem intactos. Não realizar nova síntese agora;
a autorização anterior de uma síntese isolada fica suspensa no fluxo atual.
Não solicitar MP3, não testar Kokoro/Qwen ou outra voz, não alterar checkout.
O trabalho que desviava para liberar TTS foi interrompido ANTES de qualquer
alteração funcional, chamada paga, reserva ou geração. Nenhum gasto novo.

Histórico relido: Comandos Mestres 22/12 (libfile_4cf7a70af6288191a54f9a689bb82b5a),
23/12 (libfile_535a371510e881918647b47dba0a8a7d) e revisão 23/12
(libfile_bba179186f0c8191b7aff51c592381f0); o checkpoint recente prevalece.
PR #2 conferida: HEAD e23dd61d778f74fd63c87c5db35c4eade1ad08aa, draft,
main 7905b838ba37d2eff32a08099111482a00ae2d19 preservada.

Auditoria específica (leitura real do código do candidato):
- index.html, btnOnlyImg, rótulo Nano Banana: ainda chama submit_scene
  remoto; generate.js seleciona motor de edição padrão FLUX/rota remota
  conforme entrada, custo de crédito e gate bloqueado. Creative Studio
  creative-generate também é pago (GPT Image). Portanto não clicar para
  testar gratuitamente; não confundir botão na tela com integração.
- Melhoria clássica 1x/2x já homologada; botão interno btnLocalEnhance,
  preservação de alfa, sem API. Não é geração de imagem inédita.
- FLUX.1 Schnell foi candidato auditado para criação de cenários com pesos
  abertos, NÃO homologado como motor de imagem 9:16 em produção; executor
  atual sem GPU NVIDIA acessível. Notebook do usuário tem BiRefNet CPU,
  OCR/OpenCV e Faster-Whisper instalados; capacidade GPU ainda não medida.
  Composição local preservando produto foi estudada, não homologada como
  geração visual equivalente. Não criar laboratório ou amostras novas.
- Recorte de 3 fotos anteriormente aprovado; btnQuickRemoveBg/btnRunRemoveBg
  chama NX_LOCAL_CUT com PNG, revisão e aplicação à referência; motor de
  loopback aberto, falta teste real da integração no Windows/Studio e biblioteca.
- Legendas locais preparadas e ligadas ao Studio candidato; não houve
  sincronização real com fala nesta sessão. SoundLab-02 existente sem fala;
  preserve o resultado de whoosh aprovado. Reaproveitar vídeo já narrado
  existente para testar legendas, sem reabrir síntese/vozes.
- Não há gerador de imagens/clipes gratuitos inéditos comprovado comercialmente
  nem worker SaaS. Não prometer custo literalmente zero: compute, armazenamento,
  tráfego e licenças entram no custo do vídeo. Manter checkout suspenso.

Próxima ação EXATA: verificar o hardware GPU do notebook sem comandos
(Gerenciador de Tarefas > Desempenho > GPU), para definir viabilidade do
motor gratuito de criação de imagem já auditado, sem iniciar pesquisa nova
nem acionar motor pago. Não afirmar que FLUX.1 Schnell está instalado.
Se indisponível, declarar bloqueador e usar composição fiel local sem
confundi-la com IA generativa; escolher solução com evidência de qualidade
antes de implantação. Depois validar recorte pelo Studio conectado ao
motor já instalado, e em seguida legendas locais sobre mídia existente
com fala já gravada. Não pedir nova síntese. Só então custo integral
do comercial de 10 s e checkout. Sem mudanças em main, design ou
narração. Transferência integral obrigatória segundo AGENTS.md.

### 23/12/2026 — Hardware confirmado; criação gratuita de imagens é a próxima etapa

O proprietário confirmou por captura do Gerenciador de Tarefas que o notebook
utilizado na homologação dispõe de GPU NVIDIA RTX 4050 Laptop, 6 GB de VRAM
dedicada e 32 GB de RAM instalada (31,6 GB utilizáveis). A memória gráfica
compartilhada não equivale a VRAM dedicada. O uso em repouso não comprova
compatibilidade CUDA, performance ou qualidade de inferência.

O candidato previamente auditado permanece FLUX.1 Schnell; não trocar por
outro modelo nem expandir a pesquisa. A distribuição FP8 oficial do Comfy-Org
(flux1-schnell-fp8.safetensors, 17,2 GB, licença Apache 2.0,
https://huggingface.co/Comfy-Org/Flux-1-Schnell) é uma opção de implantação
com gerenciamento de VRAM e offload para RAM; viabilidade real nestes 6 GB
não está comprovada. Planejar aproximadamente 40 GB livres para pesos,
runtime e temporários, conferir disco antes do download. Não baixar a versão
integral nem reinstalar Python/BiRefNet/OCR/Faster-Whisper. O download pode
levar muitas horas na conexão observada anteriormente; não exigir token nem
chave de API para este modelo público. Configurar apenas o necessário para
um teste real com referência de produto existente (sem gerar demonstrações).
Preservar o produto original ao usar cenário gerado; não confundir composição
com capacidade de gerar produto/ângulos novos.

PR #2 candidato observado antes do checkpoint: HEAD
f72f5fee7e4d1984b961d2628652efd56e7d3915, draft, main
7905b838ba37d2eff32a08099111482a00ae2d19. Último deploy funcional confirmado:
750cfe85f788e6d51e85b272dedfedbc50d99599. Status do deploy do HEAD documental
não confirmado. Nenhuma nova instalação, geração, chamada paga, alteração
nas vozes, cobrança, publicação ou modificação de produção nesta etapa.

Próxima ação EXATA: confirmar espaço livre em disco (sem comandos), preparar
instalação única do motor FLUX local com configuração de baixa VRAM, preservando
os motores existentes. Não iniciar download pesado antes da verificação de
espaço. Implementar/validar rota de criação no Studio candidato, sem fallback
pago; medir qualidade, tempo e memória em teste real do produto já existente.
Depois confirmar o recorte local integrado e, na sequência, as legendas locais
com mídia narrada já existente. Vozes pagas atuais permanecem INALTERADAS.
A implantação no notebook não é a solução de inferência SaaS para clientes;
essa diferença permanece bloqueador comercial. Custo completo de 10 s e
checkout somente após cadeia validada. Seguir a regra absoluta de transferência
integral de AGENTS.md; não repetir a verificação de GPU nem instalações concluídas.

### 23/12/2026 — Disco confirmado e criação de imagens locais integrada no candidato

Disco do notebook: 237 GB livres de aproximadamente 952 GB; preflight de
espaço suficiente. RTX 4050 Laptop 6 GB + RAM 32 GB já registrados.
Foi preparado o ZIP NEXORA-Preparar-Imagens.zip (Library
libfile_5ce5bc97c0fc8191be317dd5f5646e15), dois arquivos executáveis de
preparo/código e instruções; não contém pesos. Executar apenas o preparador
Windows após extrair; não reinstala os motores anteriores. Runtime oficial
Comfy-Org v0.49.0 NVIDIA portable (1,92 GB, hash publicado verificado no
código) e checkpoint oficial FLUX.1 Schnell FP8 de 17,2 GB com hash fixado.
Instalador verifica espaço, CUDA real e hashes, retoma download parcial e
mantém arquivos em LOCALAPPDATA/NEXORA/flux-v0.49.0. Não exige token de API.
Após preparo, serviço com Host/Origin/token em 127.0.0.1:8766; o serviço
existente 8765 fica intocado. Comfy iniciado por trabalho em loopback separado
com workflow fixo, sem custom nodes nem partner/API nodes (falha fechada),
low-VRAM, VAE CPU e limite de 15 minutos. Sem fallback remoto, geração de
produto falso ou demonstrações. Arquivos temporários removidos após trabalho.

No Studio candidato, botão Imagens 9:16 passou de Nano Banana/submit_scene
para a ponte exata via popup e nonce. PNG transparente de produto aprovado
permanece no navegador, marca/forma/cores não são recriadas pelo modelo;
cenário nativo 576x1024 é ampliado e composto em PNG 1080x1920, sem ampliar o
produto por padrão. Revisão visual obrigatória; não é geração de ângulos
novos nem equivalência garantida a geração integral por IA. Preset serve à
direção de cenário; não gera pessoas em ação neste motor. Não foi feita nova
mídia demonstrativa, não houve cobrança e nenhum código de síntese de voz,
Stripe, recorte, legenda ou produção foi modificado.

Evidência: tests/local-flux.cjs passou (rota sem callApi/pollFalJob, recorte
geométrico, transparência, composição proporcional e sintaxe dos scripts
inline clássicos); tests/local-flux-route.py passou seis verificações HTTP
com inferência simulada e grafo fixo. Python compilou e ZIP verificado. Não
foi possível testar instalação Windows, driver CUDA, download real de 19 GB,
execução Comfy ou inferência/qualidade no executor. A máquina do usuário é o
ambiente da primeira inferência real. Não chamar isso de homologado/SaaS.

Próxima ação EXATA: o proprietário extrai o ZIP e clica no preparador, aguarda
"Motor de imagens pronto". Aguardar confirmação do deploy candidato antes de
abrir Imagens 9:16; reutilizar PNG transparente do relógio existente (não refazer
recorte aprovado), escolher cenário, gerar uma vez e inspecionar PNG e tempo.
Se CUDA/instalação falhar, revisar mensagem ou ultimo-processamento.log, sem
nova pesquisa/instalações aleatórias. Depois testar integração PNG e legendas
com vídeo narrado existente; voz paga original inalterada. Custo integral de
10 s e checkout depois. Worker SaaS e clipes com movimento ainda pendentes.
Não promover main.


### 23/12/2026 — Avaliação pontual KAIROGEN (solicitada durante o download FLUX)

KAIROGEN é um agregador comercial de modelos externos com conector MCP,
não um motor gratuito. Oferta pública: 20 créditos iniciais após validar
celular; plano Pro mensal R$149/930 créditos; Precision R$249/1720.
Exemplos oficiais de 5 s: MiniMax H3 Lite 12 cr, Kling V3 Pro 32 cr e
Seedance 2.6 com áudio 80 cr. Estimativa aritmética de dois clipes de 5 s no
Pro, sem retries: R$3,85 / R$10,25 / R$25,63 respectivamente; não é cotação
exata de 10 s e nem comprovação de qualidade/FHD. Narração paga original,
infra, processamento e outras etapas ficam fora desses valores.
Os termos públicos restringem cessão/acesso por terceiros; licença comercial
da mídia não estabelece permissão para revenda multiusuário/white-label.
Antes de considerar fornecedor SaaS, exigir autorização B2B formal,
preços por uso, limites, disponibilidade, política de falhas e tratamento
de dados. Não há evidência de vantagem de qualidade nem do cumprimento
da meta de custo de USD 0,60 por comercial completo. Decisão recomendada:
somente referência/fallback futuro condicionado; não assinar, não implantar,
não criar conta, não gerar mídia nem abrir nova frente no lançamento.
Fontes consultadas: https://kairogen.ai/ai-info ,
https://kairogen.ai/mcp-imagem-e-video ,
https://kairogen.ai/ferramentas/calculadora-custo-video-ia ,
https://app.kairogen.ai/legal/terms (seção 5).
Nenhuma alteração funcional na NEXORA, vozes ou checkout.

Próxima ação EXATA permanece: aguardar conclusão do preparador Windows FLUX,
confirmar motor e deploy candidato, reutilizar PNG existente e testar
Imagens 9:16 uma vez. Depois validar integração PNG e legendas locais com
mídia narrada existente. Preservar as 60 vozes pagas originais, testes
aprovados e main. Calcular custo integral de 10 s antes do checkout.


### 23/12/2026 — Fornecedores KAIROGEN e arquitetura de produção (pesquisa solicitada)

EVIDÊNCIA: https://app.kairogen.ai/legal/privacy seção 6.5 lista expressamente
Fal.ai, Google, OpenAI, ByteDance/Seedance, Wan/Alibaba e Topaz Labs entre
terceiros; Meta e Stripe também aparecem, sem evidência de serem motores.
Os termos seção 4 confirmam agregação de IAs externas. Há um erro de
atribuição nesses termos (Kling não é da ByteDance); catálogo distingue
Kling AI, ByteDance, Google DeepMind, BFL e Alibaba. Não foi comprovado
que fal.ai execute todos os modelos nem qual contrato/tarifa de atacado
a KAIROGEN tem. Fonte: https://kairogen.ai/modelos .
Confirmação no index.html do PR candidato: pollFalJob e filas/rotas fal.ai
já existem, inclusive referências Veo, Kling e Seedance; não confundir
existência do código com homologação live ou saldo disponível.

Organização pública: catálogo multimodelo, roteador, direção de arte
KairoBoost, receitas de campanha/produto/UGC, orçamento em créditos antes
da chamada, imagem de referência -> geração de vídeo, edição/upscale.
MCP expõe list_models, estimate_cost, get_credits, generate_image/video;
são evidências de interfaces e funcionalidades, não de algoritmo privado
ou de pipeline universal de seis cenas. Fontes:
https://kairogen.ai/mcp-imagem-e-video ,
https://kairogen.ai/en/mcp/recipes ,
https://glama.ai/mcp/servers/kairogenai/mcp .
A NEXORA já tem matriz por nicho, direção, fila, orçamento, pós local,
biblioteca e candidato de proteção. Aproveitar estes componentes.

Cotações públicas sem geração ou pagamento:
- Veo 3.1 Lite via fal.ai: 1080p sem áudio US$0,05/s; 4/6/8s, 9:16.
  Oito segundos custam US$0,40, possibilidade de completar 2s de produto
  original com pós local já aprovada (não pessoas estáticas, não inventar
  movimento). Alternativa 6+4s US$0,50 se parâmetros aceitos; qualidade e
  continuidade não verificadas. 720p US$0,03/s. Não confundir com Fast
  (1080p sem áudio US$0,10/s no Google). Endpoint e docs:
  https://fal.ai/models/fal-ai/veo3.1/lite/image-to-video/api .
- MiniMax H3-Lite: fabricante anuncia ~US$0,20/5s 768p (= US$0,40/10s em
  equivalente linear), também 480p desde US$0,025/s; não tem 1080p nativo,
  precisa upscale, e acesso/tarifa exatos do endpoint para NEXORA não
  confirmados. https://www.minimax.io/blog/minimax-h3-family .
- Alibaba wan2.6-i2v-flash internacional Singapore: US$0,0375/s sem
  áudio a 1080p (= US$0,375/10s), porém DESCONTINUAÇÃO prevista 01/03/2027;
  excluir como dependência principal de lançamento. Wan3.0 1080p
  internacional US$0,20/s (= US$2/10s com apenas imagem de entrada), 30s
  de cota promocional elegível em Singapore, não gratuita recorrente.
  https://www.alibabacloud.com/help/en/model-studio/wan2-6-i2v-flash ,
  https://www.alibabacloud.com/help/en/model-studio/model-depreciation ,
  https://www.alibabacloud.com/help/en/model-studio/model-pricing .
- Kling 3 Pro via fal sem áudio US$0,112/s (= US$1,12/10s); Seedance
  2.0 Fast 720p com áudio US$0,2419/s (= US$2,419/10s).
  https://fal.ai/explore/image-to-video-apis .
Custos só de imagem em movimento, não custo integral/medido. APIs pagas
continuam bloqueadas; autorização e limite explícito necessários antes
de qualquer piloto. Priorizar avaliação do próprio fal já integrado e
somente depois do fluxo gratuito, sem substituir a voz. Fal possui termos
específicos para integrar soluções de clientes a usuários finais, com
restrições e deveres: https://fal.ai/legal/api-services ; verificar licença
por modelo, política de dados, retenção privada de mídia, orçamento, fila,
idempotência, devolução e termos para clientes antes de liberação comercial.
Não há autorização para assinar ou mudar a arquitetura; não houve geração.

Próxima ação EXATA segue a mesma: concluir preparo FLUX Windows, confirmar
deploy do candidato, testar Imagens 9:16 com PNG existente, depois integração
de recorte/legendas sobre mídia existente. Só então piloto real autorizado
de 10s com aproveitamento do motor/fornecedor que já temos; medir qualidade,
tempo, custos reais/pós/voz paga/infra/retries antes do checkout. Main e
vozes pagas originais inalteradas.

### 23/12/2026 — Alternativas de motores de vídeo: decisão do proprietário

Proprietário aprovou manter os motores da pesquisa KAIROGEN como plano de
contingência, somente se o pipeline atual falhar ou não atingir qualidade,
estabilidade e custo-meta. Ordem sugerida: Veo 3.1 Lite 1080p sem áudio via
fal.ai; MiniMax H3-Lite 768p com upscale validado; Kling 3 Pro; Seedance
2.0 Fast; Wan 3.0 (últimos três apenas se preço/qualidade justificarem).
Wan 2.6 i2v Flash registrado apenas como referência de custo devido à
retirada prevista em 01/03/2027; não depender dele em produção.
Preservar preços, fontes e limitações da seção anterior; conferir vigência
antes de eventual teste. Não contratar KAIROGEN, não ativar fallback pago
automático, não repetir aprovações, não alterar vozes pagas atuais. Piloto
pago somente com autorização e orçamento explícitos. Medir fidelidade,
movimento, tempo, custo integral do vídeo de 10s e confiabilidade.
Próxima ação EXATA permanece o teste do motor gratuito FLUX após conclusão
do preparo Windows, seguido da validação de integração PNG e legendas.

### 23/12/2026 16:35 BRT — Trabalho independente durante download FLUX

Captura confirma download ainda na primeira etapa ComfyUI portable NVIDIA,
última marca 1250 MiB; não há erro visível nem velocidade atual medida.
Falta terminar runtime e baixar checkpoint FLUX de 17,2 GB. Não interromper,
reinstalar ou iniciar downloads concorrentes. O teste real GPU/qualidade
continua pendente; não prometer tempo sem medição.

Bloqueador P0 independente corrigido no candidato: middleware antes recusava
até GET /api/media-library no piloto; agora permite exclusivamente consulta
do proprietário autorizado, no host piloto exato, com configuração estrita
já exigida, autenticação pelo Supabase e segunda autorização existente no
handler com filtro user_id. Nenhum upload, exclusão, publicação, TTS,
geração paga ou checkout liberado. Isso permite recuperar mídias existentes
para testes sem repetir gerações; não é validação de persistência real,
não significa que armazenamento/tráfego seja gratuito ilimitado. Permissões
de main permanecem inalteradas.

Evidência: tests/pilot-library-read.mjs 5/5 testes novos aprovados com
transporte simulado, executando middleware e handler reais: consulta com
token válido e filtro próprio mesmo com user_id forjado na query; link
privado assinado; bloqueio de anônimo/outra conta, host incorreto/modo
locked/sem orçamento estrito, todas operações de escrita e falha de auth.
Sem requisição externa, sem dado real, sem cobrança. A suíte anterior
não foi repetida. Check status do HEAD anterior 6d8aa9c retornou vazio;
PR #2 draft, main 7905b83; verificar deploy do novo commit antes de teste
autenticado. Upload/download e isolamento entre contas reais continuam
pendentes; nenhuma migração nem configuração de produção.

Próxima ação EXATA: enquanto FLUX termina, confirmar deploy e consultar
Minha Biblioteca no piloto autenticado pelo dono, sem gerar nem salvar
ou excluir mídia. Se faltar configuração piloto/banco, registrar e não
desbloquear demais rotas. Após preparo iniciar teste Imagens 9:16 com PNG
existente, depois recorte integrado e legendas, conforme ordem definida.
Narração paga e catálogo intactos, nenhum teste de voz novo; manter
checkout suspenso. Alternativas de vídeo já registradas como contingência.

### 23/12/2026 16:38 BRT — Falha de integridade no download ComfyUI

Captura do notebook: 1300 MiB e "SHA-256 divergente"; a instalação parou
antes de extrair ou baixar o checkpoint FLUX. Fonte oficial GitHub Comfy-Org
v0.49.0 (https://github.com/Comfy-Org/ComfyUI/releases/expanded_assets/v0.49.0)
confirma o SHA-256 original e tamanho publicado de 1,92 GB. Truncamento é
hipótese consistente, não diagnóstico confirmado (bytes reais do .part
não foram inspecionados). Nenhuma remoção de validação nem troca de versão.

Correção em local-background/flux_local.py: download retomável mantém
prefixo já baixado, valida Content-Range/tamanho declarado, HTTPS e SHA-256;
até quatro tentativas em interrupção, progresso com total, mantém parcial
se servidor rejeitar faixa, isola pacote completo com hash divergente e
não instala arquivo inválido. Não altera modelo, grafo, narração ou site.
Tests/local-flux-download.py (nome real em minúsculas tests/): 9/9 aprovados
com respostas simuladas, incluindo truncamento, retomada, faixa inválida,
servidor que ignora Range, corrupção no pacote completo, cache e 416.
Não houve download/inferência real nem repetição dos testes homologados.
Pacote entregue: NEXORA-Preparar-Imagens-Retomada.zip, Library
libfile_1fb48daeb7b481919beada5fd9825789. Mesmo diretório de dados em
%LOCALAPPDATA%/NEXORA/flux-v0.49.0. Extrair ZIP em nova pasta e abrir
Preparar-NEXORA-Imagens.cmd; não apagar dados nem reinstalar Python.
Próximo: confirmar retomada e hash; CUDA preflight antes do checkpoint.
Enquanto isso, verificar deploy candidato e leitura da biblioteca, sem
novas gerações. Não declarar integração real nem liberar checkout.

### 23/12/2026 17:17 BRT — Retomada e integridade do ComfyUI confirmadas no notebook

Evidência real do proprietário: o preparador corrigido retomou de 1320 MiB
até 1966 MiB e exibiu "Verificado: ComfyUI_windows_portable_nvidia.7z".
Confirma reaproveitamento do prefixo e SHA-256 válido no arquivo final.
Bloqueador anterior do runtime resolvido; não repetir download, não
reinstalar Python e não trocar versão. Ainda NÃO confirmado: extração
concluída, CUDA/VRAM, download/verificação do checkpoint FLUX ou geração.
O preparador faz essas etapas automaticamente. Manter terminal aberto,
notebook alimentado e sem suspensão. Próxima ação EXATA: aguardar CUDA OK
(e conferência da GPU), depois download/checksum do FLUX, e mensagem
"Motor de imagens pronto: http://127.0.0.1:8766". Se houver falha,
registrar a mensagem sem reinstalar nem apagar dados. Só então testar
Imagens 9:16 no piloto autenticado com produto original existente;
depois PNG e legendas. Voz paga original permanece sem alteração.
Código da correção anterior confirmado em a9a516a9aaa7e7c4cc8c02be48b0aa0020087679,
PR #2 draft, main 7905b838ba37d2eff32a08099111482a00ae2d19. Consultas de status
combinado e workflows push retornaram vazias; implantação Cloudflare da
correção da biblioteca ainda não confirmada. Nenhum novo teste pago,
repetição de homologação ou mudança de produção.

### 23/12/2026 17:22 BRT — GPU CUDA aprovada, download FLUX iniciado

Captura real confirma extração funcional do runtime, NVIDIA GeForce RTX 4050
Laptop GPU (6,0 GiB de VRAM) e CUDA OK: 1.0. O preflight passou; não repetir.
Download flux1-schnell-fp8.safetensors iniciado: 50/16437 MiB (~0,3%).
Sem velocidade de transferência sustentada medida; não prometer prazo.
Manter notebook ligado à tomada, sem suspensão e sem downloads concorrentes.
Instalador corrigido preserva o parcial e valida SHA-256; retomada depende
suporte Range do servidor. VRAM 6 GiB exige validar inferência lowvram real,
não confundir CUDA OK com qualidade/tempo/estabilidade FLUX homologados.
Próxima ação EXATA: aguardar verificação SHA-256 e motor de imagens pronto
em 127.0.0.1:8766, iniciar teste Imagens 9:16 com original existente, depois
recorte PNG integrado e legendas. Não alterar vozes pagas, não repetir
aprovações, não liberar checkout ou inferência paga. Nenhuma nova geração.

### 23/12/2026 — Infraestrutura SaaS e custos de processamento (consulta solicitada)

Sem compra/contratação nem nova geração: download FLUX no notebook é para
homologação, não servidor público. Cloudflare Pages, Supabase, controle de
créditos e checkout existentes devem ser preservados. Worker GPU/CPU sob
 demanda com fila autenticada, limites de recursos/custo, idempotência,
isolamento e armazenamento privado é opção, não implementação concluída.
RunPod serverless (preços oficiais consultados 23/12/2026): classe L4/A5000/
3090 24GB US$0,75/h; RTX 4090 24GB US$1,34/h; A40/A6000 48GB US$1,22/h;
L40/L40S 48GB US$1,89/h. Volume de rede <1TB US$0,07/GB/mês; exemplo
50GB US$3,50/mês. Cobrança inclui inicialização, execução e espera até
scale-to-zero. 30s faturados a US$0,75/h = US$0,00625; 1000 imagens nesse
cenário = US$6,25 + volume US$3,50 se contratado. Tempos não medidos;
VRAM 24GB é hipótese de piloto, não garantia; custo completo inclui outros
recursos, storage, retries, voz, vídeo, infraestrutura e tráfego.
Fontes: https://www.runpod.io/pricing ; https://docs.runpod.io/serverless/pricing .
Achado de custo: fornecedor fal.ai já integrado divulga fal-ai/flux/schnell
US$0,003 por MP arredondado para cima, texto-para-imagem. Mesmo modelo-base,
sem equivalência comprovada de saída FP8 local: 576x1024 (1 MP faturado)
US$0,003; 1080x1920 (3 MP faturados) US$0,009, 1000 imagens US$3 ou US$9,
respectivamente, sem extras. https://fal.ai/models/fal-ai/flux/schnell .
Modelo-base FLUX.1 Schnell Apache-2.0 permite uso comercial segundo cartão
oficial: https://huggingface.co/black-forest-labs/FLUX.1-schnell ; verificar
licenças dos artefatos derivados e de produção. Não confundir cenário
texto-para-imagem com edição fiel da foto ou geração de vídeo real.
Recomendação sujeita à decisão do proprietário: não contratar GPU fixa;
medir qualidade local e comparar custo total por imagem aprovada de FLUX
hospedado versus API existente, somente após autorização de gasto se houver
chamada paga; preservar alternativas gratuitas para recorte/OCR/legendas/pós.
Nenhuma mudança de narração, motor ativo, checkout, main ou deployment.
Próxima ação permanece aguardar FLUX verificado e teste real local, depois
PNG e legendas; custo real do comercial de 10s antes de precificação.


### 23/12/2026 — Avanço paralelo ao download FLUX: isolamento de sessão no Studio

A versão candidata pública abriu apresentação e login; este navegador está
deslogado, portanto não foi realizado teste autenticado real de duas contas
nem provado o deploy do HEAD mais recente. Main V41 preservada. O arquivo
`ComfyUI_windows_portable_nvidia.7z` foi verificado e a RTX 4050 6 GiB/CUDA
detectada no notebook; FLUX FP8 em transferência, 200/16437 MiB no último
print de progresso. Suspensão na tomada configurada para Nunca. Não reiniciar
downloads, não confundir instalação concluída com homologação da geração.

Correção isolada em `nexora-saas.js`: dados de perfil, extrato, saldo,
plano e administração limpos ao trocar identidade ou sair; respostas de
perfil/geração antigas deixam de atualizar a conta atual, inclusive 401
atrasado. Modal privado invalidado na transição, verificação de identidade e
permissão após await antes de abrir extrato/admin e antes de salvar ajuste.
Interceptor somente injeta token nas rotas exatas de geração/me/checkout
da própria origem, preserva cabeçalhos de Request e ignora saldo de outra
autorização. Login explícito mantém a interface aprovada, sem troca de
provedor e sem navegar automaticamente ao Studio. Falhas de perfil não
exibem dados privados anteriores. Não alterar nem liberar preços, checkout,
narração paga, qualidade, design ou publicação.
Novos testes `node --test tests/saas-session-isolation.cjs`: 8 passaram,
0 falharam, DOM/auth/rede simulados; `node --check nexora-saas.js` válido.
Não substituem verificação de duas contas reais/RLS e de outros módulos no
browser; não representam proteção completa, nem implantação confirmada.
Nenhum gasto de IA, chamada a banco de produção ou mudança de configuração.
A prévia pública ainda tem promessas de estorno/publicação não plenamente
homologadas: manter como bloqueadores existentes, sem afirmar prontidão.

Próxima ação EXATA: continuar download e confirmar SHA + motor de imagens
pronto no notebook; executar primeira geração de Imagens 9:16 com o produto
original, medir qualidade e tempo; depois PNG e legendas locais, mantendo
a locução paga atual. Em paralelo, conferir deploy do candidato e validar
login/sair/retorno/apresentação, conta A/B e biblioteca com recursos gratuitos.
Somente depois comercial real de 10s e custo total para checkout. Sem novos
laboratórios, sem repetir testes já aprovados, sem liberar fornecedor pago.


### 23/12/2026 — Aceleração opcional do download FLUX solicitada pelo proprietário
Último print: 2150/16437 MiB (~13,1%); restante 14287 MiB. Preparador original
usa conexão única e preserva .part. Foi criado acelerador opcional separado,
`local-background/flux_accelerator.py` e `local-background/ACELERAR-FLUX.cmd`.
Mesma origem HTTPS e SHA fixado; até 4 faixas paralelas, prefixo original
preservado, partes retomáveis, valida tamanho/Content-Range e só instala
arquivo montado após SHA-256 integral. Não executá-lo simultaneamente ao
preparador original. Se servidor recusar ou falhar, retornar ao preparador
original (prefixo intacto). Não promete ganho de velocidade; rede e servidor
podem limitar. A montagem demanda espaço adicional temporário.
Testes `python tests/local-flux-accelerator.py`: 9/9 com downloads simulados;
sem teste de velocidade real, Windows ou tráfego Hugging Face aqui.
Pacote entregue: NEXORA-Acelerar-FLUX.zip (Library
libfile_1cf80f90d5588191888f76a0fdc31b37). Extrair ZIP, parar preparador
original com Ctrl+C, confirmar encerramento, abrir ACELERAR-FLUX.cmd, digitar
S e Enter. Após VERIFICADO, reabrir preparador original para iniciar o motor.
Não reinstalar runtime nem trocar modelo. Nenhuma API paga, mudança de
narração, checkout, site de produção ou deployment. Teste real de imagens
continua pendente, seguido de PNG e legendas.


### 23/12/2026 — Avanço durante aceleração FLUX: validação da resposta de legendas
Captura do acelerador: prefixo preservado 2338/16437 MiB (~14,2%), quatro
conexões iniciadas; velocidade efetiva e download final ainda não comprovados.
Não reiniciar, não executar preparador original junto. Após SHA-256 verificado,
abrir preparador original para disponibilizar o motor em 127.0.0.1:8766.
Auditoria do código do candidato confirmou que o fluxo isolado de Imagens 9:16
chama NX_LOCAL_FLUX e compõe com o produto original; recorte passa por
NX_LOCAL_CUT; sincronização usa NX_LOCAL_CAPTION. Middleware bloqueia geração
paga não autorizada no piloto (não confundir estes caminhos com motores legados
da superprodução ou com a possibilidade de armazenamento tarifado).
Atenção: isso é inspeção de código, não prova de deploy nem de integração SaaS.
Identificada uma lacuna no reconhecimento da resposta de legenda: antes,
request() aceitava documento estruturalmente superficial e o fluxo de importação
podia anunciar sincronização mesmo com hash de outra voz ou timestamps inválidos.
Correção isolada em nexora-local-caption.js: calcular SHA-256 do Blob original
e validar a resposta (versão, hash, duração declarada até 60 s, texto e tempos)
antes de resolver a promessa. load() permanece responsável pela comparação com
a duração do áudio decodificado antes da renderização. Não altera o áudio,
provedor, fallback, texto reconhecido, interface, checkout ou produção.
Novo teste node tests/local-caption-response.cjs: 7 casos aprovados, sem rede,
sem geração/síntese e sem repetir homologações existentes. node --check válido.
Próximo ponto EXATO: aguardar o FLUX finalizar, testar qualidade de imagens
9:16 do produto existente, depois recorte PNG e legendas locais. Confirmar
deploy e testes reais autenticados, inclusive isolamento. Só então medir
custo completo de vídeo de 10 s e configurar checkout. Main preservada.


### 23/12/2026 — Biblioteca: sessão oficial e proveniência das mídias
Enquanto FLUX continua em download (última evidência 2338/16437 MiB, não
repetir instalação), revisão do candidato encontrou risco de mídia sem marca
no DOM ser atribuída à conta seguinte, e token escolhido por busca genérica
em localStorage. Correção no candidato: nexora-saas.js expõe somente o estado
corrente da sessão para a biblioteca, época incrementada na mudança de
identidade (inclusive logout/reentrada), não no refresh normal de token.
media-library.js usa sessão oficial, limpa lista/total/avisos/contexto/fila
na transição, rejeita respostas e jobs de outra época, ignora consulta antiga,
não atribui mídia sem vínculo à conta atual. Marcação nos produtores FLUX 9:16
e Importar Vídeo (inclui reaplicação de legendas) no index.html, capturada
antes do processamento. Mantém as marcas existentes de recorte, Hero e vídeo
original. Creative Studio possui fluxo próprio de autenticação/upload.
Restrição deliberada: saídas antigas/recuperadas sem proveniência (inclusive
finalização/retomada V5 sem snapshot) não entram por varredura automática
nem botão salvar atual; download original continua. Validar fluxo de
retomada autenticada antes de recuperar esse autosave, sem atribuir por
presunção. A correção não esvazia todos os campos/caches privados de outros
módulos do Studio, nem invalida links assinados já emitidos até expirar.
Novo teste node --test tests/library-session-provenance.cjs: 9/9 passaram,
DOM, auth e rede simulados; node --check JS válido. Não substitui teste real
de duas contas no mesmo navegador, RLS, isolamento completo do projeto ou
deploy. Sem chamada paga, sem geração, sem alteração de provedor/checkout/
design/produção. PR #2 permanece draft; main preservada.
Próximo: conferir deploy real do candidato e isolamento/biblioteca no piloto;
quando FLUX verificado, Imagens 9:16 com produto existente, PNG, legendas;
somente depois custo completo do comercial de 10s e checkout.


### 23/12/2026 — Isolamento da publicação e fila sem disparo implícito
Durante download FLUX (último estado conhecido: acelerador 4 conexões,
prefixo 2338/16437 MiB preservado; não há prova de conclusão), auditoria do
módulo Publicar & Agendar identificou token escolhido por busca genérica,
criativo mais recente do IndexedDB sem filtro de proprietário, adoção de vídeo
DOM sem vínculo, rascunhos/conexões/fila mantidos após troca de conta, e botão
Atualizar disparando run-due (publicação de itens vencidos).
Correções no candidato: social-publisher.js consome sessão oficial de
nexora-saas.js, identidade + época; limpa mídia, URL local e formulários/SEO,
conexões, fila e estado ao trocar conta; filtra cache por proprietário e chave,
ignora leitura/consulta tardia e seleção superada; usa somente vídeo com
proveniência registrada ou arquivo/URL explicitamente selecionado, ou entrega
privada da Minha Biblioteca com vínculo e ID. media-library.js passa contexto
do produto e binding da sessão; nexora-saas.js notifica os dois módulos.
Upload e ações verificam a época antes e depois de respostas; pedidos já
aceitos pelo servidor antes do logout não são cancelados por esta mudança.
Não adota vídeo antigo sem marca nem armazena aviso OAuth privado; retorno
OAuth é associado à conta iniciadora e status confirma conexão. SEO usa apenas
contexto vinculado e campos próprios. O vídeo do Studio com vínculo, mas sem
ID de biblioteca, usa upload privado no momento de publicar/agendar, em vez de
reaproveitar URL externa implicitamente; armazenamento pode ter custo.
Atualizar agora só consulta status; não executa run-due. O endpoint e executor
cron existentes foram preservados; ausência de CRON_SECRET sinalizada na área
de agendamento, e existência da flag não prova cron ativo. Confirmar execução
autenticada em ambiente de teste antes de habilitar publicação comercial.
Testes novos: node --test tests/social-session-isolation.cjs, 11/11.
Fixture da regressão afetada nexora-schedule-ui.test.mjs adaptada à sessão
oficial: 4/4; total 15/15, rede/auth/DOM simulados. node --check nos 3 JS OK.
Sem publicação, conexão OAuth real, chamada de mídia/voz paga, alteração no
checkout, design ou produção. PR #2 draft, main preservada; deploy e validação
real de duas contas/RLS ainda pendentes. Não presumir conclusão do lançamento.
Próximo EXATO: conferir deploy candidato, verificar isolamento com duas contas
e status/cron sem publicação. Quando FLUX terminar com SHA verificado, iniciar
motor 8766 e usar Imagens 9:16 com produto original, avaliar fidelidade e tempo;
depois PNG e legendas locais. Locução paga original permanece intocada; validar
comercial de 10 s e custo real completo antes de precificar checkout.


### 23/12/2026 — Auditoria integrada em sete frentes, em paralelo ao FLUX
Auditoria completa documentada em [auditoria-integrada-2026-12-23.md](auditoria-integrada-2026-12-23.md). 13/13 blobs locais conferidos com HEAD 01a61f28a5a1273b770f5931b73297d1995ce1be; prévia pública referencia cinco scripts locais, porém não há confirmação de deploy do HEAD ou execução autenticada. Agendamento bloqueado no piloto e cron real não provado; risco de duplicação após sucesso remoto sem persistência. Admin: fallback de ajuste de créditos não atômico e grants/RLS reais pendentes; atenção a URLs externas e storage legado. Responsividade revisada no código; Chromium local indisponível, testes reais notebook/celular pendentes. Infra sob demanda proposta, não contratada. Planilha NEXORA-Custos-Video-10s.xlsx salva (Library libfile_3815e68bcc648191b11d93f02504fb7a), 13 custos pendentes, estimativa não é custo real, meta US$0,60, sem preços comerciais. Checkout BRL-only, revisão internacional documentada; não alterado. Nenhuma API paga, publicação, cobrança, voz, design, main ou produção alterada. Último download: 2338/16437 MiB preservados (não repetir). Próximo EXATO: corrigir P0 em candidato e verificar staging/deploy sem publicar; quando FLUX concluir com SHA, iniciar 8766 e testar imagens 9:16 produto original, PNG e legendas; preservar integralmente voz paga; medir comercial real 10s e só então checkout. Ler relatório integral, não só este checkpoint.


### 23/12/2026 — P0 publicação e ajuste administrativo, em paralelo ao FLUX
Código e testes no candidato, base 41f2b6a, PR #2. Relatório integral: [bloqueadores-criticos-2026-12-23.md](bloqueadores-criticos-2026-12-23.md). Claim irreversível, publicação imediata com ID idempotente, incerteza sem reenvio; cron sem segredo na URL. Ajuste admin RPC atômico sem REST, autorização exclusiva ADMIN_USER_IDS, aplicada também ao Creative Studio e guardas admin de geração, versões de assets atualizadas sem redesenhar. Testes mock novos 13/13, regressão privada 1/1, Creative Studio 2/2, UI imediata 2/2, 14 outros casos passaram na primeira rodada. SQL teste escrito, execução bloqueada pela ausência de PGlite/psql; migração, grants, admin IDs e deploy real não confirmados. Main e produção preservadas; nenhuma chamada paga, cobrança, publicação, alteração de voz ou preços. Próximo EXATO: verificar deploy candidato e ambiente staging isolado, configurar IDs, validar SQL/roles e cron sem publicar; FLUX quando SHA concluir → 8766 → Imagens 9:16 produto original, PNG BiRefNet e legenda local com voz paga original; depois comercial 10s, custo completo e checkout. Último download confirmado 2338/16437 MiB, não repetir. Ver relatório anterior das sete frentes e todas as pendências, não reiniciar.

**Confirmação posterior do deploy (23/12/2026):** código P0 commit `db0e7f0bacc70a6f0b8c8c808ca561534c04c310`, Cloudflare reportou Deploy successful no PR #2 draft, preview imutável https://84b932ff.nexora-ai-czd.pages.dev/; navegador recarregado na prévia de branch mostrou `nexora-saas.js?v=41` e `social-publisher.js?v=42`, landing carregada, sessão cloud sem autenticação. Main continua `7905b838ba37d2eff32a08099111482a00ae2d19`. Este registro é documental, não muda código. Sem acesso ao Supabase autenticado, plugin não conectado, SQL não aplicado; não há evidência de staging isolado ou ADMIN_USER_IDS configurado. Mantém-se próxima ação EXATA acima. Não pedir nova instalação FLUX ou repetir narração.

### 23/12/2026 — Ajuste pontual da proporção do preview Superprodução
Solicitação expressa do proprietário: iPhone completo, timeline existente e botão
Gerar Vídeo 9:16 Agora simultaneamente visíveis no notebook/desktop, sem rolar
internamente o painel inicial. Causa: moldura de 300px fixa + max-height e
overflow-y do card. Alteração somente em index.html (53 linhas CSS adicionadas),
escopo Superprodução. Moldura limitada a 270px, bezel reduzido mantendo tela
9:16; em desktop >=1081px e altura >=590px, card inicial flexível e palco
com container-type:size, calcula a largura pelo espaço vertical real (cqh);
header, timeline e CTA preservados. Em alturas menores a página rola normalmente;
resultado com controles de download adicionais mantém fluxo/rolagem próprios.
Não alterar página de apresentação, outros módulos, timeline decorativa,
eventos dos botões, vídeo exportado, vozes, créditos ou pipeline.
Validação: estrutura DOM e geometria matemática em 63 combinações de dimensões
e espaço ocupado passaram; não equivalem a screenshot/teste visual real.
Chromium local indisponível (binário ausente), sessão autenticada do notebook
não acessível. Proprietário deve conferir a prévia visual por atualização.
Commit de código `0a68812cc2df3f573c8aeb7b1a687ff0d6d51514`, Cloudflare
Deploy successful, preview imutável https://8d139419.nexora-ai-czd.pages.dev/.
PR #2 draft, main `7905b838ba37d2eff32a08099111482a00ae2d19` intocada.
Decisão do proprietário: somente UMA conta administrativa, identidade confirmada
privadamente (não registrar e-mail/UUID aqui), configurar ADMIN_USER_IDS com
o UUID único após confirmar staging isolado. Conta secundária sem privilégio;
configuração e migração não efetuadas. Manter foco original e próximo ponto
EXATO: conferir visual do preview, continuar FLUX (último estado conhecido
2338/16437 MiB; não reiniciar), após SHA homologar imagens, PNG, legendas com
voz paga original; validar P0 no staging e medir custo real 10s antes do checkout.
Nenhuma chamada de fornecedor, cobrança, geração, publicação ou mudança de main.

### 23/12/2026 20:50 BRT — iPhone aprovado e iluminação reativa global

O proprietário aprovou explicitamente o tamanho do iPhone, timeline e CTA na
Superprodução ("agora ficou perfeito"). Preservar integralmente essa geometria.
Solicitou a mesma luz ciano/violeta que acompanha o cursor em todo o site:
login, apresentação, Studio e respectivos módulos, menus, blocos internos,
botões, campos, Biblioteca, publicação, modais, rodapé e aviso de responsabilidade.
Implementado módulo compartilhado nexora-site-glow.js, carregado em index.html,
creative-intelligence.html, termos.html e privacidade.html. Mantidos os efeitos
originais do Liquid Glass onde já ativos; preenchimento/borda reativos nos demais
componentes pintados ou semânticos, inclusive os inseridos dinamicamente. Dois
overlays reutilizados, pointer-events:none, máximo de um RAF por atualização,
respeito à rolagem, opção reduzir movimento, touch sem hover e mídia sob o cursor
com somente borda. Não alterar design, dimensões, ações, idioma, conteúdo ou
motor de produção; menus nativos do navegador/SO não são estilizados pelo site.
Node --check e 8 testes de comportamento com DOM simulado passaram, incluindo
roteamento do cursor, avisos, elementos dinâmicos, mídia, clipping, touch,
redução de movimento, eventos e carregamento nas quatro páginas. Comparação
Git confirmou exclusivamente os quatro imports, script e teste. Ainda não é
homologação visual autenticada; Chromium local indisponível. Proprietário deve
conferir hover após Ctrl+F5 no notebook, inclusive nas páginas abaixo do fold.
Commit de código `80555a09fd09040c56c416e2a7ec60974eaacfef`; Cloudflare Deploy successful, prévia imutável
https://88e5f4c5.nexora-ai-czd.pages.dev/; alias candidato
https://nexora-release-candidate-202.nexora-ai-czd.pages.dev/. PR #2 draft.
Produção/main intacta. Nenhum custo, chamada paga, nova geração, alteração
nas vozes, preços/checkout, banco ou permissões administrativas.
Próxima ação EXATA: conferir iluminação global e prosseguir com FLUX no notebook
(último estado informado: acelerador de 4 conexões preservou 2338 MiB de 16437 MiB;
sem confirmação de conclusão). Após verificação SHA, homologar criação de imagens,
PNG e legendas usando a narração paga original; seguir bloqueadores P0 e custo
real do vídeo 10 s antes do checkout. Não reiniciar instalações nem testes aceitos.


### 23/12/2026 — Apresentação: iPhone alinhado e iluminação mais suave

- Solicitação do usuário: reduzir ligeiramente o iPhone da apresentação e alinhar a base à borda inferior dos botões CONHEÇA A PLATAFORMA e Ver Demo de 10s; suavizar a iluminação reativa em todo o site.
- Implementado: moldura da apresentação de 300 para 275 px (−8,33%), mantendo proporção; alinhamento inferior no desktop (a partir de 901 px), empilhamento mobile preservado. Studio e dimensão anteriormente aprovada de seu iPhone não alterados.
- Intensidade do efeito reativo ao cursor reduzida em aproximadamente 25% nos estilos e na camada global; iluminação permanente, cores, animações, mídia e estados de foco preservados.
- Validação: 10/10 testes automatizados passaram. No navegador público da prévia publicada, viewport aproximado 1357 × 936, a base da moldura e de ambos os CTAs foi medida em 699,15625 px, diferença zero. Studio autenticado e mobile não retestados nesta alteração.
- Commit de código: 49d255e1cf555581e0b7e188374484a762087651. Cloudflare Pages confirmou publicação da prévia https://ad66deae.nexora-ai-czd.pages.dev/ na branch candidata nexora-release-candidate-20261222; main/produção preservadas. Nenhuma alteração à narração, aos motores ou aos custos.
- Retomada técnica: confirmar término e integridade do download FLUX (último progresso conhecido: prefixo de 2338 MiB preservado de 16437 MiB, acelerador de quatro conexões). Após verificação SHA-256, prosseguir com testes de imagens 9:16, recorte PNG transparente e sincronização de legendas utilizando a narração paga original. Continuar auditoria dos bloqueadores críticos e aferição do custo real de vídeo de 10 segundos antes de definir checkout/preços. Não repetir etapas aprovadas.


### 23/12/2026 — Vitrine compactada e comparativo de perfumaria

- Pedido final de design: reduzir o bloco Antes vs. Depois; substituir apenas o relógio duplicado do comparador por duas imagens geradas pelo ChatGPT de um perfume árabe sofisticado. Relógio grande, headphone e modelador da galeria direita preservados.
- Imagens ilustrativas criadas para este pedido (não são resultados homologados do motor NEXORA): ZAYR Oud Amber, conceito de frasco; foto simples neutra e edição cinematográfica âmbar/dourada com a mesma referência. Assets WebP 720×1280 no repositório: showcase/perfume-antes.webp (48.868 bytes) e showcase/perfume-depois.webp (72.640 bytes). Manifesto atualizado, nota de exemplo gerado por IA visível nos três idiomas; sem seletor redundante de nicho único. Arquivos antigos preservados no histórico; relógio retirado somente do comparador.
- Layout escopado ao bloco da apresentação: max-width 1140 px, comparador 320 px (antes 390 px), grid responsivo empilhado até 760 px, galeria em uma coluna até 560 px. Ajuste final de tipografia nos dois cards menores para evitar quebra de palavra. Não mexer no iPhone aprovado, no brilho já suavizado, nas outras seções ou no Studio.
- Commit inicial 468c80e122d1f043e2eabd0401ff6798428e9787 confirmado no alias candidato em navegador público: viewport 1363×936, bloco 1140×744,22 px, comparador 320×568,875; ambas imagens decodificadas 720×1280; slider 50→51% com clip atualizado e retorno a 50%. Complemento no commit deste registro: ajuste de tipografia e grid mobile. 13/13 testes automatizados (10 anteriores + 3 de vitrine) passaram após complemento. Validação mobile física e autenticada ainda pendente. Não é teste dos motores gratuitos, nenhum fornecedor pago da NEXORA acionado. PR #2 draft, main/produção preservadas.
- Próxima ação EXATA: confirmar conclusão e integridade FLUX no notebook; homologar imagens 9:16, PNG e legendas com narração paga original. Continuar bloqueadores críticos e aferição de custo real do comercial de 10s antes de precificar. Não repetir design aprovado sem solicitação.

- Confirmação visual final: commit 38c620d3e67e17ebf87ba3282c680cbb9bb3d8db publicado no alias candidato, import CSS v70 constatado em navegador. Captura live mostrou bloco inteiro, perfume alinhado, textos menores legíveis e TRANSFORMAÇÃO sem quebra indevida; 720×1280 de ambas as imagens e slider 50% confirmados. Teste desktop público, não homologação mobile/Studio. Main permanece 7905b838ba37d2eff32a08099111482a00ae2d19.


### 23/12/2026 — Substituição de duas demos e controles do iPhone da apresentação

- Pedido: substituir SOMENTE os comerciais exibidos do mini game/acessórios (demo-1) e relógio na maleta com fumaça (demo-2), pelos dois MP4 enviados pelo proprietário; manter os três demais (demo-3 relógio, demo-4 magnésio, demo-5 brinquedo). Arquivos recebidos, inspecionados por quadros e ffprobe: VIDEO MINI GAME.mp4 e gemini_generated_video_94f52955.mp4, 720×1280, H.264/AAC, ~10,03 s. Para a vitrine de 275 px, codificados em 432×768 como as demais demos, H.264/AAC, 10,026 s; preservado áudio fornecido, sem nova geração. 891.427 e 1.029.096 bytes. Novas capas extraídas dos próprios MP4. Assets versionados demo-1-v2/demo-2-v2 e poster-1-v2/poster-2-v2; miniatura secundária usa novo demo-1. Os arquivos anteriores ficam no histórico, não entram na sequência. Sincronia do fundo de relógio permanece apenas para demo-3.
- Causa encontrada: regra legada .nx-mock com pointer-events:none!important bloqueava os controles da nova moldura. Correção escopada ao iPhone da apresentação (CSS v71), controles acessíveis, sem modificar a geometria aprovada; JS v74 preserva preferência de som entre trocas, permite trocar com botão ↻ e replay com Ver Demo de 10s, evita corridas do buffer e mantém somente vídeo ativo audível. Silencioso no primeiro autoplay; se navegador bloquear autoplay audível, fallback silencioso com ícone atualizado.
- Validação preliminar: node --check passou, ffprobe e SHA dos sete blobs conferidos. Chromium local indisponível (binário ausente), portanto validação real deve ocorrer no alias candidato após publicação. Nenhum custo, mudança de layout, narração/vozes, motores, preços, banco, permissões ou main/produção.
- Próxima ação EXATA: testar botões, troca dos cinco clipes e persistência do som no navegador público do alias candidato; proprietário conferir no notebook autenticado com Ctrl+F5. Depois confirmar término e integridade FLUX e seguir homologação dos motores de imagens 9:16, PNG e legendas com narração original. Não repetir ajustes de design aceitos.

- Confirmação em navegador público no alias candidato: commit de código `7a4d45c953ebcd7da613b0bed86ef355cd050914`; imports CSS v71 e JS v74 efetivamente servidos. Clique real de volume: muted true→false, ícone 🔇→🔊, botão e ↻ com hit-test positivo. Trocas reais confirmaram os cinco arquivos, incluindo demo-1-v2.mp4 e demo-2-v2.mp4 (ambos 10,026 s e reprodução ativa); mantido som nas trocas, mudo persistiu após outro clique de troca. Ver Demo de 10s reiniciou de 6,65 s para 0,11 s com som. Transição AUTOMÁTICA demo-3→demo-4 confirmou som ativo, buffer anterior mudo. Miniatura secundária usa demo-1-v2. Geometria preservada: 275 px, base da moldura e ambos CTAs coincidem em 699,15625 px. Sem fontes antigas 1/2 ativas. PR #2 draft, main confirmada 7905b838ba37d2eff32a08099111482a00ae2d19. Teste desktop público; não aferição acústica física do notebook, não validação Safari/mobile nem área autenticada. Próxima ação: após Ctrl+F5 no notebook, conferir som e próximos vídeos; na sequência retornar à homologação técnica do FLUX, PNG e legendas sem mudar as vozes originais.


### 23/12/2026 — PUBLICAÇÃO OFICIAL AUTORIZADA e encerramento do dia

**Decisão do proprietário:** publicar as correções de hoje no site oficial e guardar toda a conversa/produção para continuar amanhã, 24/12/2026. A ordem substitui a proibição anterior de promover main APENAS para as correções comprovadas de interface. O lançamento comercial permanece NO-GO até homologação dos bloqueadores; nada foi liberado para cobrança, novas chaves, migração ou publicação social.

- Produção: https://nexora-ai-czd.pages.dev/ ; main anterior `7905b838ba37d2eff32a08099111482a00ae2d19` (ponto de recuperação) → `820ede16fc3772381fa8339029b5474833299145`. Compare main/head confirmou identical/0 divergência e index v71. Commit único, derivado da main intacta; não foi mergeado o PR candidato #2. Git confirmou 17 arquivos: index.html, HTML de Creative Studio e páginas legais, CSS/JS de apresentação/login/iluminação, i18n e seis assets de mídia mais manifesto. Index da main com bloco CSS da Superprodução e imports visuais; reversão comprovou igualdade exata ao index anterior. Backend functions/, migrations, SaaS, V5, mídia/biblioteca, social, créditos, vozes e checkout permanecem na versão de produção anterior. Candidato continua separado e draft, não promover integralmente nem fazer merge cego; main agora diverge por release visual. Conciliar cuidadosamente futuramente, preservar ambas as linhas.
- Entrega: moldura Superprodução ajustada (CSS aprovado pelo proprietário), iluminação reativa global suavizada 25%, login e páginas legais com efeito, iPhone da apresentação de 275 px com base alinhada CTA, vitrine antes/depois compacta com imagens ilustrativas perfume árabe, relógio grande e demais cards intactos, duas demonstrações substituídas, controles volume/↻/replay e preferência sonora. Narração original NÃO alterada. NENHUMA geração paga ou nova cobrança.
- Validação: 13/13 testes de glow e vitrine em código idêntico ao release; Node --check nos scripts. Navegador público do site OFICIAL verificou CSS v68/v71, login v5, skin JS v74, glow v2, bloco CSS Superprodução presente, V5 v36 e SaaS v40 originais. Imagens 720×1280 decodificadas, base de iPhone/CTAs 699,15625 px, largura 275. Reprodução de demo-2-v2 (10,026s) e troca para demo-1-v2 observadas, estado de áudio ativado, reinício com som, botão mudo testado após fechar o modal de login da versão oficial. O modal antigo apareceu na sessão pública e inicialmente interceptou cliques; fechá-lo restaurou hit-test verdadeiro de ambos. NÃO foi alterado nem homologado o fluxo de autenticação em produção, nem testado fisicamente notebook/celular ou Studio autenticado. Comparador perfume é ilustração, não resultado homologado FLUX.
- NÃO promovidos: motores locais FLUX, BiRefNet, OCR, Faster-Whisper e integração gratuita não homologada; isolamento de sessão, biblioteca/publicação, P0 admin/cron/pagamento/jobs, gates piloto, reservas e SQL dependem de staging, configuração admin única, testes de duas contas/RLS/rate limit, migração/Stripe sandbox. Não misturar esses recursos com ajuste visual. Manter correções acumuladas no candidato. Sem lançamento comercial, preços definitivos ou alteração de cobrança.
- **Próxima ação EXATA amanhã, 24/12/2026:** (1) Confirmar no notebook Ctrl+F5 do site oficial, sem refazer design; trabalhar no candidato para pendências. Ver estado atual acelerador FLUX e SHA-256; última evidência conhecida 2338/16437 MiB preservados, 4 conexões; ComfyUI íntegro e CUDA RTX 4050 Laptop 6 GiB, RAM 32 GB, 237 GB livres antes do download; BiRefNet, OCR e Faster-Whisper já instalados. Não baixar novamente. (2) Após SHA, iniciar motor local 8766, testar IMAGENS 9:16 do produto existente, depois PNG transparente e legendas localmente com a mesma narração paga original; não trocar vozes nem fazer síntese paga sem teto específico autorizado. (3) Homologar comercial 10s 1080×1920/30 FPS, qualidade, tempo, sincronismo, fidelidade, custo integral incluindo infra; meta <= US$0,60. (4) Continuar P0 em staging isolado, admin exclusivo indicado pelo proprietário, RLS, cron idempotente, publicação, recuperação, segurança, checkout internacional só após custo validado. (5) Validar notebook antes de celular, PT/EN/ES e redes; lançamento 01/01/2027 depende de GO final. Não usar computador pessoal como servidor comercial sem decidir arquitetura e custo. Não afirmar download finalizado sem evidência.
- Registro cumulativo: AGENTS.md + CONTINUIDADE.md + docs/COMANDO-MESTRE-RETOMADA.md + auditorias integradas e histórico da Library. Vídeos originais, imagens, instaladores e planilha de custos continuam na Library. O comando mestre privado incorpora o histórico anterior e checkpoint integral; não é exportação automática literal do chat/arquivos privados; recuperar conversa/anexos referenciados quando necessário.


## Checkpoint 24/12/2026 — homologação local, correção de cenários e composição (candidato)

- Evidências do notebook: download FLUX completo (16.437 MiB, SHA-256 conferido); RTX 4050 com 6 GiB VRAM, CUDA detectada; serviço local de imagem 127.0.0.1:8766 iniciado. Erro inicial 8765 era serviço de recorte ausente, resolvido com BiRefNet iniciado. Transferência da foto do Studio, recorte transparente em 22,91 s e devolução/aplicação de PNG concluídas; resultado visual preliminar positivo. Não repetir o recorte já feito.
- Primeiro cenário FLUX retornou em 199,9 s, 576×1024, composição PNG 1080×1920 com produto original; saldo visível permaneceu 20 créditos. Qualidade comercial ainda NÃO aprovada: relógio aparenta flutuar, objeto estranho atrás, iluminação pouco integrada, prompt com gênero undefined e mistura de luz/superfície aleatória. Resolução do cenário é ampliada, não nativa Full HD.
- Correção: preservar genre nos 105 modelos; construir prompt a partir do estilo, superfície e luz selecionados, pedindo plano livre, sem objetos, com área de apoio. Composição preserva proporção e não recolore o produto, alinha base na altura de apoio, estima contato por alpha e desenha sombras atrás do original. Não garante encaixe físico/iluminação ou ausência de objetos gerados; exigir revisão visual. Cache-bust do JS local v2. Sem alteração no Python instalado, na voz, no backend, no banco, no checkout ou na main.
- Testes locais: node --check nexora-local-flux.js; node tests/local-flux.cjs (105 prompts textuais distintos, 49 geometrias, máscara, sombras, caminho sem API paga e sintaxe inline); node tests/local-cut-integration.cjs (6 integridades + 13 guardas); node tests/release-gate.cjs (14/14). free-studio-integration.cjs falha na asserção antiga de sequência imediata mainCaptionPreflight no btnBuild; a regex já não casa no index remoto anterior; verificar separadamente na homologação de montagem, sem confundir com a correção FLUX. Não houve geração remota nem pedido pago nesta correção.
- Próxima ação EXATA: confirmar publicação da candidata e, no notebook, guardar/reutilizar o PNG transparente já aprovado, atualizar a candidata com Ctrl+F5 e gerar UM cenário selecionado (por exemplo estúdio macro grafite), avaliar apoio, fidelidade, iluminação, ausência de objetos e medir tempo. Manter os terminais 8765/8766 abertos. Se qualidade aprovada, medir e otimizar latência local (ComfyUI inicia/encerra por geração; investigar persistência com limite de VRAM), depois homologar legendas locais com narração atual sem alteração. Não migrar banco, liberar pagamentos, publicar redes ou mesclar candidato para main. Lançamento comercial segue NO-GO.


## Checkpoint 24/12/2026 — V3 editor de composição reutilizável (candidato)

- Teste real V2 no notebook: acionamento incorreto do Hero PNG legado resultou em HTTP 423 (trava de homologação funcionou, saldo visível 20). Orientado usar botão Imagem 9:16 Local. Cenário #81 Estúdio Macro Grafite retornou em 173,9 s versus 199,9 s anterior (-13%, cenários diferentes; não prova melhora do motor). PNG 1080×1920 composto de fundo 576×1024 e recorte original, visualmente fiel, mas base do relógio sobreposta à face frontal do pedestal e luz insuficiente. Nota visual preliminar 7,7/10, qualidade premium NÃO homologada. Nenhuma evidência de alteração do saldo. Candidato V2 3e094e0 publicado e conferido.
- V3: analisar contraste horizontal da imagem para sugerir ponto de apoio (heurística, fallback 67,5%); clique na superfície do cenário sem produto para escolher altura e centro horizontal e controles manuais acessíveis para apoio, X, tamanho, sombra, brilho do cenário e luz suave de separação ao fundo. Não recolorir, não recriar e não ampliar acima dos pixels originais do produto. Ajustes em canvas usando bitmaps decodificados em memória; nenhum novo FLUX nem encode a cada ajuste. Exportar explicitamente PNG 1080×1920, registrar somente versão exportada na biblioteca autenticada vinculada à sessão. Descartar composição se fonte/conta/modo mudar. Baixar cenário separadamente e importá-lo como PNG 9:16 para reutilização, sem chamada de geração; não persistir automaticamente os fundos. V2 não guardava o fundo separado e fecha a janela local, portanto se ele não estiver salvo será necessária uma única nova geração. Não reinstalar nada.
- Código `nexora-local-flux.js` v3 e `index.html`, testes `tests/local-flux.cjs` (105 prompts, geometria limitada, sugestão de apoio, renderizador e eventos simulados, exportação e troca de sessão), `tests/local-cut-integration.cjs` (6+13 guardas) e `tests/release-gate.cjs` (14/14) aprovados. Teste de navegador real `tests/local-flux-editor.cjs` preparado, mas Chromium executável ausente deste ambiente; NÃO considerar UI real homologada até teste notebook. Heurística não garante suporte/relighting fisicamente correto. Não alterar main, banco, pagamentos, narração ou instaladores.
- Latência: mecanismo atual relança ComfyUI a cada pedido, inclui inicialização, carregamento do modelo, inferência 4 passos e CPU VAE. Saída temporária apagada após geração. Reuso e ajustes em memória eliminam geração repetida; tempo da primeira geração não foi reduzido tecnicamente. Não manter modelo residente sem medir VRAM/RAM e convivência com BiRefNet/Faster-Whisper. Próximo benchmark com log local antes de alterar Python.
- Próxima ação EXATA: confirmar publicação V3; guardar PNG recortado, atualizar candidato Ctrl+F5; importar cenário PNG salvo se houver, caso contrário gerar UMA vez #81. Clicar Marcar apoio no cenário e tocar na parte de cima do pedestal, ajustar tamanho, sombra e luz de separação; conferir PNG final e baixar também cenário para não gerar novamente. Após validação visual, preservar os resultados, medir latência/recursos e seguir homologação de legenda com voz atual sem gasto não autorizado. Main segue inalterada, lançamento comercial NO-GO.

### 24/12/2026 — Reteste real V3 e acabamento V4

- V3 commit 5954b6f54fe9bb0dceb3c7446b8247c0c08dba85, Cloudflare success; preview
  imutável https://3529f6b5.nexora-ai-czd.pages.dev/ e alias candidato confirmados.
  Proprietário autenticado: às 09:20 painel real com apoio sugerido 61,8%, centro
  50%, tamanho/sombra 100%, imagem sobre o pedestal; às 09:26 luz 120% e
  separação 40%, saldo visível 20. Às 09:28 enviou os dois arquivos: composição
  1080×1920 e cenário 576×1024 apresentados pelo chat como WebP; não confirmar
  contêiner PNG original com esses anexos. Exportação funcionou na prática;
  não houve nova geração para ajustar luz. Fundo separado guardado pelo dono;
  reutilização efetiva após recarregar ainda a testar. Nota visual 8,7/10 em
  tamanho integral (halo claro nas bordas, nitidez limitada, sombras densas).
  Usuário explicitamente NÃO aprovou avançar antes de buscar pelo menos 9,5/10.
- V4: acabamento reversível no mesmo editor, pelo navegador, sem modelo/API:
  redução conservadora de resíduos neutros claros SOMENTE em alfa parcial
  conectado a interior opaco, preserva pixels opacos de contorno; realce de
  microcontraste de luminância SOMENTE no interior opaco, delta limitado a
  10 níveis; luz neutra moderada de sombra interior, sem alterar geometria,
  inventar texturas ou reconstruir o produto. Delta de canal comum limitado
  para evitar clipping. Original imutável, efeito zero restaura pixels
  originais; controles limpeza de halo, nitidez de detalhes, luz suave do
  produto e comparação antes/depois do acabamento com o mesmo cenário.
  Padrões 65%, 55%, 12%; luz ambiente 120%, separação 40%. Processamento
  limitado a no máximo 902×1320 na camada de acabamento sem ampliar produto;
  canvas em memória, cache por ajuste, sem nova inferência, sem envio antes
  da exportação explícita. Não afirmar que recupera detalhe inexistente ou
  que funciona igualmente em vidro/transparência; revisar manualmente.
- Testes: tests/local-flux-finish.cjs (máscara sintética: halo parcial, borda
  cromática/detalhe isolado, furos, geometria opaca, limites de nitidez/luz,
  preservação de diferenças RGB, reversibilidade e fonte intacta) passou.
  tests/local-flux.cjs com eventos do comparador e controles passou; 105
  prompts/geometrias/sem nova inferência; 6+13 guardas de recorte e 14 gates
  passaram. Browser Chromium local ainda indisponível; não afirmar 9,5/10
  ou homologação real V4 sem a nova exportação do proprietário. Nenhum novo
  ativo gerado, custo/API, mudança de voz, produção/main, banco ou pagamento.
- Próxima ação EXATA: confirmar deploy candidato V4, Ctrl+F5, usar PNG do
  relógio e o cenário que o proprietário já salvou via Reutilizar cenário
  PNG 9:16; testar comparação e exportar uma vez, sem reiniciar o FLUX.
  Avaliar imagem integral com critérios de borda, nitidez, apoio, iluminação
  e fidelidade. Se a fonte estiver desfocada, pedir imagem original mais nítida
  em vez de inventar textura; só avançar para legenda após aprovação do dono.
  Main 820ede16fc3772381fa8339029b5474833299145 preservada; lançamento NO-GO.

### 24/12 — V4.1: reaproveitamento explícito do cenário
- Evidência do proprietário: após tentar reutilizar, abriu-se uma nova janela
  FLUX e o campo dizia "Nenhum arquivo escolhido". Código anterior apagava
  seleção e o CTA principal sempre chamava runLocalFlux() sem cenário.
  Não é possível afirmar qual clique disparou a geração só pela captura.
- Corrigido no candidato: área de reutilização agora acima do catálogo,
  arquivo permanece selecionado e identificado; selecionar não processa.
  Ação "Aplicar cenário salvo (sem FLUX)" abre editor diretamente; CTA
  principal respeita seleção. Remover arquivo é ação explícita; só então
  aparece "Gerar NOVO cenário no FLUX". Caminhos separados, arquivo ausente,
  inválido ou sessão trocada nunca dá fallback para inferência. Mantido PNG
  até 12 MB, verificação da referência/sessão e exportação explícita.
- Regressões: local-flux-reuse.cjs executa os handlers com DOM simulado,
  verifica zero solicitações FLUX em seleção, aplicação, reaplicação,
  formato inválido e sessão trocada; geração só após remover seleção.
  local-flux.cjs, local-flux-finish.cjs e release-gate.cjs (14/14) passaram.
  Não houve nova geração real, API paga, mudança em voz, banco ou main.
- Próximo: confirmar deploy do candidato; Ctrl+F5, PNG transparente aprovado,
  selecionar nexora-cenario.png no bloco 02 e clicar "Aplicar cenário salvo
  (sem FLUX)". Revisar acabamento V4 no notebook e exportação integral.
  Meta visual pelo menos 9,5/10 ainda pendente; não avançar às legendas.
  Proprietário solicitou melhoria da navegação geral depois; registrar
  como pendência, sem redesenhar apresentação/login aprovados.

### 24/12 — V5: acabamento fotográfico, meta de qualidade 10/10
- Evidência V4.1: proprietário carregou nexora-cenario.png, aplicou sem FLUX,
  exportou o relógio em 9:16 e manteve 20 créditos. Avaliação visual anterior
  8,6/10 (halo de recorte, luz pouco integrada, nitidez e apoio). Solicitada
  meta 10/10 visando ao menos 9,5; não confundir meta com garantia.
- V5 no candidato: tratamento da contaminação neutra quase opaca apenas
  na faixa externa conectada, com rampa de alfa e interior consistente;
  alfa opaco não muda. Nitidez local de duas escalas, curva de contraste
  limitada e ajuste de luminância conforme leitura do cenário. Sombra
  direcional suave e sombras concentradas em pontos reais de apoio da máscara.
  Reduzido halo do fundo. Acabamento automático por padrão: tamanho 90%,
  sombra 105%, luz 110%, separação 10%, halo 85%, detalhe 75%, preenchimento
  18% e integração 80%. Controle de integração e comparador reversível.
  Valores heurísticos; acabamento altera luminância, não inventa textura,
  perspectiva nem detalhes; transparências complexas exigem revisão.
- Testes local-flux-premium.cjs, local-flux-finish.cjs, local-flux.cjs,
  local-flux-reuse.cjs e release-gate.cjs (14/14) passaram. Renderização
  em canvas nativo com três recortes existentes (Relogio-Original,
  Referencia-Relogio-Depois e Fone) e cenário salvo 576x1024; saída 1080x1920;
  zero alteração de alfa nos pixels opacos dos três (1.184.423, 269.897 e
  265.337 pixels), sem novo FLUX, API paga ou geração de novos ativos.
  Chromium local indisponível; nova exportação real no notebook é gate visual.
  Main verificada idêntica a 820ede16fc3772381fa8339029b5474833299145.
- Próximo: confirmar deploy candidato V5; Ctrl+F5; reutilizar PNG transparente
  aprovado + nexora-cenario.png; clicar Aplicar cenário salvo (sem FLUX),
  manter novos padrões, baixar PNG 9:16 e avaliar. Se não atingir padrão
  desejado, distinguir limite da fonte e necessidade de ajustes adicionais.
  Sem repetir inferência; após aprovação, corrigir navegação e continuar
  homologação funcional. Produção, banco, créditos, APIs pagas e vozes
  preservados; lançamento ainda NO-GO.

### 24/12 — Recorte Premium V6: corrigir branco no próprio PNG
- Proprietário exportou V5 no notebook, manteve 20 créditos e enviou o
  resultado em 1080x1920 (anexo convertido pelo chat em WebP). Avaliação
  visual subjetiva 8,8/10; meta 9,5 ainda NÃO aprovada. Solicitou atacar
  a causa na origem do PNG, não repetir filtros de composição. Confirmado
  no motor anterior: só multiplicava alfa pelo mask BiRefNet, preservando
  inclusive RGB do fundo branco misturado à borda.
- V6: mesmo BiRefNet-General-Lite CPU e SHA dos pesos; novo cut_finish.py
  estima fundo branco/neutro (amostras locais de alfa baixo) e interior
  sólido estável em raios opostos, verifica ajuste ao modelo de mistura
  de cores e remove contaminação RGB apenas em rampa validada. Correção
  alfa só para baixo, redução de até 45 níveis em faixa quase opaca de
  no máximo 3 pixels junto à transição, preservação byte a byte do RGB
  que continua opaco; sem erosão global, textura inventada ou ampliação.
  Limpa poeira de alfa 1–7 apenas em região branca uniforme e sem detalhe.
  Conservador para fundo escuro/colorido, materiais brancos/ambíguos,
  input com transparência existente e máscaras complexas. Não promete
  eliminar cada halo em qualquer fundo. Limita busca e quantidade de
  candidatos. UI local V6 com inspeção em transparência/preto/branco;
  mensagens de status corrigidas e health cutVersion 6.0.
- Regressão com máscaras reais já existentes, sem inferência nova:
  relógio original, na faixa parcial modificada, brilho médio sobre
  preto 54,55 → 20,86 (aprox. 62% menor; não é uma nota de qualidade);
  39.204 pixels alterados, 6.195 passaram de quase opaco a parcial,
  perda de massa alfa <1%; gate do Studio em canvas nativo conferiu
  1.178.228 pixels opacos, zero mudanças RGB, 912.652 transparentes.
  Referência vermelha e fone de fundo escuro permaneceram idênticos.
  Tempo extra do pós-processamento medido no ambiente de teste ~3,5 s
  no relógio, não promessa de tempo no notebook. Testes sintéticos:
  mistura branca, produto branco, fundo escuro, transparência já existente,
  poeira e limites; contratos recorte, caption, fidelidade e release 14/14
  passaram. Modelo ONNX não instalado neste executor; sem nova inferência,
  revisão real no Windows pendente. Comparativo interno com os recortes
  existentes sobre preto/branco conferido, não publicado como novo ativo.
- ZIP local-background/NEXORA-Recorte-Local.zip reconstruído sem pesos,
  mesmas dependências e instalador. Site candidato pilot-background.html
  link V6 e instruções de atualizar pasta existente. Nenhuma alteração
  em FLUX 8766, vozes, créditos, produção/main, banco, checkout ou publicação.
  Próximo EXATO: confirmar deploy candidato. Proprietário encerra apenas
  terminal 8765, baixa ZIP V6, extrai na MESMA pasta da instalação antiga,
  substitui arquivos sem apagar models/.venv e inicia cmd. Confere título
  V6, recorta de novo a foto ORIGINAL (não usar PNG antigo), inspeciona preto
  e branco, envia ao Studio e reaplica cenário salvo sem FLUX. Avaliar
  exportação antes de aprovação visual; depois simplificar navegação.

### 24/12 — Recorte Premium V7: proteger mostrador e acabamento alfa
- Evidência privada enviada pelo proprietário após instalação V6: WebP com
  alfa real 1089x1920 (conversão do anexo), contorno visual irregular e dois
  vazamentos dentro do mostrador. Comparação com referência e máscara reais
  existentes: os vazamentos precediam V6, 2.844 pixels internos com alfa <128
  em duas regiões que na fonte são escuras/coloridas, não fundo branco.
  V6 NÃO aprovada para a meta visual 9,5. Não confundir compressão do anexo
  com fidelidade RGB do PNG original; não afirmar perfeição do contorno.
- V7: somente fonte originalmente opaca com perímetro predominantemente
  branco/neutro permite restauração de pequenos componentes fechados de
  alfa baixo; conectividade 8, tamanho limitado, cor contrastante e ausência
  de branco real. Restaura alfa 254 com RGB da própria fonte, nunca recria
  textura. Aberturas reais brancas, fundo conectado, fundo escuro/colorido,
  casos ambíguos/complexos ou transparência original preservados. A correção
  descendente de alfa da limpeza V6 passa por média espacial limitada (.75px)
  apenas nos pixels com correção validada, sem erosão global nem aumento
  de alfa acima do modelo (exceto componentes internos restaurados).
- Testes com máscaras reais anteriores: 5.293 pixels do componente interno
  restaurados no total, incluindo 2.844 previamente abaixo de alfa 128;
  RGB original exato nos restaurados e em todos os retidos opacos. Faixa
  parcial modificada sobre preto 54,55 → 20,93; 44.497 pixels modificados,
  6.195 transições quase opacas; perda de massa alfa <1%. Referência vermelha
  e fone de fundo escuro idênticos. Tempo de pós-processamento ~3,2 s neste
  executor, sem inferência ONNX. Testes sintéticos de vazado branco real,
  detalhe escuro, abertura conectada, fundo colorido, limites e regressões
  V6 passaram; contratos recorte/legendas/fidelidade e release 14/14 passaram.
  Limitação: material translúcido/fundo complexo necessita revisão; o algoritmo
  é conservador e não certifica qualidade universal ou 9,5/10.
- ZIP local atualizado com os mesmos pesos/dependências (não inclusos).
  Não alterar FLUX, narração, banco, checkout, produção/main ou créditos.
  Próximo EXATO: fechar somente motor 8765, extrair V7 sobre instalação
  existente, manter models/.venv, iniciar cmd, selecionar foto ORIGINAL,
  recortar uma vez, conferir mostrador e bordas em fundos preto/branco.
  Baixar o novo PNG e reaplicar cenário salvo sem FLUX após aprovação.
  Não avançar a legendas/lançamento antes da revisão real. Navegação pendente.

### 24/12 — Composição: acabamento no tamanho final e navegação simplificada
- Proprietário instalou o recorte V7 e enviou o novo recorte e a composição
  real com cenário salvo. Mostrador sem os dois vazamentos visíveis do V6,
  fluxo de reaplicação sem FLUX confirmado e saldo exibido 20. A imagem
  ainda não comprovava a meta visual 9,5/10. Preservar V7; sem novo download
  de modelo, sem repetir inferência ou gerar outro cenário.
- Compositor: aplica acabamento no tamanho efetivo do produto dentro dos
  1080×1920, sem segunda reamostragem. Contraste multiescala limitado às
  regiões opacas, proteção de detalhes pequenos/ruído/altas luzes/pretos e
  da transparência; compensação adaptativa moderada de tons escuros,
  usando o mesmo deslocamento inteiro nos três canais. Sem reconstrução
  generativa. Limpeza extra de halo desativada por padrão (V7 já recorta);
  opcional e reversível. Comparação com original permanece disponível.
- Navegação: download final e download do cenário acima da prévia; apoio
  e tamanho visíveis; parâmetros secundários em Ajustes avançados. Catálogo
  de 105 opções oculto enquanto cenário salvo estiver selecionado, retorna
  ao remover o arquivo. Sem mudança no fluxo de segurança.
- Testes locais: acabamento com alfa exato por padrão, invariância das
  diferenças RGB, delta limitado, ruído, furos e geometria; contratos de
  cenários/geometria, acabamento anterior, reuso e release 14/14 passaram.
  Regressão visual privada em canvas nativo com a referência, máscara
  anterior tratada por V7 e cenário existente, sem nova inferência:
  PNG 1080×1920, melhora discreta, não certifica nota 9,5 nem restaura
  resolução ausente na fonte. Teste Chromium real não executado por
  ausência do binário neste executor; validação no notebook pendente.
- Próxima ação: confirmar deploy candidato; recarregar página de homologação
  no notebook, carregar o PNG V7 já aprovado e cenário salvo, clicar
  Aplicar cenário salvo (sem FLUX), conferir acabamento e exportar por
  Baixar PNG 9:16 acima da prévia. Não reinstalar motores; não reprocessar
  em FLUX. Sem mudança em produção/main, créditos, checkout ou narração.

### 24/12 — Preservação da fonte original + triagem de qualidade da imagem
- Commit anterior 3a06c47554da0f3023ae8b925c8cddda57b424f6:
  Cloudflare confirmou deploy candidato, PR #2 draft aberto sem merge.
  Proprietário enviou a exportação real após a atualização, avaliação
  visual subjetiva 9,2/10, melhora discreta; meta 9,5 ainda não demonstrada.
- Causa adicional encontrada na auditoria do código: optimizeUpload limitava
  todas as fotos a 1280 px, mesmo PNG V7. No fluxo local Imagens 9:16 e Remover
  Fundo, manter bytes PNG/JPG e WebP opaco originais dentro dos limites
  (12 MP, até 5 MB para foto opaca; PNG transparente até 12 MB). WebP com
  transparência converte a PNG nas dimensões originais. Acima dos limites,
  informar erro explícito, não reduzir silenciosamente nem substituir produto
  anterior. Fluxo de vídeo conserva otimização anterior, corrigindo apenas
  ampliação acidental de arquivos pequenos. Importação assíncrona verifica
  seleção, modo e sessão. Não reinstalar ou alterar BiRefNet V7/FLUX.
- Medição na referência V7 de QA existente (1089×1920): área útil 1028×1626;
  redução antiga simulada para 726×1280 deixou aproximadamente 685–686×1084,
  perda de cerca de 55% dos pixels úteis da fonte. Preservação evita essa
  perda antecipada, NÃO equivale a recuperar a definição inexistente ou
  a uma melhoria proporcional da exportação 1080×1920.
- Triagem local automática após upload e na composição: exibe pixels úteis
  quando há alfa, alerta de enquadramento limitado por resolução e avaliação
  conservadora de transições internas suaves, sem borda do recorte. Produtos
  lisos sem evidência suficiente recebem revisão visual, não reprovação.
  Em baixa resolução ou possível falta de foco, sugere nitidez 55 em vez de
  85 para não amplificar defeitos; ajuste manual permanece acessível.
  Sem nota fabricada, sem bloqueio pela heurística, sem IA remota. Foto opaca
  não revela área útil até o recorte. Status de foto antes do cenário e acima
  da prévia. Validação assíncrona não reaplica diagnóstico de foto anterior.
- Testes sintéticos reais de código: triagem distingue transições abruptas,
  graduais e superfícies lisas, baixa resolução e foto opaca. Preservação
  PNG/JPEG, conversão WebP alfa, limites, vídeo legado e guardas de seleção;
  regressões composição, alfa/RGB, reutilização, recorte, fidelidade, nitidez,
  captions e release 14/14 aprovadas. QA privada em canvas nativo usando
  arquivos de referência preexistentes: relógio V7 original 1028×1626,
  relógio reduzido 686×1084, fone 613×683 (sem alerta forte) e segunda
  referência 517×779 (alerta de resolução, ajuste 55); quatro exportações
  1080×1920 decodificadas, SHA de entradas intactos. Sem nova inferência
  ou mídia de demonstração, sem custo de API. Não é homologação visual
  universal; Chromium real não disponível no executor.
- Próximo EXATO: confirmar novo deploy do candidato e pedir ao proprietário
  apenas recarregar Ctrl+F5, estar em Imagens 9:16, REIMPORTAR o PNG V7
  original diretamente do arquivo baixado (não a foto anteriormente
  reduzida do cofre), reaplicar nexora-cenario.png salvo, conferir leitura
  de pixels úteis e exportar. Verificar com outra foto original se a meta
  visual ainda não for alcançada. Nenhum motor precisa de reinstalação.
  Main, produção, créditos, vozes, checkout e banco intocados.

### 24/12 — Retomada da homologação real de vídeo de 10 segundos
- Encerrada iteração de imagem do relógio por decisão do proprietário
  (última avaliação visual subjetiva prévia: 9,2/10; meta 9,5 não comprovada).
  Manter V7, FLUX local e importação de fonte original; não repetir imagens.
- Base candidata: PR #2 draft, HEAD 3015962c53df4eb5f1f94944fd2b543ec43a26fc,
  main 7905b838ba37d2eff32a08099111482a00ae2d19, deploy anterior confirmado.
  Material já existente SoundLab-Homologacao-02: FFprobe confirma H.264,
  1080×1920, 30/1 FPS, 300 quadros, 10.000000 s, AAC 10.000000 s.
  Sem fala reconhecida na verificação anterior; não é comercial final narrado.
- Trava de narração única: middleware e handler novos APENAS no piloto, guard
  padrão fechado; não altera o catálogo, preset Roger original, nem o
  fallback normal de produção. No preview, uma tentativa no cliente e
  singleAttempt no fornecedor (redirecionamentos recusados). Exige dono
  autenticado, intenção, host, config estrita, aprovação nova, tarifa vigente
  confirmada de no máximo 3 centavos por texto normalizado de até 300 bytes,
  grant de 8 hex único, SHA-256 exato do texto sanitizado. Usa RPC atômica
  nx_v5_budget_reserve existente, chave determinística tts_pilot, reserva
  conservadora fixa de 3 centavos, teto por grant de 3, teto global já vigente.
  Falha/timeout/débito incerto não libera reserva ou tenta outro provedor.
  Resultado confirmado usa URL assinada de polling e reutiliza Blob original;
  caso incerto exige reconciliação manual antes de nova autorização. Sem
  estimativa vendida como custo medido e sem reembolso automático incerto.
- Preparação futura (NÃO configurada hoje): confirmar a tarifa real e o RPC
  no Supabase de homologação; confirmar saldo/cota, definir no servidor
  NEXORA_TTS_PILOT_APPROVED=1, NEXORA_TTS_PILOT_GRANT (único), SHA-256 em
  NEXORA_TTS_PILOT_TEXT_SHA256, e item tts_pilot em V5_BUDGET_RATES_JSON com
  validade e teto real confirmado. Ação local sanitize_script com
  ttsPilotPreview:true devolve texto normalizado/hash/bytes sem gasto.
  Não habilitar até autorização expressa de US$0,03 e 1 crédito e confirmação
  de preço. Não compartilhar chaves, não liberar flag V5 de vídeos pagos.
- Importar Vídeo: caminho determinístico para base de aproximadamente 10 s
  (suficiente para todos os quadros) usando WebCodecs H.264/AAC e muxer já
  empregado pelo Studio. 300 timestamps contíguos somando 10.000.000 µs,
  Full HD 1080×1920, áudio offline 48 kHz estéreo; reusa o áudio original,
  sem loop, sem trocar a voz, sem acelerar/truncar. Se narração não cabe ou
  trilha solicitada não pode ser decodificada/incompleta, rejeita. Legendas
  a partir de palavras com tempos reais; se ASR divergir do roteiro, pede
  revisão explícita da transcrição, não inventa tempos; zona segura.
  Exportação recusada se codecs não suportados, quadro não confirmado,
  ftyp inválido, número de quadros/áudio, dimensões ou duração real fora de
  tolerância de um quadro. Sem fallback WebM nesse caminho de 10 s. Outros
  tempos mantêm fluxo legado. Não é promessa de render navegador real.
- Validações locais: 21 scripts inline parseados; release-gate 14/14,
  contrato/ponte e resposta de captions, 200 roteiros gate existentes,
  teste novo de TTS (mock de autorização, texto, concorrência, RPC, débito,
  falha de fornecedor e não repetição), teste de timestamps, dimensões e
  legenda. Teste PostgreSQL real anterior não pôde ser reexecutado neste
  executor: módulo PGlite ausente; teste novo é simulado, RPC real no
  ambiente ainda precisa ser confirmado. Chromium local sem binário,
  render WebCodecs, decodificação, inferência Faster-Whisper e audição
  da narração reais pendentes no notebook. Sem chamadas pagas nem nova mídia.
- Próxima ação EXATA: autorização explícita do proprietário para única
  síntese Roger 1,14x com teto US$ 0,03/1 crédito, confirmar tarifa/config/
  RPC e somente então habilitar grant no preview. Aproveitar vídeo
  SoundLab já homologado, sincronizar legenda com Faster-Whisper local,
  exportar MP4, medir duração/FPS/áudio/saldo/conta fornecedor, ouvir e revisar.
  Só depois avaliar movimento cinematográfico real novo com orçamento de
  até US$ 0,60 completo. Sem nova instalação, laboratório, checkout,
  mudança de voz, merge ou publicação real.

### 24/12 — Piloto de voz autorizado; versão candidata implantada
- Proprietário autorizou expressamente UMA síntese Roger em PT-BR,
  teto US$ 0,03 e 1 crédito NEXORA, condicional à tarifa e à confirmação
  da trava financeira real; nenhuma outra geração paga autorizada.
- Correções acima versionadas no commit f3643ecdbd9c1fe14a2a02becb81f92dc49d7953,
  PR #2 draft, branch nexora-release-candidate-20261222. Cloudflare confirmou
  deploy bem-sucedido https://2ccfe4dd.nexora-ai-czd.pages.dev e alias
  https://nexora-release-candidate-202.nexora-ai-czd.pages.dev.
  Main continua 7905b838ba37d2eff32a08099111482a00ae2d19; sem merge.
- Tarifa pública do endpoint utilizado (consultada em 24/12/2026):
  https://fal.ai/models/fal-ai/elevenlabs/tts/multilingual-v2 — US$ 0,10 por
  mil caracteres. 300 bytes UTF-8 limitam a 300 caracteres ou menos,
  estimativa máxima US$ 0,03 à tarifa anunciada. Não é débito medido.
- Cloudflare Dashboard abriu em página de login, sem sessão administrativa.
  Verificar acesso seguro antes de alterar APENAS variáveis do preview;
  não habilitar TTS até verificar RPC atômica, saldo/créditos e configuração
  restritiva. Guardas aprovadas em mocks, piloto de narração ainda fechado.
  Nenhuma requisição paga enviada, gasto US$ 0; nenhuma nova geração.
- Próximo EXATO: autenticar com segurança no dashboard de homologação,
  validar configuração e RPC do Supabase, preparar texto único e grant;
  executar uma única síntese autorizada, reusar saída em Importar Vídeo,
  gerar e avaliar MP4 10 s real no notebook. Não solicitar senha no chat.

### 24/12 — Homologação exclusivamente pelo Studio de teste (sem novo acesso administrativo)
- Proprietário preferiu continuar no painel de teste habitual, no notebook.
  Não solicitar login Cloudflare neste ponto; preservar branch, conta e
  travas configuradas. A autorização para uma síntese Roger (US$0,03 e
  1 crédito) continua restrita; NÃO constitui autorização para retirar flags
  financeiras, ampliar acesso ou fazer múltiplas tentativas.
- Base técnica do novo trabalho: HEAD 6fd7f8adc48f3cca5b3daadbd7ea0585b5457a0f,
  Cloudflare confirmou deploy https://4d7841a8.nexora-ai-czd.pages.dev;
  PR #2 draft, main 7905b838ba37d2eff32a08099111482a00ae2d19 inalterada.
- Dentro de Importar Vídeo, novo botão **Validar e exportar vídeo-base 10s (grátis)**,
  diretamente abaixo do campo do vídeo. Habilita só com um arquivo 9:16 de
  aproximadamente 10 s; reusa o caminho WebCodecs com H.264/AAC e 300 quadros,
  preserva SOM existente no material em volume integral, sem compressão
  adicional da mixagem, sem nova voz, sem chamadas de IA, sem fazer o vídeo
  passar por comercial final narrado. Cancelamento e erro explícitos.
  Exportação narrada continua exigindo narração original válida; não existe
  fallback silencioso para o teste gratuito. Arquivo de teste separado.
- No módulo Narração PT-BR do preview, botão **Verificar liberação da narração
  (sem cobrança)**. Endpoint exclusivamente proprietário/host piloto,
  confere grant e hash do roteiro higienizado, orçamento real pelo snapshot
  RPC e saldo, presença de motor; nenhuma reserva/débito/síntese ou exposição
  de credenciais. Botão de gerar do preview consulta antes do envio; a
  reivindicação atômica no servidor permanece mandatória e pode negar mesmo
  após preflight positivo. Sem alterar catálogo, fallback live ou preços.
  Se servidor ainda sem autorização específica, mostrar bloqueio; não contornar.
- Novo teste de salvaguardas do caminho gratuito e preflight somente leitura,
  teste de concorrência simulado, release gate 14/14, captions e 21 scripts
  inline parseados sem erro. Sem execução WebCodecs em navegador autenticado
  neste executor (binário Chromium ausente). O MP4 SoundLab-02 existente
  tem 10,000 s, 1080×1920, 30 FPS, 300 quadros e AAC de 10,000 s,
  verificado com FFprobe. Análise de cenas a limiar 0,27: quatro transições
  fortes e uma região candidata mais suave a ~1,3 s (limiar 0,12);
  não comprova 5 cortes cinematográficos distintos sem revisão visual.
- Próxima ação EXATA: confirmar o deploy; proprietário em Imagens/Studio
  ONLINE de teste, Ctrl+F5 e aba Importar Vídeo, importar novamente
  NEXORA-SoundLab-Homologacao-02.mp4 já homologado em 23/12. Clicar somente
  Validar e exportar vídeo-base 10s (grátis), conferir mensagem/arquivo e
  saldo inalterado. Em seguida a verificação gratuita de liberação da voz e
  resolver eventual bloqueio SEM desativar travas. NÃO executar síntese
  até autorização efetiva do servidor confirmada. Sem nova instalação ou
  geração de demonstrações, checkout e main preservados. Gasto US$0,00.


### 24/12 — Exportação local confirmada e autorização específica de voz pela prévia
- HEAD de referência a4d70703515160ba9c1c7ee971425fe582837366; preview anterior
  d18a5aed.nexora-ai-czd.pages.dev. PR #2 permanece draft; nenhuma ação em main.
- No notebook, a exportação gratuita de base foi concluída: Full HD H.264/AAC,
  300 quadros, 10,005 s medidos no Studio, áudio original, zero créditos de IA,
  saldo visual 20. Não é o comercial final narrado. Não repetir a exportação.
- A verificação gratuita da voz mostrou autorização financeira fechada. O
  proprietário autorizou acesso apenas às configurações de prévia; login
  administrativo no navegador do executor indisponível, Wrangler não
  autenticado no notebook. Proprietário acessou diretamente o Dashboard Pages,
  Configurações > Versão prévia > Variáveis e segredos.
- Guarda estrita e orçamentos existentes preservados. Cotação anterior vencida,
  exclusiva de mockup, substituída conforme instrução por cotação exclusiva de
  TTS de US$ 0,03, temporária. Proprietário informou que cadastrou os três
  campos restritivos e salvou no preview. Valores individuais e credenciais
  não registrados no repositório. Isso é relato de configuração, não confirmação
  direta do servidor.
- Sanitização offline do roteiro aprovado confirmou 123 bytes; teste de unidade
  TTS passou com RPC simulada, sem chamadas externas. Reserva atômica obrigatória
  e única no código, mas RPC de homologação real ainda a ser conferida.
- Esta atualização SOMENTE documental na branch candidata permite carregar as
  variáveis salvas na nova implantação de prévia. Nenhum código funcional,
  voz, orçamento global, layout, produção ou chamada paga alterado.
- Próxima ação EXATA: aguardar sucesso da implantação Cloudflare do commit;
  no alias de teste habitual, entrar em Narração PT-BR, selecionar Roger,
  10 s e 1,14x, colar roteiro aprovado se necessário e clicar somente em
  Verificar liberação da narração (sem cobrança). Conferir resultado e saldo.
  Não iniciar síntese até confirmar guarda financeira e tarifa; uma única
  tentativa futura autorizada, sem fallback, teto estimado US$ 0,03 e 1 crédito.
  Não renovar grant automaticamente se recusado ou consumido. Gasto desta etapa
  US$ 0,00.

### 24/12 — Servidor de prévia reconheceu a autorização, mas a contabilidade bloqueou
- Cloudflare confirmou o deploy do commit 3e34e5d479527fd01197e862027e86673583106f
  em 7ee0ea0f.nexora-ai-czd.pages.dev. No alias habitual, proprietário executou
  a verificação gratuita: resposta de orçamento indisponível ou tentativa
  consumida; saldo visual 20 créditos. Isso comprova passagem da configuração,
  texto autorizado e consulta da RPC de snapshot, mas ainda não distingue
  orçamento acumulado de reserva da tentativa. Não prova cobrança ou síntese.
- Corrigida apenas a mensagem de diagnóstico do endpoint privado proprietário:
  grant_used informa reserva da autorização individual; pool informa valor
  reservado, teto atual e valor requerido. Sem novo acesso público, sem
  alteração da reserva, preço, expiração, grant, provider ou limites.
  Testes TTS, release gate 14/14, importação e 21 scripts inline passaram
  localmente; nenhum fornecedor pago chamado. Nenhuma alteração em main.
- Próxima ação EXATA: confirmar implantação desta correção no preview,
  atualizar painel, verificar liberação gratuitamente e obter valores
  da contabilidade. Se grant_used, reconciliar antes de qualquer tentativa;
  se pool, não aumentar sem decisão expressa e valores verificados.
  NÃO gerar voz nem renovar grant automaticamente. A autorização única
  permanece restrita a US$ 0,03 e 1 crédito. Nada a pagar nesta etapa.

### 24/12 — Orçamento acumulado confirmado e complemento autorizado
- Cloudflare confirmou deploy 0c7500adcb20ba3bc670cd55d83d286713da7ba2,
  preview 63790bcf.nexora-ai-czd.pages.dev. No Studio de teste autenticado,
  diagnóstico somente leitura confirmou US$ 0,15 reservados de US$ 0,15 e
  necessidade de US$ 0,03 para a síntese. Grant atual sem reserva conforme
  resposta de pool; saldo visual 20 créditos. Reserva histórica não equivale
  à fatura medida. Nenhum novo débito ou síntese.
- Proprietário autorizou expressamente complementar apenas o teto global da
  homologação em US$ 0,03 (de 0,15 para 0,18), para uma única síntese Roger.
  Captura do painel Configurações > Versão prévia confirma valor 0,18,
  per-run 0,15, strict=1 e a tarifa exclusiva TTS com validade original.
  Não apagar reservas, mudar grant, expiração, provedor ou ampliar permissões.
  A captura comprova os campos apresentados; o preflight real confirmará
  se as variáveis foram efetivamente aplicadas.
- Atualização documental apenas no candidato para carregar a configuração
  na nova implantação, sem alteração funcional nem ação na main/produção.
- Próximo EXATO: confirmar deploy Cloudflare, conferir preflight no alias
  habitual com Roger, 10s, 1,14x e roteiro exato. Se liberar, confirmar
  autorização específica e executar uma única síntese, sob reserva
  atômica obrigatória de US$ 0,03 e débito de 1 crédito, sem fallback.
  Se bloquear, não gerar. Conservar áudio produzido, sincronizar legendas
  offline e finalizar o vídeo-base existente. Conferir saldo e fatura real.
