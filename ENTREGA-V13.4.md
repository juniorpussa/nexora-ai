# NEXORA.AI V13.4 • revisão de pós-produção

Base local 6cb1bc43ca7d4504cd0ed80af4288f6eccc723b4 da branch v13.0-primeira-entrega. Não havia uma V13.3 nessa árvore. O commit da entrega pode ser obtido com `git log -1 -- ENTREGA-V13.4.md`. Nenhuma publicação ou chamada paga.

## Auditoria do caminho anterior

Referências de linha no commit 6cb1bc4.

| Ponto | Constatação |
|---|---|
| index.html 19116–19245 | importFromLink lê extensão, cache de sete dias e fetch_product_link. Parte das fotos segue para análise em uma tarefa assíncrona. O pedido de narração aos 300 ms não aguarda essa tarefa. |
| nexora-cinema-ui.js 2096–2113, 2295–2317, 2360–2367, 2435–2462 | A captura coloca título, descrição e ficha abreviados em NX_PAGE_CTX. NX_PRODUCT_SPECS pode receber restrições vazias ou ser substituído por prints. A triagem e a captura pediam voz aos 150 e 600 ms, inclusive perto do disparo dos prints. |
| index.html 18761–18969 | A troca de produto limpa campos e prints. A ficha usa runTok, mas não havia uma revisão compartilhada com o roteiro. addFiles aguarda 500 ms antes da leitura. O resultado de extract_prints grava specsSummary e restrictions e agenda a narração. |
| index.html 19046–19064 e 18168–18186 | SEO usa ficha e restrições. Um dos geradores enviava nome, duração, plataforma e semente. Os dados exibidos em tela não eram o mesmo objeto do roteiro. |
| functions/api/generate.js 3306, 4807, 6314, 7346, 7444 | O fluxo antigo tem IA por OpenRouter. O analisador de prints resume a ficha em até 420 caracteres. O TTS ainda sanitiza marcas e alegações. O ASR usa Whisper em português por palavra. |
| tools/teste-narracao-10s.console.js e persuasion-132.cjs | O utilitário P10 recebia listas vazias sem revisão manual. A V13.2 associava benefícios e diferenças a campos declarados e tinha dez textos esportivos fixos. O auditor heurístico não avaliava semanticamente o produto. |

## Caminho V13.4 e limites

1. capture-134.js observa respostas de importação, fotos e prints. nexora-cinema-ui.js sinaliza a triagem na galeria. commercial-134.js separa origens, campos ausentes, extrações e dados confirmados. Há estados de espera, extração, consolidação, análise, produto analisado e autorização. Uma troca invalida as seleções e os identificadores das extrações anteriores. O perfil aceita ficha manual, mas exige fonte, argumento, destino, cena, duração e hash da base. Metadados de imagens são referências locais. Não se envia binário de imagem para a IA textual. Informações que a extração original não devolveu continuam desconhecidas.
2. O painel em index.html e nexora-132.js compartilha o mesmo pedido automático e manual. O arquivo vem da seleção da base ou de labVideoFile. A base aprovada permanece local. O servidor recompõe e recalcula o hash do contexto canônico. A confirmação da cena é humana. Não existe análise autônoma de quadros neste fluxo.
3. functions/api/commercial-134.js e workflow-134.cjs guardam uma revisão ativa por usuário, com atualização condicional. A migração supabase/nx_commercial_134.sql é uma proposta local para o Supabase existente. RLS, privilégios restritos e cotas inicialmente zeradas. Uma nova revisão zera as permissões de gasto. Antes de qualquer liberação, revisar a migração, a política de retenção e o custo e autorizar a revisão específica. Não apliquei a migração no serviço.
4. gates-134.cjs envia o contexto à criação e a uma segunda avaliação independente por Gemini 2.5 Flash via OpenRouter. Cada rodada tem duas chamadas de até 3.600 tokens de saída cada, três propostas, com até duas rodadas. A segunda rodada recebe as falhas anteriores. O modelo e a qualidade semântica ainda precisam de teste real. Não há fallback para os textos antigos. A trava exige dez notas individuais, justificativas, evidência e compatibilidade com a cena. Aprovação humana vinculada ao texto exato.
5. functions/api/_middleware.js bloqueia chamadas avulsas a hidden-narration, aos aliases de roteiro e às solicitações de voz sem autorização. É uma mudança de compatibilidade relevante para clientes legados, inclusive voz avulsa. A ativação depende de implantar o middleware junto com os demais arquivos e migrar os clientes necessários. Os testes legados do módulo não substituem os testes de entrada por middleware. O bloqueio não altera a lógica dos geradores de clipes.
6. A voz recomendada usa o seletor existente com engineIndex 0, PT-BR e velocidade solicitada 1,10. ElevenLabs Multilingual V2 tem estabilidade, estilo, similaridade e velocidade. MiniMax Speech-02-HD tem emoção e velocidade. Kokoro PT-BR oferece voz e velocidade. Nenhuma avaliação auditiva real foi feita. Custos internos previstos de 1 crédito por tentativa de voz e 0 por transcrição, antes de isenções. Cotação externa de IA, voz e ASR pendente. Uma reserva consumida não é repetida automaticamente após erro.
7. O arquivo real é medido no navegador e a transcrição deve coincidir com o texto aprovado. O JSON de alinhamento exige source igual a whisper ou forced-alignment, words com word/start/end em segundos, review com notas 0–10 para clarity, pronunciation, energy, naturalness, rhythm, noCuts, cta e balance. A confirmação auditiva é obrigatória. Informar uncertain se houver dúvida. O mapa scenes tem intervalos contínuos de start a end e boxes [esquerda, topo, direita, base] em 1080×1920. Informar mixApproved apenas ao autorizar a prévia de mixagem. A transcrição e as notas humanas são declarações, sem atestado criptográfico do fornecedor.
8. Apenas após aprovação da voz o painel fornece ASS e revisao-134.json. Com os arquivos no mesmo computador executar `node tools/post-134.cjs base.mp4 voz.wav revisao-134.json saida.review.mp4`. Usa o exportador V13.2, Node, FFmpeg com libass/libx264 e ffprobe. Requer a faixa original consolidada. O áudio é reencodado somente quando há mixagem. O verificador confere hashes, temporização por quadro, duração, codec, resolução, alinhamento e picos. A ordem temporal é verificada pelos PTS, sem comparação semântica de cada imagem. Não há FFmpeg nativo no Worker nem execução automática do programa local. O site prepara o pacote, a renderização é local. A ampliação não recupera textura ausente.
9. O MP4 é apenas de revisão. O relatório local começa com todas as notas humanas zeradas. Depois de inspecionar o arquivo real, preencher as notas e humanApproved no relatório e executar `node tools/post-134.cjs review saida.review.mp4 saida.review.mp4.json`. Uma nota abaixo de oito bloqueia a conclusão. Não há publicação. O operador controla os arquivos locais, por isso um relatório editável não prova autenticidade de aprovação.

## Evidência reproduzível

No Chromium local, com rede interceptada, a entrada de teste Fone Azul recebeu specsSummary igual a Microfone integrado, imagesRead 1 e restrição Não molhar. O formulário selecionou Microfone integrado e bloqueou análise enquanto a leitura estava pendente. A troca de produto removeu o print. Em tests/v134.cjs, as duas mensagens de IA simuladas receberam facts[0].origin = prints, facts[0].value = Microfone integrado e público Ciclistas. A URL privada não foi repassada. A sessão real do proprietário não foi recuperada.

- Node, regressão sem edição dos seis arquivos de teste anteriores. 75 + 51 + 32 + 39 + 35 + 19 = 251. tests/v134.cjs soma 30 testes de regras e transições.
- tests/v134-browser.cjs usa playwright-core e Chromium em página isolada. tests/v134-store.cjs usa PGlite para simular PostgreSQL, testar permissões, migração idempotente e concorrência. Wrangler Pages Functions compilou localmente. Nenhum deploy.
- tests/v132-media.cjs e tests/v134-media.cjs usam apenas mídias sintéticas temporárias e removidas. No ensaio V13.4, entrada 720×1280, saída 1080×1920 H.264 yuv420p, 240 quadros, 24000/1001 FPS, 10,010 s, oito blocos, tom de 8,92 s. Mix a −20 LUFS e pico verdadeiro −12,7 dBFS. Resultado HUMAN_REVIEW_REQUIRED. Não é prova de qualidade de voz ou de conversão.
- Comparação Git com 6cb1bc4 sem diferenças nos geradores visual e principal, prompts, compositor, diretor e tracks. O teste anterior de index.html compara o restante da página após remover apenas o painel e os campos autorizados.

## Creatina Hardcore • propostas para revisão

O título e o contexto esportivo vêm do proprietário. Nenhuma confirmação de marca, formulação, peso, desconto, disponibilidade, imagens ou SKU vinculado. Sacolinha apenas como hipótese TikTok Shop. Os três rascunhos foram escritos para avaliação editorial, fora da rota paga. Nenhum foi aprovado pelo motor. Tempo a 2,65 palavras por segundo.

1. Raspando o fundo do pote? Deixa a próxima creatina no armário antes de acabar a sua. Vai de Creatina Hardcore. Clica agora na sacolinha! (24 palavras, 9.06 s)

2. Seu parceiro de treino vive pedindo sua creatina emprestada? Dessa vez, surpreende ele com uma Creatina Hardcore de presente. Clica agora na sacolinha! (23 palavras, 8.68 s)

3. Hardcore é o treino ou a creatina? Que tal os dois? Na sua próxima reposição, pede Creatina Hardcore. Clica agora na sacolinha! (22 palavras, 8.30 s)

Notas editoriais preliminares. ND indica evidência ausente e impede aprovação. A CTA avaliada é somente a escrita.

| Critério | Reposição P03 | Presente P09 | Nome P05 |
|---|---:|---:|---:|
| Gancho | 8 | 8 | 8 |
| Especificidade | 5 | 5 | 7 |
| Benefício | 5 | 5 | 4 |
| Desejo | 6 | 7 | 6 |
| Naturalidade | 8 | 8 | 7 |
| Fluidez | 8 | 8 | 8 |
| Plataforma e vínculo | ND | ND | ND |
| Correspondência com cenas | ND | ND | ND |
| Credibilidade factual do SKU | ND | ND | ND |
| CTA textual | 8 | 8 | 8 |

A reposição explora uma necessidade de compra, o presente cria um motivo social e o terceiro fixa o nome da linha. Falta uma razão demonstrável para comprar esse SKU em particular. O pedido real sem fatos de produto foi recusado no cenário de teste. Não usar os textos para síntese sem nova revisão.
