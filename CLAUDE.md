# NEXORA.AI — CONSTITUIÇÃO PERMANENTE DE ENGENHARIA E EXCELÊNCIA

## MISSÃO E DIRETRIZ SUPREMA
Transformar uma simples fotografia de qualquer produto permitido em uma campanha publicitária audiovisual completa de nível mundial, com mínimo esforço humano, máxima qualidade (meta 10/10) e custo competitivo.
Proibido aceitar mediocridade, improvisos, regressões ou declarar funcionalidades concluídas sem evidências.

## 1. PRESERVAÇÃO ABSOLUTA DAS CONQUISTAS (NÃO REGREDIR)
- **Superprodução Cinematográfica:** APROVADA (9,6/10) — Vídeo 9:16 Full HD 30fps, direção por nicho, cenas, macro, mockup, transições, áudio multi-stem, TTS PT-BR e legendas na safe zone. Preservar integralmente.
- **Creative Studio:** APROVADO (9,4/10) — GPT Image nativo, 50 tokens de direção de arte, antirrepetição, seletor Com UGC / Sem UGC, textos e CTA 100% editáveis na safe zone e exportação Full HD (9:16, 4:5, 1:1, 16:9). Preservar integralmente.
- **Proibição:** Nunca reconstruir motores aprovados nem substituir tecnologias consolidadas sem prova objetiva de superioridade.

## 2. INTELIGÊNCIA UNIVERSAL & PADRÃO MUNDIAL (10/10)
- Operar automaticamente para todos os 120 nichos e 20 formatos sem exigir engenharia de prompts do usuário.
- Requisitos obrigatórios: fotorrealismo cinematográfico, fidelidade máxima ao produto original, direção artística personalizada, iluminação de estúdio/cinema, tipografia profissional, safe zones respeitadas e zero deformações ou informações inventadas.

## 3. EFICIÊNCIA FINANCEIRA E OPERACIONAL (CUSTO ZERO EM TESTES)
- Priorizar reaproveitamento de ativos aprovados, cache seletivo e eliminação de chamadas redundantes.
- Validar orçamento antes de qualquer execução paga e bloquear cobranças duplicadas (débito atômico + estorno automático em falha).
- **Trava de Testes:** É estritamente proibido rodar testes pagos em APIs sem autorização explícita do proprietário. Todo diagnóstico, auditoria e teste unitário deve ser gratuito.
- Manter limite global de no máximo 2 jobs simultâneos na `fal.ai`.

## 4. AUTONOMIA, QUALIDADE E ORDEM DE EXECUÇÃO
- Executar autonomamente investigação, código, diagnóstico e testes gratuitos, acionando o proprietário apenas para decisão comercial, acesso protegido ou autorização financeira.
- **Classificação Estrita de Status:** Classificar cada item exclusivamente como:
  1. `Implantada e homologada`
  2. `Implantada e aguardando homologação`
  3. `Pendente de implantação`
- **Ordem de Prioridade:** (1) Preservação -> (2) Homologação -> (3) Correção de pendências -> (4) Segurança/finanças -> (5) Conclusão comercial (Liberação Creative Studio + Checkout) -> (6) Expansão.


## 5. CHECKPOINT DE CONTINUIDADE (atualizado em 2026-12-21 — v66/v67 publicadas; v68 em preparação)

**Estado publicado na `main`:** v64 (`810d5ad`) apresentação premium · v66 (`51c9204`) separação real apresentação/estúdio · v67 (`dac2027`) imagens Cinema Engine PT/EN/ES + `lang` lido no servidor. v68 (internacionalização dos motores + correção da suíte de testes) = este commit.

### Apresentação (somente notebook/desktop; celular fica para homologação física posterior)
- `nexora-cinema-skin.js` monta `#nxLanding` (função `landing()`); `nexora-landing-premium.css/.js` trazem estilos/interações novos (jornada de 4 cartões, cartões do bento, galeria Antes×Depois com textos publicitários traduzíveis, "Para quem é" com cenas + iPhone 3D, CTA final "ACESSAR STUDIO").
- **Separação real:** `applyLanding()` → `sepSync()` marca `main.shell > :not(#nxLanding)`, `footer.site-footer`, `#nxGlobalLegalFooter`, `#nxRecBar` com `hidden`+`inert`+`data-nx-lh` quando a apresentação está ativa. Visitante clicando em ACESSAR STUDIO abre o login existente e PERMANECE na apresentação (após autenticar `setLogged(true)` leva ao estúdio). Troca de ambiente sempre rola ao topo. O último elemento da apresentação é o Aviso de Responsabilidade.
- Hero: fundo rotativo (3 imagens, 45% opacidade, 8 s, crossfade 2 s, parallax ≤15 px) **intocado**; iPhone com buffer duplo + `NX_HEROBG.pin/unpin` (sincroniza só demo-2/3 = relógio — suposição a confirmar).
- Cinema Engine: `showcase/cinema-engine-{pt,en,es}.png` (1983×793, 2,5:1) escolhidas por `nxI18n.lang` em `cineSync()` (premium.js); sem a imagem do idioma volta ao cartão textual traduzido (nunca mistura idiomas).
- **v69 (encerra o design da apresentação):** botão do hero = "CONHEÇA A PLATAFORMA ↓" (rola suave até `.nx-cred`; Ver Demo de 15s preservado); ACESSAR STUDIO só no final. Banner: "🛡️ SISTEMA ANTI-BANIMENTO ● PREVENÇÃO ATIVA" + "Tecnologia **Anti-Banimento** nativa, desenvolvida para ajudar seus criativos a respeitar as regras do TikTok Shop." (EN/ES em `i18n.js`). Login novo → `setLogged(true)` mantém a APRESENTAÇÃO no topo (`forced=true`); estúdio só via ACESSAR STUDIO. Sessão já existente ao recarregar continua indo direto ao estúdio (comportamento anterior).
- **v70:** (1) Login cinematográfico em tela cheia: `nexora-login.css?v=2` + markup em `openAuthModal` (`nexora-saas.js?v=37`), fundo `showcase/nexora-login-bg.webp` (o PNG original de 1,8 MB ficou fora do repositório), ids/lógica de autenticação intactos (`nxExecEmail/Pass/AuthSubmit/AuthFb`), olho de senha, Enter envia, ESC fecha, PT/EN/ES em `i18n.js?v=41`; sem recuperação de senha (nunca existiu). Outros modais não herdam a tela cheia. (2) Destino do login: entrada no estúdio só por ação explícita — `sessionStorage.nxStudioEntered` (setada por ACESSAR STUDIO/atalhos; limpa em novo login, logout e "Apresentação"); sessão existente sem a marca abre a APRESENTAÇÃO (pré-estado em `index.html` + `forced` na skin `?v=68`). (3) "Ver Demo de 15s" reinicia o comercial atual COM áudio (gesto do clique, `muted=false`, volume 1, ícone sincronizado, demais vídeos mudos); `demo-1..5.mp4` têm faixa AAC. Validado só no notebook (CDP, 1440×900); celular e login real com Supabase pendentes de validação do proprietário.
- **v71 (áudio das demos do iPhone):** estado `audioOn` compartilhado na sequência (skin): nasce silencioso; "Ver Demo de 15s" liga uma vez e todas as trocas/repetições herdam (`pl()` usa `!audioOn`); o ícone do iPhone define a preferência para os próximos vídeos; vídeo anterior/pré-carregado sempre mudo (só o ativo emite áudio); se o navegador bloquear o áudio, toca mudo e reativa no próximo gesto (`armUnlock`). Validado no notebook: 7 trocas (todos os 5 vídeos e retorno), silenciar/religar. Obs.: o servidor local de teste não suporta Range, então a troca foi simulada com o evento `ended`.
- **v72:** (1) Login ultra premium: palco único em tela cheia (sem divisão imagem/formulário), título "Uma foto. / Uma campanha extraordinária." (Space Grotesk + Instrument Serif), 3 destaques com ícones SVG, logotipo 3D com órbita luminosa, parallax multicamadas + brilho do vidro seguindo o mouse (rAF), feixes volumétricos, reflexo, partículas; textos PT/EN/ES. Causa de um borrão: o skin aplica `backdrop-filter:blur(12px)` global a `section`/`.nx-modal-card` (neutralizado só dentro de `#nxExecOverlay.nx-auth-full`). (2) Login involuntário: causa provável = "Sair" não removia o token `sb-*-auth-token` (signOut sem cliente inicializado ou falha de rede mantém a sessão local) → `handleLogout` agora aguarda o cliente e SEMPRE executa `purgeStoredSession()` (também em `SIGNED_OUT`); atualizar a tela de login nunca autentica (não há auto-submit; só clique ou Enter). Sessões válidas intactas. (3) Botão "Ver Demo de 10s" (PT/EN/ES), áudio global preservado. **Pendente:** validar com conta real o ciclo sair → atualizar (não pode reentrar).
- **v73 (login não fecha sozinho):** causa = `loginGuard` (skin) fechava o modal em QUALQUER mudança de classe do overlay sem gesto recente (>2,5 s) — um `openAuthModal("login")` automático (401 da varredura em segundo plano) re-renderizava e disparava o fechamento. Agora o guard só barra a ABERTURA (fechado→aberto) sem gesto; `openAuthModal` ignora chamada automática com o login do mesmo modo já aberto (não apaga o digitado); `sessionStorage.nxLoginOpen` restaura o login ao atualizar (deslogado) e é limpo em `closeModal` (Fechar/ESC/login ok); `data-nx-keep` protege o login restaurado. Validado: ocioso 6 s + chamada automática, atualizar, Criar minha conta, Fechar + atualizar.
- **v74:** SAIR → `handleLogout` abre o login premium (`data-nx-keep`, ação explícita isenta da proteção); atualizar mantém o login; FECHAR volta à apresentação como visitante. Validado com Supabase simulado (signOut de 3,5 s).
- Cache-bust atual: `?v=71` (skin), `nexora-saas.js?v=40`; anterior: `?v=70` (skin), `?v=67` (premium), `i18n.js?v=42`, `nexora-saas.js?v=38`, `nexora-login.css?v=4`. Subir a cada release.

### Internacionalização (EN-US / ES)
- UI: `i18n.js` (linhas `[pt,en,es]`, chave = texto sem emoji, case-insensitive). Há avisos de responsabilidade EN/ES fiéis.
- **Roteiros/ganchos/CTAs:** `hidden-aida-i18n.js` (50 padrões N01–N50 + 30 CTAs + ganchos 10 s + bancos neutros + regex de política/alegações por idioma). `hidden-aida-engine.js` aceita `opts.lang` (`pt` padrão = comportamento original byte a byte; `en`/`es` usam o pacote via `CUR`/`withPack`). Palavra da CTA: EN "shopping bag", ES "bolsa de compras" (**REVISAR com o proprietário/plataforma**). Calibração de ritmo (`charScale` EN 0,88 / ES 1,05) é ESTIMATIVA; o laço `measureTiming/rewriteForTiming` corrige com a medição real (exige 1 narração paga por idioma).
- `hidden-narration-engine.js`: `planNarration` com `lang≠pt` força perfil AIDA localizado (ignora legacy/p10, que são PT); voz ES = Kokoro nativo (`ef_/em_`), EN = ids ElevenLabs multilingual. `functions/api/hidden-narration.js` repassa `lang`.
- **Servidor (`functions/api/generate.js`):** `nxLangCfg(body)` (lang → `language_boost`/ASR), `nxKokoroPlan(lang, voz, gênero)` (endpoint `brazilian-portuguese`/`american-english`/`spanish`; voz de outro idioma nunca é usada), ElevenLabs recebe `language_code`; narração PT mantém o pipeline original (claims + unidades por extenso), EN/ES só removem marcas. `creative-intelligence.js` (copy do Creative Studio) aceita `lang` (prompt EN/ES; PT-BR original é o padrão) e a UI envia `nx_lang`.
- `voice-catalog-i18n.js`: catálogo EN/ES (Kokoro af_/am_, ef_/em_ + ElevenLabs) com preços de lista (US$/1.000 caracteres: Kokoro 0,02 · ElevenLabs 0,10 · MiniMax 0,10; Whisper cobra por GPU, sem tarifa publicada). As 60 vozes PT-BR **não foram tocadas**. O catálogo ainda NÃO está ligado a um seletor na UI.
- Front: `window.NX_LANG` (premium.js) injeta `lang` em todo `/api/generate`; `NX_LANG.homologated = {pt:true,en:false,es:false}` → com idioma ≠ PT o botão Gerar mostra aviso e NÃO inicia (sem cobrança) até o proprietário autorizar os testes pagos e virar `homologated.en/es=true`. `NX_SCRIPT_I18N` carrega o motor EN/ES sob demanda e responde `window.buildAidaScript` fora do PT.

### Testes (todos gratuitos/locais/simulados)
- `node tests/run.js` → **519 passam, 0 falham**. Correção da falha preexistente: o working copy do Windows está em **CRLF** (autocrlf) e os testes extraem trechos por regex/indexOf assumindo LF → shim em `tests/run.js` normaliza CRLF→LF nas leituras de texto; mesmo ajuste em `tools/homologar-mp4.cjs`.
- Novo: `tests/i18n-engines.inc.js` (cobertura de 50 padrões/30 CTAs, 96 roteiros EN/ES × 4 durações, regressão PT idêntica, política, vozes, helpers do servidor, Creative Studio).
- Outros: `browser.cjs` 118/0 · `i18n.cjs` 22/0 (tag `i18n.js?v=N` agora aceita qualquer versão; orçamento visual reajustado 160→224 KB base e 320 KB total) · `creative-embed.cjs` 20/0 · `e2e-recovery` 32/0 · `e2e-finalize` 100/0 · `e2e-script` 22/0 · `e2e-resume` 16/0 (asserção de custo agora em créditos: "Consumo adicional previsto: N créditos"). Todos gratuitos, com APIs simuladas.
- Os testes de navegador antigos abriam o app como visitante; com a apresentação o estúdio fica oculto → agora injetam sessão simulada (`sb-test-auth-token`) e estilos que reexibem painéis que a "limpeza visual" esconde (`#nxRecBar.nx-rec-idle`, `#nxV82Resume`, `#btnBuild`). Asserções antigas de "US$" foram trocadas por créditos (a UI não exibe mais US$).

### Pendências (não declarar homologado sem isso)
1. **Autorização do proprietário para testes pagos** de narração+legenda por idioma (plano de custo abaixo) antes de virar `NX_LANG.homologated.en/es = true`.
2. Escuta humana das vozes EN/ES (todas marcadas `audition:true`); confirmar a palavra da CTA por plataforma (EN "shopping bag" / ES "bolsa de compras").
3. Seletor de vozes EN/ES na UI (catálogo existe, não está exposto).
4. Roteiro legado do estúdio (`index.html` `buildAidaScriptLegacy`/`buildNicheScript`, muito PT) só é substituído no EN/ES pelo motor AIDA localizado (modo neutro, sem fatos); `generate_script`/`sanitize_script` do servidor não foram internacionalizados; textos dentro de imagens do Creative Studio dependem do copy (agora multilíngue) mas não foram testados com geração real.
5. Confirmar o pareamento fundo do relógio × demo-2/3; "Pix" não verificado; strings antigas "Mercado Pago" em `nexora-saas.js` (pagamento real = Stripe); sobreposição visual do painel de recuperação no estúdio (preexistente).

### Custo previsto para homologar (USD de lista; vídeo é independente de idioma)
- Narração 15 s (≈229 car. EN / ≈270 ES): Kokoro EN 0,005 · ES 0,005; ElevenLabs/MiniMax EN 0,023 · ES 0,027. Por 10/20/30 s: proporcional aos caracteres-alvo (EN 152/305/458; ES 182/364/546). Whisper: GPU, sem tarifa publicada (centavos, estimado).
- Rota mínima recomendada: "Importar Vídeo / Adicionar Voz & Legenda (Zero GPU)" sobre um vídeo base JÁ existente → só TTS+ASR ≈ US$ 0,06 para EN+ES nos dois provedores (+ Whisper).
- Produção completa nova por idioma (opcional, só para provar o fluxo inteiro): clipes 15 s ≈ US$ 3,50 (29 créditos NEXORA) + stills/mockup ≈ US$ 0,45 → ≈ US$ 3,95 por idioma.
