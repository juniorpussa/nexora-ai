// ============================================================================
// NEXORA.AI V104 — BANCO DE CENÁRIOS CONTEXTUAIS + ARQUITETURA MODULAR DE 6 BLOCOS (reescrito do zero)
// Regras: produto sempre apoiado em mão humana realista (5 dedos) OU deitado/base larga em superfície real do nicho;
// nunca equilibrado em ponta fina, nunca flutuando, nunca rotação robótica; zero marca/logo; zero ação mecânica complexa.
// ============================================================================

export const NEGATIVE_PROMPT_PADRAO =
  "no turntable spinning, no robotic 360 rotation, no floating product, no product balanced on a narrow tip, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos, no extra fingers";

// Cenários reais por nicho. `apoio` = superfícies autênticas; `mao` = mão natural; `detalhes` = close-ups estruturais seguros.
export const CENARIOS_NICHO = {
  beleza_manicure: {
    nome: "Beleza & Manicure",
    palavras: ["unha", "unhas", "esmalte", "manicure", "pedicure", "lixa", "alicate", "cuticula", "gel", "batom", "maquiagem", "pincel", "espelho", "cilios", "sobrancelha", "skincare", "creme", "perfume"],
    publico: "women who love self-care and quick salon-style results at home",
    cenarios: ["a manicure workstation with softly blurred nail polish bottles in the background", "a lit vanity table with an illuminated mirror and blurred makeup brushes", "a clean marble bathroom counter with soft morning light"],
    apoio: ["resting flat on its side on the manicure table", "lying flat on a folded white towel on the vanity"],
    detalhes: ["handle ergonomics and grip texture", "metallic or matte finish", "edge and tip construction", "color and surface gloss", "proportions next to a hand"],
  },
  casa_cozinha: {
    nome: "Casa & Cozinha",
    palavras: ["cozinha", "panela", "frigideira", "faca", "talher", "organizador", "pote", "marmita", "airfryer", "utensilio", "garrafa", "copo", "tapete", "toalha", "luminaria", "decoracao", "casa", "limpeza", "esponja"],
    publico: "busy Brazilian home cooks and families who want practical, tidy homes",
    cenarios: ["a bright gourmet kitchen with a clean wooden counter", "a tidy modern living room with soft daylight", "a minimalist dining table in a sunny apartment"],
    apoio: ["resting flat on the kitchen counter", "standing on its wide stable base on the counter"],
    detalhes: ["material texture and thickness", "lid, handle or edge construction", "surface finish and color", "internal volume and proportions", "grip and ergonomics"],
  },
  automotivo: {
    nome: "Automotivo",
    palavras: ["carro", "automotivo", "moto", "veiculo", "painel", "volante", "pneu", "farol", "suporte veicular", "camera veicular", "dashboard", "retrovisor", "tapete automotivo", "aspirador automotivo"],
    publico: "car owners and drivers who want smart, safe upgrades for the vehicle",
    cenarios: ["a modern car cabin with soft daylight on the dashboard", "a clean garage bench with soft studio light", "a car seat with a blurred dashboard behind"],
    apoio: ["held steadily in a hand above the dashboard", "resting flat on the car seat"],
    detalhes: ["mounting surface and clip construction", "ports and buttons", "material and finish", "cable and connector quality", "compact proportions"],
  },
  tech_gadgets: {
    nome: "Tech & Gadgets",
    palavras: ["fone", "headset", "carregador", "cabo", "smartwatch", "relogio", "celular", "suporte celular", "mouse", "teclado", "led", "bluetooth", "caixa de som", "camera", "tablet", "gadget", "usb", "power bank"],
    publico: "tech-curious shoppers who love useful gadgets at a fair value",
    cenarios: ["a clean desk setup with softly blurred monitor glow", "a dark minimalist tech desk with soft rim light", "a wooden desk with a blurred laptop and plant"],
    apoio: ["resting flat on the desk", "held steadily in a hand over the desk"],
    detalhes: ["ports, buttons and seams", "screen or surface finish", "material and texture", "cable and strap quality", "slim proportions"],
  },
  moda_acessorios: {
    nome: "Moda & Acessórios",
    palavras: ["bolsa", "mochila", "oculos", "colar", "pulseira", "anel", "brinco", "joia", "bone", "cinto", "carteira", "calcado", "tenis", "sandalia", "roupa", "vestido", "camiseta", "lenco"],
    publico: "style-conscious shoppers who want a polished look for every day",
    cenarios: ["an upscale boutique counter with soft daylight", "a bright fitting room with a blurred mirror", "a sunlit linen surface in a lifestyle studio"],
    apoio: ["resting flat on the boutique counter", "held steadily in a hand with natural nails"],
    detalhes: ["stitching and seams", "hardware and clasp finish", "material grain and texture", "color and sheen", "shape and proportions"],
  },
  saude_bem_estar: {
    nome: "Saúde & Bem-estar",
    palavras: ["massageador", "suplemento", "whey", "creatina", "vitamina", "garrafa termica", "yoga", "fitness", "treino", "academia", "elastico", "tens", "postura", "bem-estar", "relaxante", "coluna", "joelheira"],
    publico: "people building healthier routines with simple, comfortable tools",
    cenarios: ["a bright wellness corner with a yoga mat and soft daylight", "a clean modern bedroom nightstand with warm light", "a fitness space with blurred equipment"],
    apoio: ["resting flat on the yoga mat", "held steadily in a hand over a wooden bench"],
    detalhes: ["soft-touch or textured surface", "straps, seams and padding", "material finish", "ergonomic shape", "color and proportions"],
  },
  pet: {
    nome: "Pet",
    palavras: ["pet", "cachorro", "gato", "coleira", "peitoral", "brinquedo pet", "comedouro", "bebedouro", "cama pet", "escova pet", "petisco"],
    publico: "pet parents who want safe, practical items for their dog or cat",
    cenarios: ["a bright family living room with a soft rug", "a tidy corner with a blurred pet bed", "a sunny balcony with a wooden floor"],
    apoio: ["resting flat on the rug", "held steadily in a hand over the rug"],
    detalhes: ["material and stitching", "buckles and fasteners", "surface texture", "color and proportions", "soft or sturdy construction"],
  },
  ferramentas: {
    nome: "Ferramentas",
    palavras: ["ferramenta", "furadeira", "parafusadeira", "chave", "alicate", "martelo", "trena", "lanterna", "organizador ferramentas", "multiuso", "estilete", "nivel", "kit ferramentas"],
    publico: "DIY lovers and home fixers who want sturdy, handy tools",
    cenarios: ["a clean workshop bench with soft overhead light", "a wooden workbench with blurred tool wall", "a tidy garage shelf with soft daylight"],
    apoio: ["resting flat on the workbench", "held firmly in a hand with a natural grip above the bench"],
    detalhes: ["grip texture and ergonomics", "metal finish and edges", "markings-free body construction", "housing seams and buttons", "weight-balanced proportions"],
  },
  universal: {
    nome: "Universal",
    palavras: [],
    publico: "Brazilian TikTok Shop shoppers looking for smart everyday finds",
    cenarios: ["a bright clean modern interior with soft daylight", "a tidy wooden table with a softly blurred home background"],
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

// Arquitetura Modular de 6 Blocos (texto fixo do Manual V104)
export function montarPrompt6Blocos({ publico, identidade, cenario, apoio, detalhes, tomada = "" }) {
  return [
    `Ultra-dynamic vertical 9:16 product showcase commercial for TikTok Shop aimed at ${publico},`,
    "fast-paced commercial editing with rapid dry cuts, sharp whip zooms and punch zooms onto product details, crisp visual transitions,",
    `${identidade}, completely unbranded with zero logos,`,
    `held firmly in a realistic human hand showing natural grip and five natural fingers, OR ${apoio} in ${cenario} — strictly never balanced upright on narrow tips and never floating,`,
    `showcasing 4-5 real macro structural details (${detalhes}), metallic/matte textures and ergonomics through dynamic camera angles — strictly NO complex mechanical actions like cutting nails, pouring liquids, or assembling small parts,${tomada ? ` ${tomada},` : ""}`,
    "natural hand anatomy with five natural fingers per hand, sharp product consistency across every cut, no turntable spinning, no robotic 360 rotation, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos.",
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
  nomeProduto = "premium commercial product",
  detalhesProduto = "",
  detalheMacro = "",
  categoriaForcada = null,
  duracaoSegundos = 8,
  arquivosTrilhaJaUsados = [],
} = {}) {
  const cat = CENARIOS_NICHO[categoriaForcada] ? categoriaForcada : detectarCategoriaProduto(nomeProduto, detalhesProduto);
  const cfg = CENARIOS_NICHO[cat] || CENARIOS_NICHO.universal;
  const nome = String(nomeProduto || "product").trim();
  const det = String(detalhesProduto || "the exact color, finish and proportions of the clean reference photo").trim();
  const promptFinal = montarPrompt6Blocos({
    publico: cfg.publico,
    identidade: `A single ${nome} (${det})`,
    cenario: pick(cfg.cenarios),
    apoio: pick(cfg.apoio),
    detalhes: String(detalheMacro || "").trim() || cfg.detalhes.join(", "),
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
    totalNoBanco: Object.keys(CENARIOS_NICHO).length,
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
    combinacoesPorNicho: Object.fromEntries(Object.entries(CENARIOS_NICHO).map(([k, n]) => [k, n.cenarios.length * n.apoio.length])),
    modelos: [],
    trilhas: TRILHAS_VEO.slice(0, 8).map((f) => ({ id: f.replace(/^tracks\/|\.mp3$/g, ""), nome: "Veo Comercial", descricao: "Instrumental real", arquivoPreviewMp3: f, modelosIdeais: [] })),
  };
}
