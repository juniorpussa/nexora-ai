// ============================================================================
// NEXORA.AI V104 — BANCO DE CENÁRIOS CONTEXTUAIS + ARQUITETURA MODULAR DE 6 BLOCOS (reescrito do zero)
// Regras: produto sempre apoiado em mão humana realista (5 dedos) OU deitado/base larga em superfície real do nicho;
// nunca equilibrado em ponta fina, nunca flutuando, nunca rotação robótica; zero marca/logo; zero ação mecânica complexa.
// ============================================================================

export const NEGATIVE_PROMPT_PADRAO =
  "text, numbers, letters, graphic overlays, geometric rings, white arcs, circles drawn on screen, 9:16 watermark, turntable spinning, robotic rotation, floating product, ghost physics, tipping over, falling product, sliding on its own, unprovoked shaking, product balanced on a narrow tip, standing upright on thin handle tips, acrylic stand, clear plastic stand, transparent pedestal, display stand, plastic holder, vertical riser, easel, invented support, holes in the surface, slots or cavities cut into the table or countertop, sockets, cutouts, recessed holder, product inserted or fitted into the surface, product clipped or mounted into anything, invented base, invented mount, invented socket, invented fitting, invented parts, invented parts, extra buttons, fake dials, fake scales, conflicting dual angles, mirror effect, kaleidoscope, mirrored edges, split-screen, multi-panel collage, picture-in-picture, blue neon glow, colored outline aura, excessive motion blur, artificial camera shake, product swap, generic substitute, shape distortion, embossed text, micro-lettering, engraved gibberish, spoken voiceover, narration, text overlays, subtitles, captions, visible prices, discounts, call-to-action text on screen, watermarks, brand logos, competitor brands, extra fingers, glowing outline, white contour, glowing hexagon, light rectangle, neon circle frame, bending, stretching, shape warping, sparkles, star particles, light rays, lens flare";

// Cenários reais por nicho. `apoio` = superfícies autênticas; `mao` = mão natural; `detalhes` = close-ups estruturais seguros.
export const CENARIOS_NICHO = {
  beleza_manicure: {
    nome: "Beleza & Manicure",
    palavras: ["unha", "unhas", "esmalte", "manicure", "pedicure", "lixa", "alicate", "cuticula", "gel", "batom", "maquiagem", "pincel", "espelho", "cilios", "sobrancelha", "skincare", "creme", "perfume"],
    publico: "women who love self-care and quick salon-style results at home",
    cenarios: ["a manicure workstation with softly blurred nail polish bottles in the background","a lit vanity table with an illuminated mirror and blurred makeup brushes","a clean marble bathroom counter with soft morning light","a glossy black vanity top with a clean reflection and softly blurred makeup palettes behind","a pastel pink salon reception counter with warm boutique light","a bright window-side dressing table with sheer curtains and soft daylight","a spa-style travertine shelf with blurred towels and a eucalyptus sprig in soft light","a mirrored dressing room corner with warm vanity bulbs glowing in soft bokeh"],
    apoio: ["resting flat on its side on the manicure table", "lying flat on a folded white towel on the vanity"],
    detalhes: ["handle ergonomics and grip texture", "metallic or matte finish", "edge and tip construction", "color and surface gloss", "proportions next to a hand"],
  },
  casa_cozinha: {
    nome: "Casa & Cozinha",
    palavras: ["cozinha", "panela", "frigideira", "faca", "talher", "organizador", "pote", "marmita", "airfryer", "utensilio", "garrafa", "copo", "tapete", "toalha", "luminaria", "decoracao", "casa", "limpeza", "esponja"],
    publico: "busy Brazilian home cooks and families who want practical, tidy homes",
    cenarios: ["a bright gourmet kitchen with a clean wooden counter","a tidy modern living room with soft daylight","a minimalist dining table in a sunny apartment","a stainless steel professional kitchen counter under soft overhead light","a rustic farmhouse table with blurred ceramic jars and morning window light","a white subway-tile kitchen counter with a blurred herb pot behind","a cozy pantry shelf lit by warm under-cabinet light","a sunny balcony breakfast table with blurred greenery"],
    apoio: ["resting flat on the kitchen counter", "standing on its wide stable base on the counter"],
    detalhes: ["material texture and thickness", "lid, handle or edge construction", "surface finish and color", "internal volume and proportions", "grip and ergonomics"],
  },
  automotivo: {
    nome: "Automotivo",
    palavras: ["carro", "automotivo", "moto", "veiculo", "painel", "volante", "pneu", "farol", "suporte veicular", "camera veicular", "dashboard", "retrovisor", "tapete automotivo", "aspirador automotivo"],
    publico: "car owners and drivers who want smart, safe upgrades for the vehicle",
    cenarios: ["a modern car cabin with soft daylight on the dashboard","a clean garage bench with soft studio light","a car seat with a blurred dashboard behind","a glossy showroom floor with soft reflections and blurred cars behind","a rain-wet asphalt road at dusk with blurred headlight bokeh","a carbon-fiber textured workshop table under cool studio light","a clean car trunk lined with dark carpet in soft light","a leather-trimmed center console with a blurred road ahead through the windshield"],
    apoio: ["held steadily in a hand above the dashboard", "resting flat on the car seat"],
    detalhes: ["mounting surface and clip construction", "ports and buttons", "material and finish", "cable and connector quality", "compact proportions"],
  },
  tech_gadgets: {
    nome: "Tech & Gadgets",
    palavras: ["fone", "headset", "carregador", "cabo", "smartwatch", "relogio", "celular", "suporte celular", "mouse", "teclado", "led", "bluetooth", "caixa de som", "camera", "tablet", "gadget", "usb", "power bank"],
    publico: "tech-curious shoppers who love useful gadgets at a fair value",
    cenarios: ["a clean desk setup with softly blurred monitor glow","a dark minimalist tech desk with soft diffused light","a wooden desk with a blurred laptop and plant","a futuristic desk with a soft warm LED strip glowing in blurred bokeh","a matte black gaming desk with a blurred monitor wall behind","a white minimalist studio desk with a blurred plant and phone stand","a brushed aluminum workbench under soft top light","a cozy bedroom desk at night with warm lamp glow and blurred shelves"],
    apoio: ["resting flat on the desk", "held steadily in a hand over the desk"],
    detalhes: ["ports, buttons and seams", "screen or surface finish", "material and texture", "cable and strap quality", "slim proportions"],
  },
  moda_acessorios: {
    nome: "Moda & Acessórios",
    palavras: ["bolsa", "mochila", "oculos", "colar", "pulseira", "anel", "brinco", "joia", "bone", "cinto", "carteira", "calcado", "tenis", "sandalia", "roupa", "vestido", "camiseta", "lenco"],
    publico: "style-conscious shoppers who want a polished look for every day",
    cenarios: ["an upscale boutique counter with soft daylight","a bright fitting room with a blurred mirror","a sunlit linen surface in a lifestyle studio","a polished marble display plinth in a luxury boutique with soft golden light","a pastel velvet pouf in a bright showroom","a rooftop terrace ledge at golden hour with blurred city bokeh","a dark walnut dresser with a blurred mirror and a warm lamp","a clean white cyclorama studio with a soft floor reflection"],
    apoio: ["resting flat on the boutique counter", "held steadily in a hand with natural nails"],
    detalhes: ["stitching and seams", "hardware and clasp finish", "material grain and texture", "color and sheen", "shape and proportions"],
  },
  saude_bem_estar: {
    nome: "Saúde & Bem-estar",
    palavras: ["massageador", "suplemento", "whey", "creatina", "vitamina", "garrafa termica", "yoga", "fitness", "treino", "academia", "elastico", "tens", "postura", "bem-estar", "relaxante", "coluna", "joelheira"],
    publico: "people building healthier routines with simple, comfortable tools",
    cenarios: ["a bright wellness corner with a yoga mat and soft daylight","a clean modern bedroom nightstand with warm light","a fitness space with blurred equipment","a calm meditation corner with a linen cushion and soft daylight","a bright modern bathroom shelf with blurred towels and a plant","a sunny park bench with blurred green foliage","a home gym floor with a rubber mat and blurred dumbbells","a kitchen counter with a blurred fruit bowl in morning light"],
    apoio: ["resting flat on the yoga mat", "held steadily in a hand over a wooden bench"],
    detalhes: ["soft-touch or textured surface", "straps, seams and padding", "material finish", "ergonomic shape", "color and proportions"],
  },
  pet: {
    nome: "Pet",
    palavras: ["pet", "cachorro", "gato", "coleira", "peitoral", "brinquedo pet", "comedouro", "bebedouro", "cama pet", "escova pet", "petisco"],
    publico: "pet parents who want safe, practical items for their dog or cat",
    cenarios: ["a bright family living room with a soft rug","a tidy corner with a blurred pet bed","a sunny balcony with a wooden floor","a sunny backyard lawn with a blurred garden background","a cozy sofa corner with a soft knit blanket in warm light","a bright pet-store shelf with blurred accessories behind","a wooden park bench with blurred trees","a tiled laundry room floor in soft daylight with a blurred basket"],
    apoio: ["resting flat on the rug", "held steadily in a hand over the rug"],
    detalhes: ["material and stitching", "buckles and fasteners", "surface texture", "color and proportions", "soft or sturdy construction"],
  },
  ferramentas: {
    nome: "Ferramentas",
    palavras: ["ferramenta", "furadeira", "parafusadeira", "chave", "alicate", "martelo", "trena", "lanterna", "organizador ferramentas", "multiuso", "estilete", "nivel", "kit ferramentas"],
    publico: "DIY lovers and home fixers who want sturdy, handy tools",
    cenarios: ["a clean workshop bench with soft overhead light","a wooden workbench with blurred tool wall","a tidy garage shelf with soft daylight","a steel workshop table with blurred hanging tools and warm overhead lamps","a bright plywood sheet on a construction site with soft daylight","a dark concrete floor with dramatic soft side light","a clean toolbox lid surface with a blurred open drawer behind","a rustic oak bench beside a garage window in daylight"],
    apoio: ["resting flat on the workbench", "held firmly in a hand with a natural grip above the bench"],
    detalhes: ["grip texture and ergonomics", "metal finish and edges", "markings-free body construction", "housing seams and buttons", "weight-balanced proportions"],
  },
  relogios: {
    nome: "Relógios",
    palavras: ["relogio", "smartwatch", "cronografo", "pulseira de relogio", "analogico", "digital"],
    publico: "men and women who value a sharp, confident wristwatch look",
    cenarios: ["an architectural walnut bench in a refined studio","a dark slate surface with soft diffused light","a clean concrete desk with a blurred leather notebook","a black marble pedestal with a soft golden spotlight","a leather desk mat in a refined office with blurred bookshelves","a polished glass tabletop with a clean reflection in a dark gallery","a mahogany wood table at a luxury lounge with warm bokeh","a sunlit city balcony ledge with a blurred skyline"],
    apoio: ["resting flat on the bench with the dial facing up", "wrapped on a hand with a natural wrist"],
    detalhes: ["dial layout and hands", "case edges and crown", "strap texture and clasp", "glass reflections", "case thickness"],
  },
  perfumes: {
    nome: "Perfumes & Fragrâncias",
    palavras: ["perfume", "colonia", "fragrancia", "body splash", "deo"],
    publico: "shoppers who love an elegant signature scent and gift-worthy packaging",
    cenarios: ["an illuminated marble vanity with soft golden light","a clean glass shelf with blurred flowers","a silk-draped surface in warm light","a black lacquer shelf with soft warm natural light","a bright windowsill with white orchids and soft daylight","a polished onyx slab with a warm spotlight and blurred flowers","a travertine bath ledge in soft diffused light","a boutique glass display counter with blurred bottles behind"],
    apoio: ["resting flat on its side on the marble", "standing on its wide stable base on the vanity"],
    detalhes: ["glass thickness and clarity", "cap and collar finish", "bottle proportions", "surface reflections", "color of the glass"],
  },
  oculos: {
    nome: "Óculos",
    palavras: ["oculos", "lente", "armacao", "solar", "polarizado"],
    publico: "style-aware shoppers who want protection with a flattering look",
    cenarios: ["a sunlit boutique counter with soft shadows","a bright linen surface in a lifestyle studio","a wooden bench in warm daylight","a sunny beach boardwalk railing with a blurred sea behind","a bright terrace table with blurred palm leaves","a minimalist concrete ledge in golden hour light","a stylish cafe table with a blurred street view","a white studio floor with clean strong daylight and a soft shadow"],
    apoio: ["resting flat with the temples folded", "held steadily in a hand by the frame"],
    detalhes: ["frame material and finish", "lens color and reflections", "hinge construction", "bridge and temple shape", "overall proportions"],
  },
  calcados: {
    nome: "Calçados",
    palavras: ["tenis", "sapato", "sandalia", "chinelo", "bota", "sapatenis", "palmilha"],
    publico: "shoppers who want comfortable, good-looking everyday shoes",
    cenarios: ["a sunlit urban street step with soft shadows","a clean wooden floor with a blurred wardrobe","a bright entryway with soft daylight","a polished gym floor with blurred equipment behind","a concrete skate-park ledge in golden light","a clean sneaker-store shelf with a blurred shoe wall","a wet city sidewalk at dusk with bokeh lights","a running track edge on grass in morning light"],
    apoio: ["resting flat on its sole on the floor", "held steadily in a hand by the heel"],
    detalhes: ["sole pattern and thickness", "stitching and seams", "upper material texture", "laces and eyelets", "cushioning profile"],
  },
  brinquedos: {
    nome: "Brinquedos",
    palavras: ["brinquedo", "boneca", "carrinho de brinquedo", "lego", "quebra-cabeca", "pelucia", "jogo infantil", "infantil", "crianca"],
    publico: "parents and gift-givers looking for safe, fun toys for kids",
    cenarios: ["a bright family living room with a soft rug","a tidy playroom with a blurred shelf","a sunny table with colorful soft background","a bright kid's bedroom floor with a soft play mat","a colorful toy-store shelf with blurred boxes behind","a sunny backyard patio with a blurred garden","a wooden table beside a window with blurred crayons","a clean white studio floor with a soft pastel gradient backdrop"],
    apoio: ["resting flat on the rug", "held steadily in an adult hand with natural grip"],
    detalhes: ["bright colors and paint finish", "rounded safe edges", "material texture", "proportions next to a hand", "construction details"],
  },
  universal: {
    nome: "Universal",
    palavras: [],
    publico: "Brazilian TikTok Shop shoppers looking for smart everyday finds",
    cenarios: ["a bright clean modern interior with soft daylight","a tidy wooden table with a softly blurred home background","a minimalist studio with a soft gradient backdrop and a glossy floor reflection","a sunlit cafe table with a blurred background","a modern living room shelf with warm lamp light","a clean concrete studio surface with soft side light","a warm wooden desk by a window with blurred greenery","a bright white marble counter with soft reflections"],
    apoio: ["resting flat on the table", "held steadily in a hand with natural nails"],
    detalhes: ["real surface finish", "material texture", "edges and seams", "color and proportions", "ergonomics"],
  },
};

export const NICHE_FORBIDDEN_ENV = {
  beleza_manicure: "kitchen food, garage, workshop, dirt, water splashes",
  casa_cozinha: "bathroom vanity with cosmetics, car cabin, gym, dark garage",
  automotivo: "kitchen, bathroom, bedroom, food, cosmetics vanity",
  tech_gadgets: "kitchen, food, water, rain, mud",
  moda_acessorios: "kitchen, food, garage, workshop",
  saude_bem_estar: "garage, workshop, jewelry display",
  pet: "dining table with food, bathroom vanity, jewelry",
  ferramentas: "bathroom vanity, jewelry boutique, nursery",
  relogios: "kitchen, food, bathroom, gym floor, muddy outdoors",
  perfumes: "kitchen, food, garage, workshop, gym, pet areas",
  oculos: "kitchen, bathroom, food, gym floor",
  calcados: "kitchen, bathroom vanity, bed, dining table, food",
  brinquedos: "kitchen knives, tools, workshop, bar, alcohol, bathroom",
  universal: "raw food, dirty garage, bathroom fixtures",
};

function normalizarTexto(t) {
  return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function detectarCategoriaProduto(nomeProduto = "", detalhesProduto = "") {
  const txt = normalizarTexto(`${nomeProduto} ${detalhesProduto}`);
  let melhor = "universal";
  let max = 0;
  for (const [cat, cfg] of Object.entries(CENARIOS_NICHO)) {
    let pontos = 0;
    for (const p of cfg.palavras) if (txt.includes(normalizarTexto(p))) pontos += p.length > 5 ? 3 : 2;
    if (pontos > max) { max = pontos; melhor = cat; }
  }
  return melhor;
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Arquitetura Modular de 6 Blocos (texto blindado V104 + Lei Zero + Superprodução 6.000 Prompts)
export function montarPrompt6Blocos({ publico, identidade, cenario, apoio, detalhes, tomada = "" }) {
  return [
    `Single full-frame vertical portrait cinema commercial for TikTok Shop aimed at ${publico || "modern everyday shoppers"},`,
    "fast-paced commercial editing with clean crisp straight cuts every 1.5 seconds, controlled punch zooms and whip zooms onto key product features, clean frame with NO particles, NO sparkles, NO light rays, NO glowing rings over an upbeat energetic commercial soundtrack, razor-sharp focus, NO excessive motion blur,",
    `LAW ZERO FIDELITY: Keep strict 100% visual fidelity to the exact same ${identidade} shown in the reference PNG in every single shot; ZERO invented parts, buttons, gears, blades, wires, scales, labels, or accessories; ZERO product swaps, ZERO generic substitutes, ZERO shape distortion; clean blank hub free of any embossed text or micro-lettering,`,
    `ZERO GHOST PHYSICS: the product NEVER tips over, falls, slides on its own, shakes without cause, or floats — alternating commercial shots of the product resting firmly flat on ${apoio} in ${cenario} with grounded contact shadow AND natural human hand ergonomic demonstration with five realistic fingers and undistorted product geometry,`,
    `showcasing only real visible structural details (${detalhes}), authentic textures and craftsmanship through crisp neutral studio lighting with zero blue or colored neon border glow,${tomada ? ` ${tomada},` : ""}`,
    "STRICTLY NO subtitles, NO captions, NO spoken voiceover, NO narration, NO text on screen, NO gibberish, NO numbers, NO letters, NO visible prices, NO discounts, NO call-to-action text on screen, NO graphic overlays, NO geometric rings or arcs drawn on screen, NO watermarks, NO brand logos.",
  ].join(" ");
}

// Trilhas reais extraídas dos vídeos Veo (tracks/veo-01..62.mp3)
const TRILHAS_VEO = Array.from({ length: 62 }, (_, i) => `tracks/veo-${String(i + 1).padStart(2, "0")}.mp3`);

export function selecionarMelhorTrilha({ arquivosJaUsados = [] } = {}) {
  const usados = new Set(Array.isArray(arquivosJaUsados) ? arquivosJaUsados : []);
  const livres = TRILHAS_VEO.filter((f) => !usados.has(f));
  const arquivoMp3 = pick(livres.length ? livres : TRILHAS_VEO);
  return {
    modoTrilha: "melhor_opcao",
    trilhaId: arquivoMp3.replace(/^tracks\/|\.mp3$/g, ""),
    trilhaNome: "Veo Comercial (instrumental real)",
    trilhaDescricao: "Trilha instrumental comercial extraída de vídeos Veo, sem voz, -14 LUFS",
    arquivoMp3,
  };
}

export function selecionarMelhorPrompt({
  semente = "",
  nomeProduto = "premium commercial product",
  detalhesProduto = "",
  detalheMacro = "",
  categoriaForcada = null,
  duracaoSegundos = 8,
  arquivosTrilhaJaUsados = [],
} = {}) {
  const cat = CENARIOS_NICHO[categoriaForcada] ? categoriaForcada : detectarCategoriaProduto(nomeProduto, detalhesProduto);
  const cfg = CENARIOS_NICHO[cat] || CENARIOS_NICHO.universal;
  const v = variacaoPorSemente(semente || `${Date.now()}-${Math.random()}`, 0, cat);
  const nome = String(nomeProduto || "product").trim();
  const det = String(detalhesProduto || "the exact color, finish and proportions of the clean reference photo").trim();
  const promptFinal = montarPrompt6Blocos({
    publico: cfg.publico,
    identidade: `A single ${nome} (${det})`,
    cenario: v.cenario,
    apoio: v.apoio,
    detalhes: String(detalheMacro || "").trim() || cfg.detalhes.join(", "),
    tomada: `${v.angulo}, ${v.movimento}, ${v.luz}${ehProdutoDePrecisao(`${nomeProduto} ${detalhesProduto}`) ? `, ${CLAUSULA_PRECISAO}` : ""}`,
  });
  return {
    idPromptUsado: `V104-${cat}`,
    assinaturaUnica: `NX-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
    modoSelecao: "melhor_opcao",
    categoriaDetectada: cat,
    modeloId: null,
    modeloNome: "Veo 3.1 — 6 blocos",
    estiloVisual: cfg.nome,
    duracaoCalibrada: Number(duracaoSegundos) || 8,
    promptFinal,
    negativePrompt: NEGATIVE_PROMPT_PADRAO,
    trilhaRecomendada: selecionarMelhorTrilha({ arquivosJaUsados: arquivosTrilhaJaUsados }),
    totalNoBanco: contarCombinacoes(cat),
  };
}

export function gerarPacoteMultiContas(opcoesProduto = {}, quantidade = 5) {
  const trilhasUsadas = [...(opcoesProduto.arquivosTrilhaJaUsados || [])];
  const pacote = [];
  for (let i = 0; i < quantidade; i++) {
    const r = selecionarMelhorPrompt({ ...opcoesProduto, arquivosTrilhaJaUsados: trilhasUsadas });
    if (r.trilhaRecomendada?.arquivoMp3) trilhasUsadas.push(r.trilhaRecomendada.arquivoMp3);
    pacote.push(r);
  }
  return pacote;
}

export function listarOpcoesInterface() {
  return {
    totalPrompts: Object.keys(CENARIOS_NICHO).length,
    nichosCinema: Object.entries(CENARIOS_NICHO).map(([id, n]) => ({ id, nome: n.nome })),
    combinacoesPorNicho: Object.fromEntries(Object.keys(CENARIOS_NICHO).map((k) => [k, contarCombinacoes(k)])),
    modelos: [],
    trilhas: TRILHAS_VEO.slice(0, 8).map((f) => ({ id: f.replace(/^tracks\/|\.mp3$/g, ""), nome: "Veo Comercial", descricao: "Instrumental real", arquivoPreviewMp3: f, modelosIdeais: [] })),
  };
}

// ============================================================================
// V105 — MOTOR COMBINATÓRIO INFINITO + REGRA DE PRECISÃO (Manual Anti-Banimento TikTok Shop)
// ============================================================================
// Produtos de precisão milimétrica: NUNCA simular corte/encaixe (a IA deforma o objeto) → super-closes da construção real.
export const PRECISAO_RX = /(cortador|corta[- ]?unha|\btips?\b|alicate|pin[cç]a|agulha|tesoura|l[aâ]mina|gilete|estilete|chave de precis|microparafus)/i;
export function ehProdutoDePrecisao(texto = "") {
  return PRECISAO_RX.test(normalizarTexto(texto));
}
export const CLAUSULA_PRECISAO =
  "precision product: 100% cinematic super-close-ups of the real construction only (materials, numbered disc, blade, hinge, finish, edges) — never simulate cutting, closing, inserting or fitting, no moving mechanical parts";

export const LUZES = [
  "soft window daylight from the left with gentle shadows",
  "warm golden-hour side light with long soft highlights",
  "clean high-key studio light with soft bounce fill",
  "cool neutral overhead softbox with crisp specular edges",
  "moody low-key light with a single warm rim light",
  "bright natural morning light with airy fill",
  "soft diffused overcast light with true-to-life colors",
  "warm practical lamp glow with a soft cool fill",
  "crisp neutral studio backlight with clean natural rim definition and soft front fill",
  "balanced three-point commercial lighting with clean whites",
];
export const ANGULOS = [
  "eye-level front view", "low-angle hero view", "high three-quarter view", "close side-profile view",
  "over-the-shoulder POV", "top-down flat-lay view", "macro 45-degree view", "slightly tilted dutch view",
  "tabletop level view with foreground blur", "rear three-quarter reveal",
];
export const MOVIMENTOS = [
  "sharp whip zoom into the key detail", "fast punch zoom on the texture", "rapid dry cut to a macro close-up",
  "snap push-in with a quick rack focus", "whip pan from the surface to the product", "stabilized slide along the product's side",
  "quick zoom-out reveal to the hero frame", "handheld micro-shake push-in",
];
export const GANCHOS_PTBR = [
  "pergunta direta sobre uma dor do dia a dia", "fato curioso e surpreendente", "comparação com a versão comum",
  "descoberta de achadinho empolgada", "erro comum que o produto evita", "antes e depois de uma rotina",
  "pergunta sobre quem já passou por isso", "detalhe físico que ninguém repara", "dica rápida de quem já testou",
  "provocação leve sobre o que todo mundo usa", "mini história de duas frases", "contraste entre trabalhoso e prático",
];
export const CTAS_PTBR = [
  "garanta o seu agora e transforme sua rotina",
  "garanta o seu e tenha acabamento profissional em casa",
  "garanta o seu hoje e sinta a diferença no dia a dia",
  "garanta o seu e tenha praticidade de verdade em casa",
  "leve o seu para casa e eleve a sua rotina",
  "garanta o seu e sinta a diferença desde o primeiro uso",
];

// PRNG determinístico por semente (mesma semente = mesmo cenário/luz travados nas tomadas do mesmo vídeo)
function hashSemente(str) {
  let h = 1779033703 ^ String(str).length;
  for (let i = 0; i < String(str).length; i++) { h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
}
const escolher = (arr, n) => arr[n % arr.length];

// Cenário + luz + apoio: fixos por semente (cenário travado no vídeo). Ângulo + movimento: mudam a cada tomada. Gancho/CTA: por semente.
export function variacaoPorSemente(semente, tomada = 0, nicho = "universal") {
  const cfg = CENARIOS_NICHO[nicho] || CENARIOS_NICHO.universal;
  const base = hashSemente(`${semente}|base`);
  const cena = hashSemente(`${semente}|tomada|${tomada}`);
  return {
    cenario: escolher(cfg.cenarios, base()),
    apoio: escolher(cfg.apoio, base()),
    luz: escolher(LUZES, base()),
    gancho: escolher(GANCHOS_PTBR, base()),
    cta: escolher(CTAS_PTBR, base()),
    angulo: escolher(ANGULOS, cena() + tomada),
    movimento: escolher(MOVIMENTOS, cena() + tomada * 3),
  };
}

export function contarCombinacoes(nicho = "universal") {
  const cfg = CENARIOS_NICHO[nicho] || CENARIOS_NICHO.universal;
  return cfg.cenarios.length * cfg.apoio.length * LUZES.length * ANGULOS.length * MOVIMENTOS.length * GANCHOS_PTBR.length * CTAS_PTBR.length;
}

// ============================================================================
// BANCO INTEGRAL DE 6.000 PROMPTS BLINDADOS POR NICHO TIKTOK SHOP (20 CATEGORIAS × 300 VARIAÇÕES)
// Seleção em Dupla Camada: Camada 1 (Nicho) -> Camada 2 (Produto Específico)
// ============================================================================
export const BANCO_6000_BLOCO_A = [
  "Ultra-dynamic vertical portrait product showcase commercial for TikTok Shop aimed at {PUBLICO}, fast-paced editing with clean crisp straight cuts every 1.5 seconds, controlled punch zooms onto key product features, razor-sharp focus, NO heavy motion blur.",
  "High-energy vertical portrait commercial showcase for TikTok Shop tailored for {PUBLICO}, crisp straight cuts, dynamic macro punch zooms and smooth studio camera glides focusing strictly on the exact physical structure of the item from the reference images.",
  "Fast-paced vertical portrait TikTok Shop product showcase commercial designed for high retention among {PUBLICO}, featuring rhythmic straight cuts, impactful macro close-ups, and clean studio lighting.",
  "Sleek vertical portrait product spotlight commercial for TikTok Shop aimed at {PUBLICO}, utilizing snappy clean cuts and rapid controlled camera push-ins onto structural details with razor-sharp optical focus.",
  "Engaging vertical portrait TikTok Shop commercial built for {PUBLICO}, combining crisp straight cuts, sharp detail zooms, and natural ergonomic demonstrations in bright realistic studio lighting.",
  "Punchy vertical portrait video ad for TikTok Shop targeting {PUBLICO}, rapid beat-synced straight cuts, razor-sharp macro detail snaps, and controlled editorial pacing.",
  "Modern vertical portrait commercial product showcase for TikTok Shop made for {PUBLICO}, clean razor-sharp cuts, controlled zoom-ins on build quality and textures, and natural studio key fill.",
  "Crisp vertical portrait TikTok Shop detail showcase tailored to {PUBLICO}, ultra-clean straight transitions, fast close-up framing of authentic material finishes and tactile ergonomics.",
  "Dynamic vertical portrait product highlight reel for TikTok Shop aimed at {PUBLICO}, tight editorial cuts every 1.5 seconds, sharp focus pulls across physical contours and real craftsmanship.",
  "High-retention vertical portrait TikTok Shop showcase commercial designed for {PUBLICO}, rapid alternating medium resting shots, natural hand demonstrations, and macro detail close-ups.",
];

export const BANCO_6000_CAMERA_MOVES = [
  "smooth sweeping studio orbit gliding around the product with razor-sharp focus",
  "controlled dynamic dolly push-in into structural craftsmanship finish",
  "low-angle heroic studio glide across the clean tabletop surface",
  "macro close-up detail pass revealing authentic material texture and seams",
  "clean crisp cut into three-quarter side studio perspective",
  "elevated overhead flat-lay framing with natural softbox highlights",
  "controlled punch zoom synced onto key product features with zero blur",
  "tight editorial push-in across matte and metallic contours",
  "clean lateral tracking glide along the full horizontal silhouette",
  "natural commercial studio lighting reveal pulling back to full portrait hero frame",
  "crisp macro focus pull across seams, edges, and surface grain",
  "smooth stabilized studio sweep showcasing authentic 3D depth",
  "rapid alternating medium resting shot, natural hand demo, and macro detail shot",
  "fluid front-to-side three-quarter studio tracking move",
  "heroic low-angle push-in highlighting solid physical weight and grounded contact shadow",
  "razor-sharp straight cut from side profile to clean front hero composition",
  "architectural tabletop glide with creamy shallow depth-of-field bokeh",
  "dynamic macro edge pass with clean natural specular reflections",
  "controlled medium-to-close zoom sequence keeping complete uncropped product geometry",
  "final stable flagship portrait hero reveal on clean minimalist studio bench",
];

export const BANCO_6000_CATEGORIAS = [
  {
    id: "01_beleza_cuidados",
    nome: "Beleza e Cuidados Pessoais",
    nicho14: "beleza_manicure",
    palavras: ["maquiagem", "skincare", "unha", "unhas", "manicure", "pedicure", "alicate", "cuticula", "cabelo", "escova", "chapinha", "secador", "estetica", "perfume", "batom", "creme", "serum", "pincel", "esmalte", "cilios", "sobrancelha", "depilador", "lixa"],
    publico: "women and female beauty and skincare shoppers",
    mao: "woman's manicured hand",
    superficies: ["a clean white marble vanity desk", "a pastel manicure table", "a honed cream stone vanity counter", "a bright bathroom countertop", "a soft matte beauty organizer mat", "a clean travertine stone vanity"],
    cenarios: ["a stylish feminine vanity setting with soft studio lighting", "a bright modern manicure studio background", "a clean minimalist skincare shelf environment", "a sunlit aesthetic dressing table setting", "a sleek salon countertop atmosphere"],
    focoDetalhes: "real physical textures, sleek edges, caps, ergonomic contours, and clean unbranded surface finishes",
  },
  {
    id: "02_moda_feminina",
    nome: "Moda Feminina",
    nicho14: "moda_acessorios",
    palavras: ["vestido", "blusa", "saia", "conjunto feminino", "legging", "moda feminina", "calca feminina", "top fitness", "cropped", "macacao", "jaqueta feminina"],
    publico: "women and female fashion shoppers",
    mao: "woman's hand",
    superficies: ["a clean wooden boutique display table", "a neutral linen dressing room bench", "a bright studio folding table", "a sleek minimalist clothing rack base", "a soft beige boucle ottoman"],
    cenarios: ["a bright sunlit boutique dressing room setting", "a clean minimalist wardrobe studio environment", "a modern aesthetic bedroom corner", "a soft-lit fashion showroom background", "a clean neutral editorial studio"],
    focoDetalhes: "fabric weave, stitching precision, buttons, zippers, seams, and tactile textile finish",
  },
  {
    id: "03_moda_masculina",
    nome: "Moda Masculina",
    nicho14: "moda_acessorios",
    palavras: ["camiseta", "camisa", "bermuda", "calca masculina", "jaqueta masculina", "moletom", "polo", "moda masculina", "terno", "casaco"],
    publico: "men and male style shoppers",
    mao: "man's hand",
    superficies: ["a dark walnut wood dresser", "a matte slate studio table", "a clean concrete countertop", "a minimalist leather valet tray", "a structured oak wardrobe table"],
    cenarios: ["a modern masculine wardrobe setting", "a clean architectural studio room", "a well-lit contemporary apartment dressing area", "a sleek menswear showroom environment", "a minimalist neutral studio background"],
    focoDetalhes: "fabric texture, collar construction, reinforced seams, buttons, zippers, and garment drape",
  },
  {
    id: "04_roupas_intimas_pijamas",
    nome: "Roupas Íntimas e Pijamas",
    nicho14: "moda_acessorios",
    palavras: ["lingerie", "sutia", "calcinha", "cueca", "meia", "pijama", "robe", "modelador", "cinta", "camisola", "loungewear"],
    publico: "adults and comfort loungewear shoppers",
    mao: "clean natural hand",
    superficies: ["a clean cotton-covered bed tray", "a soft neutral linen surface", "a smooth light oak dresser top", "a bright minimalist closet shelf", "a clean matte ceramic surface"],
    cenarios: ["a bright serene bedroom setting with soft daylight", "a clean minimalist dressing room atmosphere", "a cozy aesthetic home interior", "a soft-focus neutral studio environment", "a tidy contemporary closet setting"],
    focoDetalhes: "ultra-soft fabric weave, delicate elastic bands, flat seams, breathable mesh texture, and neat finishing",
  },
  {
    id: "05_calcados",
    nome: "Calçados",
    nicho14: "calcados",
    palavras: ["tenis", "sandalia", "salto", "bota", "chinelo", "sapato", "sapatenis", "calcado", "palmilha", "mocassim", "rasteirinha"],
    publico: "footwear and fashion shoppers",
    mao: "natural hand",
    superficies: ["a clean travertine stone tabletop", "a smooth light oak floor", "a matte concrete studio surface", "a clean white shoe bench", "a neutral woven rug surface"],
    cenarios: ["a bright contemporary entryway setting", "a clean minimalist sneaker and fashion studio", "a sunlit modern living space", "a sleek boutique display environment", "a clean architectural studio background"],
    focoDetalhes: "sole tread pattern, stitching, upper material texture, eyelets, laces, and ergonomic heel structure",
  },
  {
    id: "06_acessorios_bolsas_oculos",
    nome: "Acessórios de Moda, Bolsas e Óculos",
    nicho14: "moda_acessorios",
    palavras: ["bolsa", "carteira", "oculos", "cinto", "relogio", "joia", "bijuteria", "colar", "pulseira", "anel", "brinco", "mochila", "smartwatch", "cronografo"],
    publico: "style-conscious shoppers",
    mao: "woman's manicured hand",
    superficies: ["a polished marble console table", "a soft beige suede display pad", "a clean travertine tray", "a warm walnut vanity surface", "a minimalist linen table runner"],
    cenarios: ["a chic sunlit boutique counter setting", "a bright luxury-inspired dressing area", "a clean editorial studio with soft shadows", "a modern aesthetic apartment table", "a sleek minimalist accessory display"],
    focoDetalhes: "metallic clasps, zipper teeth, hinge mechanisms, leather grain, lens clarity, and polished hardware finishes",
  },
  {
    id: "07_casa_organizacao",
    nome: "Casa, Organização e Decoração",
    nicho14: "casa_cozinha",
    palavras: ["organizador", "caixa organizadora", "luminaria", "decoracao", "cama", "mesa", "banho", "toalha", "tapete", "cortina", "prateleira", "cabide", "casa"],
    publico: "homeowners and home organization enthusiasts",
    mao: "clean natural hand",
    superficies: ["a clean light oak dining table", "a bright white quartz countertop", "a tidy wooden shelf", "a neutral linen sofa table", "a smooth ceramic tray"],
    cenarios: ["a bright Scandinavian-style living room", "a clean organized modern home interior", "a sunlit aesthetic bedroom or hallway", "a tidy minimalist home office", "a contemporary cozy apartment background"],
    focoDetalhes: "sturdy construction, clean edges, modular compartments, smooth textures, and neutral home-ready finishes",
  },
  {
    id: "08_cozinha_utensilios",
    nome: "Cozinha e Utensílios Domésticos",
    nicho14: "casa_cozinha",
    palavras: ["cozinha", "pote", "hermetico", "garrafa termica", "copo termico", "panela", "frigideira", "faca", "espatula", "ralador", "descascador", "airfryer", "utensilio", "marmita", "liquidificador", "mixer", "talher"],
    publico: "home cooks and kitchen organization shoppers",
    mao: "clean natural hand",
    superficies: ["a clean white granite kitchen island", "a warm wooden butcher block", "a bright quartz countertop", "a clean tiled kitchen counter", "a sleek stainless steel prep surface"],
    cenarios: ["a bright sunlit modern kitchen setting", "a clean minimalist culinary workspace", "a contemporary organized pantry environment", "a fresh morning kitchen counter scene", "a tidy domestic kitchen background"],
    focoDetalhes: "food-grade material finish, silicone seals, ergonomic grips, stainless steel edges, and tight-fitting lids",
  },
  {
    id: "09_limpeza_lavanderia",
    nome: "Limpeza e Lavanderia",
    nicho14: "casa_cozinha",
    palavras: ["limpeza", "lavanderia", "mop", "rodo", "escova limpeza", "dispensador", "microfibra", "pano", "esponja", "aspirador", "vassoura", "balde", "sabao"],
    publico: "practical home care shoppers",
    mao: "clean natural hand",
    superficies: ["a clean white utility countertop", "a bright tiled laundry bench", "a smooth light gray stone surface", "a clean wooden shelf", "a tidy sink ledge"],
    cenarios: ["a bright spotless modern laundry room", "a clean minimalist bathroom or kitchen sink area", "a sunlit organized utility space", "a fresh contemporary home care setting", "a crisp neutral studio background"],
    focoDetalhes: "dense bristles, ergonomic handle contours, durable plastic or metal joints, and functional nozzles and closures",
  },
  {
    id: "10_saude_bem_estar",
    nome: "Saúde e Bem-Estar",
    nicho14: "saude_bem_estar",
    palavras: ["massageador", "postura", "relaxamento", "autocuidado", "suplemento", "creatina", "whey", "vitamina", "coluna", "joelheira", "travesseiro", "ergonomico", "tens", "bem-estar"],
    publico: "wellness and self-care shoppers",
    mao: "clean natural hand",
    superficies: ["a clean bamboo mat", "a soft neutral linen table", "a smooth white marble bedside table", "a light oak wellness tray", "a clean cork surface"],
    cenarios: ["a serene sunlit self-care room", "a clean minimalist spa-inspired home setting", "a bright calm bedroom corner", "a peaceful contemporary living space", "a soft-lit wellness studio background"],
    focoDetalhes: "ergonomic curves, soft-touch silicone and foam textures, smooth rollers, seams, and build quality",
  },
  {
    id: "11_eletronicos_celular",
    nome: "Eletrônicos e Acessórios de Celular",
    nicho14: "tech_gadgets",
    palavras: ["capinha", "suporte celular", "cabo", "carregador", "fone", "headset", "bluetooth", "tws", "power bank", "caixa de som", "camera", "gadget", "usb", "celular", "led", "projetor"],
    publico: "tech and smartphone accessory shoppers",
    mao: "clean natural hand",
    superficies: ["a clean matte desk mat", "a light oak minimalist desk", "a smooth brushed aluminum surface", "a white modern workstation table", "a slate stone coaster"],
    cenarios: ["a sleek modern home office desk setup", "a bright minimalist tech workspace", "a clean contemporary living room table", "a crisp studio desk with soft ambient lighting", "a tidy everyday carry table setting"],
    focoDetalhes: "precision ports, braided cable weave, matte and glossy casing, hinge stability, and tactile buttons",
  },
  {
    id: "12_informatica_escritorio",
    nome: "Informática e Escritório",
    nicho14: "tech_gadgets",
    palavras: ["notebook", "teclado", "mouse", "webcam", "suporte notebook", "hub usb", "luminaria mesa", "setup", "escritorio", "monitor", "headphone", "microfone"],
    publico: "remote workers, students, and desk setup enthusiasts",
    mao: "clean natural hand",
    superficies: ["a clean walnut office desk", "a bright white minimalist workstation", "a dark felt desk pad", "a smooth light birch table", "a clean architectural desk surface"],
    cenarios: ["a productive sunlit home office setting", "a clean modern study room", "a sleek minimalist workstation environment", "a contemporary creative studio desk", "a tidy neutral office background"],
    focoDetalhes: "anodized metal finish, anti-slip silicone pads, sturdy hinges, clean cable channels, and compact footprint",
  },
  {
    id: "13_papelaria_criativo",
    nome: "Papelaria e Material Criativo",
    nicho14: "universal",
    palavras: ["caneta", "marcador", "caderno", "estojo", "papelaria", "planner", "lapis", "agenda", "adesivo", "fichario", "marca texto"],
    publico: "students, planners, and stationery lovers",
    mao: "clean natural hand",
    superficies: ["a clean white study desk", "a warm light wood table", "a pastel desk mat", "a crisp linen notebook pad", "a bright minimalist tabletop"],
    cenarios: ["a bright aesthetic study corner", "a clean sunlit creative desk setup", "a tidy student workspace", "a soft pastel stationery studio", "a contemporary organized desk background"],
    focoDetalhes: "pen nib precision, smooth barrel texture, binding quality, zipper pulls, and neat compartment dividers",
  },
  {
    id: "14_esportes_fitness",
    nome: "Esportes, Fitness e Lazer",
    nicho14: "saude_bem_estar",
    palavras: ["fitness", "academia", "treino", "elastico", "halter", "corda", "garrafa esportiva", "yoga", "pilates", "bicicleta", "esporte", "bolsa academia", "camping", "lazer"],
    publico: "fitness and active lifestyle shoppers",
    mao: "clean natural hand",
    superficies: ["a clean matte gym mat", "a light wooden bench", "a smooth concrete studio surface", "a clean white countertop", "a neutral woven outdoor table"],
    cenarios: ["a bright modern home workout space", "a sunlit active lifestyle setting", "a clean minimalist fitness studio", "a fresh contemporary patio or balcony", "a crisp neutral studio background"],
    focoDetalhes: "textured non-slip grips, reinforced stitching, leak-proof caps, durable webbing, and rugged build quality",
  },
  {
    id: "15_automotivo",
    nome: "Automotivo e Utilidades Veiculares",
    nicho14: "automotivo",
    palavras: ["carro", "automotivo", "moto", "veicular", "painel", "porta-malas", "suporte veicular", "volante", "farol", "pneu", "aspirador carro", "detalhamento", "lixeira carro"],
    publico: "car owners and drivers",
    mao: "clean natural hand",
    superficies: ["a clean matte dark slate table", "a smooth light gray studio bench", "a clean leather-textured pad", "a minimalist concrete counter", "a neutral garage workbench"],
    cenarios: ["a clean modern automotive studio setting", "a bright contemporary showroom table", "a sleek minimalist utility workspace", "a sunlit clean driveway table", "a crisp neutral studio background"],
    focoDetalhes: "heavy-duty clips, carbon-style or matte textures, reinforced seams, swivel joints, and compact hardware",
  },
  {
    id: "16_pets",
    nome: "Pets (Cães e Gatos)",
    nicho14: "pet",
    palavras: ["pet", "cachorro", "gato", "cao", "comedouro", "bebedouro", "coleira", "guia", "peitoral", "escova pet", "brinquedo pet", "arranhador", "cama pet"],
    publico: "dog and cat owners",
    mao: "clean natural hand",
    superficies: ["a clean light oak floor", "a bright white ceramic tile surface", "a neutral woven pet mat", "a smooth wooden bench", "a clean quartz countertop"],
    cenarios: ["a bright sunlit pet-friendly living room", "a clean modern home interior", "a tidy contemporary mudroom or kitchen corner", "a fresh minimalist studio setting", "a warm cozy apartment background"],
    focoDetalhes: "safe rounded edges, silicone or stainless steel bowls, soft grooming bristles, sturdy buckles, and durable stitching",
  },
  {
    id: "17_bebes_maternidade",
    nome: "Bebês e Maternidade",
    nicho14: "brinquedos",
    palavras: ["bebe", "maternidade", "recem nascido", "babador", "mamadeira", "chupeta", "fralda", "trocador", "dosador", "infantil bebe", "enxoval"],
    publico: "parents and expectant mothers",
    mao: "woman's clean hand",
    superficies: ["a clean soft pastel changing pad", "a bright white nursery dresser", "a warm light oak table", "a smooth ceramic countertop", "a clean cotton blanket surface"],
    cenarios: ["a bright serene nursery room", "a clean sunlit modern family kitchen", "a soft pastel baby care corner", "a tidy minimalist home environment", "a gentle daylight studio setting"],
    focoDetalhes: "soft BPA-free silicone texture, smooth rounded contours, secure snap closures, and easy-clean surfaces",
  },
  {
    id: "18_brinquedos_hobbies",
    nome: "Brinquedos e Hobbies",
    nicho14: "brinquedos",
    palavras: ["brinquedo", "blocos", "lego", "quebra-cabeca", "boneca", "carrinho brinquedo", "pelucia", "jogo", "hobby", "colecionavel", "crianca", "infantil"],
    publico: "parents, gift buyers, and hobbyists",
    mao: "clean natural hand",
    superficies: ["a clean light wood play table", "a bright white studio tabletop", "a soft neutral felt mat", "a smooth pastel desk", "a tidy oak coffee table"],
    cenarios: ["a bright cheerful playroom setting", "a sunlit modern living room table", "a clean creative hobby desk", "a tidy contemporary family room", "a crisp colorful studio background"],
    focoDetalhes: "vibrant molded colors, smooth interlocking edges, fine surface details, and sturdy piece construction",
  },
  {
    id: "19_ferramentas_casa",
    nome: "Ferramentas e Melhorias para Casa",
    nicho14: "ferramentas",
    palavras: ["ferramenta", "chave", "lanterna", "furadeira", "parafusadeira", "martelo", "trena", "alicate ferramenta", "serra", "estilete", "gancho", "fita", "medidor", "nivel", "reparo"],
    publico: "DIY enthusiasts and practical homeowners",
    mao: "clean natural hand",
    superficies: ["a clean light birch workbench", "a matte slate studio table", "a smooth concrete countertop", "a tidy oak utility table", "a neutral rubber work mat"],
    cenarios: ["a bright organized home workshop", "a clean modern utility room", "a sunlit minimalist studio bench", "a tidy contemporary garage counter", "a crisp industrial-clean studio setting"],
    focoDetalhes: "machined metal tips, textured rubberized grips, locking switches, smooth unbranded housing, and solid build",
  },
  {
    id: "20_jardinagem_externa",
    nome: "Jardinagem e Área Externa",
    nicho14: "casa_cozinha",
    palavras: ["jardim", "jardinagem", "vaso", "planta", "borrifador", "regador", "solar externa", "quintal", "varanda", "horta", "tesoura poda", "mangueira"],
    publico: "plant lovers and home gardening enthusiasts",
    mao: "clean natural hand",
    superficies: ["a clean natural stone patio table", "a warm cedar wood bench", "a bright terracotta tray", "a smooth white balcony table", "a clean travertine counter"],
    cenarios: ["a sunlit modern balcony garden", "a bright indoor plant corner", "a clean contemporary patio setting", "a fresh botanical studio background", "a serene sunlit home terrace"],
    focoDetalhes: "matte planter finish, fine spray nozzle, ergonomic garden tool handle, drainage details, and weather-resistant materials",
  },
];

// Detecta atributos físicos específicos + uso real + público neutro/explícito (Camada 2: Produto Específico sem presunção de gênero)
export function extrairPerfilDinamicoProduto({
  nomeProduto = "",
  detalhesProduto = "",
  detalheMacro = "",
  publicoInformado = "",
  nichoForcado = null,
} = {}) {
  const texto = `${nomeProduto} ${detalhesProduto} ${detalheMacro}`.trim();
  const s = normalizarTexto(texto);
  const nicho14 = CENARIOS_NICHO[nichoForcado] ? nichoForcado : detectarCategoriaProduto(nomeProduto, detalhesProduto);

  // Público e mão 100% neutros por padrão — só usa gênero se explicitamente informado no pedido ou no nome do produto
  const pubInf = normalizarTexto(publicoInformado);
  const isExplFem = /\b(feminino|feminina|mulher|mulheres|women|female|lingerie|sutia|calcinha|vestido|maquiagem|batom|cilios)\b/.test(`${pubInf} ${s}`);
  const isExplMasc = !isExplFem && /\b(masculino|masculina|homem|homens|men|male|cueca|barbeador|barba)\b/.test(`${pubInf} ${s}`);
  const publico = String(publicoInformado || "").trim()
    || (isExplFem ? "female shoppers" : isExplMasc ? "male shoppers" : "modern everyday shoppers");
  const mao = isExplFem ? "natural feminine hand" : isExplMasc ? "natural masculine hand" : "clean natural hand";

  const materiais = [];
  if (/\b(inox|aco|metal|aluminio|ferro|cromado|titanio|steel|metalico|dourado|prata)\b/.test(s)) materiais.push("authentic brushed metallic finish and machined edges");
  if (/\b(silicone|borracha|emborrachado|soft|antiderrapante|grip)\b/.test(s)) materiais.push("tactile soft-touch matte grip texture");
  if (/\b(vidro|cristal|acrilico|transparente|glass)\b/.test(s)) materiais.push("clear refractive glass contours and smooth specular sheen");
  if (/\b(couro|camurca|tecido|algodao|linho|malha|nylon|veludo|leather)\b/.test(s)) materiais.push("fine woven grain, precision stitching, and clean seam contours");
  if (/\b(madeira|bambu|ceramica|porcelana|pedra|marmore)\b/.test(s)) materiais.push("organic natural surface grain and refined bevels");
  if (/\b(led|digital|display|lcd|botao|botoes|usb|bateria|sensor)\b/.test(s)) materiais.push("visible buttons, clean ports, and flush casing seams");
  if (!materiais.length) materiais.push("authentic material grain, crisp structural contours, and true original color finish");

  const alongadoOuComCabo = /\b(alicate|ferramenta|tesoura|pinca|escova|pincel|cortador|aparador|barbeador|depilador|chapinha|secador|prancha|chave|martelo|faca|espatula|colher|garfo|concha|ralador|descascador|furadeira|parafusadeira|serra|lima|lixa|estilete|caneta|lapis|massageador|cabo|alca|haste|plier|scissor|tweezer|brush|tool|handle|clipper|trimmer|shaver|cutter|knife|wrench|screwdriver|hammer|wand)\b/.test(s);
  const precisao = ehProdutoDePrecisao(s);

  // Tipo de uso físico real adaptado ao produto/nicho sem misturar atributos de outros itens
  let usoReal = "natural ergonomic grip and practical real-world positioning demonstrating usability without distorting the product";
  if (precisao) {
    usoReal = "steady ergonomic grip showing true proportions, alignment, and tactile control without simulating cutting, bending, or deforming the item";
  } else if (nicho14 === "relogios") {
    usoReal = "clean wrist presentation or steady two-finger display showcasing case thickness, strap texture, and natural reflections";
  } else if (nicho14 === "oculos") {
    usoReal = "gentle handling by the frame edges highlighting bridge contour, hinge solidity, and lens finish";
  } else if (nicho14 === "calcados") {
    usoReal = "steady angled presentation showing sole tread, upper stitching, and cushioning profile firmly grounded on the surface";
  } else if (nicho14 === "moda_acessorios") {
    usoReal = "natural tactile handling showing authentic fabric drape, stitching precision, and hardware finish";
  } else if (nicho14 === "tech_gadgets" || nicho14 === "ferramentas" || nicho14 === "automotivo") {
    usoReal = "controlled practical handling demonstrating ergonomic grip, port/control accessibility, and compact proportions";
  } else if (nicho14 === "beleza_manicure" || nicho14 === "perfumes" || nicho14 === "saude_bem_estar") {
    usoReal = "clean natural hand presentation highlighting authentic packaging contours, ergonomic comfort, and spotless studio clarity";
  }

  return {
    nicho14,
    publico,
    mao,
    materiaisTexto: materiais.slice(0, 3).join(", "),
    alongadoOuComCabo,
    precisao,
    usoReal,
  };
}

// Seleção em Dupla Camada (Camada 1: Nicho 20x300 = 6.000 moldes -> Camada 2: Produto Específico)
export function selecionarMoldeDuplaCamada({
  nomeProduto = "",
  detalhesProduto = "",
  detalheMacro = "",
  publicoInformado = "",
  categoriaForcada = null,
  semente = "",
  tomada = 0,
} = {}) {
  const textoCompleto = `${nomeProduto} ${detalhesProduto} ${detalheMacro}`.trim();
  const txtNorm = normalizarTexto(textoCompleto);
  const nicho14 = CENARIOS_NICHO[categoriaForcada] ? categoriaForcada : detectarCategoriaProduto(nomeProduto, detalhesProduto);

  // Camada 1: encontra a categoria exata dentro das 20 matrizes do banco de 6.000 prompts
  let melhorCat = BANCO_6000_CATEGORIAS.find((c) => c.nicho14 === nicho14) || BANCO_6000_CATEGORIAS[0];
  let bestScore = 0;
  for (const cat of BANCO_6000_CATEGORIAS) {
    let score = cat.nicho14 === nicho14 ? 2 : 0;
    for (const kw of cat.palavras) {
      if (txtNorm.includes(normalizarTexto(kw))) score += kw.length > 5 ? 4 : 3;
    }
    if (score > bestScore) {
      bestScore = score;
      melhorCat = cat;
    }
  }

  const rngBase = hashSemente(`${semente || "nx6000"}|${melhorCat.id}|base`);
  const rngShot = hashSemente(`${semente || "nx6000"}|${melhorCat.id}|shot|${tomada}`);
  const blocoATpl = escolher(BANCO_6000_BLOCO_A, rngBase());
  const superficie = escolher(melhorCat.superficies, rngBase());
  const cenario = escolher(melhorCat.cenarios, rngBase());
  const cameraMove = escolher(BANCO_6000_CAMERA_MOVES, rngShot() + tomada * 3);

  // Camada 2: adapta dinamicamente aos atributos físicos reais do produto (público e mão neutros salvo instrução explícita)
  const atr = extrairPerfilDinamicoProduto({
    nomeProduto,
    detalhesProduto,
    detalheMacro,
    publicoInformado,
    nichoForcado: nicho14,
  });
  const blocoA = blocoATpl.replace(/\{PUBLICO\}/g, atr.publico);
  const detalheProdutoReal = [detalheMacro, atr.materiaisTexto, melhorCat.focoDetalhes].filter(Boolean).join("; ");
  const gravidadeRegra = atr.alongadoOuComCabo
    ? `product resting firmly flat horizontally on ${superficie} with grounded contact shadow (even if the reference PNG is vertical); NEVER balanced upright on thin handle tips, NEVER standing on a single point`
    : `product resting firmly flat or on its widest stable base on ${superficie} with grounded contact shadow; NEVER balanced upright on thin tips, NEVER floating`;

  const anchorLabel = [nomeProduto, detalhesProduto].filter(Boolean).join(" — ").trim() || "exact product from reference PNG";
  const demoInteracao = `interleaved with a ${atr.mao} (strictly five natural fingers) showing ${atr.usoReal}`;

  const promptMolde = [
    "Single full-frame vertical portrait commercial video.",
    blocoA,
    `LAW ZERO FIDELITY: Keep strict 100% visual fidelity to the exact same ${anchorLabel} shown in the reference PNG in every single frame; ZERO invented parts, buttons, gears, blades, wires, scales, labels, or accessories; ZERO product swaps, ZERO generic substitutes, ZERO shape distortion.`,
    `ACTIVE CAMERA CHOREOGRAPHY: ${cameraMove}; clean crisp straight cuts every 1.5 to 2.0 seconds, controlled punch zooms and whip zooms onto key product features, clean frame with NO particles, NO sparkles, NO light rays, NO glowing rings over an upbeat energetic commercial soundtrack, razor-sharp focus, NO excessive motion blur.`,
    `ZERO GHOST PHYSICS & NATURAL DEMONSTRATION: product NEVER tips over, falls, slides on its own, shakes without cause, or floats; ${gravidadeRegra} in ${cenario}, ${demoInteracao}.`,
    `PRODUCT-SPECIFIC MATERIAL FOCUS: ${detalheProdutoReal}. SURFACE PURITY LOCK: clean blank hub free of any embossed text, micro-lettering, engraved gibberish, numbers, or watermarks.${atr.precisao ? ` ${CLAUSULA_PRECISAO}.` : ""}`,
    "STRICTLY NO subtitles, NO captions, NO spoken voiceover, NO narration, NO text on screen, NO gibberish, NO numbers, NO letters, NO visible prices, NO discounts, NO call-to-action text on screen, NO graphic overlays, NO geometric rings or arcs drawn on screen, NO watermarks, NO brand logos.",
  ].join(" ");

  return {
    categoria6000Id: melhorCat.id,
    categoria6000Nome: melhorCat.nome,
    nicho14,
    totalBancoBase: BANCO_6000_CATEGORIAS.length * BANCO_6000_BLOCO_A.length * BANCO_6000_CAMERA_MOVES.length * 1.5,
    publico: atr.publico,
    mao: atr.mao,
    usoReal: atr.usoReal,
    superficie,
    cenario,
    cameraMove,
    focoDetalhes: detalheProdutoReal,
    alongadoOuComCabo: atr.alongadoOuComCabo,
    precisao: atr.precisao,
    blocoA,
    promptMolde,
  };
}

// ============================================================================
// V120 — MATRIZ COMBINATÓRIA DNA PRO3 MAGNÉSIO + ÂNGULOS SEGUROS + VEO 3.1 REF2V
// Ritmo explosivo (staccato match-cuts, snap-zooms, whip-pans controlados em ângulos seguros),
// fidelidade multi-peça sem fusão de cabos/letras inventadas e iluminação rim lighting de alto contraste.
// ============================================================================
export const VEO31_NEGATIVE_PROMPT =
  "no text, no captions, no subtitles, no on-screen typography, no watermarks, " +
  "no random text, no gibberish engraving, no stamped letters or numbers on product, " +
  "no blind rear rotation, no standing upright on handle tips, no mutated shape, " +
  "no merged handles, no extra parts, no extra legs, no static camera, no frozen frame, no black cutout background";

export const VEO31_INTERACTION_MODES = [
  {
    id: "interacao_ergonomica_leve",
    label: "Ação Funcional Explosiva (mão ergonômica segura + snap-zooms em ângulos seguros)",
    directive:
      "staccato match-cuts and rhythmic snap-zooms on safe visible angles while a well-lit 5-finger hand holds ONLY the outer ergonomic handle area WITHOUT merging handles, covering the mechanism, or deforming parts, demonstrating crisp functional adjustment with zero blind rear rotation",
  },
  {
    id: "orbita_angular_bancada",
    label: "Staccato Match-Cuts + Whip-Pans Controlados sobre Ângulos Seguros",
    directive:
      "energetic staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans strictly across safe visible front/three-quarter/side angles matching both reference images (zero blind 180-degree rear rotation, zero artificial curtain wipe or white flash) with dramatic high-contrast rim lighting",
  },
];

export const MATRIZ_COMBINATORIA_VEO31 = {
  casa_cozinha: {
    nome: "Casa & Cozinha",
    cenarios: [
      "a bright modern gourmet kitchen countertop in honed warm quartz with soft natural depth behind",
      "a clean natural oak dining table inside a sunlit contemporary apartment with airy background bokeh",
      "a sleek brushed stainless culinary prep island with ceramic accents softly blurred in the distance",
      "a minimalist white-tiled kitchen counter beside a window with morning light and subtle greenery bokeh",
      "a warm travertine home counter inside a tidy modern living space with creamy shallow depth of field",
      "a clean matte stone breakfast bar with soft natural reflections and uncluttered home depth",
    ],
    movimentos: [
      "high-energy staccato match-cuts with rhythmic snap-zooms and controlled whip-pans across safe visible front and side angles",
      "punchy alternating wide-to-tight snap-zooms paired with crisp dolly-glide elevation and safe-angle complementary hero sweep",
      "aggressive commercial pace combining kinetic snap-zoom entry, tight-to-wide match-cuts on visible angles, and continuous closing hero push-in",
      "dynamic whip-pan transitions strictly between safe front and three-quarter angles into rapid detail punches and uninterrupted hero glide",
      "explosive staccato visual cadence alternating wide bench hero, medium-close ergonomic framing, and continuous live closing push-in",
    ],
    iluminacoes: [
      "dramatic high-contrast studio rim lighting with crisp key sculpting real contours and grounded contact shadow",
      "punchy high-contrast commercial key paired with dramatic rim lighting and clean natural depth bokeh",
      "high-contrast architectural daylight enhanced with sharp rim lighting separating every distinct component cleanly",
      "bold studio contrast with sculpted rim lighting and clean surface highlights without artificial glare or white flashes",
      "crisp dramatic commercial rim lighting preserving authentic colors and unmarked molded surfaces",
    ],
    ritmos: [
      "dynamic 3-shot continuous progression: smooth dolly-glide + elevation opening, active mid-clip ergonomic or orbital angle shift, complementary-angle closing hero with live motion to the last frame",
      "fluid single-take commercial cadence: elevated tabletop glide entry, purposeful real-world interaction or angular micro-light sweep, distinct opposite-angle hero finale without stopping",
      "progressive flagship rhythm: kinetic dolly + camera lift reveal, dynamic mid-section perspective change and detail focus, uninterrupted complementary hero tracking shot",
      "high-retention showcase tempo: lively low-to-elevated counter entry, controlled mid-beat action or orbital pass, fresh-angle continuous closing glide",
    ],
  },
  beleza_cuidados: {
    nome: "Beleza & Cuidados Pessoais",
    cenarios: [
      "an illuminated Carrara white marble vanity counter with soft creamy bokeh and clean natural reflections",
      "a polished dark veined marble beauty plinth inside a serene luxury spa studio",
      "a refined travertine stone shelf with soft diffused morning window light and subtle botanical bokeh",
      "a bright contemporary dressing table beside sheer sunlit curtains with soft mirror reflections",
      "a smooth matte cream architectural vanity surface with warm boutique depth behind",
      "a sleek satin-glass beauty counter under clean diffused daylight with velvety background blur",
    ],
    movimentos: [
      "smooth dolly-glide with gentle camera elevation arcing into a luminous three-quarter orbital sweep and complementary-angle hero finale",
      "fluid elevated vanity dolly transitioning seamlessly into an intimate angled contour pass with micro-lighting shimmer and distinct closing hero glide",
      "graceful low-to-high tabletop glide curving cleanly across glossy/matte contours into a complementary-angle continuous hero reveal",
      "silky orbital dolly with subtle vertical crane lift flowing from establishing beauty angle to crisp detail sweep and fresh-angle live outro",
      "dynamic stabilized dolly-glide paired with sweeping specular micro-light across marble and an uninterrupted opposite-angle closing tracking shot",
    ],
    iluminacoes: [
      "luminous diffused spa-studio softbox key with gentle warm-neutral backlight carving clean silhouettes",
      "soft golden morning window light wrapping delicate specular sheen across glass, metal and satin textures",
      "balanced neutral high-key beauty studio lighting with crisp true-to-life color fidelity and grounded shadow",
      "refined warm vanity lighting (~3400K) paired with clean neutral frontal fill and creamy circular bokeh",
      "large overhead silk-diffused softbox with subtle directional side sculpting light and zero harsh glare",
    ],
    ritmos: [
      "dynamic 3-shot luxury beauty cadence: smooth dolly-glide + elevation entry, graceful ergonomic touch or orbital micro-light sweep, complementary-angle hero finale in live motion",
      "fluid editorial skincare flow: rising counter glide opening, active mid-clip perspective shift over finish contours, distinct opposite-angle closing sweep",
      "high-trust salon showcase rhythm: kinetic establishing dolly, controlled ergonomic handling or angular light orbit, uninterrupted complementary hero close",
      "refined commercial progression: elevated vanity reveal, tactile mid-beat angle transition, fresh-angle continuous camera glide to the final frame",
    ],
  },
  saude_suplementos: {
    nome: "Saúde & Suplementos",
    cenarios: [
      "a clean dark basalt stone studio surface with crisp architectural depth and high-contrast clarity",
      "a bright minimalist wellness kitchen counter in light stone with soft morning daylight behind",
      "a crisp modern laboratory-clean studio tabletop with subtle matte reflections and airy bokeh",
      "a clean light-wood fitness corner bench with soft natural daylight and blurred modern interior",
      "a honed dark slate plinth inside a spotless high-contrast commercial studio",
      "a pure off-white architectural stone counter bathed in crisp natural daylight",
    ],
    movimentos: [
      "confident dolly-glide with subtle camera elevation curving into a crisp three-quarter packaging orbit and complementary-angle hero close",
      "stabilized lateral dolly-glide paired with smooth elevation rise transitioning into a clean angular seal/cap inspection and opposite-angle finale",
      "dynamic low-to-eye-level dolly arc keeping real packaging razor-sharp before gliding into a complementary-angle closing hero sweep",
      "precision tabletop orbital glide with gentle vertical crane travel and sweeping studio micro-light across clean stone into a fresh-angle outro",
      "controlled continuous dolly-glide plus rising angle shift flowing smoothly into an uninterrupted complementary hero tracking finale",
    ],
    iluminacoes: [
      "crisp high-contrast neutral studio softbox preserving 100% authentic packaging typography with zero glare",
      "clean bright morning daylight with balanced frontal fill and realistic grounded contact shadow",
      "large overhead commercial diffuser paired with gentle side sculpting light for crisp structural depth",
      "neutral architectural studio key light with pure whites, clean contrast, and zero artificial color cast",
      "soft overcast natural daylight keeping every color and real printed detail razor-sharp",
    ],
    ritmos: [
      "dynamic 3-shot wellness cadence: smooth dolly-glide + elevation opening, controlled ergonomic scale grip or orbital micro-light pass, distinct complementary-angle hero finale",
      "energetic high-trust showcase: rising tabletop glide reveal, mid-clip angular depth transition keeping packaging crisp, live-motion opposite-angle outro",
      "clean performance progression: decisive dolly + lift entry, purposeful mid-beat contour sweep, uninterrupted fresh-angle closing glide",
      "flagship nutrition tempo: dynamic opening arc, smooth ergonomic touch or studio orbital pass, continuous complementary hero finish",
    ],
  },
  eletronicos: {
    nome: "Eletrônicos",
    cenarios: [
      "a sleek matte dark slate tech studio desk with clean architectural depth and soft neutral bokeh",
      "a minimalist brushed-aluminum creator workbench under soft diffused overhead lighting",
      "a refined walnut-and-graphite modern desk setup with softly blurred ambient depth behind",
      "a clean architectural concrete studio surface with precise directional side light",
      "a dark obsidian matte tabletop inside a minimalist industrial design studio",
      "a crisp light-gray architectural studio desk with soft natural daylight and subtle reflections",
    ],
    movimentos: [
      "precision dolly-glide with smooth camera elevation curving into a three-quarter hardware orbit and complementary-angle flagship hero sweep",
      "controlled low-to-high tabletop glide transitioning into an angular macro pass over machined bevels and a distinct opposite-angle closing move",
      "dynamic orbital desk trajectory paired with crisp directional micro-light sweep and uninterrupted complementary-angle hero tracking finale",
      "stabilized lateral dolly + gentle crane lift revealing 3D form before arcing into a fresh-angle live closing hero shot",
      "fluid architectural dolly-glide shifting smoothly from front-low opening into an angled detail orbit and continuous complementary outro",
    ],
    iluminacoes: [
      "precision overhead studio softbox wrapping clean satin gradients across matte and metallic housing",
      "neutral architectural skylight with crisp directional side light sculpting machined edges",
      "balanced HDR commercial studio key light preserving true dark/metallic contrast without blown highlights",
      "clean diffused cool-neutral studio lighting with realistic ambient occlusion under the base",
      "refined editorial side lighting with soft frontal fill revealing authentic buttons and finish",
    ],
    ritmos: [
      "dynamic 3-shot industrial-design cadence: smooth dolly-glide + elevation opening, tactile ergonomic touch or orbital micro-light sweep, distinct complementary-angle closing hero",
      "precision tech progression: kinetic desk glide entry, mid-clip angular hardware perspective shift, continuous opposite-angle hero finale",
      "quiet-luxury engineering flow: low-to-elevated opening arc, controlled ergonomic interaction or orbital contour sweep, uninterrupted fresh-angle outro",
      "modern flagship tempo: decisive dolly + lift reveal, crisp mid-beat angle change over real build finish, live-motion complementary close",
    ],
  },
  automotivo: {
    nome: "Automotivo",
    cenarios: [
      "a clean dark carbon-textured automotive studio bench with soft diffused garage skylight behind",
      "a modern car interior center console in matte leather and dark trim under clean daylight",
      "a polished dark stone automotive showroom surface with subtle natural reflections and deep bokeh",
      "a tidy industrial steel workbench with soft overhead daylight and clean workshop depth",
      "a clean matte basalt tabletop inside a crisp modern detailing studio",
      "a sunlit minimalist driveway stone ledge with blurred contemporary automotive architecture behind",
    ],
    movimentos: [
      "low-to-high dolly-glide with smooth camera elevation sweeping into a rugged three-quarter bench orbit and complementary-angle closing hero",
      "stabilized lateral workbench glide paired with elevation shift moving into an angular build-detail pass and distinct opposite-angle outro",
      "dynamic tabletop orbital sweep with directional detailing-bay micro-lighting and uninterrupted complementary-angle hero tracking",
      "confident dolly-glide curving cleanly around heavy-duty contours into a fresh-angle continuous closing camera move",
      "controlled crane-lift dolly arc opening low on the bench and transitioning into an angled inspection and live opposite-side finale",
    ],
    iluminacoes: [
      "crisp overcast automotive studio daylight with clean directional side sculpting and grounded shadow",
      "large diffused overhead detailing-bay softbox wrapping smooth highlights across dark/metallic finishes",
      "neutral natural cabin daylight with soft fill preserving true matte, rubber, and metal textures",
      "high-contrast clean studio key light with subtle edge separation and zero artificial neon glare",
      "balanced neutral commercial illumination highlighting durable construction cleanly",
    ],
    ritmos: [
      "dynamic 3-shot automotive cadence: smooth dolly-glide + elevation opening, controlled outer-grip ergonomic interaction or orbital bench sweep, complementary-angle hero close",
      "clean detailing-studio flow: rising bench glide entry, mid-clip angular contour and micro-light pass, continuous opposite-angle hero finale",
      "precision upgrade progression: low-angle dolly + lift reveal, active mid-beat perspective shift, uninterrupted fresh-angle outro",
      "practical driver-focused tempo: kinetic establishing glide, real ergonomic handling or orbital inspection, live-motion complementary finish",
    ],
  },
  moda_acessorios: {
    nome: "Moda & Acessórios",
    cenarios: [
      "a bright upscale boutique travertine counter bathed in soft natural window daylight",
      "a warm minimalist dressing room vanity with soft architectural paneling and creamy bokeh",
      "a sunlit natural linen studio surface with clean soft shadows and airy editorial depth",
      "a refined dark walnut boutique plinth with soft warm directional spotlighting",
      "a minimalist concrete-and-glass architectural gallery bathed in soft overcast skylight",
      "a clean off-white cyclorama boutique tabletop with subtle natural floor reflection",
    ],
    movimentos: [
      "graceful dolly-glide with subtle camera elevation sweeping into an editorial three-quarter orbit and complementary-angle hero closing shot",
      "fluid boutique counter glide curving smoothly into an angular texture/stitching pass and distinct opposite-angle live finale",
      "silky low-to-high tabletop arc paired with rolling natural micro-light and uninterrupted complementary hero tracking",
      "dynamic lateral dolly + gentle lift transitioning from poised front reveal into a fresh-angle closing hero glide",
      "calm architectural orbital dolly moving across surfaces with continuous perspective change all the way to the final frame",
    ],
    iluminacoes: [
      "soft overcast natural architectural skylight with zero harsh shadows and quiet-luxury fidelity",
      "warm diffused boutique window light (~3400K) creating flattering soft shadows and natural sheen",
      "large diffused editorial studio softbox with true-to-life textile and metallic color accuracy",
      "gentle golden-hour side daylight paired with clean neutral bounce fill and creamy bokeh",
      "clean high-key fashion-studio lighting highlighting authentic weave, leather, or hardware finish",
    ],
    ritmos: [
      "dynamic 3-shot quiet-luxury cadence: smooth dolly-glide + elevation opening, graceful ergonomic touch or orbital micro-light sweep, complementary-angle closing hero",
      "modern boutique progression: rising counter glide reveal, mid-clip angular craftsmanship shift, uninterrupted opposite-angle outro",
      "refined fashion showcase: kinetic opening arc, tactile mid-beat angle transition, fresh-angle continuous closing motion",
      "aspirational lookbook tempo: fluid dolly + lift entry, active perspective change over authentic material grain, live-motion complementary finish",
    ],
  },
  utilidades: {
    nome: "Utilidades",
    cenarios: [
      "a bright clean light-wood everyday workbench with soft natural window daylight behind",
      "a tidy modern home tabletop in matte off-white stone with airy indoor bokeh",
      "a clean brushed-steel and oak practical workshop counter under soft neutral overhead light",
      "a sunlit minimalist utility shelf with uncluttered modern interior depth",
      "a solid matte slate workbench with crisp neutral studio lighting and grounded contact shadow",
      "a clean architectural concrete desk beside a bright daylight window",
    ],
    movimentos: [
      "high-energy staccato match-cuts with rhythmic snap-zooms and controlled whip-pans strictly across safe visible front and lateral bench angles",
      "punchy alternating wide-and-tight snap-zooms with crisp dolly-glide elevation and uninterrupted complementary-angle hero push-in",
      "explosive commercial cadence combining kinetic snap-zoom hook, rapid safe-angle whip-pans, and continuous live closing hero sweep",
      "aggressive high-retention pacing alternating medium-close hardware detail, ergonomic handling, and dynamic safe-angle hero pull-in",
      "staccato match-cut rhythm with controlled whip-pans on visible reference angles and zero static slowdown through the final frame",
    ],
    iluminacoes: [
      "dramatic high-contrast studio rim lighting carving crisp edges across matte, plastic, and metal parts with grounded contact shadow",
      "bold commercial key light paired with sharp dramatic rim lighting revealing distinct separate components and clean unmarked surfaces",
      "high-contrast workbench studio illumination with crisp rim lighting separating silhouette cleanly from creamy background bokeh",
      "punchy directional commercial lighting with dramatic rim lighting and authentic material contrast (zero artificial flash or curtain wipe)",
      "sculpted dramatic high-contrast rim lighting preserving true colors and exact component boundaries",
    ],
    ritmos: [
      "dynamic 3-shot precision-safe cadence: smooth dolly-glide + elevation opening on lit workbench, safe outer-handle ergonomic touch or orbital angular micro-light pass, distinct complementary-angle hero close",
      "practical commercial flow: rising tabletop glide entry, controlled mid-clip interaction or angular contour orbit without obstructing small mechanisms, continuous opposite-angle outro",
      "high-clarity utility progression: kinetic bench dolly + lift reveal, active mid-beat angle change with razor-sharp component integrity, fresh-angle live closing glide",
      "everyday problem-solver tempo: lively elevated opening glide, safe ergonomic touch or dynamic orbital bench sweep, uninterrupted complementary hero finish",
    ],
  },
  universal: {
    nome: "Universal",
    cenarios: [
      "a clean modern architectural stone tabletop with soft natural daylight and airy background bokeh",
      "a warm minimalist oak surface inside a bright contemporary studio with subtle depth",
      "a sleek matte honed-slate commercial plinth with soft diffused studio depth behind",
      "a bright off-white studio counter with gentle natural reflections and clean breathing room",
      "a refined concrete-and-wood modern interior tabletop bathed in soft overcast window light",
      "a minimalist boutique surface in honed travertine with creamy shallow depth of field",
    ],
    movimentos: [
      "high-retention staccato match-cuts with rhythmic snap-zooms and controlled whip-pans strictly across safe visible angles matching both references",
      "explosive alternating wide-to-tight snap-zooms paired with crisp dolly-glide elevation and continuous complementary-angle closing hero push-in",
      "aggressive commercial rhythm combining rapid snap-zoom hook, controlled safe-angle whip-pans, and uninterrupted closing hero glide",
      "punchy staccato cadence alternating close-up construction reads and wide hero frames without blind 180-degree rear rotations",
      "kinetic high-impact commercial camera choreography maintaining nonstop motion through snap-zooms and live hero push-in until the final frame",
    ],
    iluminacoes: [
      "dramatic high-contrast studio rim lighting with crisp key light, clean edge separation, and grounded contact shadow",
      "bold commercial high-contrast lighting paired with dramatic rim lighting and rich creamy background bokeh",
      "sculpted neutral key light plus crisp dramatic rim lighting preserving true colors and unmarked molded surfaces",
      "punchy editorial studio illumination with dramatic rim lighting and authentic material depth (zero artificial flash)",
      "high-contrast flagship studio lighting with clean directional rim lighting and crisp micro-contrast",
    ],
    ritmos: [
      "dynamic 3-shot 9:16 commercial cadence: smooth dolly-glide + elevation opening, safe ergonomic touch or orbital angular micro-light pass, distinct complementary-angle hero close in live motion",
      "clean direct-to-consumer flow: rising tabletop glide reveal, active mid-clip perspective shift and detail focus, uninterrupted opposite-angle closing sweep",
      "editorial showcase tempo: kinetic dolly + lift approach, purposeful ergonomic interaction or angular orbital bench pass, fresh-angle continuous closing glide",
      "modern high-retention rhythm: three distinct continuous camera movements with zero static zoom-only hold and uninterrupted motion to the last frame",
    ],
  },
};

const NICHE_TO_VEO31_GROUP = {
  casa_cozinha: "casa_cozinha",
  beleza_manicure: "beleza_cuidados",
  perfumes: "beleza_cuidados",
  saude_bem_estar: "saude_suplementos",
  tech_gadgets: "eletronicos",
  relogios: "eletronicos",
  automotivo: "automotivo",
  moda_acessorios: "moda_acessorios",
  oculos: "moda_acessorios",
  calcados: "moda_acessorios",
  ferramentas: "utilidades",
  pet: "utilidades",
  brinquedos: "utilidades",
  universal: "universal",
};

export function mapearNichoMatrizVeo31(nicho = "universal") {
  const k = String(nicho || "universal").trim().toLowerCase();
  if (MATRIZ_COMBINATORIA_VEO31[k]) return k;
  return NICHE_TO_VEO31_GROUP[k] || "universal";
}

// Proteção física automática por categoria física do produto identificado na foto
export function detectarProtecaoFisicaProduto({ nomeProduto = "", detalhesProduto = "", detalheMacro = "", nicho = "universal" } = {}) {
  const s = normalizarTexto(`${nomeProduto} ${detalhesProduto} ${detalheMacro}`);
  const isFerramentaArticulada =
    ehProdutoDePrecisao(s) ||
    /\b(alicate|cortador|pinca|tesoura|estilete|lamina|chave|furadeira|parafusadeira|ferramenta|martelo|serra|descascador|abridor|ralador|espatula|faca|articulad|dobradica|engrenagem|mola|disco seletor|peca pequena|micro|cabo|alca|haste|plier|scissor|tweezer|cutter|tool|clipper|trimmer|blade|hinge)\b/.test(s);
  const isFrascoCosmetico =
    !isFerramentaArticulada &&
    (nicho === "perfumes" ||
      /\b(perfume|body splash|colonia|fragrancia|serum|oleo|creme|hidratante|shampoo|condicionador|tonico|sabonete liquido|bruma|spray|borrifador|frasco|vidro|pump|conta[- ]?gotas|cosmetico|skincare|lo[cç]ao|gel facial|gloss|batom liquido|bottle|flacon|mist)\b/.test(s));
  const isSuplementoEmbalagem =
    !isFerramentaArticulada &&
    !isFrascoCosmetico &&
    (nicho === "saude_bem_estar" ||
      /\b(suplemento|creatina|whey|proteina|capsula|capsulas|vitamina|magnesio|colageno|omega|pre[- ]?treino|pote|frasco suplemento|rotulo|embalagem|supplement|capsules|jar)\b/.test(s));

  if (isFerramentaArticulada) {
    return {
      categoriaFisica: "ferramenta_articulado_precisao",
      direcaoMovimento:
        "high-retention staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans strictly across safe visible front/side angles (zero blind rear rotation); preserve separate ergonomic handles (never merged), real button, selector disc, acrylic cover, and clean unmarked molded surface with zero invented letters/numbers; grip ONLY the outer handle without covering/crushing small mechanisms; no standing upright on handle tips, no mutated shape, zero extra legs",
      posturaObrigatoria:
        "resting naturally flat on its broad side on the lit workbench or held ergonomically by a 5-finger hand (no standing upright on handle tips, no blind rear rotation)",
      rigidoEstrito: true,
    };
  }
  if (isFrascoCosmetico) {
    return {
      categoriaFisica: "frasco_cosmetico",
      direcaoMovimento:
        "high-energy staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans across safe visible angles (no blind rear rotation) under dramatic high-contrast rim lighting, preserving exact bottle silhouette, clean unmarked molded surface on bare plastic/metal, and continuous closing hero push-in",
      posturaObrigatoria:
        "standing naturally on its wide flat base on the bench or held ergonomically by a 5-finger hand (no balancing vertically without support)",
      rigidoEstrito: false,
    };
  }
  if (isSuplementoEmbalagem) {
    return {
      categoriaFisica: "suplemento_embalagem",
      direcaoMovimento:
        "explosive staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans strictly across safe front/three-quarter angles (no blind rear rotation) under dramatic high-contrast rim lighting, preserving untouched real label and clean unmarked molded cap",
      posturaObrigatoria:
        "resting solidly on its flat base on the lit surface or held naturally by a 5-finger hand (no blind rear rotation)",
      rigidoEstrito: false,
    };
  }
  return {
    categoriaFisica: "vestuario_acessorio_solido",
    direcaoMovimento:
      "explosive staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans across safe visible angles matching both references (no blind rear rotation) under dramatic high-contrast rim lighting, keeping separate components intact, clean unmarked molded surface, and outer-handle ergonomic grip without merging or mutating parts",
    posturaObrigatoria:
      "resting naturally on its widest stable side/base on the lit bench or held ergonomically by a 5-finger hand (no standing upright on handle tips, no blind rear rotation)",
    rigidoEstrito: false,
  };
}

function entropiaRealInt(max) {
  const m = Math.max(1, Math.floor(Number(max) || 1));
  try {
    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return a[0] % m;
    }
  } catch (_) {}
  return Math.floor(Math.random() * m);
}

// Sorteio combinatório anti-repetição (câmera × cenário × iluminação × ritmo × modo de interação)
export function sortearCombinacaoVeo31({
  nicho = "universal",
  nomeProduto = "",
  detalhesProduto = "",
  detalheMacro = "",
  semente = "",
  historicoAssinaturas = [],
  modoInteracaoOverride = "",
} = {}) {
  const nichoDet = CENARIOS_NICHO[nicho] ? nicho : detectarCategoriaProduto(nomeProduto, detalhesProduto);
  const grupo = mapearNichoMatrizVeo31(nichoDet);
  const mat = MATRIZ_COMBINATORIA_VEO31[grupo] || MATRIZ_COMBINATORIA_VEO31.universal;
  const usados = new Set(Array.isArray(historicoAssinaturas) ? historicoAssinaturas.map(String) : []);
  const protecaoFisica = detectarProtecaoFisicaProduto({ nomeProduto, detalhesProduto, detalheMacro, nicho: nichoDet });
  const forcedIntIdx = VEO31_INTERACTION_MODES.findIndex((m) => m.id === String(modoInteracaoOverride || "").trim());

  // Mistura semente opcional com entropia real (usuários diferentes com o mesmo produto sempre recebem combinações distintas)
  let pick = null;
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const salt = `${semente || ""}|${Date.now()}|${entropiaRealInt(1e9)}|${tentativa}`;
    const rng = hashSemente(salt);
    const iCen = (rng() + entropiaRealInt(mat.cenarios.length)) % mat.cenarios.length;
    const iMov = (rng() + entropiaRealInt(mat.movimentos.length)) % mat.movimentos.length;
    const iLuz = (rng() + entropiaRealInt(mat.iluminacoes.length)) % mat.iluminacoes.length;
    const iRit = (rng() + entropiaRealInt(mat.ritmos.length)) % mat.ritmos.length;
    const iInt = forcedIntIdx >= 0
      ? forcedIntIdx
      : (rng() + entropiaRealInt(VEO31_INTERACTION_MODES.length)) % VEO31_INTERACTION_MODES.length;
    const intMode = VEO31_INTERACTION_MODES[iInt];
    const assinatura = `VEO31:${grupo}:C${iCen}-M${iMov}-L${iLuz}-R${iRit}-I${iInt}`;
    pick = {
      grupo,
      grupoNome: mat.nome,
      nichoOriginal: nichoDet,
      assinatura,
      cenario: mat.cenarios[iCen],
      movimento: mat.movimentos[iMov],
      iluminacao: mat.iluminacoes[iLuz],
      ritmo: mat.ritmos[iRit],
      modoInteracao: intMode.id,
      modoInteracaoLabel: intMode.label,
      modoInteracaoDiretriz: intMode.directive,
      protecaoFisica,
      totalCombinacoesGrupo:
        mat.cenarios.length *
        mat.movimentos.length *
        mat.iluminacoes.length *
        mat.ritmos.length *
        VEO31_INTERACTION_MODES.length,
    };
    if (!usados.has(assinatura)) break;
  }
  return pick;
}

// Monta UM ÚNICO prompt cinematográfico contínuo 9:16 full-bleed para Google Veo 3.1
// 3 planos dinâmicos contínuos (dolly-glide + elevação → interação ergonômica segura OU órbita angular + micro-iluminação → hero complementar contínuo)
export function montarPromptContinuoVeo31({
  nomeProduto = "",
  identidade = "",
  detalhesMacro = "",
  publico = "",
  nicho = "universal",
  duracaoSegundos = 8,
  semente = "",
  cenarioOverride = "",
  iluminacaoOverride = "",
  mao = "well-lit natural adult hand with strictly five realistic fingers and natural anatomy",
  usoReal = "",
  historicoAssinaturas = [],
  modoInteracaoOverride = "",
  correcaoAuditoria = "",
} = {}) {
  const dur = [4, 6, 8, 10].includes(Number(duracaoSegundos)) ? Number(duracaoSegundos) : 8;
  const comb = sortearCombinacaoVeo31({
    nicho,
    nomeProduto,
    detalhesProduto: identidade,
    detalheMacro: detalhesMacro,
    semente,
    historicoAssinaturas,
    modoInteracaoOverride,
  });
  const pf = comb.protecaoFisica;
  const cenarioFinal = String(cenarioOverride || "").trim() || comb.cenario;
  const luzFinal = String(iluminacaoOverride || "").trim() || comb.iluminacao;
  const prodAnchor = String(identidade || nomeProduto || "the exact single commercial product shown in the reference image").trim();
  const macroFocus = String(detalhesMacro || "authentic surface texture, real finish, contours, and original build quality").trim();
  const usoFinal = String(usoReal || "").trim();

  // Escala fiel da cadência 0.0s–3.0s / 3.0s–6.5s / 6.5s–10.0s (com fechamento dinâmico 7.5s–10.0s sem freeze)
  const t1 = dur === 10 ? "3.0" : (dur === 8 ? "2.4" : (dur === 6 ? "1.8" : "1.2"));
  const t2 = dur === 10 ? "6.5" : (dur === 8 ? "5.2" : (dur === 6 ? "3.9" : "2.6"));
  const tEnd = dur.toFixed(1);

  const blocoAcaoMeio = comb.modoInteracao === "interacao_ergonomica_leve"
    ? (pf.rigidoEstrito
        ? `staccato match-cuts and rhythmic snap-zooms on safe angles while a ${mao} holds ONLY the outer handle area WITHOUT merging handles or covering the mechanism, showing functional adjustment over ${macroFocus}`
        : `staccato match-cuts and rhythmic snap-zooms on safe angles while a ${mao} grips ONLY the outer ergonomic area WITHOUT obstructing key parts, showing functional use${usoFinal ? ` (${usoFinal})` : ""} over ${macroFocus}`)
    : `staccato match-cuts, rhythmic snap-zooms, and controlled whip-pans strictly across safe visible reference angles over ${macroFocus} (NO blind rear rotation, zero invented letters/numbers)`;

  const prompt = [
    `High-retention full-bleed vertical commercial shot${publico ? ` for ${publico}` : ""} on ${cenarioFinal} with dramatic high-contrast rim lighting (${luzFinal}) and bokeh. Frame 0 opens at 100% crisp opacity — zero curtain wipe, white flash, dissolve, or black background.`,
    `STRUCTURAL LOCK: ONE (1) single unit of ${prodAnchor} matching both references (keep separate ergonomic handles clearly separated — NEVER merged, real buttons/discs/covers intact, clean unmarked surface with zero stamped letters or numbers); ${pf.posturaObrigatoria}.`,
    `HIGH-RETENTION 3-BEAT ACTION (staccato match-cuts, snap-zooms, controlled whip-pans on SAFE VISIBLE ANGLES — NO blind rear rotation; camera: ${comb.movimento}): ` +
      `0.0s-${t1}s punchy snap-zoom + dolly-glide opening alternating wide-to-medium framing; ` +
      `${t1}s-${t2}s ${blocoAcaoMeio}; ` +
      `${t2}s-${tEnd}s complementary safe-angle hero shot (smooth orbit glide or slow push-in, never repeating opening frame) moving continuously until ${tEnd}s — never static or frozen.`,
    `SAFEGUARDS (${pf.categoriaFisica} • ${comb.modoInteracao}): ${pf.direcaoMovimento}. Silent raw visual layer: zero text, captions, watermarks, or audio.`,
    correcaoAuditoria ? `AUDIT FIX: ${correcaoAuditoria}.` : "",
  ].filter(Boolean).join(" ").replace(/\s{2,}/g, " ").trim();

  return {
    prompt,
    negativePrompt: VEO31_NEGATIVE_PROMPT,
    combinacao: comb,
    protecaoFisica: pf,
    assinatura: comb.assinatura,
  };
}
