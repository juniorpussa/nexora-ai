/* NEXORA UGC — superprodução UGC/comercial universal (multinicho, multi-marketplace). Planejamento PURO: sem rede, sem custo, sem chamadas pagas.
 * Camadas: (1) visual modular primeiro (clipes de 1,5–2,5 s) → (2) roteiro cronometrado por cena (10 arquétipos) → (3) voz acelerada sem respiros (parâmetros + filtro FFmpeg)
 * → (4) especificação da pós-produção determinística (cortes secos, whoosh, ducking, karaokê na zona segura) → (5) evidências p/ o Quality Lock (tools/montar-ugc.cjs).
 * Compliance Risco Zero: sem preço numérico inventado, sem promessa de cura/milagre, sem marca de terceiros. As CTAs por plataforma reutilizam o CTA_ENGINE do diretor
 * (regra do projeto: "carrinho"/"link abaixo"/"link na bio" NUNCA são falados; "sacolinha" só no TikTok Shop). */
(function (root) {
  "use strict";
  var D = (typeof require === "function" && typeof module !== "undefined") ? (function () { try { return require("./nexora-director.js"); } catch (e) { return null; } })() : root.NX_DIRECTOR;
  var FPS = 30, W = 1080, H = 1920, WPS_BASE = 2.9; // palavras/s PT-BR em fala normal (referência de cronometragem)

  // ---------- plataformas -> motor de CTA do diretor + zona segura de legenda (fração da altura, a partir do topo)
  var PLATAFORMAS = {
    tiktok: { cta: "tiktok", nome: "TikTok Shop", zona: { topo: 0.18, base: 0.725, margemDir: 0.17 } },
    shopee: { cta: "ecommerce", nome: "Shopee", zona: { topo: 0.18, base: 0.70, margemDir: 0.17 } },
    mercadolivre: { cta: "ecommerce", nome: "Mercado Livre", zona: { topo: 0.18, base: 0.70, margemDir: 0.17 } },
    reels: { cta: "instagram", nome: "Instagram Reels", zona: { topo: 0.14, base: 0.65, margemDir: 0.17 } },
    shorts: { cta: "youtube", nome: "YouTube Shorts", zona: { topo: 0.15, base: 0.66, margemDir: 0.17 } }
  };
  function plataforma(k) { k = String(k || "tiktok").toLowerCase().replace(/[^a-z]/g, ""); if (/mercado/.test(k)) k = "mercadolivre"; if (/instagram|reel/.test(k)) k = "reels"; if (/youtube|short/.test(k)) k = "shorts"; return PLATAFORMAS[k] ? k : "tiktok"; }

  // ---------- 1) VISUAL MODULAR: clipes independentes de 1,5–2,5 s. 12 s = 5 cenas; 15 s = 6 clipes (a cena 5 vira 2 clipes hero com movimentos distintos)
  var CENAS = [
    { id: 1, papel: "gancho", ini: 0, rotulo: "Gancho — ação imediata / antes-e-depois / uso real", ambiente: "ambiente doméstico ou cotidiano real, luz natural, estética UGC autêntica, ZERO fundo branco", camera: "movimento rápido de aproximação (push-in firme com leve mão-livre)", acao: "o produto entra em ação imediata ou o antes-e-depois acontece diante da câmera", produto: true },
    { id: 2, papel: "prova", ini: 2.5, rotulo: "Prova visual — benefício principal acontecendo", ambiente: "uso real compatível com o produto, luz natural lateral", camera: "plano médio estável com micro-glide lateral", acao: "demonstração prática do benefício principal na mão ou em uso real (mão humana de 5 dedos, ação funcional)", produto: true },
    { id: 3, papel: "closeup", ini: 5, rotulo: "Close-up de qualidade — acabamento/textura/encaixe", ambiente: "superfície tátil real com sombra de contato suave, bokeh raso", camera: "macro 100mm com micro-glide e foco nítido", acao: "detalhe real de acabamento, textura ou encaixe; geometria e rótulo 100% travados à imagem de referência (proibido alterar gramatura, texto ou proporções)", produto: true },
    { id: 4, papel: "objecao", ini: 7.5, rotulo: "Quebra de objeção / unboxing", ambiente: "mesa ou bancada do dia a dia, luz natural", camera: "ângulo complementar (3/4 lateral ou zenital baixo) com deslocamento suave", acao: "vista complementar, embalagem/conteúdo real ou resistência em uso cotidiano", produto: true },
    { id: 5, papel: "fechamento", ini: 10, rotulo: "Fechamento dinâmico — hero em movimento contínuo", ambiente: "cenário real com profundidade, iluminação comercial de 3 pontos, sombra de contato real", camera: "ângulo hero dinâmico em movimento contínuo (slow push-in ou dolly-out), PROIBIDO quadro congelado ou estático no final", acao: "o produto em destaque, apoiado em superfície real, câmera sempre em movimento até o último quadro", produto: true }
  ];
  var TRAVAS_UGC = [
    "REFERÊNCIA ESTRITA: reproduzir exatamente o produto da imagem (formato, proporções, cores, materiais, componentes na contagem exata); nada inventado; objeto rígido sem morphing",
    "PROIBIDO flutuar/levitar, PROIBIDO equilibrar em ponta fina; produto apoiado em superfície real com sombra de contato ou seguro por mão humana de 5 dedos em ação funcional",
    "PROIBIDO fundo branco liso, PROIBIDO fundo preto/recorte transparente; cenário real RGB opaco 9:16",
    "ZERO texto: nenhuma legenda, logotipo de terceiros, preço, selo, marca d'água ou micro-texto inventado; manter apenas o rótulo real do produto, inalterado",
    "movimento contínuo até o último quadro, sem frame congelado; clipe independente e sem som (voz, whoosh e trilha são montados depois)"
  ];
  function duracoes(sec) { return Number(sec) >= 15 ? [2.5, 2.5, 2.5, 2.5, 2.5, 2.5] : [2.5, 2.5, 2.5, 2.5, 2.0]; }
  function planoVisual(input, sec) {
    sec = Number(sec) >= 15 ? 15 : 12; var ctx = (function () { try { return require("./nexora-modular.js").inferirContexto(input); } catch (e) { return { produto: (input && (input.title || input.name)) || String(input || "o produto"), suporte: "apoiado firme em superfície real", uso: "uso real compatível com a função" }; } })();
    var d = duracoes(sec), t = 0, clipes = d.map(function (dur, i) {
      var cena = CENAS[Math.min(i, 4)], sub = i === 5 ? " (2º clipe hero: ângulo e direção de câmera DIFERENTES do clipe anterior, sem repetir o enquadramento)" : "";
      var p = "Clipe " + (i + 1) + "/" + d.length + " (" + t.toFixed(1) + "–" + (t + dur).toFixed(1) + "s) de um comercial UGC vertical 9:16 de " + ctx.produto + ". Cena: " + cena.rotulo + sub + ". Ambiente: " + cena.ambiente + ". Câmera: " + cena.camera + ". Ação: " + cena.acao + ". Suporte: " + ctx.suporte + ". " + TRAVAS_UGC.join(". ") + ".";
      var o = { n: i + 1, cena: cena.id, papel: cena.papel, inicioS: Number(t.toFixed(2)), fimS: Number((t + dur).toFixed(2)), duracaoS: dur, quadros: Math.round(dur * FPS), prompt: p, independente: true }; t += dur; return o;
    });
    return { versao: "ugc-1", ordem: ["visual", "roteiro_cronometrado", "voz_sem_respiros"], produto: ctx.produto, duracaoTotalS: sec, clipes: clipes, cortes: cortesSecos(clipes), travas: TRAVAS_UGC };
  }
  function cortesSecos(clipes) {
    return clipes.slice(1).map(function (c, k) { var t = c.inicioS, lead = 0.2; return { corte: k + 1, tempoS: t, quadro: Math.round(t * FPS), whooshInicioS: Number(Math.max(0, t - lead).toFixed(3)), whooshPicoS: t }; });
  }
  function validarPlanoVisual(pl) {
    var e = [], c = pl.clipes || [];
    if (c.length < 5) e.push("mínimo de 5 clipes");
    if (c.some(function (x) { return x.duracaoS < 1.5 || x.duracaoS > 2.5; })) e.push("todo clipe tem 1,5–2,5 s");
    var soma = c.reduce(function (s, x) { return s + x.duracaoS; }, 0); if (Math.abs(soma - pl.duracaoTotalS) > 1e-9) e.push("soma ≠ duração total");
    if (!c.length || c[0].papel !== "gancho") e.push("o 1º clipe precisa ser o gancho");
    if (!c.length || c[c.length - 1].papel !== "fechamento" || !/PROIBIDO quadro congelado/.test(c[c.length - 1].prompt)) e.push("o último clipe é hero em movimento contínuo");
    if (c.some(function (x) { return !/PROIBIDO fundo branco/.test(x.prompt) || !/PROIBIDO flutuar/.test(x.prompt) || !/REFERÊNCIA ESTRITA/.test(x.prompt); })) e.push("faltam travas universais");
    if (c.some(function (x) { return x.prompt.length > 2200; })) e.push("prompt longo demais (1 cena por prompt)");
    var ps = new Set(c.map(function (x) { return x.prompt; })); if (ps.size !== c.length) e.push("prompts repetidos");
    return { ok: !e.length, erros: e };
  }

  // ---------- 2) ROTEIRO UGC — 10 arquétipos. Cada arquétipo traz alternativas por cena (gancho/prova/qualidade/objeção/fechamento). {p}=nome curto, {dor}, {ben}
  var ARQUETIPOS = [
    { id: 1, chave: "oportunidade", nome: "Oportunidade/Achado", energia: 1.17, c: [["Achei isso e não acreditei!", "Olha o que eu achei aqui!"], ["{p} {ben}, tá na tela.", "Em uso real, {p} {ben}."], ["Olha esse acabamento de perto.", "Até o detalhe é bem-feito."], ["Chega bem protegido, sem susto.", "Funciona no dia a dia, sem complicar."], ["Não deixa essa passar!"]] },
    { id: 2, chave: "cetico", nome: "Cético Convertido", energia: 1.14, c: [["Eu achava que isso era furada!", "Juro que não acreditava nisso!"], ["Aí testei {p}, e {ben}.", "Testei {p} e me calei."], ["Olha o acabamento, de perto.", "O detalhe me convenceu."], ["Aguentou o uso do dia a dia.", "Nada de ruim no uso real."], ["Pode confiar, eu mudei de ideia."]] },
    { id: 3, chave: "dor", nome: "Solução de Dor Irritante", energia: 1.18, c: [["Cansou de {dor}?", "Chega de {dor}!"], ["{p} resolve isso na hora.", "{p} resolvendo, ao vivo."], ["Cada detalhe pensado pra isso.", "Olha de perto como ele é firme."], ["E dá pra usar todo dia.", "Simples de usar, sem enrolação."], ["Resolva isso de vez!"]] },
    { id: 4, chave: "antes_depois", nome: "Antes e Depois", energia: 1.16, c: [["Antes era assim, olha agora!", "Olha a diferença na hora!"], ["Isso é {p} em ação.", "Com {p}, {ben}."], ["Repara no detalhe.", "De perto dá pra ver a qualidade."], ["E segue assim no uso diário.", "Rotina real, resultado real."], ["Quer essa mudança também?"]] },
    { id: 5, chave: "segredo", nome: "Segredo/Custo-Benefício", energia: 1.13, c: [["Ninguém te conta esse segredo!", "Esse achado pouca gente conhece!"], ["{p} {ben}.", "Olha o que {p} entrega."], ["E o acabamento surpreende.", "E o acabamento surpreende."], ["Rende no dia a dia, sem drama.", "Usa sempre e não decepciona."], ["Entrega o que a gente precisa!"]] },
    { id: 6, chave: "review", nome: "Review Sincero com Ressalva", energia: 1.12, c: [["Vou ser bem sincero aqui!", "Review sem enrolação, olha!"], ["{p} {ben}, e eu testei.", "No uso real, {p} {ben}."], ["Só um detalhe: confira o tamanho.", "Um aviso: veja as medidas antes."], ["Fora isso, entrega o que promete.", "No geral, cumpre bem o papel."], ["Pra mim, valeu a escolha."]] },
    { id: 7, chave: "viral", nome: "Viral que Funciona", energia: 1.18, c: [["Esse viral funciona mesmo!", "Todo mundo falando disso, e agora?"], ["Testei {p} pra você ver.", "{p} {ben}, tá na tela."], ["Repara nesse detalhe aqui.", "Olha o acabamento de perto."], ["Aguenta a correria do dia.", "Bom no uso real, sem enrolação."], ["Entra nessa também!"]] },
    { id: 8, chave: "comparativo", nome: "Comparativo Direto", energia: 1.15, c: [["Esquece o jeito antigo!", "O jeito antigo ficou pra trás!"], ["Lado a lado, {p} {ben}.", "Compare: {p} {ben}."], ["Repara nesse detalhe, é outro nível.", "O acabamento fala por si."], ["E ainda facilita o seu dia.", "Muito mais prático de usar."], ["Troque hoje e sinta a diferença!"]] },
    { id: 9, chave: "presente", nome: "Utilidade Pública/Presente", energia: 1.12, c: [["Quer um presente que acerta?", "Presente útil de verdade!"], ["{p} {ben}.", "Quem ganha vai usar de verdade."], ["Olha o capricho no detalhe.", "Acabamento que dá gosto de ver."], ["Chega pronto pra presentear.", "Útil no dia a dia de qualquer um."], ["Presenteie e acerte em cheio!"]] },
    { id: 10, chave: "teste_extremo", nome: "Teste Extremo", energia: 1.17, c: [["Será que aguenta o teste?", "Hora do teste pesado!"], ["Olha {p} no uso intenso.", "{p} {ben}, mesmo no teste."], ["De perto, nenhum estrago.", "Detalhe intacto depois do teste."], ["Passou no uso do dia a dia.", "Aguentou firme, sem susto."], ["Quer testar a sua também?"]] }
  ];
  function hash(s) { s = String(s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }
  function palavras(t) { return String(t || "").trim().split(/\s+/).filter(Boolean).length; }
  function orcamentoPalavras(durS, speed) { return Math.max(2, Math.ceil(durS * WPS_BASE * (speed || 1.15))); }

  // ---------- Trava Risco Zero (texto falado e legenda)
  var MARCAS_TERCEIROS = /\b(nike|adidas|apple|iphone|samsung|xiaomi|sony|lg|jbl|puma|gucci|chanel|dior|louis\s+vuitton|natura|botic[aá]rio|o\s+botic[aá]rio|coca[- ]?cola|amazon|aliexpress|shein|magalu|americanas|casas\s+bahia|nubank|ifood|havaianas|samsung|motorola|philips|oral[- ]?b|loreal|l'or[eé]al|dove|nivea|apple\s+watch|stanley|yeti)\b/i;
  var PRECO_RX = /r\$\s*\d|\b\d+[.,]?\d*\s*(?:reais|real|pila|conto)\b|\b(?:por\s+apenas|s[óo]\s+\d|de\s+\d+\s+por)\b|\d+\s*%\s*(?:off|de\s+desconto)|desconto|promo[cç][aã]o|frete\s+gr[aá]tis|parcel\w+|\d+\s*x\s+de\s+\d/i;
  var MILAGRE_RX = /milagr\w*|\bcura\w*|\bcurar\b|tratamento\s+definitivo|resultado\s+garantido|garantid[oa]\s+100|100\s*%\s*(?:eficaz|garantido|natural)|emagre[cç]\w*\s+\d+|elimina\s+(?:diabetes|c[aâ]ncer|dor\s+cr[oô]nica)|aprovado\s+pela\s+anvisa|remove\s+(?:toda|todas)\s+/i;
  var SAUDACAO_RX = /^\s*(?:oi|ol[aá]|e\s+a[ií]|fala|salve|bom\s+dia|boa\s+tarde|boa\s+noite|oi\s+pessoal|ol[aá]\s+pessoal|ol[aá]\s+gente|oi\s+gente|gente\s+do\s+c[eé]u)\b/i;
  var SPEC_RX = /\b\d+[\d.,]*\s*(?:mah|mm|cm|kg|g|ml|w|v|hz|gb|mb|polegadas?|watts?|volts?|rpm|l)\b/i;
  var VISUAL_RX = /\b(?:embalagem|pote|r[oó]tulo|tampa|frasco|caixa\s+(?:vermelha|azul|preta)|cor\s+(?:vermelha|azul|rosa|preta)|visual)\b/i;
  var LABEL_RX = /inscri[çc][ãa]o|inscri[çc][õo]es|informa[çc][õo]es?\s+(?:sobre|nutricionais?|do\s+r[óo]tulo|da\s+embalagem|t[ée]cnicas?)|h[áa]\s+tamb[ée]m\s+informa|conhe[çc]a(?![a-zà-ú])|conhe[çc]am(?![a-zà-ú])|detalhes?\s+gr[áa]ficos?|informa[çc][õo]es?\s+como|\d+(?:[.,]\d+)?\s*gramas?|gramatura|tabela\s+nutricional|ficha\s+t[ée]cnica|gramas?\s+de(?![a-zà-ú])|\b\d+(?:[.,]\d+)?\s*(?:g|kg|mg|ml)(?![a-zà-ú])|na\s+embalagem|composi[çc][ãa]o\s+(?:[ée]|do|da)(?![a-zà-ú])|por[çc][õo]es\s+por/i;
  function riscoZero(texto, opts) {
    opts = opts || {}; var t = String(texto || ""), nome = String(opts.produto || ""), limpo = nome ? t.split(nome).join(" ") : t, f = [], aut = (opts.marcasAutorizadas || []).map(function (x) { return String(x).toLowerCase(); });
    if (PRECO_RX.test(limpo)) f.push("preço/desconto numérico");
    if (MILAGRE_RX.test(limpo)) f.push("promessa de cura/milagre/garantia");
    var mm = limpo.match(MARCAS_TERCEIROS); if (mm && aut.indexOf(mm[0].toLowerCase()) < 0 && !(nome && nome.toLowerCase().indexOf(mm[0].toLowerCase()) >= 0)) f.push("marca de terceiros: " + mm[0].toLowerCase());
    if (D) { var cl = D.claimIssues(limpo); if (cl.length) f.push("alegação proibida: " + cl[0]); var ct = D.cartIssue(t, nome); if (ct) f.push("termo comercial proibido: " + ct); }
    if (SAUDACAO_RX.test(t)) f.push("abertura com saudação");
    if (SPEC_RX.test(limpo)) f.push("leitura de especificação técnica");
    if (VISUAL_RX.test(limpo)) f.push("descrição visual da embalagem");
    if (LABEL_RX.test(limpo)) f.push("descrição de rótulo/ficha técnica ou tom de locutor");
    if (D && D.clicheHits) { var chh = D.clicheHits(limpo, nome); if (chh.length) f.push("clichê: " + chh[0]); }
    return { ok: f.length === 0, achados: f };
  }

  function nomeCurto(input) { var n = String((input && (input.nome || input.title || input.name)) || input || "o produto").replace(/\s+/g, " ").trim(); if (D && D.productShort) { try { n = D.productShort({ title: n }) || n; } catch (e) {} } n = n.split(/[-–|,(]/)[0].trim(); var ws = n.split(" "); return ws.length > 4 ? ws.slice(0, 4).join(" ") : n; }
  function arquetipoPorSeed(seed, usados) { var base = hash("arq" + seed) % 10, i = 0; usados = usados || []; while (i < 10 && usados.indexOf(ARQUETIPOS[(base + i) % 10].id) >= 0) i++; return ARQUETIPOS[(base + (i % 10)) % 10]; }

  // roteiro cronometrado: lê o plano visual (durações reais dos clipes) e distribui o texto em janelas por cena
  function roteiro(input, opts) {
    opts = opts || {}; var sec = Number(opts.duracao) >= 15 ? 15 : 12, plat = plataforma(opts.plataforma), seed = opts.seed == null ? "ugc" : opts.seed;
    var arq = opts.arquetipo ? (ARQUETIPOS.filter(function (a) { return a.id === Number(opts.arquetipo) || a.chave === opts.arquetipo; })[0] || arquetipoPorSeed(seed)) : arquetipoPorSeed(seed, opts.arquetiposUsados);
    var vis = opts.planoVisual || planoVisual(input, sec), p = nomeCurto(input), dor = (opts.dor || "perder tempo com isso"), ben = (opts.beneficio || "resolve sem complicação");
    var speed = opts.velocidade || arq.energia, cenas = {}; vis.clipes.forEach(function (c) { (cenas[c.cena] = cenas[c.cena] || []).push(c); });
    var cta = escolherCta(plat, seed, orcamentoPalavras(cenas[5].reduce(function (s, c) { return s + c.duracaoS; }, 0), speed));
    var fill = function (s) { return s.replace(/\{p\}/g, p).replace(/\{dor\}/g, dor).replace(/\{ben\}/g, ben); };
    var blocos = [1, 2, 3, 4, 5].map(function (n) {
      var dur = cenas[n].reduce(function (s, c) { return s + c.duracaoS; }, 0), orc = orcamentoPalavras(dur, speed), alts = arq.c[n - 1], txt;
      if (n === 5) { var closer = sec >= 15 ? fill(alts[0]) : ""; txt = closer && palavras(closer + " " + cta) <= orc ? closer + " " + cta : cta; }
      else { var cand = []; [p, p.split(" ").slice(0, 2).join(" "), "ele"].forEach(function (nm) { if (!cand.length) cand = alts.map(function (x) { return fill(x.split("{p}").join(nm)); }).filter(function (x) { return palavras(x) <= orc; }); }); txt = cand.length ? cand[hash(n + String(seed)) % cand.length] : alts.map(fill).sort(function (x, y) { return palavras(x) - palavras(y); })[0]; }
      return { cena: n, papel: cenas[n][0].papel, inicioS: cenas[n][0].inicioS, fimS: cenas[n][cenas[n].length - 1].fimS, janelaS: dur, orcamentoPalavras: orc, texto: txt, palavras: palavras(txt) };
    });
    var texto = blocos.map(function (b) { return b.texto; }).join(" ");
    var rz = riscoZero(texto, { produto: p, marcasAutorizadas: opts.marcasAutorizadas });
    return { versao: "ugc-1", arquetipo: { id: arq.id, chave: arq.chave, nome: arq.nome }, plataforma: plat, duracaoS: sec, produto: p, blocos: blocos, texto: texto, cta: cta, velocidade: speed, riscoZero: rz, ok: rz.ok && blocos.every(function (b) { return b.palavras <= b.orcamentoPalavras; }) };
  }
  // fallbacks curtos (mesmas regras do CTA_ENGINE: sem "carrinho", "link abaixo", "link na bio"; "sacolinha" só no TikTok) p/ janelas de 2 s
  var CTA_CURTAS = { instagram: "Toque no botão e confira.", youtube: "Toque no botão e confira.", ecommerce: "Compre agora no site oficial.", tiktok: "Toque na sacolinha e garanta a sua!" };
  function escolherCta(plat, seed, orcPalavras) {
    var motor = PLATAFORMAS[plat].cta, pool = (D && D.pickCta) ? null : null, res;
    if (D && D.pickCta) {
      var melhor = null; for (var i = 0; i < 120; i++) { res = D.pickCta(motor, String(seed) + ":" + i, 10).falada; if (palavras(res) <= orcPalavras) return res; if (!melhor || palavras(res) < palavras(melhor)) melhor = res; }
      var curta = CTA_CURTAS[motor]; return curta && palavras(curta) <= orcPalavras && palavras(curta) < palavras(melhor) ? curta : melhor;
    }
    return { tiktok: "Toque na sacolinha e garanta a sua!", ecommerce: "Compre agora no site oficial.", instagram: "Toque no botão e confira.", youtube: "Toque no botão e confira agora." }[motor];
  }
  // 10 arquétipos para o mesmo produto/plataforma (cada um passa no Risco Zero e no orçamento de palavras)
  function todosArquetipos(input, opts) { return ARQUETIPOS.map(function (a) { return roteiro(input, Object.assign({}, opts, { arquetipo: a.id })); }); }

  // ---------- 3) VOZ ACELERADA SEM PAUSAS: parâmetros de síntese + filtro FFmpeg (corta silêncio inicial/final e respiros internos > 80 ms)
  function direcaoVoz(rot) {
    var v = Math.max(1.12, Math.min(1.18, Number(rot && rot.velocidade) || 1.15));
    return { velocidade: Number(v.toFixed(2)), ritmo: "criador de conteúdo, expressivo, frases curtas e emendadas", elevenlabs: { speed: Number(Math.min(1.2, v).toFixed(2)), stability: 0.35, style: 0.55 }, minimax: { speed: Number(v.toFixed(2)), emotion: "happy" }, fallbackAtempo: Number(v.toFixed(2)), filtroFfmpeg: filtroVoz(v, false) };
  }
  function filtroVoz(vel, jaAcelerada) {
    var a = [];
    if (!jaAcelerada && vel && vel !== 1) a.push("atempo=" + Number(vel).toFixed(2));
    a.push("silenceremove=start_periods=1:start_duration=0:start_threshold=-45dB:detection=peak");
    a.push("silenceremove=stop_periods=-1:stop_duration=0.08:stop_threshold=-45dB:detection=peak");
    a.push("loudnorm=I=-16:TP=-1.5:LRA=9");
    return a.join(",");
  }

  // ---------- 4) legendas karaokê (ASS) na zona segura: tempos de palavra (reais ou estimados proporcionais ao comprimento) → \k
  function tempoPalavras(texto, inicioS, fimS) {
    var ws = String(texto).trim().split(/\s+/).filter(Boolean), tot = ws.reduce(function (s, w) { return s + w.length + 1; }, 0), t = inicioS, out = [];
    ws.forEach(function (w) { var d = (fimS - inicioS) * (w.length + 1) / tot; out.push({ palavra: w, iniS: Number(t.toFixed(3)), fimS: Number((t + d).toFixed(3)) }); t += d; });
    return out;
  }
  function ts(t) { var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return h + ":" + String(m).padStart(2, "0") + ":" + s.toFixed(2).padStart(5, "0"); }
  function gerarAss(palavrasTempo, plat, opts) {
    opts = opts || {}; var z = PLATAFORMAS[plataforma(plat)].zona, tam = opts.tamanho || 68, cx = Math.round(W * (1 - z.margemDir) / 2 + 20), ymeio = Math.round(H * (z.topo + z.base) / 2 + H * 0.08), maxY = Math.round(H * z.base), y = Math.min(ymeio, maxY - tam * 2);
    var frases = [], cur = []; palavrasTempo.forEach(function (w, i) { cur.push(w); if (cur.length >= 4 || /[.!?]$/.test(w.palavra) || i === palavrasTempo.length - 1) { frases.push(cur); cur = []; } });
    var head = "[Script Info]\nScriptType: v4.00+\nPlayResX: " + W + "\nPlayResY: " + H + "\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Karaoke,Arial,"
      + tam + ",&H0000F0FF,&H00FFFFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,2,5,60," + Math.round(W * z.margemDir) + ",0,1\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n";
    var ev = frases.map(function (fr) {
      var ini = fr[0].iniS, fim = fr[fr.length - 1].fimS, txt = fr.map(function (w) { return "{\\k" + Math.max(1, Math.round((w.fimS - w.iniS) * 100)) + "}" + String(w.palavra).toUpperCase(); }).join(" ");
      return "Dialogue: 0," + ts(ini) + "," + ts(fim) + ",Karaoke,,0,0,0,,{\\an5\\pos(" + cx + "," + y + ")}" + txt;
    }).join("\n");
    return { ass: head + ev + "\n", zona: { topoPx: Math.round(H * z.topo), basePx: maxY, centroX: cx, y: y, margemDirPx: Math.round(W * z.margemDir) } };
  }

  // ---------- 5) evidências do Quality Lock (a matriz de 100 pontos é do nexora-quality.js; aqui só se mapeiam medições → critérios)
  var META_NOTA = 9.5;
  function evidencias(m) {
    m = m || {}; var c = {};
    if (m.tecnicoOk != null) c.tecnica = m.tecnicoOk ? 1 : 0;
    if (m.cortesOk != null) c.cortes = m.cortesOk ? 1 : 0.4;
    if (m.somOk != null) c.som = m.somOk ? 1 : 0;
    if (m.roteiro) { c.narracao = m.roteiro.ok ? 0.97 : 0.4; c.gancho_cta = m.roteiro.ok ? 1 : 0.4; }
    return { criterios: Object.assign(c, m.humano || {}), criticas: m.criticas || [], revisaoHumana: m.revisaoHumana || null };
  }

  var API = { FPS: FPS, W: W, H: H, PLATAFORMAS: PLATAFORMAS, plataforma: plataforma, CENAS: CENAS, TRAVAS_UGC: TRAVAS_UGC, planoVisual: planoVisual, validarPlanoVisual: validarPlanoVisual, cortesSecos: cortesSecos,
    ARQUETIPOS: ARQUETIPOS, roteiro: roteiro, todosArquetipos: todosArquetipos, riscoZero: riscoZero, orcamentoPalavras: orcamentoPalavras, direcaoVoz: direcaoVoz, filtroVoz: filtroVoz,
    tempoPalavras: tempoPalavras, gerarAss: gerarAss, evidencias: evidencias, META_NOTA: META_NOTA, VERSION: "ugc-1" };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.NX_UGC = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
