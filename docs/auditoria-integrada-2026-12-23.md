# Auditoria integrada de lançamento — 23/12/2026

## Escopo e evidências
Auditoria dos sete pontos solicitados, sem novas gerações, chamadas tarifadas,
publicação, cobrança, alteração de checkout, voz, design, banco ou produção.
Base inspecionada: 01a61f28a5a1273b770f5931b73297d1995ce1be; PR #2 draft, main 7905b838ba37d2eff32a08099111482a00ae2d19.
13 arquivos locais comparados por git hash-object com os blobs remotos no HEAD:
index.html, cinco nexora-local-*.js (flux, cut, fidelity, caption, image),
functions/_middleware.js, functions/api/{social,me,checkout,webhook}.js,
nexora-cinema-skin.css, social-publisher.js; 13/13 iguais. Status combinado
GitHub sem checks. Prévia pública abriu em navegador cloud deslogado, com meta
viewport e referências aos cinco JS, social-publisher v41 e media-library v40;
não foi possível provar bytes do bundle ou deploy exato do HEAD, configuração
privada de servidor, sessão autenticada, RLS efetiva ou os motores do notebook.
Não confundir esta inspeção com homologação comercial ou aprovação de deploy.

## 1. Motores gratuitos — interface publicada, serviço remoto pendente (P0)
- Imagens 9:16: NX_LOCAL_FLUX, ComfyUI/FLUX FP8 em 127.0.0.1:8766. Runtime
  ComfyUI verificado no notebook, RTX 4050 6 GiB CUDA válida; modelo
  2338/16437 MiB preservados no acelerador 4 conexões, último estado conhecido.
  Não iniciar download novamente, nem executar preparador e acelerador juntos.
  Após SHA integral verificado, reabrir preparador original, gerar com o
  produto original, medir fidelidade e tempo; sem novas demonstrações.
- Remover fundo: NX_LOCAL_CUT, BiRefNet; OCR/fidelidade: NX_LOCAL_FIDELITY,
  RapidOCR PP-OCRv5; legenda: NX_LOCAL_CAPTION Faster-Whisper, 127.0.0.1:8765.
  Pesos/ambiente instalados conforme evidências anteriores; confirmação
  de qualidade no Studio candidato ainda pendente. Legendas só sincronizam
  a locução original, com hash/duração validados; manter as 60 vozes pagas
  ElevenLabs Multilingual v2 + MiniMax Speech-02 HD sem qualquer troca.
- NX_LOCAL_IMAGE enhancement browser; recuperação/detecção de cortes, mix,
  efeitos/whoosh, render e exportação existentes: preservar testes aprovados,
  sem tornar a geração de clipes inéditos sinônimo de pós-processamento.
- Rotas do piloto restritas por middleware. No piloto padrão: sem chamadas
  pagas; mídia library somente GET do proprietário; /api/social bloqueada;
  checkout desligado salvo sandbox chave teste e flags. Legacy/V5 não são
  automaticamente gratuitos. Loopback aponta para o dispositivo do cliente,
  não para um serviço central. Permissão de rede local/CORS, desempenho, UX,
  licenças e armazenamento precisam de confirmação comercial.

## 2. Publicação e agendamento — parcial, não liberar (P0)
- Quatro adaptadores (YouTube, Instagram, Facebook, TikTok); agendamento
  de slots em UTC, até 30 horários (limite de redes 4); owner filters,
  reivindicação, cancelamento pendente; atualizar consulta somente status
  após patch anterior. Testes locais anteriores de sessão 11/11 e UI 4/4
  mantidos (simulações, não repetidos).
- CRON_SECRET apenas indica configuração, não execução; /api/social
  protegido pelo gate piloto. Nenhum cron efetivo, credenciais, escopos,
  callback, renovação de OAuth, quotas ou IDs externos confirmados. Validar
  cron com fila fictícia, sem dispatch real, fora do modo live; status de
  cada integração. TikTok Direct Post requer auditoria pública e escopos,
  domínio de mídia verificado para pull URL; sem auditoria saídas privadas.
  Facebook/Instagram restrição informada pelo proprietário até 26/12; respeitar.
- Risco concreto: finishPost ignora falha de atualização da fila após
  publicação externa e runDue recupera lease após 15 min; é possível repetir
  uma postagem já aceita externamente. Reconciliar ID externo, estado
  publishing/unknown, idempotência por rede e tratamento de resultado incerto,
  sem retry cego. Monitorar cron, atraso e falhas; executar blocos limitados.
- Evitar segredo cron em query string, somente cabeçalho e rotação. Escopo
  de teste específico read-only/mock, em staging, sem abrir /api/social live.
  Referência TikTok: https://developers.tiktok.com/docs/en/content-posting-api-overview

## 3. Segurança e administração — P0
- Proteções presentes: autenticação bearer validada, service role apenas
  servidor nestes handlers, filtros owner; apresentação/pagamento gate;
  migracões sociais com RLS e grants restritos, biblioteca assinada por
  proprietário; testes simulados anteriores de sessão, biblioteca e social.
  Crédito Stripe atômico: screenshot anterior APROVADO sem duplicidade e
  rollback; preservar, não repetir. Não extrapolar teste para outros RPCs.
- /api/me aceita is_admin em profiles e whitelist de email; confirmar
  no Supabase real que cliente não altera credits, is_admin, plan_name,
  ledger nem funções privilegiadas por REST/RPC. Remover email admin
  literal do código, gestão de roles/revogação controlada no servidor,
  proteger contas admin com MFA e trilha de auditoria.
- adminAdjustCredits possui fallback REST de PATCH + ledger best effort:
  não é transação única; pode alterar saldo sem registro. Remover fallback
  não atômico após homologar RPC administrativo com idempotência e actor,
  motivo e limites; não confundir com RPC de compra Stripe aprovado.
- SQL histórico cria bucket de mídia social público; migração anterior
  privada reportada concluída, porém há caminho legado público no código:
  conferir buckets/policies/objetos residuais reais, signed URLs expiradas,
  isolamento de leitura/remoção/download e duas contas mesmo navegador.
  Tokens OAuth não selecionáveis pelo cliente no SQL, mas armazenados em
  colunas; exigir proteção em repouso/gestão de chaves e logs redigidos.
- URL externa fornecida por cliente é validada sintaticamente, mas
  fetch server-side de mídia segue redirecionamentos; impor allowlist
  ou proxy seguro sem IP privado/redirecionamento indevido, limites bytes,
  MIME, timeout. Risco estrutural, sem exploração. Validar rate limiting,
  proteção de segredos, estorno idempotente e orçamento de todas rotas pagas
  (guard estrito V5 não cobre toda operação no modo live). Não habilitar live.

## 4. Mobile — revisão estática concluída; homologação pendente (P1)
Viewport presente no site. CSS possui breakpoints (680/690/760/768/900);
layout adaptativo; menu mobile restaura planos, saldo, extrato, apresentação,
som em tela <=690. Topbar esconde ações a <=760; faixa 691-760 merece teste
de acesso (paleta de comandos segue), sem presumir que seja bug confirmado.
Tentativa de teste de layout local isolado em Chromium 360,390,430,768
abortou antes de carregar: launcher sem executável Chromium instalado.
Não registrar pass. Não há Safari/iPhone ou Android físico nesta sessão,
nem teste autenticado. Testar notebook primeiro (regra do usuário), depois
Android Chrome, iPhone Safari, larguras 360/390/430/768; login/reload/logout,
menu, upload/download, prévia 9:16, toque, importação, áudio e exportação,
memória e permissões. Não pedir Python ao usuário final, não redesenhar.

## 5. Infraestrutura multicliente — recomendação, não contratação
Manter Cloudflare Pages/frontend e funções leves (auth, autorização,
orquestração) + Supabase DB/Auth/storage privado; nenhum GPU no Pages.
Submeter jobs por usuário com job_id/idempotency key, reserva de orçamento,
limite simultâneo, fila durável com estados, retry limitado, cancelamento,
estorno, logging de consumo e storage assinado. CPU workers para recorte,
OCR, whisper/pós se adequado, GPU sob demanda (FLUX e modelos de vídeo
se comprovados). Não abrir notebook à internet nem usar seus recursos como
produção. Auto scale-to-zero, limite de custo e concorrência, medir p50/p95,
latência fila, aceitação e tempo faturado por etapa. Limites reais dependem
de GPU e modelo, não supor caber em 24GB sem benchmark.
Tarifa pública indicativa em 23/12: Runpod L4/A5000/3090 24GB flex US$0,75/h;
30s faturados = US$0,00625 de GPU, 180s = US$0,0375, somente GPU.
Se cada vídeo consumisse 180s agregados GPU e 70% utilização, capacidade
teórica 14 vídeos/h por GPU; pico 60/h => ceil(60*180/(3600*0,70)) = 5 GPUs.
São cenários, não medições reais nem garantias de desempenho. Incluir
cold start, storage, CPU, egress, fornecedor vídeo e voz, falhas, suporte.
Supabase storage excedente US$0,0213/GB-mês; egress acima da quota
US$0,09/GB não cacheado e US$0,03/GB cacheado. Plano e quotas reais pendentes.
Cloudflare workers free CPU 10ms por HTTP, paid até 5min; não compute de IA.
Referências:
https://www.runpod.io/product/serverless
https://docs.runpod.io/serverless/pricing
https://developers.cloudflare.com/workers/platform/limits/
https://supabase.com/docs/guides/storage/pricing
https://supabase.com/docs/guides/platform/manage-your-usage/egress

## 6. Planilha de custo 10s — entregue
NEXORA-Custos-Video-10s.xlsx na Library (libfile_3815e68bcc648191b11d93f02504fb7a).
13 componentes: clipes, voz original, GPU, CPU recorte/OCR, reconhecimento,
pós, storage, egress cache e não cache, retries, auxiliares, fixos/volume,
suporte/licenças. Meta US$0,60; valores oficiais públicos indicativos, alvo
200 caracteres não medido; 13 itens incompletos, total PENDENTE. Sem preço de
venda. Fórmulas verificadas em cenário sintético 0,10625 USD, não gravado;
arquivo reaberto e estado PENDENTE confirmado. Sem estimativa final
enganosa: só registrar custo real após reconciliação com faturas/tempos
por vídeo aprovado (incluindo falhas e retries sem duplicar cobrança).
Custos comerciais (pagamento, impostos, FX, chargebacks, margem) separados.

## 7. Checkout internacional — revisão, sem novos preços (P0)
- Stripe checkout e webhook BRL exclusivamente no backend. Valida plano,
  cents, currency, referências e pagamento; RPC idempotente. Preflight e
  flags de homologação existentes não foram alterados. Não validar Pix,
  parcelas, USD/EUR nem liquidação por texto do botão.
- Proposta: catálogo servidor por mercado (BR/BRL, US/USD, zona EUR/EUR,
  outros mercados europeus a definir); idioma independente de país.
  Mapeamento immutable de plano/mercado/moeda/preço em unidades mínimas,
  créditos, snapshot da compra; webhook assinado valida valor/moeda/conta
  e concilia reembolso/chargeback; adaptar métodos por elegibilidade da
  conta Stripe/país/moeda. Validar sandbox, webhook repetido, pagamento
  atrasado/recusado, estorno, ledger e recibo; política tributária/FX/taxas
  após custo real medido. Sem definir novos valores, contratar ou cobrar.
  Stripe oferece moedas locais e preços manuais por moeda conforme
  elegibilidade; confirmar conta específica e dados bancários.
  https://docs.stripe.com/currencies
  https://docs.stripe.com/payments/checkout/localize-prices

## Ordem próxima EXATA
(1) Enquanto FLUX baixa, corrigir somente P0 em candidato: conciliação
publicação e ajuste admin atômico, validar permissões reais no staging de
forma não destrutiva, configurar escopo gratuito somente de teste e
comprovar deploy do HEAD. Nenhuma publicação ou cobrança.
(2) Quando FLUX concluir e SHA verificado, reabrir preparador, testar
Imagens 9:16 com produto original, PNG, legenda local na locução paga
original, medir qualidade/tempo. Nada de reinstalação nem nova voz.
(3) Homologar comercial 10s 1080x1920 30fps (6 cenas e 5 cortes conforme
direção já aprovada), fidelidade, trilha/whoosh, exportação e custo
unitário real; não repetir etapas já aprovadas. Nenhum gasto não autorizado.
(4) Teste notebook -> celular, dois usuários/RLS, estado de cron/OAuth,
licenças e capacidade, e só depois checkout sandbox BR/USD/EUR, preços e
aprovação de lançamento. Manter main intacta e a meta 31/12 para estreia
01/01/2027 condicionada à homologação, não prometer sem evidência.
