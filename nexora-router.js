/* NEXORA.AI — Roteador de Modelos e Integração Produto×Personagem (v6.6)
 * Puro (sem rede, sem créditos). Depende de NX_DIRECTOR. Funciona no navegador (window.NX_ROUTER) e em Node.
 * HONESTIDADE:
 *  - O registro de modelos só contém endpoints que (a) já aparecem no código do servidor ("inInfra") ou (b) têm documentação oficial consultada em 2026-12-11.
 *    Preço só é informado quando a página do modelo o publica; caso contrário fica null (nunca estimado).
 *  - Cenas dos tipos C/D/E exigem passos pagos NOVOS (still integrado + validação). Até haver autorização de custo e homologação real, o plano marca
 *    essas cenas como "pendente_autorizacao" e aplica a CONTINGÊNCIA: nunca mostra produto inventado, nunca usa foto estática de personagem.
 *  - Nenhuma validação aqui é audiovisual: é planejamento. Fidelidade em vídeo só se comprova com clipe real + auditoria + revisão humana. */
(function (root) {
  "use strict";
  var D = (typeof module !== "undefined" && module.exports) ? require("./nexora-director.js") : root.NX_DIRECTOR;

  var SCENE_TYPES = {
    A: { nome: "Apresentação luxuosa do produto isolado", geracao: "palco/estúdio 3D opaco + produto recortado (birefnet) composto + vídeo de câmera", composicao: "composição protegida do recorte original", movimento: "só a câmera (push-in, órbita curta quando houver referências)", auditoria: "cor/histograma + congelamento + OCR do rótulo" },
    B: { nome: "Personagem em ação contextualizada", geracao: "cena T2I sem o produto + vídeo (movimento corporal real)", composicao: "nenhuma (o produto NÃO aparece; não se inventa um produto)", movimento: "corpo e câmera", auditoria: "fluxo óptico do movimento + diversidade de atividade" },
    C: { nome: "Personagem vestindo o produto", geracao: "1) still de referência: modelo + peça REAL (edição multi-referência / try-on); 2) validação de identidade da peça; 3) vídeo a partir do still validado", composicao: "referências da peça (frontal, costas, detalhe) + modelo", movimento: "caminhada, giro do corpo, tecido em movimento, câmera", auditoria: "série temporal: cor, estampa, proporção, bolsos/botões; reprova deformação" },
    D: { nome: "Personagem manipulando o produto", geracao: "1) still: mão/personagem + produto REAL (edição multi-referência); 2) validação; 3) vídeo do still", composicao: "recorte do produto + referência de mão/personagem; oclusão natural pelos dedos", movimento: "gesto funcional compatível (borrifar, aplicar, segurar, usar)", auditoria: "série temporal: geometria, escala, oclusão, continuidade, OCR" },
    E: { nome: "Demonstração funcional", geracao: "somente funções VERIFICADAS no anúncio; senão rebaixa para F", composicao: "produto real + uso real", movimento: "ação funcional contínua", auditoria: "função visível + marcação 'demonstração' (nunca prova de desempenho)" },
    F: { nome: "Macrofotografia de detalhes", geracao: "still do produto composto + vídeo macro 100mm", composicao: "recorte original em palco luxuoso", movimento: "micro-glide, rack focus, lente 100mm 75–95% do quadro", auditoria: "OCR + cor + nitidez do rótulo/detalhe" },
    G: { nome: "Hero Shot final", geracao: "hero blindado (Sony A7 IV 85mm f/1.4) preservando detalhes originais", composicao: "produto original em pedestal personalizado ao nicho", movimento: "push-in lento ≈3,2 s, estabiliza no frontal", auditoria: "cor + OCR + estabilidade final" }
  };

  // ---- registro de modelos. inInfra: confirmado no código do servidor por teste; docs: consultado em 2026-12-11; preço = publicado pela fal (null se não publicado)
  var MODELS = {
    kling_v3_flf: { endpoint: "fal-ai/kling-video/v3/pro/image-to-video", papel: "vídeo a partir de quadro inicial/final (gancho e cenas de produto)", refs: 1, creditos: { b1: 5, bp: 3, b3: 3 }, usd: 0.112, usdPor: "segundo", docs: "https://fal.ai/models/fal-ai/kling-video/v3/pro/image-to-video/llms.txt (start_image_url, end_image_url opcional, 3–15 s, elements, multi_prompt; US$ 0,112/s sem áudio; o servidor usa 5 s e generate_audio:false)" },
    kling_26_i2v: { endpoint: "fal-ai/kling-video/v2.6/pro/image-to-video", papel: "vídeo de ação (movimento corporal) e vídeo a partir de still validado", refs: 1, creditos: { b2: 3 }, usd: 0.07, usdPor: "segundo", docs: "https://fal.ai/models/fal-ai/kling-video/v2.6/pro/image-to-video/llms.txt (start_image_url, end_image_url opcional, 5 ou 10 s; US$ 0,07/s sem áudio; o servidor usa 5 s e generate_audio:false)" },
    flux2_edit: { endpoint: "fal-ai/flux-2/edit", papel: "edição condicionada à referência (hero blindado)", refs: 4, creditos: null, usd: 0.012, usdPor: "megapixel", docs: "https://fal.ai/models/fal-ai/flux-2/edit/llms.txt (image_urls máx. 4; US$ 0,012 por megapixel de entrada+saída; entrada redimensionada a 1 MP)" },
    nano_banana_pro_edit: { endpoint: "fal-ai/nano-banana-pro/edit", papel: "composição multi-referência (modelo + peça / mão + produto); aceita image_urls e até 14 referências no total; aspect_ratio 9:16; resolução 1K/2K/4K", refs: 14, creditos: null, usd: null, docs: "https://fal.ai/models/fal-ai/nano-banana-pro/edit/api (preço não publicado na página)" },
    nano_banana_edit: { endpoint: "fal-ai/nano-banana/edit", papel: "composição multi-referência econômica", refs: 8, creditos: null, usd: null, docs: "código do projeto" },
    flux_kontext_multi: { endpoint: "fal-ai/flux-pro/kontext/multi", papel: "edição multi-imagem condicionada", refs: 4, creditos: null, usd: null, docs: "código do projeto" },
    veo31_ref2v: { endpoint: "fal-ai/veo3.1/reference-to-video", papel: "referência-para-vídeo (image_urls para consistência do sujeito; 9:16; duração padrão 8s)", refs: 3, creditos: null, usd: null, docs: "https://fal.ai/models/fal-ai/veo3.1/reference-to-video/api (preço não publicado na página)" },
    birefnet: { endpoint: "fal-ai/birefnet", papel: "remoção de fundo/segmentação (função travada)", refs: 1, creditos: null, usd: null, docs: "código do projeto" },
    fashn_tryon_v16: { endpoint: "fal-ai/fashn/tryon/v1.6", papel: "virtual try-on de peça sobre foto de modelo (model_image + garment_image; categorias tops/bottoms/one-pieces/auto)", refs: 2, creditos: null, usd: 0.075, docs: "https://fal.ai/models/fal-ai/fashn/tryon/v1.6/llms.txt", categorias: ["tops", "bottoms", "one-pieces"] },
    image_apps_v2_tryon: { endpoint: "fal-ai/image-apps-v2/virtual-try-on", papel: "virtual try-on genérico (person_image_url + clothing_image_url)", refs: 2, creditos: null, usd: 0.04, docs: "https://fal.ai/models/fal-ai/image-apps-v2/virtual-try-on/llms.txt" },
    kling_o1_ref2v: { endpoint: "fal-ai/kling-video/o1/reference-to-video", papel: "vídeo com elementos/objetos de referência (@Element/@Image; máx. 7 referências no total; 3–10 s; 9:16)", refs: 7, creditos: null, usd: 0.112, usdPor: "segundo", docs: "https://fal.ai/models/fal-ai/kling-video/o1/reference-to-video/llms.txt" }
  };
  Object.keys(MODELS).forEach(function (k) { MODELS[k].id = k; });

  var INFRA_DEFAULT = { kling_v3_flf: true, kling_26_i2v: true, flux2_edit: true, nano_banana_pro_edit: true, nano_banana_edit: true, flux_kontext_multi: true, veo31_ref2v: true, birefnet: true }; // conferido contra functions/api/generate.js por teste
  function inInfra(id, serverSource) { return !!serverSource && serverSource.indexOf(MODELS[id].endpoint) >= 0; }

  // ---- padrões de tipos de cena por tipo de produto (kind do diretor) e domínio. Slots: [b1 gancho, b2×5 ação, bp×2 produto, b3 hero]
  var PATTERN = {
    wear: { acao: ["C", "B", "C", "B", "C"], produto: ["F", "A"] },
    timepiece: { acao: ["D", "B", "D", "B", "D"], produto: ["F", "A"] },
    fragrance: { acao: ["D", "B", "D", "B", "B"], produto: ["F", "A"] },
    handheld: { acao: ["D", "B", "E", "B", "D"], produto: ["F", "A"] },
    worn: { acao: ["C", "B", "C", "B", "B"], produto: ["F", "A"] },
    ambient: { acao: ["B", "B", "D", "B", "B"], produto: ["F", "A"] }
  };
  var DOMAIN_PATTERN = { apparel: "wear", activewear: "wear", swim: "wear", watch: "timepiece", jewelry: "timepiece", fragrance: "fragrance", footwear: "worn", eyewear: "worn", bags: "worn",
    beauty: "handheld", tech: "handheld", audio: "handheld", tools: "handheld", appliance: "handheld", kids: "handheld", food: "handheld", coffee: "handheld", cleaning: "handheld", auto: "handheld", office: "handheld", music: "handheld", garden: "handheld", health: "handheld", fitness_eq: "handheld", baby: "handheld",
    supplement: "ambient", home: "ambient", pet: "ambient", outdoor: "ambient", generic: "ambient" };


  // ---- custo documentado (USD) de um passo; null quando a fal não publica. Clipe do servidor = 5 s; imagem 720x1280 ≈ 0,92 MP (entrada ≤ 1 MP + saída)
  function custoUsd(id, o) {
    o = o || {}; var m = MODELS[id]; if (!m || m.usd == null) return null;
    if (m.usdPor === "segundo") return Number((m.usd * (o.segundos || 5)).toFixed(3));
    if (m.usdPor === "megapixel") return Number((m.usd * ((o.mpEntrada || 0.92) + (o.mpSaida || 0.92))).toFixed(3));
    return m.usd;
  }
  // categoria aceita pelo FASHN v1.6 (tops/bottoms/one-pieces); biquíni/lingerie/calçado/acessório => null (não declarado como suportado pela documentação)
  function categoriaTryOn(title) {
    var t = D.norm(title);
    if (/\b(biquini|maio|sunga|lingerie|sutia|calcinha|cueca|meia|tenis|sapato|bota|sandalia|bolsa|mochila|oculos|relogio|chapeu|bone|cinto)\b/.test(t)) return null;
    if (/\b(calca|jeans|bermuda|short|shorts|saia|legging)\b/.test(t)) return "bottoms";
    if (/\b(vestido|macacao|macaquinho|jardineira)\b/.test(t)) return "one-pieces";
    if (/\b(camiseta|camisa|blusa|regata|jaqueta|casaco|moletom|cropped|top|polo|colete)\b/.test(t)) return "tops";
    return null;
  }
  // Ranking multicritério do STILL integrado. Fatos vêm da documentação/código; os pesos são HEURÍSTICA DE ROTEAMENTO (não medição de qualidade).
  // Velocidade NÃO entra: a fal não publica tempo por modelo nas páginas consultadas (nada é estimado).
  var ESPECIALISTA = 0.25; // modelo cujo propósito documentado é exatamente a tarefa (try-on de vestuário) tem preferência sobre generalistas
  var PESOS = { fidelidade: 0.35, interacao: 0.15, custo: 0.2, referencias: 0.15, estabilidade: 0.15 };
  function rankStill(type, ctx) {
    var infra = ctx.infra || {}, auth = ctx.autorizaNovosServicos === true, cat = ctx.categoriaTryOn || null, nref = (ctx.refs && ctx.refs.produto) || 1, pessoa = ctx.refs && ctx.refs.pessoa;
    var cands = [];
    function add(id, f, ia, motivo, extra) {
      var elegivel = !!infra[id] || (auth && MODELS[id].usd != null && !infra[id]);
      if (!elegivel) return;
      var c = custoUsd(id), custo = c == null ? 0.5 : Math.max(0, 1 - Math.min(1, c / 0.2)), refs = Math.min(1, MODELS[id].refs / Math.max(2, nref + 1)), est = infra[id] ? 1 : 0.3;
      var sc = PESOS.fidelidade * f + PESOS.interacao * ia + PESOS.custo * custo + PESOS.referencias * refs + PESOS.estabilidade * est + ((extra && extra.especialista) ? ESPECIALISTA : 0);
      cands.push(Object.assign({ modelo: id, endpoint: MODELS[id].endpoint, score: Number(sc.toFixed(3)), usd: c, noCodigo: !!infra[id], motivo: motivo, especialista: !!(extra && extra.especialista), criterios: { fidelidade: f, interacao: ia, custo: Number(custo.toFixed(2)), referencias: Number(refs.toFixed(2)), estabilidade: est } }, extra || {}));
    }
    if (type === "C" && cat && ["apparel", "activewear"].indexOf(ctx.dominio) >= 0) add("fashn_tryon_v16", 1.0, 0.6, "provador virtual dedicado (" + cat + "); preserva a peça sobre foto de modelo", { exigePessoa: true, categoria: cat, especialista: true });
    add("nano_banana_pro_edit", 0.8, 1.0, "composição multi-referência (até 14 refs): modelo/mão + produto, oclusão e interação natural");
    add("flux2_edit", 0.6, 0.7, "edição condicionada com até 4 referências; barato e já no código");
    add("nano_banana_edit", 0.55, 0.8, "composição multi-referência econômica já no código");
    add("flux_kontext_multi", 0.55, 0.7, "edição multi-imagem condicionada já no código");
    cands.sort(function (a, b) { return b.score - a.score; });
    return cands;
  }
  // vídeo a partir do still validado: Kling 2.6 (mais barato, 5/10 s) por padrão; Kling 3.0 Pro quando precisa dos recursos que só ele documenta (fechar no quadro final, múltiplos planos, elementos, 3–15 s)
  function escolherVideo(ctx) {
    ctx = ctx || {}; var precisa3 = !!(ctx.fecharNoQuadroFinal || ctx.multiplosPlanos || ctx.elementos || (ctx.segundos && ctx.segundos > 10) || (ctx.segundos && ctx.segundos !== 5 && ctx.segundos !== 10));
    var id = precisa3 ? "kling_v3_flf" : "kling_26_i2v";
    return { modelo: id, endpoint: MODELS[id].endpoint, usd: custoUsd(id, { segundos: ctx.segundos || 5 }), motivo: precisa3 ? "recurso exclusivo do Kling 3.0 Pro (end_image_url/multi_prompt/elements/duração 3–15 s)" : "Kling 2.6 Pro: menor custo documentado (US$ 0,07/s sem áudio, 5 s)" };
  }
  // ---- roteador: escolhe processo/modelos por TIPO de cena considerando produto, referências, custo e autorização
  function route(type, ctx) {
    ctx = ctx || {}; var refs = ctx.refs || { produto: 1 }, auth = ctx.autorizaNovosServicos === true, infra = ctx.infra || {};
    var isGarment = ["apparel", "activewear", "swim"].indexOf(ctx.dominio) >= 0, out = { tipo: type, etapas: [], modelos: [], status: "pronto", contingencia: null, risco: "baixo", custo: { creditosVideo: 0, usdDocumentado: 0, naoDocumentado: [] } };
    function add(etapa, m, why) { out.etapas.push(etapa); out.modelos.push({ etapa: etapa, modelo: m, endpoint: MODELS[m].endpoint, noCodigo: !!infra[m], motivo: why }); var cu = custoUsd(m); if (cu != null) out.custo.usdDocumentado = Number((out.custo.usdDocumentado + cu).toFixed(3)); else if (!MODELS[m].creditos) out.custo.naoDocumentado.push(MODELS[m].endpoint); }
    if (type === "A") { add("recorte (birefnet)", "birefnet", "função travada"); add("vídeo do palco (bp)", "kling_v3_flf", "quadro inicial/final com produto composto"); out.custo.creditosVideo = 3; }
    else if (type === "F") { add("vídeo macro (bp)", "kling_v3_flf", "macro 100mm sobre o produto composto"); out.custo.creditosVideo = 3; }
    else if (type === "G") { add("hero blindado", "flux2_edit", "preserva detalhes originais"); add("vídeo do hero (b3)", "kling_v3_flf", "push-in lento"); out.custo.creditosVideo = 3; }
    else if (type === "B") { add("vídeo de ação (b2)", "kling_26_i2v", "movimento corporal real; produto ausente por desenho"); out.custo.creditosVideo = 3; }
    else if (type === "C" || type === "D" || type === "E") {
      var need = type === "C" ? (refs.produto || 0) >= 1 : (refs.produto || 0) >= 1;
      if (type === "E" && !(ctx.caracteristicasVerificadas || 0)) { out.status = "contingencia"; out.contingencia = { para: "F", motivo: "sem função verificada no anúncio: demonstração não pode ser inventada" }; out.risco = "n/a"; return out; }
      if (!need) { out.status = "contingencia"; out.contingencia = { para: type === "C" ? "F" : "A", motivo: "referências do produto insuficientes: não se inventa um produto/peça" }; return out; }
      var rk = rankStill(type, ctx), top = rk[0], vid = escolherVideo(ctx);
      if (!top) { out.status = "contingencia"; out.contingencia = { para: type === "C" ? "F" : "A", motivo: "nenhum modelo de composição elegível (sem autorização/infra)" }; return out; }
      var stillModel = top.modelo; out.ranking = rk.map(function (c) { return { modelo: c.modelo, score: c.score, usd: c.usd, noCodigo: c.noCodigo, exigePessoa: !!c.exigePessoa }; });
      add("still de referência integrado", stillModel, top.motivo + (top.exigePessoa ? " — exige foto de modelo (pessoa) fornecida" : ""));
      out.etapas.push("validação de identidade do still (cor, estampa, proporção, OCR) — reprova e NÃO avança se divergir");
      add("vídeo a partir do still validado", vid.modelo, vid.motivo);
      out.exigePessoa = !!top.exigePessoa; out.fallbackStill = rk[1] ? rk[1].modelo : null;
      out.custo.creditosVideo = 3; out.risco = type === "C" ? "alto" : "médio";
      out.alternativa = { modelo: "kling_o1_ref2v", motivo: "elementos de referência (até 7 refs) para consistência do objeto; US$ 0,112/s documentado", exigeAutorizacao: true };
      var novo = !(MODELS[stillModel].usd == null && infra[stillModel]);
      if (!auth || !infra[stillModel] || ctx.integracaoHomologada !== true) {
        out.status = "pendente_autorizacao";
        out.contingencia = { para: type === "C" ? "B+F" : "B+A", motivo: "passo pago novo (still integrado)" + (!infra[stillModel] ? " ainda SEM implementação no servidor (endpoint só documentado)" : "") + " sem autorização/homologação; até lá a cena vira ação SEM produto + apresentação do produto original em A/F/G (nunca um produto inventado, nunca foto estática de personagem)" };
      }
      if (!infra[stillModel]) out.custo.exigeNovoServico = MODELS[stillModel].endpoint;
      out.custo.usdStill = custoUsd(stillModel); out.custo.usdVideo = vid.usd; out.custo.usdTotalDocumentado = (out.custo.usdStill == null ? null : Number((out.custo.usdStill + (vid.usd || 0)).toFixed(3)));
    }
    return out;
  }

  // ---- plano de produção: 9 cenas, cada uma com tipo, rota, estratégia, auditoria e status
  function planProduction(input, sec, opts) {
    opts = opts || {}; input = typeof input === "string" ? { title: input } : (input || {});
    var camp = D.planCampaign(input, { seed: opts.seed, format: opts.format, realProof: opts.realProof }), dom = camp.classificacao.dominio;
    var pat = PATTERN[DOMAIN_PATTERN[dom] || "ambient"], nFeat = (input.features || []).filter(Boolean).length;
    var refs = { produto: opts.refsProduto == null ? 2 : opts.refsProduto, pessoa: opts.refsPessoa || 0 }, infra = opts.infra || INFRA_DEFAULT;
    var ctx = { dominio: dom, refs: refs, infra: infra, caracteristicasVerificadas: nFeat, autorizaNovosServicos: opts.autorizaNovosServicos === true, integracaoHomologada: opts.integracaoHomologada === true, categoriaTryOn: opts.categoriaTryOn === undefined ? categoriaTryOn(input.title || input.name || "") : opts.categoriaTryOn };
    var seq = [{ slot: "b1", tipo: "B" }].concat(pat.acao.map(function (t) { return { slot: "b2", tipo: t }; }), pat.produto.map(function (t) { return { slot: "bp", tipo: t }; }), [{ slot: "b3", tipo: "G" }]);
    var cenas = seq.map(function (x, i) {
      var r = route(x.tipo, ctx), efetivo = x.tipo;
      if (r.status === "contingencia" || r.status === "pendente_autorizacao") efetivo = r.contingencia.para.split("+")[0];
      var rEf = r.status === "pronto" ? r : route(efetivo === "B+F" ? "B" : efetivo, ctx);
      return { n: i + 1, slot: x.slot, tipoPlanejado: x.tipo, tipoEfetivo: efetivo, status: r.status, rota: r, rotaEfetiva: rEf, estrategia: SCENE_TYPES[x.tipo], cenaDiretor: camp.cenas[i] && camp.cenas[i].cena };
    });
    var creditosAtuais = cenas.reduce(function (s, c) { return s + (c.slot === "b1" ? 5 : 3); }, 0);
    var tipos = {}; cenas.forEach(function (c) { tipos[c.tipoPlanejado] = (tipos[c.tipoPlanejado] || 0) + 1; });
    var script = D.scriptFor(input, sec || 15, { seed: opts.seed, tiktokShop: opts.tiktokShop }), aprov = D.approveScript(script.text, input, sec || 15, { fonte: "diretor" });
    return {
      produto: camp.produto, classificacao: camp.classificacao, formato: camp.formato, direcaoDeArte: camp.direcaoDeArte, paleta: camp.paleta, musica: camp.musica, hero: camp.heroShot, politicaDeGiro: camp.politicaDeGiro,
      padraoDeCenas: DOMAIN_PATTERN[dom] || "ambient", cenas: cenas, tiposUsados: tipos,
      integracaoPersonagem: { identidade: "Product Identity Lock estendido: nenhuma cena C/D/E avança sem still validado (cor, estampa, proporção, OCR) e série temporal aprovada", contingencia: "se não validar: cena vira B + A/F/G; nunca produto inventado; nunca foto estática de personagem" },
      roteiro: { texto: aprov.texto, fonte: aprov.fonte, aprovado: aprov.ok, palavras: aprov.palavras, duracaoEstimadaS: aprov.duracaoEstimadaS, faixa: aprov.faixa, interpretacao: script.interpretacao, cta: script.cta, fonteUnica: ["voz", "legenda", "cta"] },
      custo: { creditosFluxoAtual: creditosAtuais, observacao: "créditos dos vídeos (tabela do servidor); passos de still integrado dos tipos C/D/E têm custo NÃO DEFINIDO na cobrança e dependem de autorização", novosServicosDocumentados: cenas.filter(function (c) { return c.rota.custo && c.rota.custo.exigeNovoServico; }).map(function (c) { return c.rota.custo.exigeNovoServico; }) },
      avisos: camp.avisos
    };
  }

  var API = { custoUsd: custoUsd, categoriaTryOn: categoriaTryOn, rankStill: rankStill, escolherVideo: escolherVideo, PESOS: PESOS, INFRA_DEFAULT: INFRA_DEFAULT, SCENE_TYPES: SCENE_TYPES, MODELS: MODELS, PATTERN: PATTERN, DOMAIN_PATTERN: DOMAIN_PATTERN, route: route, planProduction: planProduction, inInfra: inInfra, VERSION: "6.6" };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.NX_ROUTER = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
