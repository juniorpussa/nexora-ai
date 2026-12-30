// NEXORA -> Criativos inteligentes: READ-ONLY bridge. Loaded by index.html with one <script> tag.
// It only observes the already-sanitized Hero PNG (window.__nxHeroPngDataUrl) and the product name field,
// derives a niche/category locally from that name (free, no network, no model call), and copies the result
// into a separate IndexedDB ("ci_handoff") for creative-intelligence.html.
// It never writes to the video pipeline, never calls a network or paid API, and never throws into the page.
(function () {
  "use strict";
  // Ordered rules: first match wins. Text is lower-cased and stripped of accents before testing.
  var NICHES = [
    ["moda praia", /biquin|maio\b|sunga|saida de praia|canga|moda praia|beachwear/],
    ["moda íntima", /lingerie|sutia|calcinha|cueca|pijama|camisola|meia calca/],
    ["calçados", /tenis|sapato|sandalia|chinelo|bota\b|botina|sapatilha|rasteirinha|havaiana|mocassim|salto/],
    ["bolsas e acessórios", /bolsa|mochila|carteira|necessaire|mala\b|pochete|cinto|bone\b|chapeu|lenco|oculos/],
    ["joias e bijuterias", /brinco|colar|pulseira|anel\b|alianca|bijuteria|joia|semijoia|pingente|corrente/],
    ["relógios", /relogio|smartwatch|smart watch|band\b/],
    ["moda feminina", /vestido|saia\b|blusa|cropped|conjunto feminino|legging|macacao|body\b|kimono|cardigan/],
    ["moda masculina", /camisa|camiseta|bermuda|calca\b|jaqueta|moletom|polo\b|regata|jeans|social masculin/],
    ["moda infantil", /infantil|bebe|baby|crianca|body de bebe|kids/],
    ["perfumaria", /perfume|colonia|body splash|fragrancia|deo colonia|parfum/],
    ["beleza e maquiagem", /batom|base\b|rimel|mascara de cilios|sombra|po compacto|gloss|corretivo|maquiagem|paleta|blush|iluminador/],
    ["cuidados com a pele", /creme|serum|hidratante|protetor solar|skincare|sabonete facial|esfoliante|tonico|mascara facial|vitamina c/],
    ["cabelo", /shampoo|condicionador|cabelo|capilar|escova|chapinha|secador|babyliss|progressiva|mascara capilar|peruca|mega hair/],
    ["unhas", /esmalte|unha|nail|gel uv|cortador de unha|alicate/],
    ["suplementos e fitness", /whey|creatina|suplemento|bcaa|pre treino|proteina|colageno|termogenico|halter|academia|fitness|yoga|elastico de treino|faixa elastica/],
    ["saúde e bem-estar", /massageador|massagem|colchonete|postura|corretor|ortopedic|tens\b|termometro|oximetro|vitamina/],
    ["eletrônicos", /fone|headphone|bluetooth|carregador|cabo usb|powerbank|power bank|caixa de som|smartphone|celular|tablet|camera|tv\b|projetor|webcam|ring light|microfone|gamer|teclado|mouse/],
    ["casa e decoração", /luminaria|abajur|tapete|almofada|cortina|quadro|vaso|espelho|decoracao|manta|cobertor|lencol|toalha|organizador|prateleira|nicho decorativo/],
    ["cozinha", /panela|frigideira|air fryer|airfryer|faca\b|talher|copo|garrafa|marmita|pote\b|tabua|liquidificador|cafeteira|utensilio|fruteira|escorredor/],
    ["limpeza e organização", /limpeza|vassoura|rodo\b|mop\b|aspirador|desinfetante|lavanderia|cesto|varal|multiuso/],
    ["pet", /pet\b|cachorro|cao\b|gato\b|coleira|racao|caminha pet|arranhador|petisco/],
    ["bebês e maternidade", /mamadeira|chupeta|fralda|carrinho de bebe|bebe conforto|maternidade|enxoval|mordedor/],
    ["brinquedos", /brinquedo|boneca|quebra cabeca|lego|pelucia|jogo de tabuleiro|massinha|carrinho de brinquedo/],
    ["ferramentas e construção", /furadeira|parafusadeira|chave de fenda|alicate de|ferramenta|serra\b|trena|martelo|kit de ferramentas/],
    ["automotivo", /automotivo|carro\b|moto\b|capacete|pneu|oleo de motor|aspirador automotivo|suporte veicular|tapete automotivo/],
    ["papelaria e escritório", /caderno|caneta|agenda|planner|papelaria|mochila escolar|estojo|escritorio|cadeira gamer|mesa de escritorio/],
    ["camping e esportes", /camping|barraca|bicicleta|pesca|futebol|bola\b|skate|patins|trilha|mochila de trilha|lanterna/]
  ];
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  }
  function inferNiche(name) {
    var t = norm(name);
    if (t.length < 3) return "";
    for (var i = 0; i < NICHES.length; i++) if (NICHES[i][1].test(t)) return NICHES[i][0];
    return "";
  }
  var last = "";
  function open(cb) {
    try {
      var req = indexedDB.open("ci_handoff", 1);
      req.onupgradeneeded = function () { req.result.createObjectStore("h"); };
      req.onsuccess = function () { cb(req.result); };
    } catch (e) {}
  }
  function currentOwner(){return window.NexoraSaas?.getMediaOwner?.()||"";}
  function save(hero,owner) {
    if(!owner||owner!==currentOwner())return;
    var field = document.getElementById("inlineProductName");
    var name = field && field.value ? String(field.value).slice(0, 120) : "";
    var rec = { owner:owner, hero: hero, name: name, niche: inferNiche(name), nicheSource: "name-keywords", ts: Date.now() };
    open(function (db) {
      try { if(owner!==currentOwner())return; db.transaction("h", "readwrite").objectStore("h").put(rec, owner+"|latest"); } catch (e) {} finally {db.close();}
    });
  }
  if (typeof window !== "undefined") window.__ciInferNiche = inferNiche; // fallback niche for the embedded Creative Studio tab
  if (typeof module !== "undefined" && module.exports) { module.exports = { inferNiche: inferNiche }; return; }
  setInterval(function () {
    try {
      var owner=currentOwner();if(!owner)return;
      var hero = window.__nxHeroPngDataUrl;
      if (typeof hero !== "string" || hero.length < 100 || hero.length > 14000000) return;
      var field = document.getElementById("inlineProductName");
      // Re-save when the hero changes OR when the product name changes (so the niche follows the final name).
      var sig = owner+":"+hero.length + ":" + hero.slice(-48) + "|" + (field ? field.value : "");
      if (sig === last) return;
      last = sig;
      save(hero,owner);
    } catch (e) {}
  }, 3000);
})();
