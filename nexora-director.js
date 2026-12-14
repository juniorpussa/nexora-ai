/* NEXORA.AI — Diretor Cinematográfico Universal (v6.5)
 * 120 nichos · 20 formatos publicitários · classificador · seletor de formato · planejador de campanha · auditor semântico de compatibilidade.
 * Puro (sem rede, sem créditos). Funciona no navegador (window.NX_DIRECTOR) e em Node (module.exports).
 * HONESTIDADE: classificação por palavras-chave é heurística. Baixa confiança => "inconclusivo" (plano neutro, sem inventar características).
 * Compatibilidade NÃO é lista de palavras proibidas por produto: cada texto do plano é convertido em CONCEITOS (taxonomia) e cada domínio
 * declara os conceitos que aceita. Conceito específico fora do domínio => incompatível. */
(function (root) {
  "use strict";
  function norm(s) { return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+ ]+/g, " ").replace(/\s+/g, " ").trim(); }
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // ------------------------------------------------------------ taxonomia de conceitos (palavras normalizadas, sem acento)
  var CONCEPTS = {
    supl: "creatina|whey|suplement*|proteina|shaker|scoop|dose diaria|pre treino|vitamina|capsula|ingerir|misturar o po|batido",
    gym: "academia|treino|halter|boxe|musculacao|supino|agachamento|crossfit|saco de pancada",
    muscle: "massa muscular|hipertrofia|ganho de massa|musculo|ganhar forca|definicao muscular|recuperacao muscular",
    sport: "esporte|corrida|correr|atleta|maratona|futebol|performance esportiva",
    kitchen: "cozinha|fogao|panela|receita|culinaria|chef|cozinh*|assar|forno|ingredientes|frigideira|air fryer|fritar|bancada da cozinha",
    food: "comer|sabor|degustar|prato|mordida|gourmet|bebida|refeicao|saborear|paladar",
    industrial: "oficina|obra|parafuso|furadeira|serra|industrial|soldar|martelo|chave de fenda|parafusar|canteiro",
    textile: "tecido|caimento|costura|modelagem|jeans|vestir|provador|algodao|brim|barra da calca|cintura",
    fragrance: "perfume|fragrancia|borrifa*|notas de|colonia|spray de perfume",
    skin: "pele|hidrat*|maquiagem|creme|batom|skincare|serum|poros",
    water: "piscina|praia|mar|biquini|resort|areia|verao|maio|sunga|beira d agua|banho de sol",
    tech: "tela|processador|camera do celular|camera frontal|megapixel*|bateria|aplicativo|wi fi|5g|tecnologia|software|gigabytes|resolucao 4k|carregamento rapido",
    audio: "som|graves|musica|volume|audio|fone|alto falante|microfone|equalizador",
    time: "relogio|ponteiro|mostrador|cronografo|caixa de aco|movimento automatico|pulseira de relogio|pulso",
    jewel: "joia|ouro|prata|gema|quilate|pedra preciosa|anel|colar|brinco|alianca",
    kids: "crianca|brincar|infantil|brinquedo|diversao|brincadeira|pequenos",
    baby: "recem nascido|fralda|mamadeira|chupeta|berco|para bebe|do bebe|de bebe|bebes",
    vehicle: "carro|automotivo|volante|estrada|pneu|motor|para brisa|painel do carro|moto|capacete",
    pet: "cachorro|gato|pet|animal de estimacao|focinho|coleira",
    clean: "limpeza|sujeira|mancha|desinfet*|faxina|detergente|esfregar|higieniz*",
    outdoor: "trilha|camping|acampar|montanha|pescaria|ao ar livre|barraca",
    home: "sala de estar|decoracao|sofa|quarto|movel|ambiente da casa|tapete|cortina",
    pack: "embalagem|acabamento da embalagem|lacre|frasco|rotulo|caixa do produto",
    footwear: "tenis|sapato|pisada|solado|calcado|sandalia|chinelo|bota",
    bag: "bolsa|mochila|compartimento|alca|mala|carteira",
    eyewear: "oculos|lente|armacao|uv400|haste",
    wellness: "dormir|colchao|travesseiro|massagem|relaxar|postura|bem estar|sono",
    garden: "jardim|planta|regar|horta|jardinagem|vaso",
    office: "caderno|caneta|escritorio|papelaria|mesa de trabalho|agenda",
    music: "violao|guitarra|teclado musical|instrumento|afinar|toque musical"
  };
  var CONCEPT_RE = {}; Object.keys(CONCEPTS).forEach(function (k) {
    var alts = CONCEPTS[k].split("|").map(function (t) { t = t.trim(); var pre = t.charAt(t.length - 1) === "*"; if (pre) t = t.slice(0, -1); return pre ? t + "\w*" : t + "(?:s|es)?"; });
    CONCEPT_RE[k] = new RegExp("(?:^| )(?:" + alts.join("|") + ")(?= |$)", "i");
  });
  var TOLERATED = { pack: 1 }; // citado de passagem, não é incompatível; só conta se for o ARGUMENTO principal
  function conceitos(text) { var t = " " + norm(text) + " ", out = []; Object.keys(CONCEPT_RE).forEach(function (k) { if (CONCEPT_RE[k].test(t)) out.push(k); }); return out; }

  // ------------------------------------------------------------ domínios (perfil de direção por família de produto)
  var DOM = {};
  function D(key, o) { o.key = key; DOM[key] = o; }
  D("supplement", { name: "Suplementos e nutrição esportiva", tags: ["consumable", "sport", "energy", "ingest"], allow: "supl gym muscle sport food pack wellness", benefit: "supl muscle sport wellness gym", theme: "sport", kind: "rigid",
    pal: "grafite, preto fosco, laranja/vermelho energético e brilho metálico", style: "estúdio esportivo de alto contraste, luz lateral dura", chars: "atleta adulto de treino", ward: "regata e shorts de treino técnicos, sem logos",
    hook: "atleta abre o produto sobre a bancada da academia, impacto imediato", acts: ["preparo da dose com colher medida e shaker na bancada da academia", "treino pesado: levantamento com respiração forte em academia escura", "pós-treino: atleta bebe o shake, suor e luz lateral", "rotina: dose medida pela manhã na bancada clara de casa", "corrida de rua ao amanhecer com respiração controlada", "boxe no saco de pancada em câmera lenta"],
    macro: "pó/embalagem em macro: textura do pó e rótulo nítido", hero: "pote/embalagem em pedestal escuro com luz de contorno laranja, névoa leve", cam: ["push-in firme", "whip-pan", "órbita lenta", "punch-in no impacto"], trans: "corte seco com impacto grave", fx: "partículas de pó, suor em câmera lenta",
    music: { style: "trap/eletrônico motivacional pesado", bpm: [135, 155], tags: ["fitness", "suplementos", "universal"] }, voice: "enérgica, firme, motivacional",
    arg: "constância no treino e rotina de suplementação (sem prometer resultado médico)", n: ["{p}: abriu, mediu na colher, misturou no shaker. Pronto para o treino.", "Dose medida na colher e preparo em segundos, sem bagunça.", "Fácil de levar para a academia e de repetir em qualquer treino."], spin: "sem giro: apresentação em pedestal e órbita de câmera", demo: "preparo e uso reais da dose", hero3d: "frasco/pote rígido, rótulo legível" });
  D("activewear", { name: "Moda fitness e esportiva", tags: ["wear", "sport", "energy"], allow: "textile gym sport muscle", benefit: "textile gym sport", theme: "fashion", kind: "wear",
    pal: "preto, grafite e um acento néon, luz de academia moderna", style: "editorial esportivo com movimento", chars: "atleta adulto(a) em movimento", ward: "a própria peça do produto, combinada com itens neutros sem marca",
    hook: "peça em movimento: o tecido acompanha o agachamento", acts: ["agachamento: o tecido estica sem marcar, câmera baixa", "corrida na esteira com travelling lateral", "alongamento no tatame, luz de janela", "treino funcional com cordas, câmera de ombro", "saída da academia, caminhada urbana", "espelho: ajuste da peça antes do treino"],
    macro: "trama do tecido e costura em macro", hero: "peça suspensa/dobrada em estúdio com luz de contorno", cam: ["travelling lateral", "push-in", "câmera baixa", "órbita curta"], trans: "corte no movimento", fx: "suor, tecido em câmera lenta",
    music: { style: "eletrônico/pop de academia", bpm: [125, 145], tags: ["fitness", "moda_feminina", "universal"] }, voice: "dinâmica e confiante",
    arg: "conforto, caimento e liberdade de movimento", n: ["Treinar bem começa pelo que você veste. {p}.", "Tecido que acompanha cada movimento.", "Conforto do primeiro ao último treino."], spin: "tecido/modelo/câmera em movimento; sem girar a peça como objeto rígido", demo: "movimento do tecido no corpo (modelo real necessária)", hero3d: "peça com caimento natural" });
  D("apparel", { name: "Moda e vestuário", tags: ["wear", "fashion", "visual"], allow: "textile walk", benefit: "textile", theme: "fashion", kind: "wear",
    pal: "tons terrosos/neutros, azul-índigo quando jeans, luz natural suave", style: "editorial de moda premium, profundidade rasa", chars: "modelo adulto(a) em ambiente urbano elegante", ward: "a peça do produto + calçado e acessórios neutros sem marca",
    hook: "câmera sobe do detalhe da barra até o look completo, corte de impacto", acts: ["caminhada em rua urbana charmosa, luz dourada, travelling", "modelo ajusta a peça diante do espelho do provador, close no caimento", "sentada em café elegante: o tecido em repouso", "passos em câmera lenta em galeria/loft com luz lateral", "giro suave do corpo da modelo mostrando a modelagem", "detalhe do bolso/cós/costura com a mão da modelo"],
    macro: "trama do tecido, costura e botão em macro", hero: "peça dobrada ou em cabide sobre superfície nobre, luz de softbox e contraluz", cam: ["travelling lateral", "tilt up do detalhe ao look", "push-in lento", "câmera 85mm de perfil"], trans: "match cut por movimento de tecido", fx: "tecido ao vento, luz dourada",
    music: { style: "pop/house elegante e moderno", bpm: [105, 125], tags: ["moda_feminina", "universal"] }, voice: "elegante, segura, editorial",
    arg: "caimento, modelagem e estilo no dia a dia", n: ["Tem peça que muda o look inteiro. {p}.", "Caimento que acompanha o seu corpo e o seu estilo.", "Do dia à noite, sem esforço."], spin: "NÃO girar a peça como objeto; mover tecido/modelo/câmera", demo: "caimento no corpo (modelo real necessária)", hero3d: "peça com caimento natural, sem deformar" });
  D("swim", { name: "Moda praia e resort", tags: ["wear", "fashion", "visual", "summer"], allow: "textile water", benefit: "textile water", theme: "fashion", kind: "wear",
    pal: "turquesa, areia, branco e luz dourada de fim de tarde", style: "editorial de resort ensolarado", chars: "modelo adulto(a) em cenário de resort", ward: "a peça do produto + saída de praia neutra",
    hook: "modelo caminha até a beira da piscina, câmera acompanha em câmera lenta", acts: ["beira de piscina de resort, brilho da água no tecido", "passos na areia ao pôr do sol", "mergulho de borda e saída da água em câmera lenta", "deck de madeira com drink e luz lateral", "giro leve da modelo com vento nos cabelos", "detalhe do tecido/amarração com gotas d'água"],
    macro: "textura do tecido e costura com gotas de água", hero: "peça sobre toalha branca e areia clara com luz dourada", cam: ["travelling", "câmera baixa", "órbita lenta", "push-in suave"], trans: "wipe por luz solar", fx: "reflexos de água, lens flare suave",
    music: { style: "tropical house leve/lounge de verão", bpm: [100, 120], tags: ["moda_feminina", "universal"] }, voice: "leve, sensual-elegante, relaxada",
    arg: "estilo, conforto e modelagem para o verão", n: ["O verão pede uma peça especial. {p}.", "Modelagem pensada para o seu conforto na praia e na piscina.", "Pronta para a sua próxima viagem."], spin: "sem giro de objeto; movimento da modelo e câmera", demo: "caimento no corpo (modelo real necessária)", hero3d: "peça apresentada com caimento natural" });
  D("watch", { name: "Relojoaria", tags: ["luxury", "precision", "visual", "wear"], allow: "time jewel", benefit: "time jewel", theme: "luxury", kind: "timepiece",
    pal: "preto profundo, aço escovado, dourado quente e reflexos controlados", style: "luxo macro, luz de lapidação e reflexo em superfície escura", chars: "mão e pulso de adulto(a), camisa social", ward: "punho de camisa social/blazer neutro",
    hook: "mostrador em macro: ponteiros e reflexo, corte para o pulso", acts: ["pulso ajusta o relógio no punho da camisa, aproximação do mostrador", "macro dos ponteiros e índices com micro-glide", "mão levanta o relógio contra luz lateral, reflexo na caixa", "close na coroa e na pulseira com bokeh raso", "olhar rápido ao mostrador em reunião elegante", "órbita lenta ao redor do relógio sobre pedestal escuro"],
    macro: "mostrador, ponteiros e bisel em macro extremo 100mm", hero: "relógio em pedestal de pedra escura com luz de contorno e reflexo", cam: ["macro com micro-glide", "órbita controlada", "push-in lento", "rack focus"], trans: "dissolve de reflexo", fx: "reflexos de luz no vidro, brilho do aço",
    music: { style: "cinemático sofisticado, cordas e pulso discreto", bpm: [90, 110], tags: ["universal"] }, voice: "grave, calma, sofisticada",
    arg: "design, acabamento e presença no pulso", n: ["Tempo é o único luxo que não se compra. {p}.", "Cada detalhe do mostrador foi pensado para durar.", "Presença no pulso, elegância em qualquer ocasião."], spin: "órbita de câmera controlada; no pulso, aproximação ao mostrador; sem giro do objeto solto", demo: "uso no pulso (mão real)", hero3d: "relógio rígido, ponteiros e índices exatos" });
  D("fragrance", { name: "Perfumaria", tags: ["luxury", "sensory", "visual"], allow: "fragrance jewel pack", benefit: "fragrance pack", theme: "luxury", kind: "fragrance",
    pal: "âmbar, champanhe, preto glossy e névoa dourada", style: "sensorial elegante, reflexos e névoa", chars: "mão elegante e figura em silhueta", ward: "tons escuros sofisticados, tecido fluido",
    hook: "borrifada em câmera lenta, a névoa captura a luz", acts: ["borrifada em câmera lenta contra fundo escuro", "frasco gira em órbita de câmera com reflexos no vidro", "mão pega o frasco sobre superfície espelhada", "silhueta caminha em corredor de luz âmbar", "macro do atomizador e do líquido", "véu de seda fluido e névoa dourada atrás do frasco"],
    macro: "vidro, líquido e atomizador em macro com bokeh", hero: "frasco sobre espelho escuro, luz de contorno e névoa dourada", cam: ["órbita controlada", "macro com micro-glide", "push-in lento", "rack focus"], trans: "dissolve de névoa", fx: "névoa de perfume, reflexos no vidro",
    music: { style: "cinemático sensual, sintetizador suave", bpm: [85, 105], tags: ["beleza", "universal"] }, voice: "suave, envolvente e sensorial",
    arg: "identidade olfativa, presença e elegância do frasco", n: ["Uma fragrância fala antes de você. {p}.", "Notas que deixam marca por onde você passa.", "Presença que se lembra."], spin: "órbita controlada de câmera ao redor do frasco", demo: "borrifada real (simulada só se declarada)", hero3d: "frasco de vidro rígido, rótulo nítido" });
  D("beauty", { name: "Beleza e cuidados pessoais", tags: ["sensory", "visual", "consumable", "skin"], allow: "skin pack wellness", benefit: "skin wellness", theme: "beauty",
    pal: "rosé, branco leitoso, pêssego e luz de espelho suave", style: "beauty macro limpo, pele natural", chars: "modelo adulto(a), pele natural", ward: "roupão/blusa neutra clara",
    hook: "textura do produto em macro ao toque dos dedos", acts: ["aplicação no rosto diante do espelho com luz suave", "textura sendo espalhada em macro", "rotina da manhã no banheiro claro", "mão mostra o produto junto à pele em luz lateral", "detalhe da embalagem no balcão de mármore", "antes de sair: toque final e sorriso discreto"],
    macro: "textura e cor do produto em macro extremo", hero: "produto em pedestal de mármore claro com gotas e luz suave", cam: ["macro com micro-glide", "push-in suave", "rack focus", "órbita curta"], trans: "dissolve suave", fx: "gotas, textura cremosa",
    music: { style: "pop acústico/lo-fi suave", bpm: [95, 115], tags: ["beleza", "universal"] }, voice: "acolhedora e próxima",
    arg: "textura, rotina de cuidado e sensação na pele (sem promessas médicas)", n: ["Seu momento de cuidado merece o produto certo. {p}.", "Textura agradável, aplicação simples.", "Faça parte da sua rotina."], spin: "sem giro; macro e pedestal", demo: "aplicação real (modelo real necessária)", hero3d: "embalagem rígida, rótulo nítido" });
  D("tech", { name: "Tecnologia e eletrônicos", tags: ["tech", "demo", "visual", "futuristic"], allow: "tech audio time office pack", benefit: "tech", theme: "tech",
    pal: "azul-gelo, grafite, ciano e luz de tela", style: "estúdio tech limpo com reflexos frios", chars: "mão de adulto(a) usando o aparelho", ward: "roupa neutra escura",
    hook: "tela acende e a interface ocupa o quadro", acts: ["mão usa o aparelho em mesa de trabalho moderna", "macro da tela e das bordas, reflexo frio", "demonstração da função principal em uso real", "câmera passa por trás do aparelho mostrando o design", "uso em movimento na cidade à noite com luzes de bokeh", "detalhe de porta/botão com micro-glide"],
    macro: "bordas, câmeras/botões e tela em macro", hero: "aparelho flutuando em estúdio com luz ciano e sombra suave", cam: ["órbita suave", "push-in", "macro glide", "whip-pan"], trans: "glitch sutil/wipe de luz", fx: "reflexos de tela, linhas de luz",
    music: { style: "eletrônico futurista, synth moderno", bpm: [110, 130], tags: ["tech", "universal"] }, voice: "clara, moderna e objetiva",
    arg: "desempenho e funções que o anúncio informa", n: ["Tecnologia que simplifica o seu dia. {p}.", "Design e desempenho na palma da mão.", "Veja como funciona na prática."], spin: "órbita de câmera; objeto estável (rotação suave só se for apresentação flutuante)", demo: "uso real do aparelho", hero3d: "aparelho rígido, sem texto alucinado na tela" });
  D("audio", { name: "Áudio", tags: ["tech", "sensory", "demo", "futuristic"], allow: "audio tech music pack", benefit: "audio tech", theme: "tech",
    pal: "preto, grafite e acento de cor vibrante, luz de palco", style: "estúdio de áudio com reflexos e ritmo visual", chars: "pessoa curtindo música (sem rosto em destaque)", ward: "streetwear neutro",
    hook: "graves visíveis: poeira/água vibra ao lado do produto", acts: ["mão toca e o aparelho responde ao ritmo", "ambiente de festa íntima com luzes ao fundo", "close nos controles e nos alto-falantes", "uso na rua com batida ao fundo", "macro da malha/almofada e do acabamento", "pessoa de costas curtindo música em luz de neon"],
    macro: "malha do alto-falante/almofadas e controles em macro", hero: "produto em pedestal escuro, anéis de luz pulsando", cam: ["push-in no ritmo", "órbita lenta", "whip-pan", "macro glide"], trans: "corte na batida", fx: "ondas visuais, luz pulsante",
    music: { style: "eletrônico/hip-hop com graves", bpm: [110, 140], tags: ["tech", "universal"] }, voice: "moderna e rítmica",
    arg: "qualidade de som e praticidade (conforme a descrição)", n: ["Música muda tudo. {p}.", "Som que você sente e design que você vê.", "Leve a sua playlist para qualquer lugar."], spin: "órbita de câmera", demo: "uso real", hero3d: "produto rígido, sem texto alucinado" });
  D("footwear", { name: "Calçados", tags: ["wear", "sport", "visual", "rugged"], allow: "footwear walk sport textile", benefit: "footwear sport walk", theme: "fashion",
    pal: "concreto urbano, luz de contorno e acento de cor da própria cor do produto", style: "street/sport editorial, câmera baixa", chars: "pessoa de pernas e pés em movimento", ward: "calça neutra sem marca",
    hook: "pisada em câmera lenta no concreto, câmera ao nível do chão", acts: ["pisada em poça e asfalto, câmera baixa", "caminhada urbana com travelling de pés", "amarração do cadarço em close", "corrida leve em pista, câmera lateral", "salto/transição e aterrissagem em câmera lenta", "detalhe do solado e da costura com micro-glide"],
    macro: "solado, costuras e malha em macro", hero: "calçado em pedestal de concreto claro com luz de contorno", cam: ["câmera baixa", "travelling lateral", "órbita curta", "punch-in na pisada"], trans: "corte na pisada", fx: "poeira, respingos em câmera lenta",
    music: { style: "hip-hop/eletrônico urbano", bpm: [100, 130], tags: ["calcados", "fitness", "universal"] }, voice: "urbana e confiante",
    arg: "conforto, pisada e estilo", n: ["O passo certo faz toda a diferença. {p}.", "Conforto que você sente a cada pisada.", "Estilo para cada caminho."], spin: "órbita de câmera ou calçado preso em pedestal; sem rolar solto", demo: "uso real com pés", hero3d: "calçado rígido, solado e costuras exatos" });
  D("bags", { name: "Bolsas, mochilas e acessórios", tags: ["wear", "fashion", "visual", "rugged"], allow: "bag textile walk pack", benefit: "bag", theme: "fashion",
    pal: "couro/lona em tons naturais, luz dourada de cidade", style: "editorial urbano, lifestyle", chars: "pessoa em deslocamento urbano", ward: "look neutro",
    hook: "alça é ajustada e a bolsa se encaixa no ombro", acts: ["abre o zíper e mostra compartimentos arrumados", "caminhada urbana com a peça no ombro", "mão pega a peça de cima da mesa do café", "macro do zíper e da costura", "viagem: peça sobre a mala em aeroporto claro", "câmera 85mm de perfil da peça no ombro"],
    macro: "couro/lona, zíper e costura em macro", hero: "peça sobre pedestal claro com luz de contorno, 3/4", cam: ["push-in", "travelling", "macro glide", "tilt"], trans: "match cut", fx: "luz dourada",
    music: { style: "pop/house lifestyle", bpm: [105, 125], tags: ["moda_feminina", "universal"] }, voice: "elegante e prática",
    arg: "organização, resistência e estilo", n: ["Praticidade com estilo. {p}.", "Espaço para tudo que importa.", "Do trabalho ao fim de semana."], spin: "sem giro solto; órbita curta de câmera", demo: "uso real", hero3d: "peça rígida, contagem de zíperes e bolsos exata" });
  D("jewelry", { name: "Joias e bijuterias", tags: ["luxury", "visual", "sensory", "precision"], allow: "jewel pack", benefit: "jewel", theme: "luxury", kind: "timepiece",
    pal: "preto veludo, dourado, brilho de contorno", style: "macro luxuoso com faíscas de luz", chars: "mão e pescoço elegantes", ward: "decote/blusa neutra escura",
    hook: "faísca de luz percorre a peça em macro", acts: ["mão coloca a peça com cuidado", "macro das pedras com faíscas e bokeh", "peça sobre veludo com luz em movimento", "pescoço e punho em luz lateral suave", "caixa abrindo e a peça aparecendo", "órbita lenta ao redor da peça em pedestal"],
    macro: "metal, pedras e fecho em macro extremo", hero: "peça sobre veludo escuro com luz de contorno e brilho", cam: ["macro glide", "órbita controlada", "rack focus", "push-in lento"], trans: "dissolve com brilho", fx: "faíscas de luz, bokeh dourado",
    music: { style: "cinemático delicado, piano e cordas", bpm: [80, 100], tags: ["beleza", "universal"] }, voice: "suave e sofisticada",
    arg: "design, brilho e acabamento", n: ["Alguns detalhes brilham sozinhos. {p}.", "Acabamento pensado em cada milímetro.", "Para presentear ou se presentear."], spin: "órbita de câmera; nunca girar a peça solta", demo: "uso real", hero3d: "peça rígida, pedras e elos exatos" });
  D("eyewear", { name: "Óculos", tags: ["wear", "fashion", "visual"], allow: "eyewear outdoor water walk", benefit: "eyewear", theme: "fashion",
    pal: "azul-céu, dourado e luz solar", style: "lifestyle ensolarado com reflexos", chars: "pessoa de perfil", ward: "look de verão neutro",
    hook: "óculos entram no rosto e refletem a cidade", acts: ["mão coloca os óculos, reflexo na lente", "caminhada ao sol com brilho nas hastes", "perfil lateral em luz dourada", "macro da dobradiça e da armação", "óculos sobre superfície clara com sombra nítida", "olhar para o horizonte em câmera lenta"],
    macro: "dobradiça, lente e armação em macro", hero: "óculos sobre pedestal claro com luz solar e sombra suave", cam: ["push-in", "órbita curta", "perfil 85mm", "macro glide"], trans: "wipe de luz solar", fx: "reflexos nas lentes, lens flare",
    music: { style: "indie pop ensolarado", bpm: [100, 120], tags: ["moda_feminina", "universal"] }, voice: "leve e estilosa",
    arg: "estilo e proteção conforme especificação do anúncio", n: ["O olhar muda com o óculos certo. {p}.", "Armação leve e lente com reflexo estiloso.", "Pronto para o sol."], spin: "órbita de câmera ou mão girando levemente; sem rolar solto", demo: "uso real", hero3d: "armação rígida, hastes exatas" });
  D("food", { name: "Alimentos e gastronomia", tags: ["consumable", "sensory", "visual"], allow: "food kitchen pack wellness", benefit: "food kitchen", theme: "food",
    pal: "tons quentes de madeira, vermelho-tomate, verde-ervas, luz de janela", style: "food photography com vapor e textura", chars: "mãos de cozinheiro(a) e quem prova", ward: "avental neutro",
    hook: "primeira mordida/porção em câmera lenta com vapor", acts: ["mão serve a porção em prato rústico com vapor", "macro da textura e do brilho", "preparo simples na bancada, mãos em ação", "mesa posta com luz de janela", "primeira mordida em câmera lenta", "embalagem ao lado do prato finalizado"],
    macro: "textura, vapor e brilho em macro extremo", hero: "produto e prato finalizado em madeira rústica com vapor e luz lateral", cam: ["macro glide", "push-in suave", "top-down", "rack focus"], trans: "corte no movimento da colher", fx: "vapor, gotas, farelos em câmera lenta",
    music: { style: "acústico/groove leve, sabor caseiro", bpm: [95, 115], tags: ["cozinha", "universal"] }, voice: "calorosa e apetitosa",
    arg: "sabor, praticidade e momento à mesa (sem alegações de saúde não informadas)", n: ["Sabor que dá vontade de repetir. {p}.", "Fácil de preparar, difícil de resistir.", "Leve para a sua mesa."], spin: "sem giro; macro e top-down", demo: "preparo e servir reais", hero3d: "embalagem rígida, rótulo nítido" });
  D("coffee", { name: "Café, chás e bebidas", tags: ["consumable", "sensory", "visual"], allow: "food kitchen pack wellness", benefit: "food kitchen", theme: "food",
    pal: "marrom-café, creme, cobre e luz de manhã", style: "ritual de manhã, vapor e luz lateral", chars: "mãos de quem prepara", ward: "suéter/avental neutro",
    hook: "primeiro fio de bebida caindo na xícara em câmera lenta", acts: ["água/leite caindo na xícara com vapor", "macro dos grãos/folhas e do aroma", "mãos preparam a bebida na bancada de manhã", "xícara sobre a mesa junto à janela", "primeiro gole em câmera lenta", "embalagem ao lado dos acessórios do preparo"],
    macro: "grãos/folhas e vapor em macro", hero: "embalagem e xícara fumegando em madeira com luz de janela", cam: ["macro glide", "push-in", "top-down", "rack focus"], trans: "corte no pingar", fx: "vapor, respingos, grãos",
    music: { style: "jazz lo-fi/acústico suave", bpm: [85, 105], tags: ["cozinha", "universal"] }, voice: "calma e acolhedora",
    arg: "ritual, aroma e sabor", n: ["Seu dia começa melhor com {p}.", "Aroma que preenche a casa.", "Um ritual simples, um prazer diário."], spin: "sem giro", demo: "preparo real", hero3d: "embalagem rígida, rótulo nítido" });
  D("appliance", { name: "Eletrodomésticos e cozinha", tags: ["demo", "utility", "kitchen", "visual"], allow: "kitchen food clean pack home", benefit: "kitchen food", theme: "appliance",
    pal: "inox escovado, branco limpo, madeira clara, luz de cozinha moderna", style: "comercial de TV, cozinha de revista", chars: "pessoa cozinhando com naturalidade", ward: "avental/camisa neutra",
    hook: "alimento entra e sai pronto: resultado em 2 segundos de câmera lenta", acts: ["mão carrega o aparelho com ingredientes frescos", "painel/controles em uso, close nos botões", "o preparo acontece com vapor e brilho", "porção servida à mesa da família", "câmera lateral mostra tamanho e capacidade com a mão ao lado", "limpeza prática depois do uso"],
    macro: "painel, controles e acabamento em macro", hero: "aparelho em bancada de cozinha de revista, luz de janela e contraluz", cam: ["push-in", "travelling lateral", "top-down", "órbita curta"], trans: "corte no movimento da porta/tampa", fx: "vapor, brilho do inox",
    music: { style: "pop/groove positivo de comercial", bpm: [100, 120], tags: ["cozinha", "casa", "universal"] }, voice: "clara, simpática e confiante",
    arg: "praticidade, rapidez e funções informadas no anúncio", n: ["Cozinhar ficou mais prático. {p}.", "Menos tempo na cozinha, mais tempo à mesa.", "Resultado que a família percebe."], spin: "sem giro solto; órbita curta de câmera", demo: "uso real", hero3d: "aparelho rígido, botões e painel exatos" });
  D("tools", { name: "Ferramentas e construção", tags: ["demo", "utility", "rugged", "industrial"], allow: "industrial home vehicle pack", benefit: "industrial", theme: "tools",
    pal: "aço, laranja de segurança, concreto e madeira bruta", style: "industrial cru, luz dura e poeira", chars: "profissional de oficina/obra", ward: "macacão/camisa de trabalho sem marca",
    hook: "faísca/serragem voa em câmera lenta no primeiro uso", acts: ["ferramenta entra em ação sobre a madeira/metal", "close na empunhadura firme da mão", "bancada de oficina organizada com luz dura", "macro do mecanismo/encaixe", "câmera lateral mostrando o trabalho concluído", "troca/ajuste de acessório com mão ágil"],
    macro: "mecanismo, encaixe e acabamento em macro", hero: "ferramenta em bancada de aço com luz lateral e poeira em suspensão", cam: ["push-in", "câmera baixa", "órbita curta", "punch-in"], trans: "corte seco com impacto", fx: "serragem, faíscas, poeira",
    music: { style: "rock/eletrônico pesado industrial", bpm: [110, 135], tags: ["ferramentas", "universal"] }, voice: "firme e direta",
    arg: "robustez e praticidade conforme especificação", n: ["Serviço bem feito começa com a ferramenta certa. {p}.", "Pegada firme, acabamento limpo.", "Pronta para o trabalho pesado."], spin: "sem giro solto; câmera orbita a bancada", demo: "uso real", hero3d: "ferramenta rígida, componentes exatos" });
  D("kids", { name: "Brinquedos e infantil", tags: ["demo", "kids", "visual", "playful"], allow: "kids baby home pack", benefit: "kids", theme: "kids",
    pal: "cores vivas e primárias, luz de sala ensolarada", style: "lúdico e colorido, câmera na altura da criança", chars: "criança acompanhada de adulto (sem rosto em destaque)", ward: "roupas coloridas sem marca",
    hook: "mãos pequenas abrem e o brinquedo ganha vida", acts: ["mãos pequenas montam/usam o brinquedo no tapete", "adulto e criança brincam juntos na sala clara", "close da diversão: sorrisos fora de foco, mãos em ação", "câmera baixa na altura da criança", "macro das peças coloridas", "brinquedo exibido sobre a prateleira organizada"],
    macro: "peças, cores e encaixes em macro", hero: "brinquedo em palco colorido e luz suave", cam: ["câmera baixa", "push-in", "travelling lateral", "órbita curta"], trans: "corte colorido/wipe lúdico", fx: "confete sutil, brilho",
    music: { style: "pop alegre infantil moderno", bpm: [110, 130], tags: ["brinquedos", "universal"] }, voice: "alegre e carinhosa",
    arg: "diversão e interação (indicar faixa etária do anúncio)", n: ["A brincadeira que une a família. {p}.", "Cores, encaixes e muita imaginação.", "Diversão garantida."], spin: "sem giro solto", demo: "uso real com mãos", hero3d: "peças exatas, sem inventar componentes" });
  D("baby", { name: "Bebê e maternidade", tags: ["emotional", "visual", "care"], allow: "baby kids home wellness pack", benefit: "baby wellness", theme: "kids",
    pal: "branco, bege, azul/rosé suave, luz de manhã", style: "afetivo, luz suave", chars: "adulto cuidando (sem rosto em destaque)", ward: "tons claros",
    hook: "mão adulta pega o produto com cuidado", acts: ["quarto do bebê organizado em luz de manhã", "mãos de adulto usam o produto com carinho", "macro do material macio", "passeio leve ao ar livre", "detalhe de segurança/ajuste", "produto exposto sobre móvel claro"],
    macro: "material e acabamento macios em macro", hero: "produto em quarto claro com luz suave", cam: ["push-in lento", "travelling suave", "macro glide", "órbita curta"], trans: "dissolve suave", fx: "luz difusa",
    music: { style: "piano/acústico delicado", bpm: [80, 100], tags: ["brinquedos", "universal"] }, voice: "calma e afetuosa",
    arg: "cuidado, conforto e praticidade conforme o anúncio", n: ["Cuidado começa nos detalhes. {p}.", "Pensado para a rotina de quem cuida.", "Conforto para toda a família."], spin: "sem giro", demo: "uso real com mãos", hero3d: "produto rígido, componentes exatos" });
  D("cleaning", { name: "Limpeza e organização", tags: ["demo", "utility", "measurable", "home"], allow: "clean home pack kitchen", benefit: "clean home", theme: "home",
    pal: "branco, azul-claro, limão e luz de janela", style: "comercial de utilidade, claro e limpo", chars: "pessoa fazendo limpeza (sem rosto em destaque)", ward: "roupa casual clara",
    hook: "uma passada e a mancha some em câmera lenta", acts: ["aplicação na superfície suja, close em ação", "esfregar/limpar com mão firme", "antes e depois lado a lado só se houver prova real fornecida", "macro da espuma/ação do produto", "ambiente limpo e brilhando em luz de janela", "guardar o produto no armário organizado"],
    macro: "espuma, textura e gotas em macro", hero: "produto em bancada limpa, luz de janela e reflexos", cam: ["push-in", "top-down", "travelling lateral", "macro glide"], trans: "wipe por passada de pano", fx: "espuma, brilho",
    music: { style: "pop animado de comercial", bpm: [105, 125], tags: ["casa", "universal"] }, voice: "enérgica e prática",
    arg: "praticidade e limpeza conforme o que o anúncio informa (sem promessas não informadas)", n: ["Limpar ficou mais fácil. {p}.", "Aplicação simples, resultado que você vê.", "Casa em ordem sem esforço."], spin: "sem giro", demo: "uso real; antes/depois só com prova real", hero3d: "embalagem rígida, rótulo nítido" });
  D("auto", { name: "Automotivo e motos", tags: ["demo", "utility", "rugged", "futuristic"], allow: "vehicle clean tech industrial pack", benefit: "vehicle", theme: "auto",
    pal: "grafite, vermelho esportivo, reflexo de carenagem e luz de garagem", style: "garagem/estrada cinematográfica, reflexos", chars: "motorista/adulto (sem rosto em destaque)", ward: "roupa casual escura",
    hook: "produto aplicado ao veículo com reflexo da carenagem no quadro", acts: ["mão instala/aplica o produto no veículo", "close no resultado sobre a pintura/painel", "estrada ao entardecer vista pelo retrovisor", "garagem com luz lateral e reflexos", "macro do acabamento e do encaixe", "detalhe de uso durante a condução (câmera fixa, sem distrair)"],
    macro: "acabamento, texturas e encaixe em macro", hero: "produto sobre capô/painel limpo com luz de contorno", cam: ["travelling lateral", "push-in", "câmera baixa", "órbita curta"], trans: "corte com whoosh de passagem", fx: "reflexos de pintura, poeira de estrada",
    music: { style: "eletrônico/rock de estrada", bpm: [110, 135], tags: ["automotivo", "universal"] }, voice: "firme e confiante",
    arg: "praticidade e acabamento conforme anúncio", n: ["Seu veículo merece o melhor cuidado. {p}.", "Instalação simples, visual de outro nível.", "Pronto para a estrada."], spin: "sem giro solto", demo: "uso real", hero3d: "produto rígido, encaixes exatos" });
  D("home", { name: "Casa, decoração e conforto", tags: ["visual", "home", "emotional"], allow: "home textile wellness clean kitchen pack", benefit: "home wellness", theme: "home",
    pal: "madeira clara, off-white, verde-oliva e luz natural", style: "revista de decoração, luz de janela", chars: "pessoa relaxando em casa", ward: "roupa casual clara",
    hook: "o ambiente se transforma com a peça no lugar", acts: ["peça colocada no ambiente, câmera revela a sala", "luz de fim de tarde sobre a peça", "mão ajusta/usa a peça em momento de conforto", "macro do material e do acabamento", "cena de família/leitura com a peça ao fundo", "visão ampla do ambiente finalizado"],
    macro: "material e acabamento em macro", hero: "peça em ambiente de revista com luz natural lateral", cam: ["travelling lento", "push-in", "macro glide", "tilt"], trans: "dissolve suave", fx: "luz de janela, poeira dourada",
    music: { style: "lo-fi/acústico acolhedor", bpm: [85, 105], tags: ["casa", "universal"] }, voice: "acolhedora",
    arg: "conforto, estilo e transformação do ambiente", n: ["O lar muda com os detalhes. {p}.", "Conforto e estilo no mesmo lugar.", "Do jeito que a sua casa merece."], spin: "sem giro", demo: "uso real", hero3d: "peça rígida, dimensões exatas" });
  D("pet", { name: "Pet", tags: ["emotional", "playful", "visual"], allow: "pet outdoor pack clean", benefit: "pet", theme: "pet",
    pal: "tons quentes, verde de parque, luz de tarde", style: "afetivo e leve", chars: "tutor(a) e pet (sem rosto humano em destaque)", ward: "roupa casual",
    hook: "o pet corre ao ver o produto", acts: ["pet cheira e se interessa pelo produto", "tutor oferece/usa o produto", "passeio no parque com luz dourada", "pet descansa/brinca satisfeito", "macro do material do produto", "produto no cantinho do pet na sala"],
    macro: "material e acabamento em macro", hero: "produto em cenário doméstico quente com luz suave", cam: ["câmera baixa", "travelling", "push-in", "macro glide"], trans: "corte no movimento do pet", fx: "luz dourada",
    music: { style: "pop acústico alegre", bpm: [100, 120], tags: ["pet", "universal"] }, voice: "carinhosa e animada",
    arg: "bem-estar e diversão do pet conforme anúncio", n: ["Quem tem pet sabe o valor de um bom momento. {p}.", "Pensado para o conforto do seu melhor amigo.", "Ele vai agradecer."], spin: "sem giro", demo: "uso real com pet real", hero3d: "produto rígido, componentes exatos" });
  D("fitness_eq", { name: "Equipamentos de treino", tags: ["demo", "sport", "energy", "rugged"], allow: "gym muscle sport wellness pack", benefit: "gym muscle sport", theme: "sport",
    pal: "preto, aço e acento vermelho/laranja", style: "academia crua, luz dura", chars: "atleta adulto(a)", ward: "roupa de treino sem logos",
    hook: "primeira repetição em câmera lenta com impacto", acts: ["série pesada em academia escura", "macro de empunhadura/mecanismo", "treino em casa com o equipamento", "ajuste de carga com mão firme", "respiração e suor entre séries", "equipamento arrumado no canto da academia"],
    macro: "mecanismo, material e empunhadura em macro", hero: "equipamento em pedestal escuro com luz de contorno", cam: ["câmera baixa", "push-in", "whip-pan", "órbita lenta"], trans: "corte com impacto", fx: "suor, poeira de magnésio",
    music: { style: "trap/eletrônico motivacional", bpm: [135, 155], tags: ["fitness", "universal"] }, voice: "enérgica",
    arg: "resistência e praticidade no treino", n: ["Treino em casa de verdade. {p}.", "Resistência para a sua evolução.", "Foco e disciplina."], spin: "sem giro solto; órbita de câmera", demo: "uso real", hero3d: "equipamento rígido, componentes exatos" });
  D("outdoor", { name: "Outdoor, camping e aventura", tags: ["demo", "rugged", "energy", "visual"], allow: "outdoor sport water vehicle pack", benefit: "outdoor sport", theme: "outdoor",
    pal: "verde-floresta, terra e céu de amanhecer", style: "aventura épica com luz natural", chars: "aventureiro(a) adulto(a)", ward: "roupa técnica sem logos",
    hook: "amanhecer na montanha e o produto em uso", acts: ["montagem rápida no acampamento ao amanhecer", "travessia de trilha com travelling", "uso do produto sob chuva leve", "mão firme na empunhadura em rocha", "fogueira ao anoitecer com luz quente", "macro do material resistente"],
    macro: "material e costuras resistentes em macro", hero: "produto sobre rocha/madeira com neblina de manhã", cam: ["drone-like push", "travelling", "câmera baixa", "órbita lenta"], trans: "wipe por névoa", fx: "névoa, poeira",
    music: { style: "épico orquestral moderno", bpm: [100, 125], tags: ["universal"] }, voice: "inspiradora",
    arg: "resistência e praticidade em campo", n: ["Aventura pede equipamento confiável. {p}.", "Resiste a onde você for.", "Leve para a próxima trilha."], spin: "sem giro solto", demo: "uso real ao ar livre", hero3d: "produto rígido, componentes exatos" });
  D("health", { name: "Saúde e bem-estar", tags: ["care", "emotional", "visual"], allow: "wellness skin pack home", benefit: "wellness", theme: "beauty",
    pal: "azul-claro, branco e verde-sálvia", style: "calmo e acolhedor", chars: "adulto relaxando (sem rosto em destaque)", ward: "roupa de casa neutra",
    hook: "pessoa respira fundo ao usar o produto", acts: ["uso no sofá/cama em luz suave", "close do conforto no corpo", "rotina da noite com luz quente", "macro do material", "manhã descansada na janela", "produto exposto no quarto organizado"],
    macro: "material e acabamento em macro", hero: "produto em quarto claro com luz suave", cam: ["push-in lento", "macro glide", "travelling suave", "tilt"], trans: "dissolve suave", fx: "luz difusa",
    music: { style: "ambient/acústico calmo", bpm: [75, 95], tags: ["beleza", "universal"] }, voice: "calma e tranquilizadora",
    arg: "conforto e rotina de bem-estar (sem promessa médica)", n: ["Seu bem-estar começa nos detalhes. {p}.", "Conforto que faz parte da rotina.", "Cuide de você."], spin: "sem giro", demo: "uso real", hero3d: "produto rígido, componentes exatos" });
  D("office", { name: "Papelaria e escritório", tags: ["utility", "visual"], allow: "office tech pack home", benefit: "office", theme: "home",
    pal: "branco, madeira clara e acento de cor", style: "mesa de trabalho clean", chars: "mãos escrevendo/organizando", ward: "camisa neutra",
    hook: "caneta/objeto deslizando sobre o papel em macro", acts: ["mão escreve/organiza sobre a mesa limpa", "macro do traço/encaixe", "mesa de trabalho com luz de janela", "uso em reunião/estudo", "organização antes/depois só com prova", "produto ao lado do notebook"],
    macro: "traço, material e acabamento em macro", hero: "produto em mesa clara com luz suave", cam: ["top-down", "macro glide", "push-in", "travelling lateral"], trans: "corte no movimento da mão", fx: "luz de janela",
    music: { style: "lo-fi/pop leve", bpm: [90, 110], tags: ["universal"] }, voice: "clara e amigável",
    arg: "praticidade e organização", n: ["Organização que rende. {p}.", "Detalhes que facilitam o dia.", "Para estudar e trabalhar melhor."], spin: "sem giro", demo: "uso real", hero3d: "produto rígido, componentes exatos" });
  D("garden", { name: "Jardim e plantas", tags: ["demo", "visual", "home"], allow: "garden outdoor home industrial pack", benefit: "garden", theme: "outdoor",
    pal: "verdes vivos, terra e luz de manhã", style: "natural, luz suave", chars: "jardineiro(a) amador(a)", ward: "roupa casual com avental",
    hook: "gotas de água caem sobre as folhas ao primeiro uso", acts: ["mão usa o produto no jardim", "macro das folhas e da terra", "rotina de cuidado das plantas", "luz de fim de tarde no quintal", "colheita/flor aberta", "produto guardado na bancada do jardim"],
    macro: "folhas, gotas e material em macro", hero: "produto sobre bancada de madeira com plantas ao fundo", cam: ["macro glide", "travelling", "push-in", "top-down"], trans: "dissolve", fx: "gotas, luz entre as folhas",
    music: { style: "acústico solar", bpm: [90, 110], tags: ["casa", "universal"] }, voice: "tranquila e alegre",
    arg: "praticidade no cuidado das plantas", n: ["Jardim bonito dá trabalho, mas pode ser fácil. {p}.", "Cuidado simples, resultado vivo.", "Leve a natureza para casa."], spin: "sem giro", demo: "uso real", hero3d: "produto rígido, componentes exatos" });
  D("music", { name: "Instrumentos musicais", tags: ["sensory", "demo", "visual"], allow: "music audio pack", benefit: "music audio", theme: "tech",
    pal: "madeira quente, preto e luz de palco", style: "estúdio/ensaio com luz de palco", chars: "músico(a) (sem rosto em destaque)", ward: "roupa casual escura",
    hook: "primeiro acorde em câmera lenta, a corda vibra", acts: ["mãos tocam em luz de palco", "macro das cordas/teclas", "ensaio com luz quente", "afinação e ajuste", "câmera lateral da performance", "instrumento em pedestal"],
    macro: "cordas/teclas e acabamento em macro", hero: "instrumento em palco escuro com luz de contorno", cam: ["push-in", "macro glide", "órbita lenta", "travelling"], trans: "corte na batida", fx: "luz de palco, poeira",
    music: { style: "rock/blues cinematográfico", bpm: [90, 125], tags: ["universal"] }, voice: "apaixonada",
    arg: "som e acabamento", n: ["Música é sentimento. {p}.", "Som que você sente nas mãos.", "Pronto para o seu palco."], spin: "órbita de câmera", demo: "uso real", hero3d: "instrumento rígido, componentes exatos" });
  D("generic", { name: "Categoria não identificada (plano neutro)", tags: ["visual", "utility"], allow: "pack", benefit: "pack", theme: "generic",
    pal: "paleta neutra derivada da própria cor do produto", style: "estúdio comercial limpo e neutro", chars: "mãos neutras (sem rosto)", ward: "neutro",
    hook: "produto em destaque no estúdio com push-in firme", acts: ["mão apresenta o produto em estúdio neutro", "macro do material e do acabamento", "produto em superfície limpa com luz lateral", "mão segura o produto em ângulo 3/4", "detalhe do rótulo/identificação sem texto inventado", "produto flutuando em estúdio com sombra suave"],
    macro: "material e acabamento em macro", hero: "produto em pedestal limpo com luz de 3 pontos", cam: ["push-in", "órbita curta", "macro glide"], trans: "corte seco", fx: "luz suave",
    music: { style: "pop/eletrônico neutro", bpm: [100, 125], tags: ["universal"] }, voice: "clara e neutra",
    arg: "apenas o que consta no anúncio (nada inventado)", n: ["Conheça {p}.", "Veja os detalhes de perto.", "Confira."], spin: "órbita curta de câmera", demo: "somente o que for visível no produto", hero3d: "produto rígido, sem inventar componentes" });
  Object.keys(DOM).forEach(function (k) { var d = DOM[k]; d.allowSet = {}; String(d.allow).split(" ").forEach(function (c) { if (c) d.allowSet[c] = 1; }); d.benefitSet = {}; String(d.benefit).split(" ").forEach(function (c) { if (c) d.benefitSet[c] = 1; }); });

  // ------------------------------------------------------------ 120 nichos: [domínio, nome, palavras-chave]
  var NICHES = (
    "supplement|Creatina|creatina,monohidratada;supplement|Whey protein|whey,proteina,protein,isolado;supplement|Pré-treino|pre treino,pre-treino,cafeina;supplement|Vitaminas e minerais|vitamina,multivitaminico,omega,magnesio;supplement|Colágeno e suplementos de beleza|colageno,biotina;supplement|Barras e snacks proteicos|barra proteica,barra de proteina;" +
    "activewear|Roupas de academia|legging,top fitness,dry fit,roupa de treino,conjunto fitness;activewear|Moda esportiva masculina|camiseta esportiva,bermuda de treino,regata de treino;activewear|Meias e acessórios esportivos|meia esportiva,munhequeira,bandana esportiva;activewear|Roupas de yoga e pilates|yoga,pilates;" +
    "apparel|Calça jeans|jeans,brim,calca jeans;apparel|Camisetas e básicos|camiseta,basica,regata;apparel|Vestidos|vestido;apparel|Jaquetas e casacos|jaqueta,casaco,blazer,moletom;apparel|Alfaiataria e moda social|camisa social,alfaiataria,terno;apparel|Lingerie e moda íntima|lingerie,sutia,calcinha,cueca;apparel|Saias, shorts e bermudas|saia,short,bermuda;" +
    "swim|Biquíni e maiô|biquini,maio,maiô;swim|Sunga e moda praia masculina|sunga,bermuda de praia;swim|Saídas de praia e acessórios de verão|canga,saida de praia,chapeu de praia;" +
    "watch|Relógios masculinos|relogio masculino,relogio;watch|Relógios femininos|relogio feminino;watch|Relógios automáticos e de luxo|relogio automatico,cronografo,automatico;" +
    "fragrance|Perfume masculino|perfume masculino,eau de parfum masculino;fragrance|Perfume feminino|perfume feminino,eau de parfum;fragrance|Body splash e colônias|body splash,colonia,eau de toilette;fragrance|Perfumaria árabe e de nicho|perfume arabe,decant,extrait;" +
    "beauty|Maquiagem facial|base,corretivo,po compacto,blush,maquiagem;beauty|Batons e lábios|batom,gloss,lip tint;beauty|Skincare facial|serum,hidratante facial,limpeza facial,skincare,vitamina c;beauty|Cuidados com cabelo|shampoo,condicionador,mascara capilar,cabelo,capilar;beauty|Barba e cuidados masculinos|barba,pos barba,barbeador;beauty|Protetor solar e corpo|protetor solar,hidratante corporal,bronzeador;beauty|Aparelhos de beleza|escova secadora,prancha,babyliss,chapinha,depilador;" +
    "tech|Smartphone|smartphone,celular,iphone,galaxy;tech|Tablets e notebooks|tablet,notebook,laptop;tech|Acessórios para celular|capinha,carregador,cabo usb,pelicula;tech|Smartwatch e wearables|smartwatch,smartband,pulseira inteligente;tech|Câmeras e ação|camera de acao,gopro,webcam;tech|Games e consoles|console,videogame,controle gamer,joystick;tech|Periféricos e informática|teclado,mouse,monitor,ssd,roteador,headset gamer;" +
    "audio|Fones de ouvido|fone de ouvido,fone bluetooth,earbuds,headphone,airpods;audio|Caixas de som|caixa de som,speaker,caixinha bluetooth;audio|Microfones|microfone,lapela;audio|Soundbar e home theater|soundbar,home theater;" +
    "footwear|Tênis|tenis,sneaker,running;footwear|Chinelos e sandálias|chinelo,sandalia,rasteira,slide;footwear|Botas e coturnos|bota,coturno;footwear|Sapatos sociais e scarpins|sapato social,scarpin,mocassim,sapatilha;" +
    "bags|Bolsas femininas|bolsa,clutch,tote;bags|Mochilas|mochila;bags|Malas e viagem|mala de viagem,mala,necessaire;bags|Carteiras e acessórios de couro|carteira,cinto de couro,porta cartoes;" +
    "jewelry|Joias de ouro e prata|joia,ouro,prata 925,semijoia;jewelry|Bijuterias|bijuteria,brinco,argola;jewelry|Colares e pulseiras|colar,pulseira,pingente;jewelry|Alianças e anéis|alianca,anel;" +
    "eyewear|Óculos de sol|oculos de sol;eyewear|Óculos de grau e armações|oculos de grau,armacao;" +
    "food|Chocolates e doces|chocolate,doce,bombom,brigadeiro;food|Snacks salgados|snack,salgadinho,castanha,biscoito;food|Molhos e temperos|molho,tempero,pimenta;food|Azeites e gourmet|azeite,gourmet,vinagre;food|Mel e naturais|mel,granola,natural;food|Bebidas e sucos|suco,refrigerante,energetico,agua com gas;" +
    "coffee|Café em grãos e moído|cafe,grao,cafe moido;coffee|Chás e infusões|cha,infusao,mate;coffee|Cápsulas e cafeteiras manuais|capsula de cafe,coador,prensa francesa;" +
    "appliance|Air fryer e fornos|air fryer,fritadeira,forno eletrico,forno;appliance|Cooktop e fogões|cooktop,fogao,fogareiro;appliance|Liquidificadores e processadores|liquidificador,processador,batedeira,mixer;appliance|Cafeteiras elétricas|cafeteira;appliance|Panelas e utensílios|panela,frigideira,faca de cozinha,utensilio;" +
    "tools|Ferramentas elétricas|furadeira,parafusadeira,serra,esmerilhadeira,lixadeira;tools|Ferramentas manuais|martelo,alicate,chave inglesa,jogo de chaves;tools|Parafusos e fixação|parafuso,bucha,fixacao;tools|Equipamentos de proteção|epi,luva de seguranca,capacete de seguranca;" +
    "kids|Brinquedos educativos|educativo,quebra cabeca,montessori;kids|Bonecas e personagens|boneca,action figure,pelucia;kids|Jogos de tabuleiro|jogo de tabuleiro,jogo de cartas;kids|Brinquedos de montar|blocos de montar,lego,encaixe;kids|Brinquedos ao ar livre|bola,patinete,piscina infantil,bolha de sabao;" +
    "baby|Produtos para bebê|mamadeira,chupeta,babador;baby|Carrinhos e cadeirinhas|carrinho de bebe,cadeirinha,bebe conforto;baby|Higiene infantil|fralda,lenco umedecido,banheira de bebe;" +
    "cleaning|Produtos de limpeza|detergente,desinfetante,limpa,sabao liquido;cleaning|Lavanderia|amaciante,lava roupas,tira manchas;cleaning|Aspiradores e robôs|aspirador,robo aspirador,mop;cleaning|Organização e utilidades|organizador,cesto,caixa organizadora;" +
    "auto|Acessórios automotivos|suporte veicular,capa de volante,tapete automotivo,acessorio automotivo;auto|Cuidados automotivos|cera automotiva,polidor,lavagem automotiva;auto|Peças e performance|filtro de ar,vela de ignicao,pastilha de freio;auto|Motos e capacetes|capacete,luva de moto,moto;" +
    "home|Decoração|quadro,vaso decorativo,decoracao,espelho;home|Cama, mesa e banho|lencol,toalha,edredom,cobertor;home|Iluminação|luminaria,abajur,pendente,fita led;home|Móveis|sofa,mesa,estante,cadeira,movel;home|Velas e aromas para casa|vela aromatica,difusor,incenso;" +
    "pet|Rações e petiscos|racao,petisco;pet|Brinquedos para pet|brinquedo para cachorro,brinquedo pet;pet|Camas e acessórios pet|cama pet,coleira,caixa de transporte;" +
    "fitness_eq|Halteres e musculação|halter,anilha,barra,kettlebell;fitness_eq|Cardio|esteira,bicicleta ergometrica,bike indoor;fitness_eq|Acessórios de treino|corda de pular,faixa elastica,luva de treino,strap;" +
    "outdoor|Camping|barraca,saco de dormir,camping;outdoor|Ciclismo|bicicleta,ciclismo,capacete de bike;outdoor|Trilha e mochilas técnicas|trilha,mochila de trilha,bastao de caminhada;" +
    "health|Colchões e travesseiros|colchao,travesseiro,pillow;health|Massageadores|massageador,pistola de massagem;health|Postura e ortopédicos|corretor de postura,joelheira,ortopedico;" +
    "office|Papelaria|caneta,caderno,agenda;office|Material escolar|material escolar,estojo,mochila escolar;" +
    "garden|Jardinagem|tesoura de poda,mangueira,regador;garden|Plantas e hortas|semente,muda,horta,vaso de planta;" +
    "music|Instrumentos musicais|violao,guitarra,teclado musical,ukulele;music|Acessórios musicais|corda de violao,palheta,afinador;" +
    "tech|Drones|drone;beauty|Unhas e esmaltes|esmalte,unha,gel para unhas;generic|Livros e hobbies|livro,artesanato,colecionavel;generic|Festas e presentes|decoracao de festa,kit presente,balao"
  ).split(";").map(function (s, i) { var p = s.split("|"); return { id: i + 1, domain: p[0], name: p[1], kw: p[2].split(",").map(norm).filter(Boolean) }; });

  // ------------------------------------------------------------ 20 formatos publicitários
  var FORMATS = [
    { id: 1, name: "Demonstração em ação", w: { demo: 3, utility: 2, kitchen: 1, rugged: 1 }, blk: [], proof: false, pace: "médio-rápido", cam: "câmera fixa/ombro seguindo a mão em ação" },
    { id: 2, name: "Macro cinematográfico e ASMR", w: { sensory: 3, luxury: 1, consumable: 1, precision: 2 }, blk: [], proof: false, pace: "lento", cam: "macro 100mm com micro-glide" },
    { id: 3, name: "POV sem rosto", w: { wear: 1, utility: 1, rugged: 1, tech: 1, demo: 1 }, blk: ["luxury"], proof: false, pace: "rápido", cam: "câmera subjetiva, mãos em primeiro plano" },
    { id: 4, name: "UGC Review honesto", w: { consumable: 2, skin: 2, utility: 1 }, blk: ["luxury"], proof: false, pace: "natural", cam: "câmera de mão estável, tom conversado" },
    { id: 5, name: "UGC Lifestyle", w: { wear: 2, home: 2, fashion: 1, care: 1 }, blk: [], proof: false, pace: "natural", cam: "câmera de mão em rotina real" },
    { id: 6, name: "Problema–agitação–solução", w: { utility: 2, care: 2, home: 1 }, blk: ["luxury"], proof: false, pace: "médio", cam: "contraste dor→solução" },
    { id: 7, name: "Antes e depois comprovável", w: { measurable: 3 }, blk: ["luxury", "sensory", "fashion", "wear"], proof: true, pace: "médio", cam: "enquadramento idêntico antes/depois" },
    { id: 8, name: "Comparação lado a lado", w: { measurable: 1, utility: 2, tech: 1 }, blk: ["luxury", "emotional"], proof: true, pace: "médio", cam: "tela dividida/enquadramento idêntico" },
    { id: 9, name: "Teste de resistência real", w: { rugged: 3 }, blk: ["luxury", "consumable", "sensory", "skin"], proof: true, pace: "rápido", cam: "câmera lenta no impacto" },
    { id: 10, name: "Unboxing cinematográfico", w: { tech: 2, luxury: 2, playful: 2, skin: 1, fashion: 1 }, blk: [], proof: false, pace: "médio-lento", cam: "top-down e macro de abertura" },
    { id: 11, name: "Quebra de objeções", w: { energy: 2, utility: 2, tech: 1, consumable: 1 }, blk: ["luxury"], proof: false, pace: "rápido", cam: "perguntas diretas com respostas visuais" },
    { id: 12, name: "Descoberta viral", w: { visual: 1, playful: 2, wear: 1, home: 1 }, blk: [], proof: false, pace: "rápido", cam: "revelação surpresa" },
    { id: 13, name: "Superprodução Hollywood", w: { energy: 3, sport: 2, visual: 2, rugged: 1 }, blk: [], proof: false, pace: "rápido", cam: "câmera épica e variada" },
    { id: 14, name: "Comercial premium de televisão", w: { kitchen: 3, home: 2, utility: 1, tech: 1, care: 1 }, blk: [], proof: false, pace: "médio", cam: "plano limpo, luz de comercial" },
    { id: 15, name: "Trailer cinematográfico épico", w: { energy: 2, sport: 2, rugged: 2, futuristic: 1 }, blk: ["care", "kids"], proof: false, pace: "rápido", cam: "câmera épica, impactos e silêncio" },
    { id: 16, name: "Luxury Premium", w: { luxury: 4, precision: 1 }, blk: ["rugged", "playful"], proof: false, pace: "lento", cam: "órbitas lentas, reflexos controlados" },
    { id: 17, name: "Storytelling emocional", w: { emotional: 3, care: 2, home: 1 }, blk: [], proof: false, pace: "lento", cam: "câmera humana, luz suave" },
    { id: 18, name: "Humor cinematográfico", w: { playful: 3, kids: 1 }, blk: ["luxury"], proof: false, pace: "rápido", cam: "timing cômico e cortes secos" },
    { id: 19, name: "Tecnologia futurista", w: { futuristic: 3, tech: 3 }, blk: [], proof: false, pace: "rápido", cam: "órbitas e luz ciano" },
    { id: 20, name: "Hero Shot cinematográfico", w: { luxury: 2, visual: 2, precision: 2 }, blk: [], proof: false, pace: "médio-lento", cam: "hero em pedestal com push-in" }
  ];

  // ------------------------------------------------------------ classificador
  function classify(input) {
    input = typeof input === "string" ? { title: input } : (input || {});
    var text = " " + norm([input.title, input.name, input.category, input.description, (input.features || []).join(" ")].filter(Boolean).join(" ")) + " ";
    var titleText = " " + norm([input.title, input.name, input.category].filter(Boolean).join(" ")) + " ";
    var scores = [];
    NICHES.forEach(function (n) {
      var s = 0, hits = [];
      n.kw.forEach(function (k) {
        var re = new RegExp("(?:^| )" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:s|es)?(?= |$)");
        var inTitle = re.test(titleText), inAll = re.test(text);
        if (inTitle) { s += 3 + Math.min(2, k.split(" ").length); hits.push(k); } else if (inAll) { s += 1; hits.push(k); }
      });
      if (s > 0) scores.push({ niche: n, score: s, hits: hits });
    });
    scores.sort(function (a, b) { return b.score - a.score || a.niche.id - b.niche.id; });
    var top = scores[0], second = scores[1];
    if (!top) return { niche: null, domain: "generic", confidence: 0, status: "inconclusivo", motivo: "nenhuma palavra do anúncio corresponde a um nicho conhecido", alternatives: [] };
    var margin = second ? (top.score - second.score) / top.score : 1;
    var conf = Math.min(1, (top.score / 6) * 0.6 + margin * 0.4);
    var status = conf >= 0.5 ? "ok" : "inconclusivo";
    return { niche: top.niche, domain: status === "ok" ? top.niche.domain : "generic", domainSugerido: top.niche.domain, confidence: Number(conf.toFixed(2)), status: status, hits: top.hits, motivo: status === "ok" ? "" : "baixa confiança: revisão visual necessária", alternatives: scores.slice(1, 4).map(function (x) { return { id: x.niche.id, name: x.niche.name, domain: x.niche.domain, score: x.score }; }) };
  }

  // ------------------------------------------------------------ seletor de formato
  function scoreFormat(f, dom) {
    var tags = dom.tags, blocked = f.blk.filter(function (b) { return tags.indexOf(b) >= 0; });
    var s = 0; tags.forEach(function (t) { s += f.w[t] || 0; });
    return { blocked: blocked, score: s };
  }
  function selectFormat(domainKey, opts) {
    opts = opts || {}; var dom = DOM[domainKey] || DOM.generic, seed = opts.seed == null ? 0 : opts.seed;
    function check(f) {
      var r = scoreFormat(f, dom);
      if (r.blocked.length) return { ok: false, reason: "formato \"" + f.name + "\" é incompatível com a natureza do produto (" + r.blocked.join(", ") + ")" };
      if (f.proof && !opts.realProof) return { ok: false, reason: "formato \"" + f.name + "\" exige PROVA REAL fornecida pelo usuário (fotos/vídeos verdadeiros); demonstração simulada não pode ser apresentada como prova" };
      return { ok: true, score: r.score };
    }
    if (opts.format) {
      var req = FORMATS.filter(function (f) { return f.id === Number(opts.format); })[0];
      if (!req) return { ok: false, reason: "formato inexistente" };
      var c = check(req); if (!c.ok) return { ok: false, requested: req.id, reason: c.reason, sugestao: selectFormat(domainKey, { seed: seed, realProof: opts.realProof }).format };
      return { ok: true, format: req, auto: false, score: c.score };
    }
    var ranked = FORMATS.map(function (f) { var c = check(f); return { f: f, ok: c.ok, score: c.score || 0 }; }).filter(function (x) { return x.ok; }).sort(function (a, b) { return b.score - a.score || a.f.id - b.f.id; });
    var best = ranked[0].score, pool = ranked.filter(function (x) { return x.score >= best - 1; });
    var pick = pool[hash(String(seed) + domainKey) % pool.length];
    return { ok: true, format: pick.f, auto: true, score: pick.score, candidatos: pool.map(function (x) { return x.f.id; }) };
  }

  // ------------------------------------------------------------ auditor semântico de compatibilidade
  function auditCompat(parts, domainKey) {
    var dom = DOM[domainKey] || DOM.generic, viol = [];
    function scan(label, text, isArgument) {
      conceitos(text).forEach(function (c) {
        if (!dom.allowSet[c] && !(TOLERATED[c] && !isArgument)) viol.push({ parte: label, conceito: c, trecho: String(text).slice(0, 90) });
      });
    }
    ["activities", "scenarios", "narration", "direction"].forEach(function (k) {
      var v = parts[k]; if (!v) return; (Array.isArray(v) ? v : [v]).forEach(function (t) { scan(k, t, false); });
    });
    if (parts.argument) conceitos(parts.argument).forEach(function (c) { if (!dom.benefitSet[c]) viol.push({ parte: "argument", conceito: c, trecho: String(parts.argument).slice(0, 90) }); });
    if (parts.format) { var f = FORMATS.filter(function (x) { return x.id === Number(parts.format); })[0]; if (f && scoreFormat(f, dom).blocked.length) viol.push({ parte: "format", conceito: f.name, trecho: f.name }); }
    return { ok: viol.length === 0, violacoes: viol, dominio: domainKey };
  }

  // ------------------------------------------------------------ planejador de campanha (9 cenas)
  function shortName(input) { var t = String((input && (input.title || input.name)) || "o produto").replace(/\s+/g, " ").trim(); return t.split(/[-–|,(]/)[0].trim().split(" ").slice(0, 5).join(" ") || "o produto"; }
  function planCampaign(input, opts) {
    opts = opts || {}; input = typeof input === "string" ? { title: input } : (input || {});
    var cls = classify(input), dom = DOM[cls.domain] || DOM.generic, seed = opts.seed == null ? hash(JSON.stringify([input.title, input.category])) : opts.seed;
    var fmt = selectFormat(cls.domain, { format: opts.format, seed: seed, realProof: opts.realProof });
    var fmtUsed = fmt.ok ? fmt.format : (fmt.sugestao || selectFormat(cls.domain, { seed: seed }).format);
    var rot = hash(String(seed) + cls.domain) % dom.acts.length, acts = [];
    for (var i = 0; i < 5; i++) acts.push(dom.acts[(rot + i) % dom.acts.length]);
    var p = shortName(input), features = (input.features || []).filter(Boolean).slice(0, 4);
    var beats = [
      { n: 1, tipo: "gancho", cena: dom.hook, camera: dom.cam[0], zoom: "push-in 1.0→1.12" }
    ].concat(acts.map(function (a, k) { return { n: k + 2, tipo: "acao", cena: a, camera: dom.cam[(k + 1) % dom.cam.length], zoom: k % 2 ? "punch-in 1.0→1.18 no impacto" : "push-in 1.0→1.10" }; }))
      .concat([{ n: 7, tipo: "produto", cena: dom.macro, camera: "macro 100mm com micro-glide", zoom: "macro 75–95% do quadro" }, { n: 8, tipo: "produto", cena: "apresentação 3/4 em palco " + dom.pal.split(",")[0] + " com órbita lenta", camera: "órbita suave", zoom: "push-in lento" }, { n: 9, tipo: "hero", cena: dom.hero, camera: "push-in lento (Sony A7 IV, 85mm f/1.4)", zoom: "hero 3,2 s" }]);
    var narr = dom.n.map(function (l) { return l.replace("{p}", p); });
    narr = [narr[0]].concat(features.length ? ["Destaques: " + features.join("; ") + "."] : [], narr.slice(1)).concat(["clique na sacolinha aqui embaixo"]);
    var plan = {
      produto: p, classificacao: { nicho: cls.niche && cls.niche.name, nichoId: cls.niche && cls.niche.id, dominio: cls.domain, dominioNome: dom.name, confianca: cls.confidence, status: cls.status, motivo: cls.motivo },
      formato: { id: fmtUsed.id, nome: fmtUsed.name, automatico: fmt.ok ? !!fmt.auto : true, ritmo: fmtUsed.pace, camera: fmtUsed.cam, pedido: opts.format || null, bloqueio: fmt.ok ? null : fmt.reason },
      conceito: fmtUsed.name + " — " + dom.style, direcaoDeArte: dom.style, identidadeVisual: dom.pal, paleta: dom.pal,
      personagens: dom.chars, figurino: dom.ward, atividades: acts, cenarios: beats.map(function (b) { return b.cena; }),
      cenas: beats, movimentosDeCamera: dom.cam, transicoes: dom.trans, efeitos: dom.fx,
      whoosh: "um whoosh por corte, sincronizado ao quadro do corte (≤ 1 quadro), timbre conforme a transição: " + dom.trans,
      musica: dom.music, interpretacaoVocal: dom.voice, narracao: narr, argumento: dom.arg,
      demonstracao: { tipo: dom.demo, simulada: /modelo real|simulada|real necessária/i.test(dom.demo), apresentarComoProvaReal: false }, heroShot: dom.hero, politicaDeGiro: dom.spin, cta: "clique na sacolinha aqui embaixo",
      temaServidor: dom.theme, fidelidade: dom.hero3d + " · luxuoso: mockups Sony A7 IV 85mm f/1.4 · sem inventar peças/texto",
      avisos: []
    };
    if (cls.status !== "ok") plan.avisos.push("Categoria não confirmada: plano NEUTRO, sem inventar características; revisão visual obrigatória.");
    if (!fmt.ok) plan.avisos.push("Formato pedido bloqueado: " + fmt.reason + " — usando " + fmtUsed.name + ".");
    plan.auditoria = auditCompat({ activities: acts, scenarios: beats.map(function (b) { return b.cena; }), narration: dom.n.map(function (l) { return l.replace("{p}", ""); }).join(" "), argument: dom.arg, format: fmtUsed.id }, cls.domain);
    plan.directorBrief = { kind: kindOf(cls.domain), dominio: cls.domain, tema: dom.theme, formato: fmtUsed.id, argumento: dom.arg, tom: dom.voice, musica: dom.music.style, giro: dom.spin };
    return plan;
  }


  // ------------------------------------------------------------ v6.6: ROTEIRO APROVADO = fonte única da locução (voz, legenda e CTA leem o MESMO texto)
  var EXTRA_LINES = {
    supplement: ["Misture no shaker em segundos e vá direto para o treino.", "Dose medida na colher, sem complicação no dia a dia."],
    activewear: ["Respira, estica e acompanha cada repetição.", "Do aquecimento ao último treino, você se move livre."],
    apparel: ["Modelagem pensada para valorizar o seu corpo.", "Acabamento que você nota assim que veste."],
    swim: ["Modelagem pensada para o seu conforto no sol.", "Do check-in à última tarde de verão."],
    watch: ["Um detalhe no pulso que diz muito sobre você.", "Elegante nas reuniões e marcante nos grandes momentos."],
    fragrance: ["Cada borrifada conta uma história diferente.", "Elegância que se percebe antes mesmo de você chegar."],
    beauty: ["Uma rotina simples cuida de você todos os dias.", "Textura leve e aplicação sem complicação."],
    tech: ["Tudo o que você precisa, ao alcance das mãos.", "Design moderno que combina com a sua rotina."],
    audio: ["Do grave ao agudo, tudo no volume certo.", "Música boa em qualquer lugar do seu dia."],
    footwear: ["Cada pisada com mais firmeza e estilo.", "Do primeiro passo ao último quilômetro."],
    bags: ["Compartimentos que mantêm tudo no lugar.", "Estilo que acompanha você do trabalho ao passeio."],
    jewelry: ["Brilho que valoriza qualquer ocasião.", "Um presente que atravessa o tempo."],
    eyewear: ["Estilo que combina com o seu rosto e com o seu dia.", "Leve de usar, difícil de esquecer."],
    food: ["Ingredientes que fazem a diferença no sabor.", "Pronto para servir e compartilhar à mesa."],
    coffee: ["Aquele cheirinho que acorda a casa inteira.", "Prepare do seu jeito, saboreie sem pressa."],
    appliance: ["Mais praticidade do preparo até a mesa.", "Fácil de usar e fácil de limpar depois."],
    tools: ["Pegada firme e trabalho mais rápido.", "Feita para quem gosta de serviço bem feito."],
    kids: ["Imaginação em cada peça e diversão em cada minuto.", "Momentos que a família guarda para sempre."],
    baby: ["Conforto e cuidado no dia a dia dos pequenos.", "Mais tranquilidade para quem cuida."],
    cleaning: ["Aplicação simples e rotina mais leve.", "Sua casa organizada e com cheirinho de cuidado."],
    auto: ["Praticidade no dia a dia de quem dirige.", "Visual mais bonito e mais conforto na estrada."],
    home: ["Conforto que transforma o seu ambiente.", "Detalhes que fazem a casa ter a sua cara."],
    pet: ["Mais alegria para o seu melhor amigo.", "Ele vai pedir mais, é só olhar."],
    fitness_eq: ["Treine em casa ou na academia, no seu ritmo.", "Evolução se constrói repetição por repetição."],
    outdoor: ["Pronto para o frio da manhã e o calor da trilha.", "Leve e prático para qualquer aventura."],
    health: ["Hábitos simples fazem diferença no seu bem-estar.", "Mais conforto para a sua rotina de descanso."],
    office: ["Mais organização para estudar e trabalhar.", "Detalhes que facilitam a sua rotina."],
    garden: ["Cuidar das plantas ficou mais simples.", "Seu cantinho verde mais bonito a cada semana."],
    music: ["Cada nota soa como você imaginou.", "Do primeiro acorde ao show completo."],
    generic: ["Veja os detalhes e decida com calma.", "Confira o produto de perto."]
  };
  var WPS = 2.7; // palavras por segundo da locução PT-BR a 1.0x (referência; a duração REAL é medida depois pelo áudio)
  function countWords(t) { return (String(t || "").match(/[A-Za-zÀ-ÿ0-9]+/g) || []).length; }
  function wordRange(sec) { sec = Number(sec) || 15; if(sec===15)return {min:40,max:48,alvo:44}; var span = Math.max(3, sec - 1.5), w = WPS * 1.18; /* v7.8: referência = ritmo comercial padrão (1,18x) */ return { min: Math.round(w * 0.94 * span), max: Math.round(w * 1.3 * span), alvo: Math.round(w * 1.1 * span) }; }
  function estSpeechSec(text, rate) { return Number((countWords(text) / (WPS * (rate || 1))).toFixed(2)); }
  var CTA_TEXT = "CLIQUE NA SACOLINHA AQUI EMBAIXO!";
  var HOOK_RX = /[?!]\s*$|^(?:pare|olha|olhe|presta|antes\s+de|quer\s+saber|conhe[cç]a|se\s+voc[eê]|chega|imagina|cansou|n[aã]o\s+escolha|aten[cç][aã]o|sem\s+enrola)/i;
  // v7.6.1 — "carrinho" é validado por CONTEXTO: só a referência COMERCIAL (adicione ao carrinho, carrinho laranja, ícone do carrinho…) é proibida no TikTok Shop; produtos legítimos (carrinho de bebê/brinquedo/ferramentas/compras) e o nome do produto passam.
  var CART_RX = /(?:(?:adicion\w*|colo[cq]\w*|jog\w*|pon\w*|clic\w*|toqu\w*|aperte\w*|acess\w*|v[aá]|vai|ir|finaliz\w*|compr\w*|garant\w*)\s+(?:\S+\s+){0,3}?(?:no|ao|pelo|[àa]o)\s+carrinhos?(?!\s+(?:de|do|da|infantil|infantis|el[eé]tric\w*|autom\w*|rosa|azul|vermelho|preto|branco))|carrinhos?\s+(?:laranja|amarelo|abaixo|aqui\s+embaixo|do\s+tiktok|da\s+loja)|(?:bot[aã]o|[ií]cone)\s+(?:d[oe]\s+)?carrinho)/i, BAD_WORDS = /\b(link abaixo|link na bio)\b/i;
  function stripProductName(text, names) { var x = String(text || ""); (names || []).forEach(function (n) { n = String(n || "").trim(); if (n.length > 2) x = x.replace(new RegExp(n.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"), "ig"), " "); }); return x; }
  function cartIssue(text, name) { var x = stripProductName(text, [name]), m = x.match(CART_RX) || x.match(BAD_WORDS); return m ? m[0].toLowerCase().replace(/\s+/g, " ") : ""; }
  function productShort(input) { return shortName(input); }
  // v7.4 — BIBLIOTECA DE SUPERGANCHOS (estruturas adaptáveis; NÃO é ranking de eficácia: nenhuma estatística de desempenho foi consultada/inventada — a seleção por dados reais do TikTok Creative Center exige acesso autorizado).
  // Tipos: interrupção de padrão, curiosidade, identificação, descoberta, desejo/aspiração, objeção, revelação de detalhe. Nenhum gancho promete resultado, preço ou escassez.
  var HOOK_CTX = { supplement: "o treino", activewear: "o treino", apparel: "estilo", swim: "o verão", watch: "detalhes de verdade", fragrance: "um bom perfume", beauty: "cuidar de você", tech: "tecnologia", audio: "som de qualidade", footwear: "conforto", bags: "praticidade", jewelry: "acessórios bonitos", eyewear: "estilo", food: "sabor", coffee: "um bom café", appliance: "praticidade na cozinha", tools: "ferramenta de qualidade", kids: "o melhor para as crianças", baby: "o conforto do bebê", cleaning: "a casa limpa", auto: "cuidar do carro", home: "a casa bem cuidada", pet: "o seu pet", fitness_eq: "treinar em casa", outdoor: "aventura", health: "bem-estar", office: "organização", garden: "o jardim", music: "música", generic: "qualidade" };
  var HOOKS = [
    { id: "poucos-segundos", tipo: "interrupcao", t: "Em poucos segundos dá para entender por que {p} chama tanta atenção!" },
    { id: "detalhe-oculto", tipo: "revelacao", t: "O detalhe de {p} que quase ninguém repara!" },
    { id: "antes-de-gastar", tipo: "objecao", t: "Antes de gastar com {c}, compare isto aqui!" },
    { id: "ritmo", tipo: "identificacao", t: "Se {c} é prioridade para você, {p} acompanha o seu ritmo!" },
    { id: "de-perto", tipo: "revelacao", t: "Veja {p} de perto, sem filtro e sem enrolação!" },
    { id: "o-que-faltava", tipo: "descoberta", t: "Achou? {P} é o que faltava para {c}." },
    { id: "na-mao", tipo: "desejo", t: "{P}: o tipo de item que você quer ver na sua mão!" },
    { id: "sem-promessa", tipo: "curiosidade", t: "Nada de promessa vazia: só {p}, em detalhe!" },
    { id: "quem-entende", tipo: "identificacao", t: "Quem entende de {c} presta atenção em {p}!" },
    { id: "um-minuto", tipo: "interrupcao", t: "Dá para entender {p} em quinze segundos, vem comigo!" },
    { id: "diferenca-real", tipo: "curiosidade", t: "Qual a diferença real de {p}? Eu mostro." },
    { id: "escolha-segura", tipo: "objecao", t: "Escolher bem em {c} começa por conferir {p}!" },
    { id: "close", tipo: "revelacao", t: "Close em {p}: cada detalhe à vista!" },
    { id: "na-pratica", tipo: "curiosidade", t: "Como {p} funciona na prática? Acompanhe." },
    { id: "vale-conferir", tipo: "aspiracao", t: "{P} é daqueles que valem a conferida!" },
    { id: "pergunta", tipo: "curiosidade", t: "Já pensou em {c} com mais capricho? {P} chegou." },
    { id: "pergunta-direta", tipo: "aida", t: "{P} resolve {c} do seu jeito? Veja em segundos!" },
    { id: "problema-agravado", tipo: "pas", t: "{c} cansa quando falta o item certo! {P} entra em cena." },
    { id: "antes-depois-rotina", tipo: "transformacao", t: "Sua rotina de {c} muda quando {p} aparece em cena!" },
    { id: "comparacao-direta", tipo: "comparacao", t: "Compare {p} com o que você usa hoje em {c}!" },
    { id: "especifico-detalhe", tipo: "especificidade", t: "Um detalhe de {p} que muda como você vê {c}!" },
    { id: "beneficio-primeiro", tipo: "beneficio", t: "Mais praticidade em {c}: é isso que {p} entrega!" },
    { id: "demonstracao-viva", tipo: "demonstracao", t: "Veja {p} funcionando agora, sem corte e sem enrolação!" },
    { id: "oportunidade-agora", tipo: "oportunidade", t: "Hoje é um bom dia para conhecer {p}!" },
    { id: "quebra-expectativa", tipo: "quebra", t: "Parece simples, mas {p} guarda um diferencial!" },
    { id: "identificacao-publico", tipo: "identificacao", t: "Para quem leva {c} a sério: conheça {p}!" },
    { id: "desejo-visual", tipo: "desejo", t: "Já imaginou {p} na sua rotina de {c}?" },
    { id: "objecao-valor", tipo: "objecao", t: "Em dúvida sobre {c}? Olhe {p} de perto antes de decidir!" },
    { id: "descoberta-achado", tipo: "descoberta", t: "Esse achado de {c} chama atenção: {p}!" },
    { id: "curiosidade-segredo", tipo: "curiosidade", t: "O que torna {p} diferente? Vem ver!" },
    { id: "prova-visual", tipo: "demonstracao", t: "A prova está na imagem: {p} em ação!" },
    { id: "ritmo-rapido", tipo: "interrupcao", t: "Atenção em {c}: {p} chegou para o seu dia a dia!" }
  ];
  // v8.6 — CTA ENGINE (≥ 30 estratégias por plataforma). A CTA falada e a exibida são a MESMA string; só existe 1 camada final (substitui a legenda). TikTok Shop: exatamente 1 "sacolinha" (regra fixa); nas demais plataformas a palavra "sacolinha" e "carrinho"/"link abaixo" NUNCA aparecem.
  var CTA_ENGINE = {
    tiktok: [CTA_TEXT],
    instagram: ["Toque no botão do anúncio e conheça agora.", "Quer a sua? Toque no botão e confira.", "Toque no botão abaixo do vídeo e peça a sua.", "Confira no botão do anúncio e escolha a sua.", "Deslize, toque no botão e garanta a sua.", "Toque no botão e veja os detalhes completos."],
    facebook: ["Toque no botão de compra e garanta a sua.", "Clique em comprar agora e confira.", "Envie uma mensagem e tire suas dúvidas agora.", "Toque no botão e faça o seu pedido.", "Fale com a gente pelo botão de mensagem.", "Clique no botão e escolha a sua."],
    whatsapp: ["Chame no WhatsApp e faça o seu pedido.", "Toque no botão e fale com a gente no WhatsApp.", "Manda uma mensagem no WhatsApp e peça a sua.", "Chame agora no WhatsApp e tire suas dúvidas.", "Peça a sua pelo WhatsApp, é só tocar no botão.", "Fale no WhatsApp e receba o atendimento agora."],
    ecommerce: ["Compre agora no site oficial.", "Acesse a loja e escolha a sua.", "Clique em comprar e finalize o pedido.", "Visite a loja e confira todos os detalhes.", "Peça agora pela loja online.", "Entre na loja e garanta a sua."],
    youtube: ["Toque no botão do vídeo e conheça agora.", "Acesse o destino do anúncio e confira.", "Toque em saiba mais e veja os detalhes.", "Clique no botão e conheça de perto.", "Siga para o destino do anúncio e escolha a sua.", "Toque no botão e confira agora."]
  };
  var CTA_PLATFORMS = Object.keys(CTA_ENGINE);
  function ctaCount() { return CTA_PLATFORMS.reduce(function (n, k) { return n + CTA_ENGINE[k].length; }, 0); }
  function pickCta(platform, seed, sec) {
    var pl = CTA_ENGINE[platform] ? platform : "tiktok", pool = CTA_ENGINE[pl].slice(), k = String(seed == null ? "cta" : seed);
    if (Number(sec) <= 12) pool = pool.filter(function (x) { return x.length <= 52; }); if (!pool.length) pool = CTA_ENGINE[pl].slice();
    var text = pl==="tiktok"?CTA_TEXT:pool[hash(k + pl) % pool.length];
    if (pl !== "tiktok" && /sacolinha|carrinho|link\s+abaixo|link\s+na\s+bio/i.test(text)) text = "Confira agora.";
    return { plataforma: pl, falada: text, exibida: text, camadaUnica: true };
  }
  // v8.6 — estrutura temporal da narração (supergancho → produto → diferenciais → CTA), proporcional à duração
  function narrationStructure(sec) {
    sec = Number(sec) || 15; var f = sec / 15, r = function (x) { return Number((x * f).toFixed(2)); };
    return [{ fase: "supergancho", de: 0, ate: Math.min(3, r(3)) }, { fase: "produto", de: Math.min(3, r(3)), ate: r(6) }, { fase: "diferenciais", de: r(6), ate: r(12) }, { fase: "cta", de: r(12), ate: sec }];
  }
  var WORD_TARGETS = { 10: [25, 32], 15: [40, 48], 20: [50, 64], 30: [75, 96] };
  function wordTarget(sec) { sec = Number(sec) || 15; var k = sec <= 12 ? 10 : sec <= 17 ? 15 : sec <= 24 ? 20 : 30; return { min: WORD_TARGETS[k][0], max: WORD_TARGETS[k][1], flex: 1.15 }; }
  // alegações que NUNCA entram no roteiro (urgência/escassez inventadas, depoimentos falsos, superlativos sem prova, promessa de resultado, cura)
  var CLAIM_RX = /(?:[úu]ltim[ao]s?\s+unidades|s[óo]\s+hoje|oferta\s+rel[âa]mpago|corre\s+que|estoque\s+acabando|acaba\s+hoje|milhares\s+de\s+clientes|clientes\s+(?:amaram|aprovam)|depoimento|o\s+melhor\s+do\s+(?:mundo|brasil)|n[úu]mero\s+1|resultado\s+garantido|garantimos|100\s*%\s+(?:eficaz|garantido)|\bcura|emagre[çc]a\s+\d+|milagr)/i;
  function claimIssues(text) { var m = String(text || "").match(new RegExp(CLAIM_RX.source, "gi")); return m ? m.map(function (x) { return x.toLowerCase(); }) : []; }
  // avaliação EDITORIAL heurística (especificidade, clareza, desejo, persuasão, credibilidade, naturalidade, intenção comercial). NÃO é taxa de conversão nem previsão de desempenho.
  function scoreScript(text, ctx) {
    ctx = ctx || {}; var t = String(text || ""), n = norm(t), words = t.split(/\s+/).filter(Boolean), uniq = {}; words.forEach(function (w) { uniq[norm(w)] = 1; });
    var sents = t.split(/(?<=[.!?])\s+/).filter(Boolean), name = norm(ctx.name || ""), s = {};
    var spec = (t.match(/\b\d+[\d.,]*\s*(?:g|kg|ml|mah|w|h|cm|mm|x|horas?|dias?|unidades?|doses?|porç[õo]es|n[íi]veis)\b/gi) || []).length + (ctx.features || []).filter(function (f) { return f && n.indexOf(norm(f).slice(0, 14)) >= 0; }).length;
    s.especificidade = Math.min(10, 4 + spec * 2 + (name && n.indexOf(name) >= 0 ? 1 : 0));
    s.clareza = Math.max(0, 10 - Math.max(0, (words.length / Math.max(1, sents.length)) - 11) * 0.8);
    s.desejo = Math.min(10, 4 + (t.match(/\b(imagine|sinta|conquiste|mais\s+\w+|melhor|pratic|energia|conforto|estilo|rotina|prazer|desejo|quer)/gi) || []).length * 1.2);
    s.persuasao = Math.min(10, 3 + (/[?!]/.test(sents[0] || "") ? 2 : 0) + (/\b(porque|por isso|com|sem|para)\b/i.test(t) ? 2 : 0) + (ctx.cta && n.indexOf(norm(ctx.cta).slice(0, 12)) >= 0 ? 2 : 0) + Math.min(2, sents.length / 3));
    s.credibilidade = Math.max(0, 10 - claimIssues(t).length * 4 - clicheHits(t, ctx.name).length * 2);
    s.naturalidade = Math.max(0, Math.min(10, 4 + (words.length ? (Object.keys(uniq).length / words.length) * 6 : 0) - clicheHits(t, ctx.name).length));
    s.intencaoComercial = Math.min(10, 3 + (/(clique|toque|garanta|pe[çc]a|compre|chame|acesse|confira|leve)/i.test(t) ? 4 : 0) + (/\b(agora|hoje)\b/i.test(t) ? 1 : 0) + (name && n.indexOf(name) >= 0 ? 1 : 0));
    var keys = Object.keys(s), total = keys.reduce(function (a, k) { return a + s[k]; }, 0) / keys.length;
    return { notas: s, total: Number(total.toFixed(2)), avisos: claimIssues(t).concat(clicheHits(t, ctx.name)), rotulo: "avaliação editorial heurística; não é taxa de conversão comprovada" };
  }
  function selectBest(cands, ctx) {
    var ranked = (cands || []).filter(function (c) { return typeof c === "string" && c.trim(); }).map(function (c) { var sc = scoreScript(c, ctx); return { texto: c, score: sc.total, avisos: sc.avisos, notas: sc.notas }; }).filter(function (x) { return !claimIssues(x.texto).length; });
    ranked.sort(function (a, b) { return b.score - a.score; }); return ranked[0] || null;
  }
  function pickHook(input, domain, seed, used) {
    var p = productShort(input), c = HOOK_CTX[domain] || HOOK_CTX.generic, usedSet = {}; (used || []).forEach(function (u) { usedSet[u] = 1; });
    var pool = HOOKS.filter(function (h) { return !usedSet[h.id]; }); if (!pool.length) pool = HOOKS;
    var h = pool[hash(String(seed == null ? p : seed) + String(domain) + p) % pool.length];
    return { id: h.id, tipo: h.tipo, texto: h.t.replace("{p}", p).replace("{c}", c).replace("{P}", p).replace(/\b(de|em|por) (o|a|os|as) /gi, function (m, pr, ar) { var t = { de: { o: "do", a: "da", os: "dos", as: "das" }, em: { o: "no", a: "na", os: "nos", as: "nas" }, por: { o: "pelo", a: "pela", os: "pelos", as: "pelas" } }[pr.toLowerCase()][ar.toLowerCase()]; return (pr[0] === pr[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t) + " "; }) /* v8.7.1: "de o treino" → "do treino" */ };
  }
  // metas iniciais de densidade comercial (caracteres COM espaços) por duração — referência, não preenchimento obrigatório
  // v7.6 — CLICHÊS (fonte única; o auditor do V5 usa ESTA lista) e limite de menções do nome comercial. O nome do produto NUNCA conta como clichê.
  var CLICHE_RX = /acabamento\s+firme|todo\s+dia\s+conta|sem\s+atalhos|cada\s+treino\s+conta|qualidade\s+que\s+impressiona|faz\s+diferen[çc]a|voc[êe]\s+merece\s+o\s+melhor|entra\s+na\s+sua\s+rotina|olha\s+s[óo](?![a-zà-ú])|fa[çc]a\s+a\s+sua\s+escolha|pare\s+tudo|produto\s+entra|dose\s+confi[áa]vel|const[âa]ncia|sem\s+promessas|medida\s+certa|cada\s+dia\s+conta|tr[êe]s\s+segundos|uma\s+dose\s+di[áa]ria|voc[êe]\s+precisa\s+conhecer/i; /* v8.4: expressões vazias proibidas (gerador e auditor usam esta lista única) */
  function escRx(n) { return String(n).replace(/[.*+?^$()|[\]{}\\]/g, "\\$&"); }
  function clicheHits(text, name) {
    var x = String(text || ""), n = String(name || "").trim(); if (n.length > 2) x = x.replace(new RegExp(escRx(n), "ig"), " ");
    var seen = {}, out = []; (x.match(new RegExp(CLICHE_RX.source, "gi")) || []).forEach(function (m) { m = m.toLowerCase().replace(/\s+/g, " "); if (!seen[m]) { seen[m] = 1; out.push(m); } }); return out;
  }
  function nameMax(sec) { sec = Number(sec) || 15; return sec <= 17 ? 1 : sec <= 24 ? 2 : 3; }
  function nameCount(text, name) { var n = norm(name); return n && n.split(" ").length >= 2 ? norm(text).split(n).length - 1 : 0; } // só nomes de 2+ palavras: um nome de 1 palavra ("Pré-treino") é a própria categoria e repete naturalmente
  // mantém as primeiras max menções do nome; as demais viram "o produto" (nada é inventado)
  function limitNameMentions(text, name, max) {
    var n = String(name || "").trim(); if (n.length < 3 || norm(n).split(" ").length < 2) return text; var rx = new RegExp(escRx(n), "ig"), k = 0, sents = String(text).split(/(?<=[.!?])\s+/), out = [];
    sents.forEach(function (st) {
      var only = st.replace(/[.!?\s]+$/, "").trim().toLowerCase() === n.toLowerCase(), hasN = rx.test(st); rx.lastIndex = 0;
      if (only && k >= max) return; // frase que é SÓ o nome, além do limite: descarta
      out.push(st.replace(rx, function (m) { k++; return k <= max ? m : "o produto"; }).replace(/\bde o produto\b/g, "do produto").replace(/\bem o produto\b/g, "no produto").replace(/\ba o produto\b/g, "ao produto").replace(/^o produto\b/, "O produto"));
    });
    return out.join(" ");
  }
  function charRange(sec) { sec = Number(sec) || 15; return sec <= 12 ? { min: 150, max: 200 } : sec <= 17 ? { min: 230, max: 280 } : sec <= 24 ? { min: 340, max: 420 } : { min: 500, max: 620 }; } // v7.8: locução de comercial de TV mais densa (~180–210 palavras/min a 1,18x)
  // CTA persuasiva (TikTok Shop): sempre exatamente 1 "sacolinha"; termina em "sacolinha aqui embaixo." para a legenda/CTA finais
  var CTA_VARIANTS = ["Garanta a sua agora: clique na sacolinha aqui embaixo.", "Leve para casa agora: clique na sacolinha aqui embaixo.", "Gostou? Então clique na sacolinha aqui embaixo.", "Escolha com confiança e clique na sacolinha aqui embaixo.", "Chegou a hora de ter o seu: clique na sacolinha aqui embaixo.", "Faça a escolha certa para a sua rotina: clique na sacolinha aqui embaixo."];
  // vocabulário de DESCRIÇÃO VISUAL da embalagem (pertence ao prompt de imagem, nunca ao argumento de venda)
  var VISUAL_ONLY = /\b(pote|r[oó]tulo|alto[- ]relevo|prateado|dourado\s+brilhante|vibrante|embalagem\s+(?:premium|luxuosa|vibrante)|textura\s+da\s+embalagem)\b/i;
  // ------------------------------------------------------------ v8.7.2 — MOTOR DE ESTRATÉGIA PUBLICITÁRIA (fatos verificáveis → arco → locução)
  // Nada de frase de preenchimento: cada linha nasce de um FATO do anúncio (nome, composição, quantidade, especificação, material) ou de um argumento de uso/emoção do nicho.
  // Descrição visual da embalagem nunca vira argumento de venda. Sem fato suficiente, o roteiro fica mais curto (qualidade > quantidade) e NUNCA é completado com "bridge".
  var AD_VISUAL = /\b(pote|r[oó]tulo|alto[- ]relevo|prateado|dourado|vibrante|embalagem|textura\s+da|colorid[oa]s?|brilhante|elegante|bonit[oa]|lind[oa]|design)\b/i;
  var AD_JUNK = /frete|compre|promo[çc]|oferta|desconto|cupom|garant|brinde|estoque|vendid|envio|r\$|%|clique|link|carrinho|bio\b|avalia|nota\s+\d/i;
  function adCap(s) { s = String(s || "").trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function adDot(s) { s = String(s || "").trim(); return s && !/[.!?]$/.test(s) ? s + "." : s; }
  function adSpecFmt(x) {
    x = x.replace(/\s+/g, " ").trim();
    if (/^bluetooth/.test(x)) return "Bluetooth " + x.replace(/^bluetooth\s?/, "");
    if (/^ip\d{2}$/.test(x)) return x.toUpperCase();
    var m = x.match(/^(\d+(?:[.,]\d+)?)\s?(mah|w|v|hz|atm|bar|mp)\b(.*)$/); if (m) return m[1] + " " + ({ mah: "mAh", w: "W", v: "V", hz: "Hz", atm: "ATM", bar: "bar", mp: "MP" })[m[2]] + m[3];
    return x;
  }
  function adJoin(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " e " + a[a.length - 1]; }
  function adFacts(input, name, cls) {
    var feats = (input.features || []).filter(Boolean).map(String), src = [input.title || "", input.description || ""].concat(feats, [input.composition || "", input.quantity || ""]).join(" . "), low = src.toLowerCase(), m, F = { name: name, qty: "", servings: "", comp: "", single: false, material: "", spec: [], extras: [] };
    m = low.match(/(\d+(?:[.,]\d+)?)\s?(gramas?|quilos?|litros?|kg|mg|ml|g|l)(?![a-zà-ú])/);
    if (m) { var u = /^gram/.test(m[2]) ? "g" : /^quil/.test(m[2]) ? "kg" : /^litr/.test(m[2]) || m[2] === "l" ? "l" : m[2], n = m[1].replace(".", ","); F.qty = n + " " + (u === "l" ? (n === "1" ? "litro" : "litros") : u); }
    m = low.match(/(\d+)\s?(por[çc][õo]es|por[çc][ãa]o|doses?|c[áa]psulas?|tabletes?|sach[êe]s?|lavagens|usos|pares|refis)(?![a-zà-ú])/); if (m) F.servings = m[1] + " " + m[2];
    if (/creatina/.test(low)) F.comp = /monohidratad/.test(low) ? "creatina monohidratada" : "creatina";
    else { m = low.match(/\b(whey(?: protein)?(?: isolado| concentrado)?|bcaa|col[áa]geno(?: hidrolisado)?|glutamina|cafe[ií]na|[ôo]mega ?3|albumina|hipercal[óo]rico|pr[ée]-?treino)\b/); if (m) F.comp = m[1]; }
    F.single = /(?:[uú]nico|apenas\s+um|somente\s+um|\b1)\s+ingrediente|ingrediente\s+[uú]nico|100\s?%\s?(?:puro|pura)/.test(low);
    m = low.match(/\b(a[çc]o\s+inoxid[áa]vel|inox|couro(?:\s+leg[íi]timo|\s+sint[ée]tico)?|algod[ãa]o|poli[ée]ster|silicone|vidro|cer[âa]mica|bambu|madeira|alum[íi]nio|tit[âa]nio|safira|neopreno)\b/); if (m) F.material = m[1];
    var sp = low.match(/\b\d+(?:[.,]\d+)?\s?(?:horas?\s+de\s+[a-zçã]+|polegadas|mah|w|v|hz|atm|bar|mp|cm|mm)\b|\bbluetooth\s?\d(?:\.\d)?\b|\bip\d{2}\b/g) || [], seen = {};
    sp.forEach(function (x) { var k = x.replace(/[\s.]/g, ""); if (!seen[k] && F.spec.length < 3 && !(F.qty && k === F.qty.replace(/[\s.,]/g, ""))) { seen[k] = 1; F.spec.push(adSpecFmt(x)); } });
    var nn = norm(name), covered = norm([F.qty, F.servings, F.comp, F.material].concat(F.spec).join(" ")), frs = [];
    src.replace(/(\d)[.,](\d)/g, "$1\u0001$2").split(/[.;\n•|!?]+|\s[-–]\s|,/).forEach(function (c) {
      c = c.replace(/\u0001/g, ",").replace(/\s+/g, " ").trim(); var nc = norm(c);
      if (c.length < 6 || c.length > 60 || AD_VISUAL.test(c) || AD_JUNK.test(c) || /^[\d\s.,]+$/.test(c) || (nn && nc.indexOf(nn) >= 0) || claimIssues(c).length || frs.some(function (e) { return norm(e) === nc; })) return;
      if (covered && covered.length > 3 && nc.split(" ").every(function (w) { return covered.indexOf(w) >= 0; })) return;
      if ((F.qty && nc.indexOf(norm(F.qty)) >= 0) || (F.servings && nc.indexOf(norm(F.servings)) >= 0) || (F.comp && nc.indexOf(norm(F.comp)) >= 0)) return;
      if (F.spec.some(function (x) { return nc.indexOf(norm(x)) >= 0; }) || (F.material && nc.indexOf(norm(F.material)) >= 0 && nc.split(" ").length <= 3)) return;
      if (cls && cls.status === "ok" && !auditCompat({ narration: c }, cls.domain).ok) return;
      frs.push(c);
    });
    frs = frs.slice(0, 6); if (frs.length === 1 && frs[0].split(" ").length < 2) frs = []; if (frs.length) F.extras.push(adCap(adJoin(frs.slice(0, 3)))); if (frs.length > 3) F.extras.push(adCap(adJoin(frs.slice(3, 6))));
    return F;
  }
  // léxico por nicho: dor (para "Cansou de…?"), desejo, publicoQ (pergunta de identificação), uso (cenas de uso reais), emo (emoção sem promessa)
  var AD_LEX = {
    supplement: { dor: "complicar a sua suplementação", desejo: "Uma rotina de treino simples de repetir", publicoQ: "Treina de verdade?", uso: ["Abra, meça uma dose e misture: preparar o treino fica simples de repetir.", "Mantenha a mesma rotina, na academia ou em casa, sem complicação.", "Do preparo ao primeiro exercício, tudo em poucos minutos."], emo: ["Treino bom começa antes da primeira série, na hora de se preparar.", "É a escolha de quem leva o próprio treino a sério.", "Você foca no treino, e a preparação fica por conta da rotina."] },
    activewear: { dor: "roupa de treino que atrapalha", desejo: "Liberdade para se mover no treino", publicoQ: "Treina para valer?", uso: ["Agache, corra e alongue sem pensar na roupa.", "Da academia à caminhada, acompanha o seu movimento.", "Cabe na sua rotina de treino, do aquecimento ao último exercício."], emo: ["Quando a roupa acompanha, o treino rende mais confiança.", "Você se sente pronto antes mesmo de começar.", "Movimento livre é motivação a mais."] },
    apparel: { dor: "abrir o guarda-roupa e não ter o que vestir", desejo: "Uma peça que valoriza o seu estilo", publicoQ: "Gosta de se vestir bem?", uso: ["Combina com o look do trabalho e com o fim de semana.", "Vista, ajuste e saia com confiança.", "Uma peça que entra fácil em várias combinações."], emo: ["Roupa certa muda a forma como você se sente.", "Estilo que parece feito para você.", "Sair de casa confiante muda o seu dia."] },
    watch: { dor: "olhar o pulso e não sentir nada", desejo: "Um relógio que combina com o seu dia", publicoQ: "Gosta de relógio de verdade?", uso: ["Do trabalho ao fim de semana, ele acompanha o seu dia.", "Um olhar no pulso e você já sabe a hora, com estilo.", "Combina com a roupa do dia a dia e com a ocasião especial."], emo: ["Um relógio bom vira parte da sua história.", "Aquele detalhe no pulso que faz você se sentir bem arrumado.", "Um presente que você pode dar a si mesmo."] },
    fragrance: { dor: "passar o dia sem uma assinatura sua", desejo: "Um perfume que fale por você", publicoQ: "Ama perfume de verdade?", uso: ["Um borrifo antes de sair e a sua presença chega antes de você.", "Para o trabalho, o encontro ou o fim de semana.", "Escolha o momento e deixe a fragrância fazer o resto."], emo: ["Cheiro bom é a primeira impressão que fica na memória.", "Aquela sensação de sair de casa se sentindo bem.", "Uma assinatura própria, do primeiro borrifo ao último elogio."] },
    beauty: { dor: "complicar a sua rotina de cuidados", desejo: "Um autocuidado simples e prazeroso", publicoQ: "Ama um momento de autocuidado?", uso: ["Poucos passos na rotina, no seu tempo, do jeito que combina com você.", "Aplique com calma e transforme o cuidado em um momento seu.", "Fácil de encaixar de manhã ou à noite."], emo: ["Cuidar de você também é uma forma de se sentir bem.", "Aquele momento do dia que é só seu.", "Autoestima também se cultiva nos hábitos de todo dia."] },
    tech: { dor: "aparelho que complica o que deveria ser simples", desejo: "Tecnologia que simplesmente funciona", publicoQ: "Quer tecnologia sem dor de cabeça?", uso: ["Ligou, conectou, usou: sem manual de cem páginas.", "Do trabalho ao lazer, no ritmo do seu dia.", "Pensado para facilitar o que você faz todos os dias."], emo: ["Quando a tecnologia some e sobra só a facilidade, é isso.", "Mais praticidade para o seu dia render.", "Daqueles itens que você passa a usar sem pensar."] },
    audio: { dor: "som sem graça no seu dia", desejo: "Música e chamadas com mais clareza", publicoQ: "Que som embala o seu dia?", uso: ["No trabalho, no trânsito ou em casa: coloque e vá.", "Chamadas e músicas sem fio e sem complicação.", "Cabe no bolso e acompanha o seu dia."], emo: ["A música certa muda o humor do dia inteiro.", "Seu som, do seu jeito, onde você estiver.", "O detalhe que deixa a rotina mais leve."] },
    footwear: { dor: "calçado que cansa o dia todo", desejo: "Conforto para andar o dia inteiro", publicoQ: "Vive em pé ou em movimento?", uso: ["Do primeiro passo da manhã à última caminhada da noite.", "Combina com o look casual e com o ritmo da rua.", "Calce, ajuste e vá."], emo: ["Pé confortável deixa o dia mais leve.", "Estilo para a rua e conforto para o caminho.", "Cada passo mais confiante."] },
    appliance: { dor: "perder tempo na cozinha", desejo: "Refeições práticas e sem bagunça", publicoQ: "Quer mais praticidade na cozinha?", uso: ["Coloque, programe e use: o preparo fica simples.", "Para o dia a dia corrido e para o fim de semana em família.", "Menos tempo na cozinha, mais tempo para quem importa."], emo: ["Cozinhar fica mais leve quando o preparo é simples.", "Mais tempo à mesa, menos tempo na pia.", "A praticidade que a sua rotina pedia."] },
    pet: { dor: "ver o seu pet entediado", desejo: "Mais carinho e cuidado no dia a dia", publicoQ: "Seu pet é da família?", uso: ["Pensado para a rotina de quem cuida com carinho.", "Fácil de usar e de manter por perto.", "Do passeio à hora de descansar."], emo: ["Pet feliz, casa feliz.", "Cuidar de quem a gente ama é a melhor parte do dia.", "Mais momentos bons juntos."] },
    tools: { dor: "perder tempo com ferramenta que não ajuda", desejo: "Fazer o serviço direito e sem sofrimento", publicoQ: "Gosta de resolver tudo por conta própria?", uso: ["Na oficina, em casa ou na obra: pronta quando você precisa.", "Do reparo simples ao projeto maior.", "Menos improviso, mais serviço bem feito."], emo: ["Serviço bem feito dá orgulho.", "A ferramenta certa muda o resultado.", "Aquela satisfação de resolver você mesmo."] },
    bags: { dor: "bolsa onde nada se encontra", desejo: "Levar o dia sem peso", publicoQ: "Sai de casa carregando a vida inteira?", uso: ["Espaço para o que importa e acesso fácil na hora de buscar.", "Do trabalho à viagem curta.", "Carregue o seu dia com praticidade."], emo: ["Tudo no lugar deixa a cabeça leve.", "Praticidade que você sente a cada saída.", "Leveza e praticidade na mesma escolha."] },
    coffee: { dor: "começar o dia com um café sem graça", desejo: "Aquele café de verdade em casa", publicoQ: "O seu dia só começa depois do café?", uso: ["Prepare no seu tempo e aproveite cada xícara.", "Do café da manhã à pausa da tarde.", "Do preparo ao primeiro gole, um ritual seu."], emo: ["Um bom café é o primeiro prazer do dia.", "Uma pausa que vale a pena.", "Momento seu, xícara cheia."] },
    cleaning: { dor: "perder horas com a limpeza", desejo: "Casa limpa com menos esforço", publicoQ: "Cansou de passar horas limpando?", uso: ["Aplique, espere e finalize: a limpeza rende.", "Do dia a dia corrido à faxina de fim de semana.", "Menos esforço para deixar tudo em ordem."], emo: ["Casa em ordem acalma a cabeça.", "Mais tempo livre para o que você gosta.", "Aquela sensação de lar cuidado."] },
    kids: { dor: "brinquedo que perde a graça rápido", desejo: "Diversão que une a família", publicoQ: "Quer ver o sorriso dos pequenos?", uso: ["Para brincar sozinho ou em família.", "Estimula a imaginação em cada brincadeira.", "Fácil de guardar quando a diversão acaba."], emo: ["Sorriso de criança vale cada minuto.", "Momentos de brincadeira viram memória.", "A alegria da casa está na brincadeira."] },
    home: { dor: "viver numa casa que não é do seu jeito", desejo: "Um canto que dá gosto de usar", publicoQ: "Quer deixar a casa mais prática?", uso: ["Encaixa fácil na decoração e na rotina.", "Para o dia a dia e para receber visitas.", "Pensado para facilitar as tarefas de casa."], emo: ["Casa boa é a que acolhe.", "Pequenas escolhas que mudam o ambiente.", "Mais conforto no seu cantinho."] },
    jewelry: { dor: "ficar sem aquele toque especial no look", desejo: "Um acessório que completa o seu estilo", publicoQ: "Ama um acessório que muda o look?", uso: ["Combina com o look do dia a dia e com o de festa.", "Use sozinho ou combine com outras peças.", "Uma peça para usar e sair brilhando."], emo: ["Um detalhe pequeno que muda o look inteiro.", "Presentear alguém, ou a si mesmo.", "Brilho que combina com a sua personalidade."] },
    food: { dor: "deixar a refeição no automático", desejo: "Uma refeição saborosa e prática", publicoQ: "Gosta de comer bem sem complicação?", uso: ["Prepare em poucos passos e sirva do seu jeito.", "Para o dia a dia e para dividir à mesa.", "Fácil de levar e de guardar."], emo: ["Comer bem é um prazer do dia.", "Sabor que reúne a mesa.", "Praticidade com gosto de casa."] },
    generic: { dor: "complicar o seu dia a dia", desejo: "Praticidade de verdade", publicoQ: "Quer facilitar a sua rotina?", uso: ["Simples de usar desde o primeiro dia.", "Pensado para encaixar na sua rotina sem esforço.", "Para o dia a dia e para os momentos especiais."], emo: ["Mais facilidade e menos preocupação.", "Daqueles itens que fazem sentido no uso.", "Uma escolha pensada para o seu dia a dia."] }
  };
  function adPick(a, seed, salt) { return a[hash(String(seed) + salt) % a.length]; }
  function adDomain(cls, title) {
    if (cls.domain && cls.domain !== "generic") return cls.domain; var t = norm(title);
    return /rel[oó]gio|smartwatch|smart watch/.test(t) ? "watch" : /perfume|fragr[âa]ncia|col[ôo]nia/.test(t) ? "fragrance" : /fone|headphone|earbud|caixa de som/.test(t) ? "audio" : /smartphone|carregador|\bcabo\b|notebook|tablet|c[âa]mera/.test(t) ? "tech" : /t[êe]nis|sand[áa]lia|chinelo|\bbota\b/.test(t) ? "footwear" : /mochila|bolsa|\bmala\b/.test(t) ? "bags" : /air ?fryer|fritadeira|liquidificador|cafeteira|batedeira/.test(t) ? "appliance" : /garrafa|t[ée]rmic|\bcopo\b|panela|organizador|almofada/.test(t) ? "home" : cls.domain;
  }
  // devolve { lines, hook, arc, facts, curto }; linhas ordenadas por papel (gancho → apresentação → prova → uso → emoção) antes da CTA
  function adCopy(input, sec, opts, cls, p, cta) {
    var dm = adDomain(cls, input.title || p), lex = AD_LEX[dm] || AD_LEX.generic, seed = opts.seed == null ? p : opts.seed, rg = wordRange(sec), nm = String(p || "").replace(/\s*\d+(?:[.,]\d+)?\s?(?:gramas?|quilos?|litros?|kg|mg|ml|g|l|v|w)?\s*$/i, "").replace(/\s+/g, " ").trim().replace(/(\s+(sem|com|de|do|da|dos|das|para|e|em|a|o|no|na))+$/i, "") || p;
    // Direction by intended use. Selling language must not manufacture a specification.
    const situations={
      supplement:["Vai treinar?","Você já decidiu o treino de hoje. E a sua suplementação?","Escolha sua suplementação com o mesmo cuidado que planeja o treino."],
      tech:["Hora de trocar?","Pense no que você mais usa, do primeiro compromisso até a volta pra casa.","Coloque as funções que importam pra você em primeiro lugar."],
      audio:["Qual é a sua música?","Escolha o som que vai marcar o seu dia.","Aperte o play na sua faixa favorita."],
      apparel:["Já escolheu o look?","Imagine a combinação com aquela peça que você mais gosta de usar.","Experimente um visual diferente no próximo encontro."],
      beauty:["Qual é o seu ritual?","Pense no próximo passo da sua rotina de cuidados.","Escolha de acordo com o que você procura para a sua pele."],
      jewelry:["Falta um detalhe?","Imagine essa peça com seu visual favorito.","Escolha a ocasião e faça a combinação do seu jeito."],
      home:["Hora de mudar?","Imagine esse detalhe no seu espaço favorito da casa.","Comece por aquele canto que tem a sua cara."],
      cleaning:["Dia de faxina?","Pense no primeiro lugar que você quer limpar.","Escolha de acordo com as superfícies que você tem em casa."],
      tools:["Projeto na bancada?","Visualize o próximo passo da tarefa que você quer tirar do papel.","Antes de começar, escolha a ferramenta certa para o seu projeto."],
      bags:["O que vai com você?","Do primeiro compromisso à volta pra casa, pense em tudo que você leva.","Escolha de acordo com a sua rotina."],
      footwear:["Qual é o destino?","Escolha o par para acompanhar o próximo passo do seu dia.","Imagine a combinação com seu estilo favorito."],
      watch:["Que horas são?","Pense em qual relógio você quer usar no próximo compromisso.","Combine com o seu estilo de hoje."],
      fragrance:["Qual é sua assinatura?","Antes de sair, escolha o perfume que combina com a ocasião.","Pense em como você quer marcar esse momento."]
    };
    const scene=situations[dm];
    const decision={
      supplement:"E aí, o que vai entrar na sua rotina de treino?",
      tech:"Qual função você quer usar primeiro no seu dia a dia?",
      audio:"O que você quer ouvir agora?",
      apparel:"Já sabe com qual peça você vai usar?",
      beauty:"É esse o cuidado que você quer incluir no seu ritual?",
      jewelry:"É o detalhe que faltava pra fechar o seu look?",
      home:"Já sabe em que canto da casa vai ficar?",
      cleaning:"Qual vai ser a primeira tarefa da sua lista?",
      tools:"Já sabe qual projeto você vai tirar do papel?",
      bags:"O que você vai levar no próximo passeio?",
      footwear:"E aí, pra onde você vai com esse par?",
      watch:"Vai usar no trabalho ou no fim de semana?",
      fragrance:"Qual ocasião você quer marcar com essa fragrância?"
    };
    if(scene)lex=Object.assign({},lex,{uso:[scene[1],scene[2]],emo:Number(sec)===15?[decision[dm]]:["Encontrou o que procurava?","Já sabe qual levar?"]});
    var F = adFacts(input, nm, cls), arcs = []; if (F.comp && F.single) arcs.push("transparencia"); if (F.servings || (F.qty && F.comp)) arcs.push("numeros"); arcs.push("identificacao"); arcs.push("identificacao");
    var arc = adPick(arcs, seed, "arc:" + dm), cov = { comp: false, num: false }, hook, hid, v = 0;
    if (arc === "transparencia") { hook = "Um único ingrediente: " + F.comp + ". Conheça " + nm + "!"; cov.comp = true; hid = "arco-transparencia"; }
    else if (arc === "numeros") { hook = F.servings && F.qty ? adCap(F.servings) + " em " + F.qty + ": veja como " + nm + " cabe na sua rotina!" : F.servings ? adCap(F.servings) + " por unidade: conheça " + nm + "!" : adCap(F.qty) + " de " + F.comp + ": conheça " + nm + "!"; cov.num = true; if (!F.servings && F.qty) cov.comp = true; hid = "arco-numeros"; }
    else { v = hash(String(seed) + "idv") % 4; hook = v === 0 ? lex.publicoQ + " Então presta atenção em " + nm + "!" : v === 1 ? "Cansou de " + lex.dor + "? Conheça " + nm + "!" : v === 2 ? lex.desejo + "? Para isso, conheça " + nm + "!" : "Pare de " + lex.dor + ": conheça " + nm + "!"; hid = "arco-identificacao-" + v; }
    if(scene && arc==="identificacao" && Number(sec)===15){
      const j=(hash(String(seed)+dm)+(opts.__retry||0))%3;
      hook=[scene[0],lex.publicoQ,scene[0]][j]+" "+(j===2?"Olha de perto: ":"Conheça ")+nm+"!";
      hid=dm+"-tv-"+j;
    }
    if (dm === "supplement" && Number(sec) === 15 && arc === "identificacao") {
      const openers = ["Vai treinar?", "Treino marcado?", "Hora de treinar!", "Leva seu treino a sério?"];
      let pick = hash(String(seed)+"sport") % openers.length;
      for(let n=0;n<openers.length && (opts.usedHooks||[]).includes("sport-tv-"+pick);n++)pick=(pick+1)%openers.length;
      hook = openers[pick] + " " + ["A primeira escolha vem antes da primeira série.", "A escolha de hoje começa antes da primeira série.", "Do aquecimento à última série, cada escolha conta.", "Então escolha sua suplementação com o mesmo foco. Conheça"][pick] + " " + nm + "!";
      hid="sport-tv-"+pick;
      cov.comp=false; cov.num=false;
    }
    if ((opts.usedHooks || []).indexOf(hid) >= 0 && (opts.__retry || 0) < 12) return adCopy(input, sec, { seed: String(seed) + ":r", platform: opts.platform, tiktokShop: opts.tiktokShop, ctaPadrao: opts.ctaPadrao, usedHooks: opts.usedHooks, __retry: (opts.__retry || 0) + 1 }, cls, p, cta);
    var qs = F.qty, sv = F.servings, numTxt = qs && sv ? "São " + qs + ", rendendo " + sv + "." : (qs || sv) ? "Vem com " + (qs || sv) + "." : "", pres = "", flow = !F.comp && !(F.single); if (flow) { var fl = [qs, sv].concat(F.spec).filter(Boolean); numTxt = fl.length ? "Vem com " + adJoin(fl) + "." : ""; if (F.material && !norm(F.extras.join(" ")).includes(norm(F.material))) F.extras.unshift("Feito em " + F.material); F.spec = []; F.material = ""; }
    if (!cov.comp && !cov.num && F.comp && (qs || sv)) pres = qs ? "São " + qs + " de " + F.comp + (sv ? ", rendendo " + sv : "") + "." : "É " + F.comp + ", em " + sv + ".";
    else if (!cov.comp && F.comp) pres = "A composição é " + F.comp + ".";
    else if (!cov.num && numTxt) pres = numTxt;
    else if (cov.comp && (qs || sv) && !cov.num) pres = numTxt;
    else if (cov.num && F.comp && !cov.comp) pres = "É " + F.comp + ".";
    else if (cov.comp && cov.num) pres = "";
    var proofs = []; if (F.single && F.comp) proofs.push((arc === "transparencia" ? "Sem" : "Um único ingrediente, sem") + " mistura e sem enchimento: você sabe o que está levando."); if (F.material && !norm(F.extras.join(" ")).includes(norm(F.material))) proofs.push("Feito em " + F.material + "."); if (F.spec.length) proofs.push("Com " + adJoin(F.spec) + "."); F.extras.forEach(function (e) { proofs.push(adDot(e)); });
    if (!pres && proofs.length && !(F.single && F.comp)) pres = proofs.shift();
    if(dm==="supplement" && Number(sec)===15 && arc==="identificacao"){
      lex=Object.assign({},lex,{
        uso:[hash(String(seed)+"sport-use")%2?"Você planeja as séries, as cargas e até o descanso.":"Você já sabe o que vai treinar esta semana."],
        emo:["É essa a opção que faltava na sua lista?"]
      });
    }
    var ui = hash(String(seed) + "uso") % lex.uso.length, ei = hash(String(seed) + "emo") % lex.emo.length, items = [], k = 0, add = function (r, t) { if (t) items.push({ r: r, t: t, k: k++ }); };
    add(0, hook); add(1, pres); add(2, proofs[0]); add(3, lex.uso[ui]); add(4, lex.emo[ei]);
    var more = [[2, proofs[1]], [3, lex.uso[(ui + 1) % lex.uso.length]], [4, scene && Number(sec)===15 ? null : lex.emo[(ei + 1) % lex.emo.length]], [2, proofs[2]], [3, lex.uso[(ui + 2) % lex.uso.length]], [4, scene && Number(sec)===15 ? null : lex.emo[(ei + 2) % lex.emo.length]]].filter(function (x) { return x[1]; });
    if(Number(sec)>=25)more.push([3,"Antes de decidir, compare os detalhes com o que você procura e escolha a versão que combina com a sua rotina."]);
    var cmax = charRange(sec).max, txt = function (a) { return a.slice().sort(function (x, y) { return x.r - y.r || x.k - y.k; }).map(function (x) { return x.t; }); }, wd = function (a) { return countWords(txt(a).concat([cta]).join(" ")); }, i;
    if(Number(sec)>=25)more.unshift(more.pop());
    for (i = 0; i < more.length && wd(items) < rg.alvo; i++) { if(items.some(x=>x.t===more[i][1]))continue; var t2 = items.concat([{ r: more[i][0], t: more[i][1], k: k++ }]); if (wd(t2) <= rg.max && txt(t2).concat([cta]).join(" ").length <= cmax) items = t2; }
    var over = function () { return wd(items) > rg.max || txt(items).concat([cta]).join(" ").length > cmax; }; if (over()) items.forEach(function (x) { var pool = x.r === 3 ? lex.uso : x.r === 4 ? lex.emo : null; if (pool && over()) x.t = pool.slice().sort(function (a, b) { return a.length - b.length; })[0]; }); /* troca por variantes mais curtas antes de cortar */
    while ((wd(items) > rg.max || txt(items).concat([cta]).join(" ").length > cmax) && items.length > 2) items.splice(items.length - 1, 1);
    if(Number(sec)===15){
      const endings=["É essa a sua escolha?","Decida o que vai fazer parte do seu dia.","É a sua vez!"];
      for(const t of endings){
        if(wd(items)>=40&&txt(items).concat(cta).join(" ").length>=230)break;
        if(wd(items)+countWords(t)<=48&&txt(items).concat(t,cta).join(" ").length<=280&&!items.some(x=>x.r===4&&/[?!]$/.test(x.t)))add(4,t);
      }
    }
    return { lines: txt(items), hook: { id: hid, tipo: arc, texto: hook }, arc: arc, dominio: dm, facts: F, curto: wd(items) < rg.min };
  }
  // roteiro final do diretor: gancho + (características VERIFICADAS do anúncio) + argumentos do domínio, encaixado na janela de palavras da duração + CTA única
  var OWN_TEXTS = {};
  function scriptFor(input, sec, opts) {
    opts = opts || {}; input = typeof input === "string" ? { title: input } : (input || {});
    if ((+sec===15 || opts.campaign===true) && (opts.tiktokShop || opts.platform) && !opts.legacy && root?.NX12) return root.NX12.sell(API,input,{...opts,seconds:+sec});
    var cls = classify(input), dom = DOM[cls.domain] || DOM.generic, p = productShort(input), rg = wordRange(sec);
    var allF = (input.features || []).filter(Boolean), feats = allF.filter(function (f) { return cls.status !== "ok" || auditCompat({ narration: f }, cls.domain).ok; }).slice(0, 3), tiktok = opts.tiktokShop !== false;
    const channel=String(opts.platform||"tiktok").toLowerCase()
    tiktok=tiktok && /tiktok/.test(channel)
    const cta=tiktok?CTA_TEXT:channel==="instagram"?(opts.goal==="message"?"Fale com a gente pelo Direct!":"Veja o produto na loja do Instagram!"):channel==="facebook"?(opts.goal==="message"?"Fale com a gente pelo Messenger!":"Visite a loja no Facebook!"):channel==="whatsapp"?"Chame a gente no WhatsApp!":"Escolha o seu agora!"
    var ad = adCopy(input, sec, opts, cls, p, cta), hk = opts.hook === false ? null : ad.hook, lines = opts.hook === false ? ad.lines.slice(1) : ad.lines; // v8.7.2: estratégia publicitária a partir de fatos (sem "bridge" nem frases de preenchimento)
    var text = limitNameMentions(lines.concat([cta]).join(" "), p, nameMax(sec)); // v7.6: nome comercial sem repetição desnecessária (rede de segurança)
    OWN_TEXTS[norm(text)] = 1; if (Object.keys(OWN_TEXTS).length > 6000) OWN_TEXTS = {}; /* v8.7.2: roteiro do próprio diretor pode ser mais curto que a meta (qualidade > preenchimento) */
    return { text: text, lines: lines.concat([cta]), gancho: hk, caracteres: text.length, faixaCaracteres: charRange(sec), palavras: countWords(text), faixa: rg, duracaoEstimadaS: estSpeechSec(text, 1.1), dominio: ad.dominio || cls.domain, nicho: cls.niche && cls.niche.name, nomeProduto: p, caracteristicasIgnoradas: allF.filter(function (f) { return feats.indexOf(f) < 0; }), fonte: "diretor", estrategia: ad.arc, fatos: ad.facts, curto: ad.curto, cta: cta, tom: dom.voice, interpretacao: "locução de comercial de TV: " + dom.voice + ", ritmo firme, ênfase no nome do produto e na CTA" };
  }
  // aprova (ou substitui) um roteiro candidato — o texto aprovado é o ÚNICO que segue para voz, legenda e CTA
  function approveScript(candidate, input, sec, opts) {
    opts = opts || {}; input = typeof input === "string" ? { title: input } : (input || {});
    if(opts.platform&&!/tiktok/i.test(opts.platform))opts=Object.assign({},opts,{tiktokShop:false});
    var cls = classify(input), rg = wordRange(sec), cand = String(candidate || "").replace(/\s+/g, " ").trim(), why = [];
    var fallback = scriptFor(input, sec, opts);
    if (!cand) why.push("roteiro vazio");
    else {
      var w = countWords(cand); if (!opts.skipWindow && (w < (OWN_TEXTS[norm(cand)] ? Math.floor(rg.min * 0.6) : rg.min - 4) || w > rg.max + 4)) why.push("fora da janela de duração (" + w + " palavras; esperado " + rg.min + "–" + rg.max + ")");
      var bw = cartIssue(cand, input.title || input.name || productShort(input)) || cartIssue(cand, productShort(input)); if (bw) why.push("termo proibido: “" + bw + "” (referência comercial a carrinho/link)");
      if (!opts.skipWindow && VISUAL_ONLY.test((function () { var x = norm(cand); [norm(input.title || input.name || ""), norm(productShort(input))].forEach(function (n) { if (n) x = x.split(n).join(" "); }); return x; })())) why.push("descrição visual da embalagem usada como argumento de venda (pote/rótulo/relevo/cor)");
      if (!opts.skipWindow && !HOOK_RX.test((cand.match(/^[^.!?]+[.!?]?/) || [""])[0])) why.push("sem supergancho na primeira frase");
      var ch = clicheHits(cand, input.title || input.name || productShort(input)); if (ch.length) why.push("clichê: “" + ch.join("”, “") + "”");
      if (nameCount(cand, productShort(input)) > nameMax(sec)) why.push("repete o nome do produto " + nameCount(cand, productShort(input)) + "x (máx. " + nameMax(sec) + ")");
      if(opts.tiktokShop!==false && /tiktok/i.test(opts.platform||"tiktok") && (!cand.endsWith(CTA_TEXT)||/confira a oferta|toque no produto|confira no tiktok shop|saiba mais/i.test(cand)))why.push("fecho TikTok inválido");
      var sac = (cand.match(/sacolinha/gi) || []).length; if (opts.tiktokShop !== false && sac !== 1) why.push("CTA da sacolinha deve aparecer exatamente 1 vez (achou " + sac + ")");
      if (opts.tiktokShop === false && sac > 0) why.push("sacolinha fora do modo TikTok Shop");
      var tk = ocrWordsOf(productShort(input)); if (tk.length && !tk.some(function (t) { return norm(cand).indexOf(t) >= 0; })) why.push("não cita o nome do produto");
      if (cls.status === "ok") { var scan = norm(cand), nm = norm(productShort(input)), full = norm(input.title || input.name || ""); [full, nm, nm.replace(/(\s+(sem|com|de|do|da|dos|das|para|e|em|a|o|no|na))+$/i, ""), nm.replace(/(\s+\d+(?:[.,]\d+)?[a-z]*)+$/i, "").replace(/(\s+(sem|com|de|do|da|dos|das|para|e|em|a|o|no|na))+$/i, "")].forEach(function (x) { if (x) scan = scan.split(x).join(" "); }); var a = auditCompat({ narration: scan }, cls.domain); /* o NOME do produto é dado do anúncio, não alegação do roteiro */ if (!a.ok) why.push("incompatível com o nicho (" + a.violacoes.map(function (v) { return v.conceito; }).join(", ") + ")"); }
    }
    return { ok: why.length === 0, motivos: why, texto: why.length ? fallback.text : cand, fonte: why.length ? "diretor" : (opts.fonte || "gerador"), substituido: why.length > 0, faixa: rg, palavras: countWords(why.length ? fallback.text : cand), duracaoEstimadaS: estSpeechSec(why.length ? fallback.text : cand, 1.1), dominio: cls.domain };
  }
  function ocrWordsOf(t) { return norm(t).split(" ").filter(function (w) { return w.length >= 4; }).slice(0, 3); }
  // ---- janela de taxa da locução: aceita 0.94x–1.22x (acima disso soa acelerada); a taxa é dur_medida / (sec - 0.8)
  var RATE_MIN = 0.94, RATE_MAX = 1.20, RATE_IDEAL = 1.08;
  function speechSpan(sec) { return Math.max(1, (Number(sec) || 15) - 0.7 - 0.1); }
  function rateNeeded(measuredSec, sec) { return Number((measuredSec / speechSpan(sec)).toFixed(3)); }
  function sentences(t) { return String(t || "").split(/(?<=[.!?])\s+/).map(function (x) { return x.trim(); }).filter(Boolean); }
  // Após medir a fala REAL: se a taxa necessária sair de 0.94–1.22, devolve um roteiro AJUSTADO por LINHAS INTEIRAS (nunca corta palavras no meio de uma frase)
  // para nova validação e nova locução. Ordem de descarte: linhas opcionais do meio, de trás para frente; preserva gancho, linha do nome do produto e CTA.
  function refitScript(input, sec, text, measuredSpeechSec, opts) {
    opts = opts || {}; input = typeof input === "string" ? { title: input } : (input || {});
    var need = rateNeeded(measuredSpeechSec, sec);
    if (need >= RATE_MIN && need <= RATE_MAX) return { ok: true, taxa: need, texto: text, ajustado: false };
    var ls = sentences(text), cta = ls.filter(function (l) { return /sacolinha/i.test(l); }), body = ls.filter(function (l) { return !/sacolinha/i.test(l); });
    var w = countWords(ls.join(" ")) || 1, secPerWord = measuredSpeechSec / w, targetWords = Math.round((speechSpan(sec) * RATE_IDEAL) / secPerWord);
    var nameTok = ocrWordsOf(productShort(input)), keep = function (l, i) { return i === 0 || nameTok.some(function (t) { return norm(l).indexOf(t) >= 0; }); };
    var cur = function () { return countWords(body.concat(cta).join(" ")); }, acao;
    if (need > RATE_MAX) {
      acao = "encurtar por linhas inteiras e REVALIDAR/regenerar a locução";
      for (var i = body.length - 1; i > 0 && cur() > targetWords + 2; i--) if (!keep(body[i], i)) body.splice(i, 1);
    } else {
      acao = "alongar com linhas aprovadas do nicho e REVALIDAR/regenerar a locução";
      var cls = classify(input), pool = (EXTRA_LINES[cls.domain] || EXTRA_LINES.generic).slice(), p = productShort(input);
      /* v8.7.2: sem frases genéricas de preenchimento */
      pool.forEach(function (l) { if (cur() + countWords(l) <= targetWords + 3 && body.indexOf(l) < 0 && cur() < targetWords - 2) body.splice(Math.max(1, body.length - 1), 0, l); });
    }
    var novo = body.concat(cta).join(" ");
    return { ok: false, taxa: need, ajustado: novo !== text, texto: novo, acao: acao, palavrasAntes: w, palavrasDepois: countWords(novo), taxaEstimadaDepois: Number((secPerWord * countWords(novo) / speechSpan(sec)).toFixed(3)) };
  }
  // Fluxo automático da locução (injetado => testável sem créditos): sintetiza → mede → ajusta o roteiro → REVALIDA → regenera → confere.
  // deps: synth(text) → {url, buf, ...}|null ; measure(audio) → segundos de fala; input; sec; maxSynth (padrão 2 = no máximo 1 regeneração, +1 crédito de TTS); onStep(evt)
  async function voiceLoop(o) {
    var text = String(o.script || ""), maxSynth = Math.max(1, o.maxSynth || 2), tent = [], audio = null, ap, k, step = o.onStep || function () {};
    var input = typeof o.input === "string" ? { title: o.input } : (o.input || {}), sec = o.sec || 15, canAdjust = o.adjust !== false;
    for (k = 1; k <= maxSynth; k++) {
      step({ etapa: "locucao", tentativa: k });
      var t0 = Date.now(); audio = await o.synth(text); var msSint = Date.now() - t0;
      if (!audio) return { ok: false, motivo: "sem áudio sintetizado", texto: text, tentativas: tent, audio: null, sincronizar: false };
      var dur = await o.measure(audio), need = rateNeeded(dur, sec);
      tent.push({ tentativa: k, msSintese: msSint, palavras: countWords(text), duracaoS: Number(dur.toFixed(2)), taxaNecessaria: need, dentroDaJanela: need >= RATE_MIN && need <= RATE_MAX });
      step({ etapa: "medida", tentativa: k, duracaoS: dur, taxa: need });
      if (need >= RATE_MIN && need <= RATE_MAX) return { ok: true, texto: text, audio: audio, tentativas: tent, taxa: need, sincronizar: true, ctaUnica: (text.match(/sacolinha/gi) || []).length <= 1 };
      if (!canAdjust || k === maxSynth) break;
      var fit = refitScript(input, sec, text, dur), cand = fit.texto;
      if (!fit.ajustado) break;
      ap = approveScript(cand, input, sec, { skipWindow: true, fonte: "ajuste por duração", tiktokShop: o.tiktokShop });
      step({ etapa: "revalidacao", tentativa: k, aprovado: ap.ok, motivos: ap.motivos });
      if (!ap.ok) break; // nunca troca por texto genérico: mantém o roteiro e o áudio atuais e sinaliza
      text = ap.texto;
    }
    return { ok: false, motivo: "taxa fora de " + RATE_MIN + "–" + RATE_MAX + "x após " + tent.length + " síntese(s); mantido o último áudio e o roteiro aprovado (nenhuma palavra cortada)", texto: text, audio: audio, tentativas: tent, taxa: tent.length ? tent[tent.length - 1].taxaNecessaria : null, sincronizar: !!audio, ctaUnica: (text.match(/sacolinha/gi) || []).length <= 1 };
  }
  function kindOf(domainKey) { var d = DOM[domainKey] || DOM.generic; return d.kind || "rigid"; }
  function themeOf(domainKey) { var d = DOM[domainKey] || DOM.generic; return d.theme || "generic"; }
  var API = { isOwn: function (t) { return !!OWN_TEXTS[norm(String(t || ""))]; }, adFacts: adFacts, CART_RX: CART_RX, cartIssue: cartIssue, stripProductName: stripProductName, productShort: productShort, CLICHE_RX: CLICHE_RX, clicheHits: clicheHits, nameMax: nameMax, nameCount: nameCount, limitNameMentions: limitNameMentions, HOOKS: HOOKS, HOOK_CTX: HOOK_CTX, pickHook: pickHook, CTA_ENGINE: CTA_ENGINE, pickCta: pickCta, ctaCount: ctaCount, narrationStructure: narrationStructure, wordTarget: wordTarget, claimIssues: claimIssues, CLAIM_RX: CLAIM_RX, scoreScript: scoreScript, selectBest: selectBest, charRange: charRange, CTA_VARIANTS: CTA_VARIANTS, VISUAL_ONLY: VISUAL_ONLY, voiceLoop: voiceLoop, rateNeeded: rateNeeded, RATE: { min: RATE_MIN, max: RATE_MAX, ideal: RATE_IDEAL }, scriptFor: scriptFor, approveScript: approveScript, refitScript: refitScript, wordRange: wordRange, estSpeechSec: estSpeechSec, countWords: countWords, kindOf: kindOf, themeOf: themeOf, norm: norm, conceitos: conceitos, classify: classify, selectFormat: selectFormat, planCampaign: planCampaign, auditCompat: auditCompat, NICHES: NICHES, FORMATS: FORMATS, DOMAINS: DOM, CONCEPTS: CONCEPTS, VERSION: "11.0" };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.NX_DIRECTOR = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
