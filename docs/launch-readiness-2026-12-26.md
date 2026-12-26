# NEXORA.AI — auditoria de lançamento / 26-12-2026

**Decisão: NO-GO para abertura comercial indiscriminada.** O endereço Pages está acessível; isso não equivale a homologação comercial. Não executar nova geração paga para repetir teste aprovado.

## Preservação e evidência
- Comercial do relógio aprovado pelo titular (10 s, 1080×1920, H.264/AAC, 30 fps, 300 quadros; áudio integrado −16,6 LUFS / pico verdadeiro −2,4 dBTP). Artefato final SHA-256 51eea8366edcf51037ce53eba0761d085512d36415e354ed46ece730e7ba465e.
- Não alterar o catálogo/fornecedor das vozes pagas. Padrão econômico 10 s; manter recorte local, Faster-Whisper local e reuso de arquivos sem nova API.
- Trilha original do teste aprovado no modo econômico, mixagem de voz, trilha e efeito CapCut já existente; legenda centralizada em 67% com base 45 px, agrupamento curto e destaque por palavra real, sem prolongar CTA no silêncio. Essa implementação no compositor precisa ser verificada com o MP4 exportado do navegador, não apenas com testes lógicos. As seis cenas do vídeo aprovado não são garantia de seis cortes para qualquer produto.
- O download grátis do efeito CapCut não comprova licença de distribuição comercial no SaaS; manter o efeito original sem criar substituto. Confirmar direitos para a biblioteca de ativos antes da disponibilização para terceiros.

## Correções e validações
- Main: proteção de token, erros HTML tratados como texto, destino HTTPS Stripe restrito, login → apresentação, estado de email e logout local, sem confirmar compra por URL. Teste de segurança local.
- Branch de preparação: checkout Stripe BRL/USD/EUR, catálogo e quantias validadas no servidor, preços habilitados apenas quando configuração explícita e piso de preço definido, sessão idempotente, webhook autenticado e transação com recibo único, atualização de saldo e ledger indivisíveis.
- Migração SQL somente após conferir o esquema real, reconciliar pagamentos históricos e validar em banco descartável. Acesso ao Supabase obtido por autenticação segura; migrações aditivas Stripe e economia aplicadas após os testes em homologação, sem alterar saldo histórico. A conciliação Stripe ainda é obrigatória antes de ativar vendas.
- Testes unitários do repositório: biblioteca/social 27 casos, pagamento 5 casos, recuperação econômica, sincronização do JSON pelo hash, compositor e segurança JS. Nenhum novo gasto de geração. Testes em mocks não são evidência de publicação em redes, checkout pago ou codificação real.
- Execução: na raiz do repositório, rodar `node tests/saas-security.cjs`, `node --test tests/stripe-launch.test.mjs tests/nexora-private-library.test.mjs tests/nexora-private-social.test.mjs`, `node tests/import-10s.cjs`, `node tests/economy-recovery.cjs`, `node tests/economy-caption-recovery.cjs`.

## Economia
Painel fal.ai 26/12: US$ 0,42 (vídeo H3 Max Turbo US$ 0,40; ElevenLabs US$ 0,02, valores arredondados). O período é agregado; não é prova de custo de uma produção individual. Teto de solicitação econômico US$ 0,60 para 10 s. Valor de referência por vídeo US$ 0,4227; operação local não gera fatura de API, mas tem custo de equipamento e suporte. Não somar novamente os valores do painel. Os pacotes atuais são 60/R$ 40, 180/R$ 97, 450/R$ 197 e um vídeo econômico completo consome 4 créditos:
| Pacote | Receita bruta / vídeo | Câmbio máximo teórico de equilíbrio (BRL/USD) ao custo de US$ 0,4227, sem taxas |
|---|---:|---:|
| 60 | R$ 2,67 | 6,31 |
| 180 | R$ 2,16 | 5,10 |
| 450 | R$ 1,75 | 4,14 |
O piso por crédito deve incluir custo real por produto/duração, taxas do meio de pagamento, tributos, FX, armazenamento, reprocessamento, suporte e margem. Não inventar valores USD/EUR; não modificar preço contratado sem validação. Gratuidade de recursos locais não torna o vídeo inteiro grátis.

## Atualização da auditoria
- Consulta de fila privada: link HMAC vinculado a usuário e identificador de job, sem reconsulta de job de outra conta; jobs antigos exigem recibo privado existente. Caso o comprovante antigo não exista, recuperar o arquivo baixado sem gerar novamente. Acesso negado se o banco falhar. Não reativar reenvio automático.
- Validação offline com os quatro arquivos aprovados: 28 palavras vinculadas ao SHA-256 da voz, sem repetição na cauda; 10 s, 300 quadros, H.264/AAC, 1080×1920. Trilha original decodificada e contínua; efeito do material fornecido 0,417979 s. Teste opcional `node tests/approved-media.cjs FINAL.mp4 VOZ.mp3 LEGENDAS.json WHOOSH.mp4`; não incluir mídia privada em fixtures. O teste não equivale a exportação nova pelo browser.
- Supabase de produção acessível e validado. Cloudflare apresentou erro de verificação também após recarregar; o deploy automático Git → Pages foi depois comprovado pela revisão pública v9; renderização integral ainda não homologada. O checkout permanece em preparação até o teste real e a conciliação.

## Gates de lançamento — não marcar como aprovados sem evidência
1. [ ] Deploy bem-sucedido da revisão correta no Cloudflare Pages e validação em preview isolado, com rollback para revisão anterior.
2. [ ] Supabase: inventário de schema, RLS, privilégios de RPC, bucket privado, backup/restauração, reconciliação Stripe (incluindo eventos históricos sem ledger). Rodar migração e teste concorrente fora de produção. Validar reenvio de webhook, falha transacional, eventos assíncronos, estorno e contestação antes de liberar vendas.
3. [ ] Checkout: Stripe em modo teste com BRL/USD/EUR, idempotência, desistência, status pago, crédito único, pagamento negado, disputa/estorno. Preços e pisos de margem definidos via configuração server-side; somente então modo live. `NX_CHECKOUT_ENABLED=true`, `NX_STRIPE_PRICES_JSON` e `NX_STRIPE_MIN_CREDIT_CENTS_JSON` configurados, sem segredos no Git. Conciliação por ID de sessão.
4. [ ] Custos: aplicar cotação, reserva e idempotência server-side a todos os caminhos pagos, inclusive caminhos legados, geração de imagens, análises, retries, contas de teste e chamadas diretas; evitar auto-retry que cobra novamente, validar limites por conta e rate limit. Flag de intenção do cliente não é autorização financeira. Verificar débito e estorno de créditos antes de abrir trial público.
5. [ ] Homologação ponta a ponta com mesmos ativos pagos já baixados: preview, renderização MP4 H.264/AAC, 1080×1920, 30fps/10s, voz original, trilha audível, efeito alinhado, legenda no áudio real e sem duplicações, comparação com referência aprovada, download, persistência e recuperação. Validar geração nova somente quando houver justificativa e orçamento reconciliado; não repetir geração paga automaticamente. Economia 15/20/30s não homologada a US$0,60.
6. [ ] Motor local: instalador completo e fixação das dependências do Faster-Whisper (incluindo vocabulary), diagnóstico, tolerância a falhas, consentimento de instalação. O endereço 127.0.0.1 pertence ao computador de cada cliente; não é um serviço SaaS universal. Para operação sem instalação, implementar e homologar worker de acabamento, calcular seu custo e isolar clientes.
7. [ ] Verificar navegação, apresentação, login/logout, refresh, biblioteca, download, áudio de demos e todos os botões em ambiente autenticado; notebook primeiro, celular depois; Chrome/Safari/Edge e suporte real aos codecs; fallback sem cobrar se codec/motor incompatível. Testar inglês e espanhol com voz e legendas correspondentes.
8. [ ] Redes sociais: autorização OAuth oficial de TikTok/Instagram/Facebook/YouTube, escopos, revisão do app quando exigida, revogação, renovação, cron de agendamento, publicação de teste autorizada. Não publicar conta do usuário durante auditoria sem conteúdo/destino determinado.
9. [ ] Termos, privacidade/LGPD, suporte, política de crédito/reembolso, licença comercial dos ativos, voz e trilhas; aviso de prevenção de conformidade sem prometer imunidade contra bloqueio de plataforma. Verificar documentos aplicáveis e consentimentos.
10. [ ] Monitoramento, alertas de falha e custo, logs sem dados sensíveis, antifraude, limites, retenção de mídia, disponibilidade e plano de rollback. Healthcheck de integrações privadas e ledger auditável.

## Sequência de entrada no ar
Primeiro ambiente de teste do checkout e segurança, depois homologação audiovisual com arquivos existentes; depois notebook/mobile, idiomas e redes. Somente após gates críticos e margem comprovada: ativar checkout live e abrir acesso comercial. Sem substituir o design aprovado nem o catálogo de vozes.


## Evidência adicional — 26/12
- Produção: 8 tabelas existentes com RLS ativo; nenhuma linha histórica de compra Stripe no ledger e nenhum débito de geração registrado nesse ledger. Isso não demonstra ausência de pagamentos ou débitos. Conciliar Stripe/FAL e saldo por recibo antes da liberação.
- Stripe: migração `stripe_purchases_atomic.sql` testada na instância de staging real com rollback (crédito único, entrega repetida, conflito e permissões). Aplicada em produção: schema_ready=true, receipt_count=0, customer_can_credit=false. Nenhuma ativação de checkout ou pagamento efetuada.
- Economia: `economy_credits_atomic.sql` testada em staging com rollback, incluindo débito, duplicidade, estorno, hash divergente, saldo insuficiente, pré-requisito de voz e privilégios. Aplicada em produção: reserve_ready=true, refund_ready=true, customer_can_refund=false. Servidor alterado para usar RPC atômica; falha de reserva bloqueia chamada paga. Timeout ambíguo não dispara nova cobrança nem estorno automático. Teste `node tests/economy-credit-atomic.cjs`.
- Compositor premium registrado em main (724e0b9c595b90f405b86fcec133ee699708f94f). A revisão v9 foi carregada pelo site público; conferir a revisão seguinte v10. O efeito já fornecido permanece; verificar autorização comercial antes de redistribuir para terceiros.
- Não certificar lançamento completo, checkout ou nota 9,5 para a plataforma sem testar o site publicado nos fluxos e dispositivos exigidos.

## Teste no site publicado e correção de regressão
- Site público carregou `nexora-import-10s.js?v=9` e `nexora-saas.js?v=41`, com sessão autenticada. Histórico consultado e vídeo-base, voz original e JSON de 28 palavras validados no fluxo gratuito. Saldo permaneceu 3.050 créditos.
- A finalização chegou à etapa Full HD e bloqueou com “A trilha não cobre 10 segundos”. Os arquivos permaneceram disponíveis. A faixa original contém 480.000 amostras por canal a 48 kHz após decodificação FFmpeg; a validação anterior era estrita e sensível a arredondamento/trim do decodificador MP3 no navegador.
- Revisão v10: tolerância exclusiva de até 100 ms para o ativo premium no fade-out final, com extensão silenciosa e rampa de 10 ms no limite; sem loop ou troca da faixa. Trilha realmente curta/silenciosa continua rejeitada. Testes de regressão e mídia real passaram localmente. É necessário confirmar a publicação e repetir a exportação real antes de declarar o gate audiovisual completo.
- Não houve nova chamada paga de geração nesta auditoria. Não liberar checkout comercial antes de testar os recebimentos e confirmar margem, licenças e motor de acabamento para clientes.

## Continuação — exportação e operação sem instalador
- Produção atual conferida no navegador autenticado: compositor v10 e SaaS v41 carregados. Saldo exibido 3.050 créditos. Quatro redes aparecem conectadas (TikTok, YouTube, Instagram e Facebook). Histórico mostra sucesso no YouTube e TikTok e erros antigos de URL/ingestão no Facebook e Instagram. Não desconectar contas válidas nem publicar conteúdo durante auditoria sem uma operação de teste apropriada.
- Titular declarou ter verificado a autorização comercial do efeito CapCut. Registrar a declaração; manter exatamente o ativo homologado. Não houve verificação independente dos termos específicos do ativo.
- Na branch de preparação: ASR Whisper base multilíngue no navegador (WASM quantizado, revisão de modelo e runtime fixadas; download/cache de modelo, sem upload do áudio nem endpoint pago). PT/EN/ES; hash do áudio, rejeição de tempos inválidos, cancelamento e fallback explícito para motor instalado ou JSON. Preparação do modelo ANTES de contratar a base/voz. Auto-finalização depois da geração autorizada no modo navegador; preservação dos ativos em caso de falha, sem reenviar etapa paga. Teste unitário com worker simulado, não inferência ONNX real. A primeira inferência e o MP4 completo em ambiente de homologação são gates de lançamento.
- Custo FAL confirmado pelo CSV do dia: USD 0,400 vídeo (16 s cobrados a 0,025/s) + USD 0,019 TTS (190 caracteres) = USD 0,419 agregado. Os intervalos de cobrança são distintos, portanto não atribuir automaticamente ambos ao mesmo job. Nenhuma geração paga adicional nesta auditoria.
- Proposta conservadora de pacotes, não ativada: quatro créditos por vídeo de 10s, custo máximo USD 0,60 + reserva USD 0,06 por vídeo (suporte/armazenamento/falhas, ainda estimada), FX de estresse 6 BRL/USD e 0,95 EUR/USD (cenários, não cotação), retenção de 10% para meios de pagamento/conversão, mais 0,39 BRL ou 0,10 USD/EUR por transação. Preços antes de tributos eventualmente devidos e margem para custos não medidos. Não lançar sem validação fiscal, FX, custo por duração, taxa real contratada e conciliação.
  | Créditos | Brasil (BRL) | EUA (USD) | Europa (EUR) |
  |---:|---:|---:|---:|
  | 60 | 89,90 | 17,90 | 17,90 |
  | 180 | 259,90 | 49,90 | 49,90 |
  | 450 | 649,90 | 119,90 | 119,90 |
- Piso de simulação por crédito, arredondado: BRL 1,40; USD 0,23; EUR 0,22. Valores somente propostos; não ativar vendas reais automaticamente. Preço de referência da Stripe Brasil: cartão nacional 3,99% + R$0,39, cartão internacional +2%, possível conversão separada. Consulta: https://stripe.com/br/pricing/local-payment-methods e https://support.stripe.com/questions/understanding-your-currency-conversion-fees?locale=pt-BR.

## Resultado de homologação da revisão v10
- Site de produção: revisão v10 confirmada. O mesmo vídeo-base, narração paga e JSON com 28 palavras vinculadas ao áudio foram aceitos. A correção de duração da trilha permitiu alcançar a montagem Full HD. A exportação no navegador em nuvem foi bloqueada por indisponibilidade de H.264/AAC. O sistema preservou os arquivos, não exportou WebM como MP4 e não gerou nova cobrança; saldo permaneceu 3.050 créditos.
- A disponibilidade dos codecs varia por dispositivo. Exigir teste de exportação real no notebook e em dispositivos móveis, com alternativa de codificação MP4 quando não houver suporte nativo. Não considerar o MP4 aprovado offline como evidência de exportação automática.
- Idiomas EN/ES: navegação traduzida no site publicado, mas ainda há textos em português e o painel de voz mantém PT-BR. O reconhecimento multilíngue na branch foi testado com worker simulado; falta inferência real e revisão integral dos formulários/voz/legendas.
- Stripe: o dashboard não tinha sessão autenticada neste navegador. Os testes automatizados de nove planos regionais e a validação SQL não substituem um pagamento real de teste, webhook, crédito único, conciliação e estorno. Checkout regional permanece desabilitado para vendas até homologação.
- Mobile: não houve teste em celular físico; indisponibilidade do executável Chromium local impediu a validação automatizada do layout nesta sessão. Não certificar compatibilidade integral.
- Estado da entrega: main/Pages mantidos estáveis. Mudanças de ASR e checkout estão no PR de preparação #3, sem merge; ativação comercial geral bloqueada até os gates acima serem concluídos. Manter o teto de US$0,60 por vídeo e não executar novas gerações pagas para repetir a amostra aprovada. Custo adicional da auditoria FAL: US$0,00.
