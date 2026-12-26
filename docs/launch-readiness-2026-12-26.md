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
- Migração SQL somente após conferir o esquema real, reconciliar pagamentos históricos e validar em banco descartável. O acesso ao painel Supabase nesta sessão redirecionou para login. Não aplicar sem validação; não alterar saldo histórico.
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
- O painel administrativo Supabase e Cloudflare exigiu nova autenticação nesta sessão. O endereço público servia as revisões anteriores do compositor. Não se comprovou integração Git → deploy nem migração financeira; o PR deve permanecer em preparação até essa verificação.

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
