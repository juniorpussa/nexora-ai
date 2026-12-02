
import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";

const ALLOWED_SCENE_MODELS = new Set([
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

// ============================================================================
// MOTOR DE VÍDEO: Wan 2.2 A14B — MOVIMENTO REAL DE CÂMERA CINEMATOGRÁFICA
// Veo 3.1, Kling, Sora e Seedance seguem REMOVIDOS — nenhum alias leva a eles.
// LTX permanece SOMENTE como fallback de emergência dentro do teto.
// ============================================================================
const CLIP_MODEL_WAN22 = "fal-ai/wan/v2.2-a14b/image-to-video";
const CLIP_MODEL_LTX_BASE = "fal-ai/ltx-video/image-to-video";
const CLIP_MODEL_LTX_091 = "fal-ai/ltx-video/v0.9.1/image-to-video";

// Créditos cobrados do usuário por clipe (mantido 3 para não alterar o modelo de negócio)
const CLIP_MODEL_TIERS = {
  [CLIP_MODEL_WAN22]: 3,
  [CLIP_MODEL_LTX_BASE]: 3,
  [CLIP_MODEL_LTX_091]: 3,
};

const CLIP_MODEL_LABELS = {
  [CLIP_MODEL_WAN22]: "Wan 2.2 A14B",
  [CLIP_MODEL_LTX_BASE]: "LTX-Video (fallback)",
  [CLIP_MODEL_LTX_091]: "LTX-Video 0.9.1 (fallback)",
};

// Custo estimado em US$ por clipe de 5s (480p). Ajustável via env FAL_CLIP_COSTS_JSON
const CLIP_COST_USD_DEFAULT = {
  [CLIP_MODEL_WAN22]: 0.08,
  [CLIP_MODEL_LTX_BASE]: 0.04,
  [CLIP_MODEL_LTX_091]: 0.04,
};

// Multiplicador estimado de custo por resolução do Wan 2.2 (480p = base)
const WAN22_RESOLUTION_COST_MULT = { "480p": 1, "580p": 1.5, "720p": 2 };
const WAN22_DEFAULT_RESOLUTION = "480p";

// TETOS POR DURAÇÃO (interpolação linear): 10s < R$ 1,20 | 30s < R$ 2,80
const BUDGET_BRL_10S = 1.2;
const BUDGET_BRL_30S = 2.8;
const NON_CLIP_RESERVE_USD = 0.04; // cena-base (Nano Banana ~US$ 0,039)
const USD_TO_BRL_DEFAULT = 5.35; // ajustável via env USD_TO_BRL

// Ordem de preferência/fallback: Wan 2.2 SEMPRE primeiro
const ECON_CLIP_CHAIN = [CLIP_MODEL_WAN22, CLIP_MODEL_LTX_BASE, CLIP_MODEL_LTX_091];

const DEFAULT_SCENE_MODEL_EDIT = "fal-ai/nano-banana/edit";
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = CLIP_MODEL_WAN22;

// Wan 2.2: 81 frames @ 16fps = (81-1)/16 = 5,0s exatos (casa com os cortes 0-5.0s do prompt)
const WAN_FPS = 16;
const WAN_FRAMES = 81;
const WAN_MIN_FRAMES = 81;
const WAN_MAX_FRAMES = 81;
const FORMULA_CLIP_SECONDS = 5;

// ============================================================================
// BLINDAGEM ANTI-PUNIÇÃO TIKTOK SHOP — NEGATIVE PROMPT OBRIGATÓRIO (LITERAL, SEMPRE PRIMEIRO)
// ============================================================================
const NEGATIVE_PROMPT_TIKTOK_SHOP =
  "static camera, slow motion throughout, zoom-in only, text, letters, words, font, brand, logo, watermark, subtitles, gibberish, HUD, UI, timestamps, blurry face, talking, open mouth, distorted hands, extra fingers, nudity, suit and tie in kitchen, cluttered background, distortion, low resolution";

const CLIP_NEG_FIDELITY =
  "morphing product, warping, melting, deformed product, changing shape, duplicate product, extra objects, garbled text, new text appearing, engraved words, stamped logo, flicker, jitter, frozen frame, jpeg artifacts, overexposed, oversaturated";
const CLIP_NEG_HANDS =
  "deformed hands, fused fingers, missing fingers, extra limbs, dropping the product";

// Termos de negativos externos que conflitam com a montagem multi-corte (são filtrados)
const NEG_CONFLICT_RE = /zoom|\bcuts?\b|transition|close-?up|whip|\bfast\b|speed ramp|macro|camera movement|scene change/i;

const CLEAN_FRAME_CLAUSE =
  "CLEAN FRAME: no added captions, no watermark, no signage, uncluttered background.";

// Superfície limpa: proíbe a IA de "escrever" palavras inventadas na tampa/embalagem (foto-base)
const CLEAN_SURFACE_CLAUSE =
  "Clean unbranded smooth product surface: never invent, add or stamp any word, letter or logo on the product, lid or packaging; surfaces that are plain in the reference image stay perfectly plain, and only markings already present in the reference may appear, reproduced exactly.";

// ============================================================================
// ENQUADRAMENTO RESPIRADO DA FOTO-BASE (dá espaço para as órbitas reais da câmera)
// ============================================================================
const FRAMING_CLAUSE =
  "Medium shot, product centered with generous breathing room around it, smooth cinematic camera glide; the entire product stays fully inside the frame with clear margins on all sides, never cropped at the edges.";

// ZOOM DIGITAL DESLIGADO: sem Ken Burns, sem punch-in. Movimento 100% da câmera do modelo.
const MAX_PUNCH_IN = 1.0;
const DIGITAL_ZOOM_CONFIG = {
  enabled: false,
  kenBurns: false,
  maxPunchIn: MAX_PUNCH_IN,
  modo: "movimento_real_da_camera",
  transicao: "corte_seco",
};

// Escala do produto na foto-base (margem para whip-pans e órbitas sem cortar bordas)
const PRODUCT_FRAME_SCALE = 36;
const TECH_FRAME_SCALE = 34;

const WORDS_PER_SECOND_PTBR = 2.6;

// ============================================================================
// FÓRMULA DOS 108 PROMPTS CAMPEÕES — COREOGRAFIA MULTI-CORTE
// ============================================================================
const CINEMA_STYLE_HEADER =
  "Cinematic 8k vertical 9:16 commercial, 60fps, photorealistic. Rapid montage with dynamic speed ramps, snap zooms, and quick cuts every 1.2 to 1.5 seconds.";

const NATIVE_CAMERA_CLAUSE =
  "All motion comes from real physical cinematic camera movement (whip-pans, tracking glides, orbital sweeps, speed ramps); never a static camera, never a slow digital zoom-in.";

// Cortes internos cronometrados de cada clipe de 5s (usados no prompt E na timeline de Whoosh/legenda)
const INTERNAL_CUTS = {
  showcase: [
    { start: 0, end: 1.5, shot: "whip_pan_snap_zoom" },
    { start: 1.5, end: 3.2, shot: "macro_100mm_tracking" },
    { start: 3.2, end: 5.0, shot: "orbital_sweep" },
  ],
  pov: [
    { start: 0, end: 2.0, shot: "pov_hands_demo" },
    { start: 2.0, end: 3.5, shot: "proof_closeup" },
    { start: 3.5, end: 5.0, shot: "hero_hold" },
  ],
  human: [
    { start: 0, end: 2.0, shot: "lifestyle_use" },
    { start: 2.0, end: 3.5, shot: "proof_closeup" },
    { start: 3.5, end: 5.0, shot: "hero_hold" },
  ],
};

// Sotaque físico de cada estilo cinematográfico sobre a física do nicho
const STYLE_PHYSICS_ACCENT = {
  A: "with dramatic rim light and drifting sparks",
  B: "with a crystal-clear water vortex and fine spray mist",
  C: "with fresh water droplets running down the surface",
  D: "with warm cinematic haze",
  E: "with natural soft daylight",
  F: "with crisp light sweeps across the edges",
};

// Física ambiental, vestimenta POV, prova de resistência e pedestal — 13 nichos + Universal
const CINEMA_FORMULA = {
  relogios: {
    produtoEn: "wristwatch",
    fisica: [
      "glistening water droplets beading on the crystal and a fine cold mist",
      "golden sparks drifting over a thin layer of low smoke",
      "sharp light streaks sweeping across the polished case",
    ],
    vestimenta: "the cuff of a crisp white dress shirt",
    prova: "fingers flex the bracelet links while water droplets bead and roll off the crystal, proving articulation and water resistance",
    pedestal: "a dark polished black stone pedestal",
  },
  perfumaria: {
    produtoEn: "perfume bottle",
    fisica: [
      "a fine golden spray mist with shimmering particles",
      "crystal water droplets sliding down the glass",
      "soft swirling smoke and floating rose petals",
    ],
    vestimenta: "an elegant silk blouse sleeve",
    prova: "a fine mist bursts from the nozzle in a speed ramp while droplets slide down the heavy glass, proving the spray quality",
    pedestal: "a white marble pedestal with soft golden reflections",
  },
  beleza: {
    produtoEn: "skincare product",
    fisica: [
      "fresh water droplets and a gentle cool mist",
      "a silky cream swirl and floating aloe leaves",
      "soft shimmering light particles in diffused daylight",
    ],
    vestimenta: "a soft white bathrobe sleeve",
    prova: "a fingertip spreads the silky texture across the back of the hand, showing smooth fast absorption",
    pedestal: "a smooth wet stone pedestal with fresh green leaves",
  },
  eletronicos: {
    produtoEn: "electronic gadget",
    fisica: [
      "blue electric arcs tracing the edges with cool haze",
      "soft RGB light streaks reflecting on the casing",
      "floating dust particles caught in cool rim light",
    ],
    vestimenta: "a casual dark hoodie sleeve",
    prova: "fingers press the buttons with tactile clicks and a small indicator light turns on, proving solid build and responsiveness",
    pedestal: "a dark matte carbon-fiber pedestal with cool blue rim light",
  },
  suplementos: {
    produtoEn: "supplement container",
    fisica: [
      "an explosive powder burst with chalk dust in dramatic spotlights",
      "cold condensation droplets on the container",
      "golden sparks over dramatic gym spotlights",
    ],
    vestimenta: "fitted athletic training wear sleeves",
    prova: "the powder dissolves instantly in the shaker without clumps, showing a smooth creamy mix",
    pedestal: "a rugged dark concrete gym block",
  },
  casa: {
    produtoEn: "kitchen utility tool",
    fisica: [
      "fine water splashes and fresh rising steam",
      "fresh herbs and droplets flying in bright daylight",
      "warm sunlight beams across the countertop",
    ],
    vestimenta: "a casual cotton apron over a light t-shirt",
    prova: "the tool cuts cleanly through fresh ingredients and rinses spotless under running water, proving sturdiness",
    pedestal: "a clean light wood board on a bright kitchen countertop",
  },
  oculos: {
    produtoEn: "pair of sunglasses",
    fisica: [
      "sharp sunlight flares sweeping across the lenses",
      "icy cool mist drifting past the frame",
      "summer water droplets sparkling on the lenses",
    ],
    vestimenta: "a casual linen shirt sleeve",
    prova: "fingers gently flex the temples and the hinge snaps back firmly, proving flexibility",
    pedestal: "a sunlit white stone ledge",
  },
  calcados: {
    produtoEn: "sneaker",
    fisica: [
      "dust particles and soft smoke bursting around the sole",
      "rain droplets splashing on wet concrete",
      "golden hour light streaks across the upper",
    ],
    vestimenta: "casual streetwear with denim jeans",
    prova: "hands bend the sole and press the cushioned insole, showing flexibility and rebound",
    pedestal: "a raw concrete block",
  },
  moda: {
    produtoEn: "garment",
    fisica: [
      "soft floating fabric fibers in warm light rays",
      "a gentle breeze rippling the fabric",
      "warm boutique bokeh lights",
    ],
    vestimenta: "the sleeves of a neutral minimal outfit",
    prova: "hands stretch the fabric and it snaps back to shape, showing the clean stitched seams",
    pedestal: "a minimal display stand on a soft beige set",
  },
  bolsas: {
    produtoEn: "fashion accessory",
    fisica: [
      "golden sparkles and soft glints dancing in the air",
      "soft velvet light with floating dust shimmer",
      "warm spotlight beams across polished hardware",
    ],
    vestimenta: "an elegant blouse sleeve with a delicate manicure",
    prova: "fingers flex the strap and click the clasp shut, showing durable hardware and stitching",
    pedestal: "a velvet display pedestal",
  },
  automotivo: {
    produtoEn: "car accessory",
    fisica: [
      "electric sparks and dramatic swirling smoke",
      "water droplets beading under cool garage lights",
      "sunlight streaking through the windshield",
    ],
    vestimenta: "a casual jacket sleeve",
    prova: "hands tug the mounted accessory firmly and it stays locked in place, proving stability",
    pedestal: "a glossy dark display platform in a premium garage",
  },
  pet: {
    produtoEn: "pet product",
    fisica: [
      "soft floating light particles in warm daylight",
      "fluffy fur strands floating in sunbeams",
      "fresh grass droplets sparkling in the backyard",
    ],
    vestimenta: "a cozy casual hoodie sleeve",
    prova: "hands stretch and tug the material, showing it resists bites and pulls",
    pedestal: "a soft cozy rug in a bright living room",
  },
  brinquedos: {
    produtoEn: "toy",
    fisica: [
      "colorful confetti particles and playful sparkles",
      "bright sunlight beams with floating bubbles",
      "rainbow light glints across glossy parts",
    ],
    vestimenta: "colorful casual clothes",
    prova: "hands press and twist the pieces, showing sturdy joints and smooth burr-free edges",
    pedestal: "a colorful play mat platform",
  },
  universal: {
    produtoEn: "product",
    fisica: [
      "golden sparks and subtle smoke",
      "fresh water droplets and soft mist",
      "sharp light streaks across the surface",
    ],
    vestimenta: "a casual plain t-shirt sleeve",
    prova: "fingers press and rotate the product, showing solid construction and fine finish",
    pedestal: "a clean seamless gradient pedestal",
  },
};

// ============================================================================
// OS 6 ESTILOS CINEMATOGRÁFICOS (extraídos dos vídeos campeões)
// ============================================================================
const CINEMATIC_STYLE_IDS = ["A", "B", "C", "D", "E", "F"];

const CINEMATIC_STYLES = {
  A: {
    id: "A",
    nome: "Estúdio Épico & Elementos",
    descricao:
      "Pedestal de fibra de carbono/rocha escura ou flutuando, física dramática (faíscas, raios, névoa, fumaça), órbita 3/4 com foco no detalhe.",
  },
  B: {
    id: "B",
    nome: "Espiral Líquida & Botânico",
    descricao:
      "Vórtice de água cristalina em espiral, gotículas no frasco, ingredientes/pétalas flutuando e névoa de spray com brilho dourado/arco-íris.",
  },
  C: {
    id: "C",
    nome: "Prova de Resistência & Material",
    descricao: "Gotas/chuva escorrendo, secagem com flanela preta de microfibra, mãos dobrando/flexionando o material.",
  },
  D: {
    id: "D",
    nome: "Unboxing & Lote de Estoque",
    descricao: "Mãos abrindo caixa/estojo premium (ou lote no galpão), retirando proteção e trazendo o produto à câmera.",
  },
  E: {
    id: "E",
    nome: "POV Uso Real (Apenas Mãos/Pulso)",
    descricao: "3 gestos rápidos no ambiente exato do nicho, apenas mãos/pulso em primeiro plano.",
  },
  F: {
    id: "F",
    nome: "Vitrine Multi-Ângulos & Impacto Rápido",
    descricao: "Cortes de 1,2s a 1,8s: whip-pan, macro 100mm, órbita e hero hold com CTA.",
  },
};

const STYLE_SURFACES = {
  A: "standing on a dark carbon-fiber pedestal (or dark volcanic rock), or floating just above it",
  B: "standing on a wet glossy surface at the center of a crystal-clear water vortex",
  C: "standing on a dark matte surface wet with fresh water droplets",
  F: "standing on a clean seamless gradient plinth seen from a heroic low frontal angle",
};

// ============================================================================
// MATRIZ DOS 13 NICHOS + UNIVERSAL
// keywords: termos normalizados (sem acento); multi-palavra pesa mais (mais específico)
// contexto: termos de contexto dominante (peso 3) — ex: "carro" vence "perfume"
// ============================================================================
const NICHE_MATRIX = {
  relogios: {
    id: "relogios", ordem: 1, nome: "Relógios", legacyCat: "watch", generico: "esse relógio",
    keywords: ["relogio", "watch", "smartwatch", "cronografo", "chronograph", "smartband", "mi band", "relogio inteligente", "relogio digital", "relogio analogico", "pulseira de relogio", "relogio masculino", "relogio feminino"],
    contexto: [], fracos: ["pulso", "mostrador"],
    estilos: ["A", "F", "C", "E"],
    cenarios: [
      "a dark luxury studio with polished black stone surfaces and warm golden bokeh",
      "a night rooftop terrace with soft amber city-light bokeh",
      "a premium watch boutique display with dark wood and brass accents",
    ],
    efeitos: "golden sparks and bright glints drifting through the air over a thin layer of low smoke",
    botanicos: "",
    maos: "the wrist rotates to show the dial, fingers close the clasp, the thumb presses the crown",
    ambienteMaos: "a dark premium desk with warm side light",
    flex: "and fingers flex the bracelet links to show their articulation",
    macroPadrao: "ponteiros, índices do mostrador e borda polida",
    macroEn: "the dial hands, indices and polished bezel edges",
    guardaRoupa: "a fitted plain black crew-neck t-shirt",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Luxury Dark Trap", lyria: "Dark luxury cinematic trap beat, deep 808 sub bass, crisp hi-hats, ticking clock percussion, epic risers, 120 BPM, premium watch commercial, instrumental" },
    voz: { gender: "male", minimax: "Deep_Voice_Man", eleven: "Brian", voiceKey: "m25_mm_grave" },
    roteiro: {
      hooks: ["Relógio que parece de brinquedo? Nunca mais.", "Olha o brilho desse relógio no pulso."],
      provas: [
        "Caixa metálica com acabamento polido que reflete a luz de verdade.",
        "O fecho trava firme no pulso e não abre sozinho.",
        "Ponteiros nítidos, leitura fácil de dia e de noite.",
        "Combina com camiseta, roupa social ou de academia.",
      ],
    },
  },
  perfumaria: {
    id: "perfumaria", ordem: 2, nome: "Perfumaria", legacyCat: "perfume", generico: "esse perfume",
    keywords: ["perfume", "parfum", "fragrancia", "colonia", "deo colonia", "eau de parfum", "eau de toilette", "body splash", "body mist", "edp", "edt", "extrait de parfum", "perfume importado", "perfume arabe", "decant"],
    contexto: [], fracos: ["borrifador", "notas olfativas"],
    estilos: ["B", "A", "F", "E"],
    cenarios: [
      "a marble vanity with soft golden morning light",
      "a luxury perfume atelier with glass shelves and warm bokeh",
      "a dreamy floral garden at golden hour with soft haze",
    ],
    efeitos: "a fine golden mist and soft swirling smoke with shimmering light particles",
    botanicos: "rose petals, citrus slices and jasmine flowers",
    maos: "fingers remove the cap, press the nozzle releasing a fine mist onto the inner wrist, then lift the wrist toward the camera",
    ambienteMaos: "a marble vanity with soft morning light",
    flex: "",
    macroPadrao: "gotículas no vidro do frasco e tampa",
    macroEn: "the water droplets on the glass bottle and the sculpted cap",
    guardaRoupa: "an elegant silk blouse",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Sensual Deep House", lyria: "Sensual elegant deep house, airy pads, wordless vocal textures, shimmering chimes, 118 BPM, luxury fragrance commercial, instrumental" },
    voz: { gender: "female", minimax: "Wise_Woman", eleven: "Charlotte", voiceKey: "f27_mm_elegante" },
    roteiro: {
      hooks: ["Todo mundo vai perguntar qual é seu perfume.", "Perfume que some em uma hora? Esquece."],
      provas: [
        "Fixação que acompanha você do trabalho até a noite.",
        "Borrifada fina e uniforme, sem desperdício.",
        "Frasco elegante que fica lindo na penteadeira.",
        "Notas marcantes que deixam rastro por onde você passa.",
      ],
    },
  },
  beleza: {
    id: "beleza", ordem: 3, nome: "Beleza & Skincare", legacyCat: "beauty", generico: "esse produto",
    keywords: ["serum", "creme", "hidratante", "protetor solar", "skincare", "skin care", "maquiagem", "makeup", "batom", "base liquida", "rimel", "mascara de cilios", "sabonete facial", "acido hialuronico", "niacinamida", "retinol", "shampoo", "condicionador", "oleo capilar", "mascara capilar", "esmalte", "delineador", "corretivo", "blush", "po compacto", "gloss", "lip gloss", "tonico facial", "agua micelar", "esfoliante", "mascara facial", "cilios postiços", "chapinha", "prancha de cabelo", "secador de cabelo", "escova secadora", "modelador de cachos", "creme facial", "creme corporal", "dermaroller", "gua sha"],
    contexto: [], fracos: ["pele", "facial", "capilar", "cabelo", "vitamina c"],
    estilos: ["B", "E", "F", "C"],
    cenarios: [
      "a clean white bathroom counter with soft diffused daylight",
      "a pastel spa setting with smooth stones and fresh leaves",
      "a bright minimal vanity with a round mirror and soft glow",
    ],
    efeitos: "soft shimmering light particles and a gentle mist",
    botanicos: "aloe leaves, green botanical leaves and delicate petals",
    maos: "fingers open the jar, scoop a little cream, and spread it smoothly on the back of the hand",
    ambienteMaos: "a clean white bathroom counter with soft daylight",
    flex: "",
    macroPadrao: "textura do creme e gotículas na embalagem",
    macroEn: "the silky product texture and fresh droplets on the packaging",
    guardaRoupa: "a soft white bathrobe",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Fresh Bright Pop", lyria: "Fresh bright pop with soft plucks, clean claps, sparkling bells, uplifting and airy, 112 BPM, skincare commercial, instrumental" },
    voz: { gender: "female", minimax: "Lively_Girl", eleven: "Jessica", voiceKey: "f25_mm_vibrante" },
    roteiro: {
      hooks: ["Pele ressecada tem solução, e cabe na mão.", "Para de gastar com creme que não funciona."],
      provas: [
        "Textura leve que absorve rápido e não deixa a pele oleosa.",
        "Sensação de hidratação já na primeira aplicação.",
        "Embalagem prática para levar na bolsa.",
        "Pele com viço e aparência saudável todos os dias.",
      ],
    },
  },
  eletronicos: {
    id: "eletronicos", ordem: 4, nome: "Eletrônicos, Tech & Áudio", legacyCat: "tech", generico: "esse gadget",
    keywords: ["fone", "fone de ouvido", "earbud", "earbuds", "earphone", "headphone", "headset", "airpods", "tws", "caixa de som", "speaker", "carregador", "carregador portatil", "powerbank", "power bank", "cabo usb", "mouse", "teclado", "keyboard", "webcam", "camera", "microfone", "ring light", "tablet", "celular", "smartphone", "notebook", "projetor", "drone", "console", "joystick", "controle gamer", "gamer", "oculos vr", "realidade virtual", "pendrive", "ssd", "roteador", "echo dot", "smart tv", "tv box", "hub usb", "lampada inteligente", "mini camera", "camera de seguranca", "gadget", "eletronico"],
    contexto: [], fracos: ["bluetooth", "usb", "led", "bateria", "vr", "wireless"],
    estilos: ["A", "D", "F", "E"],
    cenarios: [
      "a modern desk setup with soft RGB glow and dark matte surfaces",
      "a futuristic dark studio with cool blue rim lights",
      "a clean minimal workspace with concrete textures and soft daylight",
    ],
    efeitos: "blue electric arcs and crackling lightning tracing the edges, with light cool haze",
    botanicos: "",
    maos: "fingers open the case, take out the device, and press its button as a small indicator light turns on",
    ambienteMaos: "a modern desk setup with soft RGB glow",
    flex: "",
    macroPadrao: "conectores, grade do alto-falante e acabamento da carcaça",
    macroEn: "the connectors, speaker grille and the casing finish",
    guardaRoupa: "a casual dark hoodie",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Futuristic Synthwave", lyria: "Futuristic electronic synthwave with punchy drums, glitch risers, deep pulsing bass, 125 BPM, tech gadget commercial, instrumental" },
    voz: { gender: "male", minimax: "Casual_Guy", eleven: "Liam", voiceKey: "m26_mm_casual" },
    roteiro: {
      hooks: ["Esse gadget resolveu meu problema diário.", "Chega de fio embolado e bateria fraca."],
      provas: [
        "Conecta em segundos, sem complicação.",
        "Bateria que aguenta a sua rotina inteira.",
        "Acabamento firme, leve e cabe no bolso.",
        "Desempenho de produto caro por um preço justo.",
      ],
    },
  },
  suplementos: {
    id: "suplementos", ordem: 5, nome: "Suplementos & Fitness", legacyCat: "supplement", generico: "esse suplemento",
    keywords: ["whey", "whey protein", "creatina", "creatine", "suplemento", "pre treino", "preworkout", "pre workout", "glutamina", "bcaa", "termogenico", "hipercalorico", "albumina", "colageno", "multivitaminico", "omega 3", "proteina", "barra de proteina", "coqueteleira", "shaker", "halter", "dumbbell", "kettlebell", "elastico de treino", "faixa elastica", "corda de pular", "luva de academia", "tapete de yoga", "roda abdominal", "caneleira", "fitness", "academia", "garrafa academia"],
    contexto: [], fracos: ["vitamina", "capsula", "treino", "musculacao", "dose"],
    estilos: ["A", "B", "E", "F"],
    cenarios: [
      "a dark modern gym with dramatic spotlights and chalk dust in the air",
      "a bright functional training studio with rubber floor and natural light",
      "an outdoor sunrise running track with warm golden light",
    ],
    efeitos: "explosive powder particles bursting in the air with golden sparks",
    botanicos: "fresh berries, banana slices and mint leaves",
    maos: "a hand opens the lid, scoops one measure of powder into the shaker, then shakes it firmly",
    ambienteMaos: "a gym bench next to a shaker bottle and dumbbells",
    flex: "",
    macroPadrao: "textura do pó e tampa do pote",
    macroEn: "the fine powder texture and the container lid",
    guardaRoupa: "fitted athletic gym wear",
    proibeTerno: true, maosPrioritarias: false,
    trilha: { estilo: "Gym Phonk", lyria: "Aggressive gym phonk hard trap, distorted 808, heavy kick, cowbell, high energy, 140 BPM, workout commercial, instrumental" },
    voz: { gender: "male", minimax: "Determined_Man", eleven: "Eric", voiceKey: "m27_mm_determinado" },
    roteiro: {
      hooks: ["Treina pesado e não vê resultado? Escuta.", "Esse pote não pode faltar no seu treino."],
      provas: [
        "Dissolve fácil, sem empelotar na coqueteleira.",
        "Feito para quem leva o treino a sério, todo dia.",
        "Rende muitas doses e cabe na sua rotina.",
        "Sabor gostoso que dá vontade de tomar.",
      ],
    },
  },
  casa: {
    id: "casa", ordem: 6, nome: "Casa, Cozinha & Utilidades", legacyCat: "home", generico: "esse utensílio",
    keywords: ["cozinha", "panela", "frigideira", "faca", "jogo de facas", "tabua de corte", "utensilio", "organizador", "porta tempero", "triturador", "mini processador", "processador de alimentos", "liquidificador", "air fryer", "airfryer", "cafeteira", "garrafa termica", "pote hermetico", "escorredor", "mop", "vassoura", "rodo", "escova de limpeza", "luminaria", "abajur", "cortina", "almofada", "travesseiro", "jogo de cama", "lencol", "toalha", "porta escova", "cabide", "prateleira", "decoracao", "vela aromatica", "difusor de aromas", "umidificador", "dispenser", "cortador de legumes", "ralador", "abridor", "mixer", "batedor", "forma de silicone", "assadeira", "caneca", "relogio de parede", "despertador", "ventilador", "aspirador de po", "robo aspirador", "fatiador", "espremedor", "lixeira", "varal"],
    contexto: [], fracos: ["pote", "copo", "tapete", "limpeza", "banheiro", "tempero", "lampada"],
    estilos: ["E", "F", "C", "D"],
    cenarios: [
      "a bright modern kitchen countertop with fresh vegetables and herbs",
      "a cozy organized living room with natural daylight",
      "a clean white laundry and utility area with soft light",
    ],
    efeitos: "fine water splashes and fresh steam rising softly",
    botanicos: "fresh herbs, cherry tomatoes and lemon slices",
    maos: "hands place fresh ingredients, use the tool to chop the herbs, and show the clean result",
    ambienteMaos: "a bright kitchen countertop with fresh vegetables",
    flex: "",
    macroPadrao: "lâminas de inox e encaixes",
    macroEn: "the stainless steel blades and the fitting joints",
    guardaRoupa: "a casual cotton apron over a light t-shirt",
    proibeTerno: true, maosPrioritarias: true,
    trilha: { estilo: "Happy Acoustic Pop", lyria: "Happy upbeat acoustic pop with ukulele, claps and light percussion, cheerful, 110 BPM, kitchen home commercial, instrumental" },
    voz: { gender: "female", minimax: "Lively_Girl", eleven: "Sarah", voiceKey: "f25_mm_vibrante" },
    roteiro: {
      hooks: ["Ninguém me contou que isso existia.", "Isso economiza meu tempo na cozinha."],
      provas: [
        "Material resistente e fácil de lavar.",
        "Deixa o preparo muito mais rápido.",
        "Ocupa pouco espaço e deixa tudo organizado.",
        "Uso simples, até quem não cozinha consegue.",
      ],
    },
  },
  oculos: {
    id: "oculos", ordem: 7, nome: "Óculos", legacyCat: "sunglasses", generico: "esse óculos",
    keywords: ["oculos", "oculos de sol", "sunglasses", "eyewear", "armacao", "armacao de oculos", "lente polarizada", "polarizado", "oculos de grau", "oculos aviador", "oculos redondo", "oculos espelhado"],
    contexto: [], fracos: ["lente", "haste"],
    estilos: ["F", "A", "E", "C"],
    cenarios: [
      "a sunny beachfront café terrace with bright summer light",
      "a sleek urban street at golden hour with warm lens flares",
      "a minimal eyewear boutique with glossy white shelves",
    ],
    efeitos: "icy mist and sharp light flares sweeping across the lenses",
    botanicos: "",
    maos: "fingers unfold the temples, tilt the lenses toward the light, and fold them back with a click",
    ambienteMaos: "a sunny outdoor café table",
    flex: "and fingers gently flex the temples to show their flexibility",
    macroPadrao: "dobradiça e reflexo das lentes",
    macroEn: "the hinge and the reflections on the lenses",
    guardaRoupa: "a casual linen shirt",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Tropical House", lyria: "Sunny summer tropical house, bright guitar plucks, marimba, warm bass, 115 BPM, eyewear commercial, instrumental" },
    voz: { gender: "male", minimax: "Casual_Guy", eleven: "Will", voiceKey: "m26_mm_casual" },
    roteiro: {
      hooks: ["Sol forte nos olhos? Isso resolve.", "Óculos que valoriza qualquer rosto."],
      provas: [
        "Armação leve que não aperta atrás da orelha.",
        "Lentes que reduzem o brilho e deixam a visão confortável.",
        "Dobradiça firme que abre e fecha sem folga.",
        "Visual de grife para usar todo dia.",
      ],
    },
  },
  calcados: {
    id: "calcados", ordem: 8, nome: "Calçados", legacyCat: "footwear", generico: "esse tênis",
    keywords: ["tenis", "tenis de corrida", "sapato", "sapatenis", "sandalia", "chinelo", "bota", "sneaker", "rasteirinha", "scarpin", "mocassim", "papete", "crocs", "slide", "palmilha", "calcado", "tenis masculino", "tenis feminino", "salto alto", "coturno", "babuche"],
    contexto: [], fracos: ["solado", "cadarco", "salto"],
    estilos: ["C", "F", "E", "A"],
    cenarios: [
      "an urban concrete street with soft evening light",
      "a clean wooden floor next to a minimal bench",
      "a running track with morning sunlight",
    ],
    efeitos: "dust particles and soft smoke bursts around the sole",
    botanicos: "",
    maos: "hands bend the sole, press the cushioned insole with the thumb, and tighten the laces",
    ambienteMaos: "a clean wooden floor next to a bench",
    flex: "and hands bend the sole to show its flexibility",
    macroPadrao: "costura e solado",
    macroEn: "the stitching and the sole tread pattern",
    guardaRoupa: "casual streetwear with jeans",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Urban Hip Hop", lyria: "Urban hip hop groove with punchy boom bap drums, deep bass, street vibe, 95 BPM, sneaker commercial, instrumental" },
    voz: { gender: "male", minimax: "Casual_Guy", eleven: "Chris", voiceKey: "m26_mm_casual" },
    roteiro: {
      hooks: ["Pé doendo no fim do dia? Olha isso.", "O tênis que combina com tudo chegou."],
      provas: [
        "Solado macio que amortece cada passo.",
        "Costura reforçada e material que não descasca.",
        "Leve no pé, dá pra usar o dia inteiro.",
        "Bonito do treino ao passeio.",
      ],
    },
  },
  moda: {
    id: "moda", ordem: 9, nome: "Moda & Vestuário", legacyCat: "fashion", generico: "essa peça",
    keywords: ["vestido", "camiseta", "camisa", "blusa", "calca", "short", "saia", "jaqueta", "moletom", "cropped", "legging", "conjunto", "lingerie", "sutia", "calcinha", "cueca", "pijama", "biquini", "maio", "moda praia", "jeans", "blazer", "terno", "roupa", "camisa polo", "regata", "macacao", "meia", "bone", "chapeu", "cachecol", "body feminino", "kimono", "cardigan", "sueter", "bermuda", "moda feminina", "moda masculina", "roupa infantil"],
    contexto: [], fracos: ["tecido", "algodao", "polo", "tamanho"],
    estilos: ["E", "C", "F", "D"],
    cenarios: [
      "a bright sewing atelier with a dress form mannequin and fabric rolls",
      "a minimal fashion studio with a soft beige backdrop",
      "a stylish boutique fitting area with warm light",
    ],
    efeitos: "soft floating fabric fibers and gentle light rays",
    botanicos: "",
    maos: "hands stretch the fabric, smooth it over the mannequin, and show the stitched seam",
    ambienteMaos: "a sewing atelier with a dress form mannequin",
    flex: "and hands stretch the fabric to show it returns to shape",
    macroPadrao: "trama do tecido e costura",
    macroEn: "the fabric weave and the seam stitching",
    guardaRoupa: "the featured garment itself",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Fashion Runway House", lyria: "Stylish fashion runway house, groovy bassline, crisp claps, confident, 122 BPM, fashion commercial, instrumental" },
    voz: { gender: "female", minimax: "Exuberant_Girl", eleven: "Aria", voiceKey: "f29_mm_exuberante" },
    roteiro: {
      hooks: ["Olha o caimento desse tecido.", "Essa peça veste bem em qualquer corpo."],
      provas: [
        "Tecido macio que não amassa fácil.",
        "Costura caprichada, acabamento de loja de shopping.",
        "Estica, volta ao lugar e não perde a forma.",
        "Combina com tudo do seu guarda-roupa.",
      ],
    },
  },
  bolsas: {
    id: "bolsas", ordem: 10, nome: "Bolsas, Carteiras & Joias", legacyCat: "bags", generico: "essa peça",
    keywords: ["bolsa", "bolsa feminina", "carteira", "mochila", "necessaire", "clutch", "pochete", "porta cartao", "porta documentos", "mala", "mala de viagem", "joia", "colar", "brinco", "anel", "corrente", "pingente", "tornozeleira", "semijoia", "folheado", "banhado a ouro", "prata 925", "bijuteria", "cinto", "alianca", "bolsa transversal", "bolsa de couro"],
    contexto: [], fracos: ["pulseira", "ouro", "prata", "couro"],
    estilos: ["D", "F", "A", "E"],
    cenarios: [
      "a glossy luxury boutique counter with warm spotlights",
      "a velvet jewelry display with soft golden bokeh",
      "an elegant marble table with fresh flowers and soft daylight",
    ],
    efeitos: "golden sparkles and soft glints dancing in the air",
    botanicos: "",
    maos: "fingers open the clasp, show the inner compartments, and close it smoothly",
    ambienteMaos: "a glossy boutique counter",
    flex: "and fingers flex the strap to show the material quality",
    macroPadrao: "ferragens, fecho e costura",
    macroEn: "the metal hardware, the clasp and the stitching",
    guardaRoupa: "an elegant casual outfit",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Glamour Pop", lyria: "Elegant glamorous pop with piano and lush strings, sparkling chimes, 108 BPM, luxury accessories commercial, instrumental" },
    voz: { gender: "female", minimax: "Wise_Woman", eleven: "Charlotte", voiceKey: "f27_mm_elegante" },
    roteiro: {
      hooks: ["Esse detalhe todo mundo nota.", "Essa peça transforma qualquer look."],
      provas: [
        "Acabamento brilhante e ferragens firmes.",
        "Espaço organizado para tudo que você precisa.",
        "Material resistente que mantém a forma.",
        "Presente perfeito, chega pronto para impressionar.",
      ],
    },
  },
  automotivo: {
    id: "automotivo", ordem: 11, nome: "Automotivo", legacyCat: "auto", generico: "esse acessório",
    keywords: ["suporte veicular", "suporte de celular para carro", "aspirador automotivo", "capa de banco", "tapete automotivo", "som automotivo", "camera de re", "farol", "led automotivo", "cera automotiva", "shampoo automotivo", "lava carro", "pneu", "calota", "retrovisor", "multimidia", "central multimidia", "carregador veicular", "aromatizador de carro", "perfume para carro", "capa de volante", "organizador de porta malas", "compressor de ar", "macaco hidraulico", "kit lavagem automotiva", "polidor", "insulfilm", "dashcam", "transmissor fm"],
    contexto: ["carro", "automotivo", "automotiva", "veicular", "veiculo", "moto", "motocicleta", "painel do carro", "volante"],
    fracos: ["painel", "porta copo"],
    estilos: ["E", "A", "F", "C"],
    cenarios: [
      "a modern car interior with a sleek dashboard and soft daylight through the windshield",
      "a dark premium garage with dramatic spotlights and a glossy car",
      "a car wash bay with water droplets and cool lighting",
    ],
    efeitos: "electric sparks and dramatic swirling smoke",
    botanicos: "",
    maos: "hands align the accessory on the dashboard, press it to lock in place, and tap it to show it is firm",
    ambienteMaos: "a modern car interior dashboard",
    flex: "",
    macroPadrao: "encaixe e trava de fixação",
    macroEn: "the mounting clamp and the locking mechanism",
    guardaRoupa: "a casual jacket with jeans",
    proibeTerno: true, maosPrioritarias: true,
    trilha: { estilo: "Driving Electro Rock", lyria: "Driving electronic rock with powerful drums, gritty engine-like bass, energetic guitar riffs, 128 BPM, automotive commercial, instrumental" },
    voz: { gender: "male", minimax: "Imposing_Manner", eleven: "Roger", voiceKey: "m29_mm_imponente" },
    roteiro: {
      hooks: ["Seu carro merece isso aqui.", "Instalei em segundos e mudou meu carro."],
      provas: [
        "Encaixe firme que não solta nem em buraco.",
        "Instalação simples, sem ferramenta.",
        "Material resistente ao calor do painel.",
        "Deixa o carro mais prático e organizado.",
      ],
    },
  },
  pet: {
    id: "pet", ordem: 12, nome: "Pet", legacyCat: "pet", generico: "esse produto",
    keywords: ["coleira", "comedouro", "bebedouro", "arranhador", "caminha pet", "cama pet", "racao", "petisco", "areia sanitaria", "tapete higienico", "brinquedo pet", "brinquedo para cachorro", "brinquedo para gato", "escova pet", "peitoral", "aquario", "casinha de cachorro", "fonte para gato", "tosador", "roupa pet", "guia retratil", "caixa de transporte"],
    contexto: ["pet", "cachorro", "cao", "caes", "gato", "felino", "canino", "filhote", "dog", "cat"],
    fracos: ["guia", "passaro", "pelo"],
    estilos: ["E", "D", "F", "C"],
    cenarios: [
      "a cozy bright living room floor with a happy dog nearby",
      "a sunny backyard lawn with soft natural light",
      "a clean modern home corner with a cat bed and soft daylight",
    ],
    efeitos: "soft floating light particles",
    botanicos: "",
    maos: "hands place the item on the floor, a playful pet paw touches it, and a hand gently pets the animal",
    ambienteMaos: "a cozy living room floor with a happy dog nearby",
    flex: "and hands stretch the material to show it resists bites",
    macroPadrao: "textura do material e costura reforçada",
    macroEn: "the material texture and the reinforced stitching",
    guardaRoupa: "a cozy casual hoodie",
    proibeTerno: true, maosPrioritarias: true,
    trilha: { estilo: "Cute Playful Pop", lyria: "Cute playful bouncy pop, pizzicato strings, whistles, marimba, warm and happy, 115 BPM, pet product commercial, instrumental" },
    voz: { gender: "female", minimax: "Sweet_Girl_2", eleven: "Lily", voiceKey: "f30_mm_doce" },
    roteiro: {
      hooks: ["Seu pet vai amar isso aqui.", "Olha a reação dele quando viu."],
      provas: [
        "Material resistente às mordidas.",
        "Fácil de limpar, sem pelo grudado.",
        "Conforto que ele sente na hora.",
        "Acaba com o tédio dele dentro de casa.",
      ],
    },
  },
  brinquedos: {
    id: "brinquedos", ordem: 13, nome: "Brinquedos", legacyCat: "toys", generico: "esse brinquedo",
    keywords: ["brinquedo", "boneca", "boneco", "lego", "blocos de montar", "pelucia", "quebra cabeca", "jogo de tabuleiro", "massinha", "slime", "fidget", "pop it", "carrinho de controle remoto", "drone infantil", "kit cientifico", "brinquedo educativo", "montessori", "pista de carrinho", "cubo magico", "brinquedo infantil", "action figure", "boneco articulado"],
    contexto: [], fracos: ["infantil", "crianca", "criancas", "bebe", "educativo", "carrinho"],
    estilos: ["D", "E", "F", "A"],
    cenarios: [
      "a colorful bright kids playroom with soft daylight",
      "a cheerful play mat area with pastel toys softly blurred",
      "a sunny living room floor with cushions and warm light",
    ],
    efeitos: "colorful confetti particles and playful sparkles",
    botanicos: "",
    maos: "hands assemble two pieces, press a button or spin a part, and present the toy to the camera",
    ambienteMaos: "a colorful kids playroom table",
    flex: "",
    macroPadrao: "encaixes das peças e acabamento sem rebarbas",
    macroEn: "the piece joints and the smooth burr-free finish",
    guardaRoupa: "colorful casual clothes",
    proibeTerno: true, maosPrioritarias: true,
    trilha: { estilo: "Joyful Cartoon Pop", lyria: "Joyful cartoon-like playful pop, xylophone, claps, bouncy bass, 120 BPM, toy commercial, instrumental" },
    voz: { gender: "female", minimax: "Exuberant_Girl", eleven: "Matilda", voiceKey: "f29_mm_exuberante" },
    roteiro: {
      hooks: ["As crianças não largam esse brinquedo.", "Adeus tela, olá diversão de verdade."],
      provas: [
        "Peças resistentes que aguentam a brincadeira.",
        "Estimula a criatividade e a coordenação.",
        "Cores vivas e acabamento sem rebarbas.",
        "Presente que encanta logo na caixa.",
      ],
    },
  },
  universal: {
    id: "universal", ordem: 14, nome: "Universal", legacyCat: "universal", generico: "esse produto",
    keywords: [], contexto: [], fracos: [],
    estilos: ["F", "A", "D", "E"],
    cenarios: [
      "a clean premium studio with soft gradient backdrop and gentle bokeh",
      "a bright modern tabletop with natural daylight",
      "a dark elegant studio with warm rim light",
    ],
    efeitos: "golden sparks and subtle smoke",
    botanicos: "fresh green leaves and soft petals",
    maos: "hands pick up the product, rotate it to show the details, and place it back",
    ambienteMaos: "a clean bright tabletop",
    flex: "",
    macroPadrao: "textura da superfície e acabamento das bordas",
    macroEn: "the surface texture and the edge finish",
    guardaRoupa: "a casual plain t-shirt",
    proibeTerno: false, maosPrioritarias: false,
    trilha: { estilo: "Upbeat Commercial Pop", lyria: "Upbeat energetic modern commercial pop with punchy drums, bright synths, 118 BPM, product commercial, instrumental" },
    voz: { gender: "male", minimax: "Deep_Voice_Man", eleven: "Roger", voiceKey: "m25_mm_grave" },
    roteiro: {
      hooks: ["Você precisa ver isso aqui.", "Comprei, testei e me surpreendi."],
      provas: [
        "Acabamento caprichado que você sente na mão.",
        "Prático para usar todo dia.",
        "Resistente e bem feito em cada detalhe.",
        "Custo-benefício que vale cada centavo.",
      ],
    },
  },
};

// Desempate: nichos mais específicos primeiro
const NICHE_TIEBREAK = [
  "pet", "automotivo", "relogios", "perfumaria", "oculos", "calcados", "suplementos",
  "beleza", "eletronicos", "bolsas", "brinquedos", "moda", "casa", "universal",
];

const UNIVERSAL_CTAS = [
  "Toca na sacolinha laranja aqui embaixo e garante o seu.",
  "Clica no carrinho aqui embaixo antes que o estoque acabe.",
  "Corre na sacolinha aqui embaixo, esse preço não volta.",
];

const UNIVERSAL_BRIDGES = [
  "E o preço está bem abaixo do que você imagina.",
  "Mas corre, porque esse lote está saindo rápido.",
];

// Aliases de nicho (ids, rótulos, códigos legados e números da matriz)
const NICHE_ALIASES = (() => {
  const map = {};
  const put = (k, id) => { map[normalizeTxt(k)] = id; };
  for (const n of Object.values(NICHE_MATRIX)) {
    put(n.id, n.id);
    put(n.nome, n.id);
    put(String(n.ordem), n.id);
    put(n.legacyCat, n.id);
  }
  const legacy = {
    watch: "relogios", watches: "relogios", relogio: "relogios", smartwatch: "relogios",
    perfume: "perfumaria", fragrance: "perfumaria",
    beauty: "beleza", skincare: "beleza", cosmetics: "beleza", makeup: "beleza", hair: "beleza",
    tech: "eletronicos", audio: "eletronicos", vr: "eletronicos", electronics: "eletronicos", gadget: "eletronicos", eletronicos: "eletronicos",
    supplement: "suplementos", supplements: "suplementos", fitness: "suplementos", gym: "suplementos",
    home: "casa", kitchen: "casa", cozinha: "casa", utilidades: "casa", household: "casa",
    sunglasses: "oculos", glasses: "oculos", eyewear: "oculos",
    footwear: "calcados", shoes: "calcados", sneakers: "calcados",
    fashion: "moda", women_fashion: "moda", men_fashion: "moda", clothing: "moda", apparel: "moda",
    bags: "bolsas", jewelry: "bolsas", accessories: "bolsas", wallet: "bolsas", joias: "bolsas",
    auto: "automotivo", automotive: "automotivo", car: "automotivo",
    pets: "pet", dog: "pet", cat: "pet",
    toys: "brinquedos", toy: "brinquedos", kids: "brinquedos",
    universal: "universal", universal_pro: "universal", "universal pro": "universal", general: "universal", generic: "universal",
  };
  for (const [k, v] of Object.entries(legacy)) put(k, v);
  return map;
})();

// Cláusula afirmativa de lente desobstruída nas cenas humanas (foto-base)
const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

// Foto-base de produto: plano médio, produto ~36% do quadro (espaço para whip-pan e órbita reais)
const PRODUCT_SCENE_SOLO_PREFIX =
  `SOLO PRODUCT HERO SHOT (VERTICAL 9:16): medium shot, the single product from Reference Image 1 centered with generous breathing room around it, occupying about ${PRODUCT_FRAME_SCALE}% of the frame width, fully visible with wide clear margins above, below and on both sides, never touching the frame edges, standing on a matte studio plinth inside a rich full-bleed commercial environment that fills all four corners with soft depth-of-field background.`;

const PRODUCT_SCENE_CENTERPIECE_LOCK =
  "FIDELITY LOCK: exact original shape, proportions, colors and materials identical to Reference Image 1; clean unbranded smooth product surface with no invented words, letters or logos, plain surfaces stay plain; sharp focus on the product, soft even key light with a gentle rim light.";

const TECH_SCENE_SOLO_PREFIX =
  `SOLO HARDWARE HERO SHOT (VERTICAL 9:16): medium shot, only the single main assembled device from Reference Image 1, centered with generous breathing room around it, occupying about ${TECH_FRAME_SCALE}% of the frame width, fully visible with wide clear margins, on a clean dry matte studio plinth, exact casing shape and colors, crisp specular highlights, softly blurred studio background filling the whole frame.`;

function buildProductSoloPrefix(surface) {
  return `SOLO PRODUCT HERO SHOT (VERTICAL 9:16): medium shot, the single product from Reference Image 1 centered with generous breathing room around it, occupying about ${PRODUCT_FRAME_SCALE}% of the frame width, fully visible with wide clear margins above, below and on both sides, never touching the frame edges, ${surface}, inside a rich full-bleed commercial environment that fills all four corners with soft depth-of-field background.`;
}

function buildTechSoloPrefix(surface) {
  return `SOLO HARDWARE HERO SHOT (VERTICAL 9:16): medium shot, only the single main assembled device from Reference Image 1, centered with generous breathing room around it, occupying about ${TECH_FRAME_SCALE}% of the frame width, fully visible with wide clear margins, ${surface}, exact casing shape and colors, crisp specular highlights, softly blurred background filling the whole frame.`;
}

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  submit_scene: 1,
  generate_angle: 1,
  describe_product: 0,
  submit_clip: 3,
  submit_music: 1,
  clone_voice: 3,
  submit_tts: 1,
  transcribe_words: 0,
  remove_bg: 1,
};

const ACTION_DESCRIPTIONS = {
  get_options: "Listagem de modelos de conversão e trilhas",
  select_prompt: "Seleção inteligente de prompt e prévia de exemplo",
  submit_scene: "Geração de cena visual 9:16",
  generate_angle: "Geração de ângulo 3D do produto",
  describe_product: "Descrição visual automática do produto",
  submit_clip: "Geração de clipe cinematográfico multi-corte",
  submit_music: "Geração de trilha sonora cinematográfica (Lyria 2)",
  clone_voice: "Clonagem de voz de referência",
  submit_tts: "Narração de voz (TTS)",
  transcribe_words: "Sincronização de legendas",
  remove_bg: "Remoção de fundo de imagem",
};

const ACTION_ALIASES = {
  get_options: "get_options",
  list_options: "get_options",
  opcoes_interface: "get_options",
  catalog: "get_options",
  select_prompt: "select_prompt",
  preview_prompt: "select_prompt",
  escolher_prompt: "select_prompt",
  gerar_pacote: "select_prompt",
  remove_bg: "remove_bg",
  removebg: "remove_bg",
  remove_background: "remove_bg",
  bg_remove: "remove_bg",
  submit_scene: "submit_scene",
  generate_image: "submit_scene",
  image: "submit_scene",
  scene: "submit_scene",
  generate_angle: "generate_angle",
  describe_product: "describe_product",
  submit_clip: "submit_clip",
  generate_video: "submit_clip",
  video: "submit_clip",
  clip: "submit_clip",
  submit_tts: "submit_tts",
  tts: "submit_tts",
  voice: "submit_tts",
  transcribe_words: "transcribe_words",
  transcribe: "transcribe_words",
  subtitles: "transcribe_words",
  submit_music: "submit_music",
  music: "submit_music",
  clone_voice: "clone_voice",
  poll: "poll",
  status: "poll",
  check_status: "poll",
};

// ============================================================================
// UTILITÁRIOS DE TEXTO
// ============================================================================
function normalizeTxt(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const KW_CACHE = new Map();
function kwRegex(kw) {
  let r = KW_CACHE.get(kw);
  if (!r) {
    const body = escapeRe(normalizeTxt(kw)).replace(/\s+/g, "[\\s-]+");
    r = new RegExp(`(?:^|[^a-z0-9])${body}(?:s|es)?(?=$|[^a-z0-9])`);
    KW_CACHE.set(kw, r);
  }
  return r;
}

function cap(s) {
  const t = String(s || "");
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

function r2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function countWords(s) {
  return String(s || "").trim().split(/\s+/).filter(Boolean).length;
}

function pickBySeed(arr, seed, offset = 0) {
  if (!Array.isArray(arr) || arr.length === 0) return "";
  return arr[(Math.abs(Number(seed) || 0) + offset) % arr.length];
}

function rotateBySeed(arr, seed) {
  if (!Array.isArray(arr) || arr.length === 0) return [];
  const k = Math.abs(Number(seed) || 0) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
}

function looksUniversal(v) {
  return typeof v === "string" && /universal/i.test(v);
}

// Converte termos de close apertado em plano médio respirado (APENAS na foto-base)
function softenTightFraming(text) {
  return String(text || "")
    .replace(/\b(?:extreme|ultra|super|very|tight)[\s-]+close[\s-]?ups?\b/gi, "medium shot")
    .replace(/\btight(?:ly)?\s+(?:cropped|framed|crop|framing)\b/gi, "medium shot framing")
    .replace(/\bcrash[\s-]?zoom\b/gi, "smooth cinematic camera glide")
    .replace(/\bfilling\s+(?:the\s+)?(?:entire\s+|whole\s+)?frame\b/gi, "centered with generous breathing room")
    .replace(/\bfilling\s+(?:8\d|9\d|100)%(?:\s+of\s+the\s+frame)?/gi, "centered with generous breathing room")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Remove texto de propaganda dos campos de VISÃO COMPUTACIONAL (descrição física e macro)
const MARKETING_TERMS_RE =
  /\b(?:melhor(?:es)?|incr[ií]ve(?:l|is)|perfeit[oa]s?|premium|luxuos[oa]s?|exclusiv[oa]s?|imperd[ií]ve(?:l|is)|promo[cç](?:[aã]o|[oõ]es)|ofertas?|descontos?|compre|garanta|aproveite|frete|gr[aá]tis|garantia|alta\s+qualidade|[oó]tima\s+qualidade|qualidade|top|sucesso|revolucion[aá]ri[oa]s?|lan[cç]amento|novidade|mais\s+vendido|best|amazing|perfect|luxury|buy\s+now|sale|discount|free\s+shipping|top\s+quality|high\s+quality)\b/gi;

function sanitizePhysicalField(text, max = 180) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s) return "";
  s = s
    .replace(/R\$\s*\d+(?:[.,]\d+)*/gi, "")
    .replace(/\d+\s*%\s*off\b/gi, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/[!¡]+/g, "")
    .replace(MARKETING_TERMS_RE, "")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/^\s*[,.;:-]+\s*/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s.slice(0, max);
}

// Conversor Global PT-BR de unidades de medida p/ TTS (evita leituras erradas como "300g" -> "300 raras")
function expandPtBrUnitsForSpeech(rawText) {
  let out = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!out) return "";
  out = out
    .replace(/(\d+(?:[.,]\d+)?)\s*mcg\b/gi, (_, n) => `${n} ${n === "1" ? "micrograma" : "microgramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mg\b/gi, (_, n) => `${n} ${n === "1" ? "miligrama" : "miligramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*kg\b/gi, (_, n) => `${n} ${n === "1" ? "quilo" : "quilos"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*ml\b/gi, (_, n) => `${n} ${n === "1" ? "mililitro" : "mililitros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mah\b/gi, (_, n) => `${n} miliampères hora`)
    .replace(/(\d+(?:[.,]\d+)?)\s*g\b/gi, (_, n) => `${n} ${n === "1" ? "grama" : "gramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*l\b/gi, (_, n) => `${n} ${n === "1" ? "litro" : "litros"}`)
    .replace(/(\d+)\s*c[aá]ps(?:ulas)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "cápsula" : "cápsulas"}`)
    .replace(/(\d+)\s*comp(?:rimidos)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "comprimido" : "comprimidos"}`)
    .replace(/(\d+)\s*un(?:id(?:ades)?)?\.?\b/gi, (_, n) => `${n} ${n === "1" ? "unidade" : "unidades"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*cm\b/gi, (_, n) => `${n} ${n === "1" ? "centímetro" : "centímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*mm\b/gi, (_, n) => `${n} ${n === "1" ? "milímetro" : "milímetros"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*w\b/gi, (_, n) => `${n} ${n === "1" ? "watt" : "watts"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*hz\b/gi, (_, n) => `${n} hertz`);
  return out.replace(/\s+/g, " ").trim();
}

// Remove siglas/letras literais (ex: R/L markings) de prompts de cena
function sanitizeLiteralLetterMarkings(text) {
  const src = String(text || "").trim();
  if (!src) return "";
  return src
    .replace(/,?\s*(?:and\s+)?(?:interior\s+|internal\s+)?[RL]\s*\/\s*[RL](?:\s+(?:markings?|letters?|labels?|indicators?))?/gi, "")
    .replace(/\bmatching\s+Scene\s+1(?:'s)?\s+exact\s+minimal\s+composition\s+with\b/gi, "with")
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/,\s*(?=[.)—–-])/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Foto-base de produto: remove acessórios soltos e normaliza a escala para ~36% (plano médio respirado)
function sanitizeProductScenePrompt(text, isSecondProductScene = false, isTechHardwareScene = false) {
  let out = String(text || "").trim();
  if (!out) return "";

  const targetScaleStr = isTechHardwareScene ? `~${TECH_FRAME_SCALE}% frame width` : `~${PRODUCT_FRAME_SCALE}% frame width`;

  out = out
    .replace(
      /(?:,\s*|\s+e\s+|\s+com\s+|\s+and\s+|\s+with\s+)(?:4\s+|quatro\s+|pares?\s+de\s+|extra\s+|spare\s+|loose\s+)?(?:borrachinhas?|ponteiras?(?:\s+de\s+silicone)?|ear\s*tips?|silicone\s+tips?|cabo(?:\s+de\s+carregamento|\s+usb(?:-c)?)?|usb(?:-c)?\s+cable|charging\s+cable|manual(?:\s+de\s+instrucoes)?|acessorios?\s+extras?|loose\s+accessories?)(?:\s+(?:extras?|avulsas?|soltas?|de\s+reposicao|usb(?:-c)?|de\s+carregamento))?/gi,
      ""
    )
    .replace(/\s*Highlight\s+real\s+craftsmanship\s+detail:[^.]{1,180}\.?/gi, "")
    .replace(/\s+showcasing\s+crisp\s+(?:(?!\b(?:positioned|resting|angled|photographed|suspended|floating|levitating|placed|in\s+a|inside|above|on\s+a)\b)[^.;]){2,140}/gi, "")
    .replace(/~\d{2}%\s*(?:of\s+the\s+)?(?:frame\s*)?(?:scale|width)/gi, targetScaleStr);

  out = softenTightFraming(out);

  if (isSecondProductScene && isTechHardwareScene) {
    out = out.replace(
      /\bthe\s+exact\s+(?:"[^"]{2,220}"|product\s+from\s+the\s+reference\s+photo)/i,
      "ONLY the single main assembled device from Reference Image 1 "
    );
  }

  return out
    .replace(/\s+,/g, ",")
    .replace(/,\s*,+/g, ",")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// Guarda-roupa: NUNCA terno/gravata/escritório em Cozinha, Fitness, Pet, Automotivo, Brinquedos
function applyWardrobeGuard(text, niche) {
  const src = String(text || "");
  if (!src || !niche?.proibeTerno) return src;
  const setting = niche.cenarios?.[0] || "a bright natural setting";
  return src
    .replace(/\b(?:a\s+|an\s+)?(?:sharp\s+|elegant\s+|tailored\s+|formal\s+|business\s+|three-piece\s+|navy\s+|black\s+|grey\s+|gray\s+)*(?:suit\s+and\s+tie|business\s+suit|three-piece\s+suit|tailored\s+suit|formal\s+suit|suit|tuxedo|blazer|necktie|bow\s+tie)\b/gi, niche.guardaRoupa)
    .replace(/\b(?:corporate|executive|modern|luxury|minimal)?\s*(?:office\s+desk|office|boardroom|corporate\s+lobby|meeting\s+room|cubicle)\b/gi, ` ${setting}`)
    .replace(/\s{2,}/g, " ")
    .trim();
}

// ============================================================================
// DETECÇÃO RIGOROSA DE NICHO
// ============================================================================
function resolveNicheId(value) {
  const key = normalizeTxt(value);
  if (!key) return "";
  if (NICHE_MATRIX[key]) return key;
  if (NICHE_ALIASES[key]) return NICHE_ALIASES[key];
  for (const n of Object.values(NICHE_MATRIX)) {
    const label = normalizeTxt(n.nome);
    if (label.startsWith(key) || key.startsWith(n.id)) return n.id;
  }
  return "";
}

function scoreTextForNiche(text, niche) {
  if (!text) return 0;
  let s = 0;
  for (const kw of niche.keywords || []) {
    if (kwRegex(kw).test(text)) s += 1 + 0.6 * (countWords(kw) - 1);
  }
  for (const kw of niche.contexto || []) {
    if (kwRegex(kw).test(text)) s += 3;
  }
  for (const kw of niche.fracos || []) {
    if (kwRegex(kw).test(text)) s += 0.5;
  }
  return s;
}

function detectNiche({ nome = "", detalhes = "", macro = "", prompt = "", hint = "" } = {}) {
  const tNome = normalizeTxt(nome);
  const tDet = normalizeTxt(detalhes);
  const tMacro = normalizeTxt(macro);
  const tPrompt = normalizeTxt(prompt).slice(0, 1200);
  const hintId = resolveNicheId(hint);

  const scores = [];
  for (const id of NICHE_TIEBREAK) {
    if (id === "universal") continue;
    const niche = NICHE_MATRIX[id];
    const score =
      3 * scoreTextForNiche(tNome, niche) +
      1.5 * scoreTextForNiche(tDet, niche) +
      1 * scoreTextForNiche(tMacro, niche) +
      0.4 * scoreTextForNiche(tPrompt, niche) +
      (hintId === id ? 2 : 0);
    scores.push({ id, score: r2(score) });
  }
  scores.sort((a, b) => b.score - a.score);
  const top = scores[0];
  const second = scores[1];

  if (!top || top.score <= 0) {
    return { niche: NICHE_MATRIX.universal, fonte: "auto_fallback", confianca: 0, ranking: scores.slice(0, 3) };
  }
  const confianca = r2(Math.min(1, (top.score - (second?.score || 0) * 0.5) / Math.max(3, top.score)));
  return { niche: NICHE_MATRIX[top.id], fonte: "auto", confianca, ranking: scores.slice(0, 3) };
}

function resolveNicheFromBody(body, promptText = "") {
  const manual =
    body?.nicho ?? body?.niche ?? body?.nichoManual ?? body?.nichoSelecionado ?? body?.selectedNiche ?? "";
  const manualId = resolveNicheId(manual);
  if (manualId && (manualId !== "universal" || body?.forceUniversal === true)) {
    return { niche: NICHE_MATRIX[manualId], fonte: "manual", confianca: 1, ranking: [] };
  }

  // "universal" vindo como categoria padrão do front é IGNORADO
  const forced = body?.categoriaForcada ?? body?.categoria ?? body?.productCategory ?? "";
  const forcedId = resolveNicheId(forced);
  if (forcedId && forcedId !== "universal") {
    return { niche: NICHE_MATRIX[forcedId], fonte: "categoria_forcada", confianca: 0.95, ranking: [] };
  }

  return detectNiche({
    nome: body?.nomeProduto ?? body?.productName ?? body?.produto ?? "",
    detalhes: body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? "",
    macro: body?.detalheMacro ?? body?.macroDetail ?? body?.macro_detail ?? "",
    prompt: promptText,
    hint: body?.nichoSugerido ?? body?.llmNiche ?? body?.suggestedNiche ?? "",
  });
}

function nicheSummary(info) {
  const n = info.niche;
  return {
    id: n.id,
    ordem: n.ordem,
    nome: n.nome,
    categoriaLegada: n.legacyCat,
    fonte: info.fonte,
    confianca: info.confianca,
    ranking: info.ranking,
    estiloPrincipal: n.estilos[0],
    sequenciaBase: n.estilos,
    proibeTernoEscritorio: n.proibeTerno,
  };
}

// ============================================================================
// RESOLUÇÃO DE ESTILO POR CORTE (manual do usuário > estilo da cena > automático)
// ============================================================================
function normalizeStyleId(v) {
  const s = String(v || "").trim().toUpperCase();
  const m = s.match(/^(?:ESTILO\s*)?([A-F])(?:\b|$)/);
  return m ? m[1] : "";
}

function resolveManualStyle(body) {
  return normalizeStyleId(body?.cinematicStyle ?? body?.estiloCinematografico ?? body?.estilo ?? body?.styleId ?? "");
}

function styleForCut(niche, cutIndex, totalClips, manualStyle) {
  if (manualStyle) return manualStyle;
  const idx = Math.max(0, Math.floor(Number(cutIndex) || 0));
  if (totalClips > 1 && idx >= totalClips - 1) return "F";
  return niche.estilos[idx % niche.estilos.length];
}

function fVariantForCut(cutIndex, totalClips) {
  const idx = Math.max(0, Math.floor(Number(cutIndex) || 0));
  if (totalClips > 1 && idx >= totalClips - 1) return "gesture";
  return ["hero_front", "three_quarter", "macro"][idx % 3];
}

// Template da fórmula por clipe: pares = Vitrine (Clipe 1), ímpares = POV (Clipe 2), último = POV + CTA
function clipTemplateFor(cutIndex, totalClips) {
  const idx = Math.max(0, Math.floor(Number(cutIndex) || 0));
  const total = Math.max(1, Math.floor(Number(totalClips) || 1));
  if (total <= 1) return "showcase";
  if (idx >= total - 1) return "pov";
  return idx % 2 === 0 ? "showcase" : "pov";
}

function resolveSceneStyle(body, niche, role, { isHuman, totalClips }) {
  const manual = resolveManualStyle(body) || normalizeStyleId(body?.sceneStyle);
  if (manual) return manual;
  const rawIdx = body?.sceneIndex ?? body?.cutIndex ?? body?.clipIndex;
  const idx = Number(rawIdx);
  if (isHuman) return niche.maosPrioritarias ? "E" : "H";
  if (rawIdx !== undefined && rawIdx !== null && Number.isFinite(idx)) return styleForCut(niche, idx, totalClips, "");
  if (/kinetic_2|showcase/.test(role)) return niche.estilos[1] || niche.estilos[0];
  return niche.estilos[0];
}

function resolveClipStyle(body, niche, cutIndex, totalClips, ctx) {
  const explicit = resolveManualStyle(body) || normalizeStyleId(body?.sceneStyle);
  if (explicit) return { styleId: explicit, explicit: true };
  if (ctx.isHuman) return { styleId: niche.maosPrioritarias ? "E" : "H", explicit: false };
  let styleId = styleForCut(niche, cutIndex, totalClips, "");
  if (styleId === "D" || styleId === "E") {
    styleId = niche.estilos.find((s) => s !== "D" && s !== "E") || "F";
  }
  return { styleId, explicit: false };
}

function resolveMacroDetail(body, niche) {
  const raw = body?.detalheMacro ?? body?.macroDetail ?? body?.macro_detail ?? "";
  const clean = sanitizePhysicalField(raw, 90);
  return clean || niche.macroEn;
}

// ============================================================================
// RECEITAS VISUAIS DOS 6 ESTILOS (FOTO-BASE) — plano médio respirado
// ============================================================================
function styleSceneRecipe(styleId, niche, macroText, scenario) {
  switch (styleId) {
    case "A":
      return `EPIC STUDIO & ELEMENTS: medium shot in a dark premium studio, the product on a dark carbon-fiber or dark volcanic rock pedestal (or floating just above it) with generous breathing room around it, surrounded by dramatic physical elements: ${niche.efeitos}; strong rim light carving the silhouette, deep shadows, high cinematic contrast, 3/4 hero angle.`;
    case "B":
      return `LIQUID SPIRAL & BOTANICAL: medium shot, top-front view, a crystal-clear water vortex spiraling around the base, fresh water droplets beading on the product and its cap, ${niche.botanicos || "fresh green leaves and soft petals"} floating in the air, a fine spray mist with golden and soft rainbow glints, bright clean high-key light.`;
    case "C":
      return `MATERIAL RESISTANCE PROOF: medium shot, the product on a dark matte surface with generous breathing room around it, fresh water droplets and light rain running down its surface, a folded black microfiber cloth beside it, hard side light revealing the real material texture of ${macroText}.`;
    case "D":
      return `PREMIUM UNBOXING (VERTICAL 9:16): medium shot, two well-groomed hands opening a premium plain matte black gift box with no printing (or a stock lot box on a clean warehouse shelf), protective tissue folded back, the exact product from Reference Image 1 rising from the box toward the camera, fully visible, cinematic warm key light with soft haze, ${scenario} softly blurred behind.`;
    case "E":
      return `POV REAL USE, HANDS/WRIST ONLY (VERTICAL 9:16): medium shot, first-person point of view, only hands and wrist in the foreground holding and using the exact product from the reference image (${niche.maos}), the whole product fully visible with breathing room, set in ${niche.ambienteMaos}; no face, no full body, natural skin with five fingers per hand.`;
    case "F":
    default:
      return `MULTI-ANGLE SHOWCASE: medium shot from a heroic low frontal angle, the product perfectly centered with generous breathing room around it and crisp edge highlights, ${scenario} softly blurred in the background, clean empty space at the bottom of the frame.`;
  }
}

function buildMacroTail(styleId, macroText) {
  const touch =
    styleId === "A" ? "with tiny golden sparks glinting" :
    styleId === "B" ? "covered in fresh crystal droplets" :
    styleId === "C" ? "with water beads sliding across the material" :
    "with crisp micro texture and shallow depth of field";
  return `SOFT DETAIL FOCUS: medium close shot with the focus emphasizing ${macroText}, ${touch}, while the entire product stays fully inside the frame with breathing room around its edges.`;
}

function buildStyledProductScene({ styleId,
niche, cleaned, isTech, macroText, scenario, keepCleanPrompt }) {
  const recipe = styleSceneRecipe(styleId, niche, macroText, scenario);
  const base = cleaned || "Ultra-realistic 9:16 vertical commercial photograph of the exact product from Reference Image 1.";
  if (styleId === "D" || styleId === "E") {
    return `${recipe} ${base} ${PRODUCT_SCENE_CENTERPIECE_LOCK}`;
  }
  const surface = STYLE_SURFACES[styleId] || STYLE_SURFACES.F;
  const prefix = keepCleanPrompt ? "" : isTech ? buildTechSoloPrefix(surface) : buildProductSoloPrefix(surface);
  return `${prefix} ${recipe} ${base} ${PRODUCT_SCENE_CENTERPIECE_LOCK}`.replace(/\s{2,}/g, " ").trim();
}

function buildPovHandsScenePrompt(niche) {
  return `${styleSceneRecipe("E", niche, niche.macroEn, niche.cenarios[0])} FIDELITY LOCK: the product keeps the exact shape and colors from the reference image; clean unbranded smooth product surface with no invented words or logos; hands anatomically correct, sharp focus on the product.`;
}

// ============================================================================
// ROTEIRO PT-BR POR NICHO + TIMELINE DE RETENÇÃO (gancho -> prova -> CTA)
// ============================================================================
function buildNicheScript(niche, totalSeconds, seed) {
  const budget = Math.round(totalSeconds * WORDS_PER_SECOND_PTBR);
  const hook = pickBySeed(niche.roteiro.hooks, seed);
  const cta = pickBySeed(UNIVERSAL_CTAS, seed, 1);
  const lines = [{ tipo: "gancho", texto: hook }];
  let used = countWords(hook) + countWords(cta);

  const provas = rotateBySeed(niche.roteiro.provas, seed);
  const pool = [
    ...provas.map((t) => ({ tipo: "prova", texto: t })),
    ...(totalSeconds >= 20 ? rotateBySeed(UNIVERSAL_BRIDGES, seed).map((t) => ({ tipo: "ponte", texto: t })) : []),
  ];
  for (const item of pool) {
    const w = countWords(item.texto);
    if (used + w > budget + 2) continue;
    lines.push(item);
    used += w;
  }
  if (!lines.some((l) => l.tipo === "prova")) lines.push({ tipo: "prova", texto: provas[0] });
  lines.push({ tipo: "cta", texto: cta });

  const texto = lines.map((l) => l.texto).join(" ").slice(0, 800);
  const palavras = countWords(texto);
  const velocidadeSugerida = r2(Math.min(1.3, Math.max(1.0, (palavras / Math.max(1, totalSeconds)) / 2.3)));

  return { lines, texto, palavras, duracaoAlvo: totalSeconds, velocidadeSugerida };
}

// Mapa absoluto dos cortes internos que o MODELO gera (base da costura, Whoosh e legendas)
function buildInternalCutMap(totalSeconds, clips, clipSec) {
  const segs = [];
  const scale = (clipSec || FORMULA_CLIP_SECONDS) / FORMULA_CLIP_SECONDS;
  for (let k = 0; k < Math.max(1, clips); k++) {
    const template = clipTemplateFor(k, clips);
    const clipStart = k * clipSec;
    for (const cut of INTERNAL_CUTS[template]) {
      const start = clipStart + cut.start * scale;
      if (start >= totalSeconds - 0.05) return segs;
      const end = Math.min(totalSeconds, clipStart + cut.end * scale);
      segs.push({
        clipIndex: k,
        template,
        shot: cut.shot,
        start: r2(start),
        end: r2(end),
        clipIn: r2(cut.start * scale),
        clipOut: r2(Math.min(clipSec, (end - clipStart))),
      });
    }
  }
  return segs;
}

function buildRetentionTimeline({ totalSeconds, plan, script, niche, manualStyle }) {
  const clips = Math.max(1, plan.clipsNeeded);
  const clipSec = plan.clipSeconds || FORMULA_CLIP_SECONDS;
  const cutMap = buildInternalCutMap(totalSeconds, clips, clipSec);

  const segmentos = cutMap.map((c, i) => ({
    index: i,
    start: c.start,
    end: c.end,
    clipIndex: c.clipIndex,
    clipIn: c.clipIn,
    clipOut: c.clipOut,
    template: c.template,
    estilo: styleForCut(niche, c.clipIndex, clips, manualStyle),
    shot: c.shot,
    punchIn: 1.0, // zoom digital DESLIGADO: movimento vem 100% da câmera do modelo
    motion: "native_camera",
    corteInternoDoModelo: true,
  }));

  // Whoosh exatamente sobre cada corte interno gerado pelo modelo (sincronia perfeita)
  const whooshes = segmentos
    .filter((s) => s.index > 0)
    .map((s) => ({ at: r2(Math.max(0, s.start - 0.1)), sfx: "whoosh", segmento: s.index }));

  // Falas: gancho travado nos 2s iniciais, resto proporcional às palavras
  const lines = script.lines;
  const hookWords = countWords(lines[0].texto);
  const totalWords = lines.reduce((a, l) => a + countWords(l.texto), 0) || 1;
  const hookDur = Math.min(2.4, Math.max(1.4, (hookWords / totalWords) * totalSeconds));
  const restWords = Math.max(1, totalWords - hookWords);
  const restDur = Math.max(1, totalSeconds - hookDur);

  const falas = [];
  const legendas = [];
  let t = 0;
  lines.forEach((l, i) => {
    const w = countWords(l.texto);
    const dur = i === 0 ? hookDur : (w / restWords) * restDur;
    const start = t;
    const end = Math.min(totalSeconds, t + dur);
    falas.push({ tipo: l.tipo, texto: l.texto, start: r2(start), end: r2(end) });
    const words = l.texto.split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let k = 0; k < words.length; k += 3) chunks.push(words.slice(k, k + 3).join(" "));
    let ct = start;
    for (const c of chunks) {
      const cd = (countWords(c) / Math.max(1, w)) * (end - start);
      legendas.push({ start: r2(ct), end: r2(ct + cd), texto: c, destaque: l.tipo === "gancho" || l.tipo === "cta" });
      ct += cd;
    }
    t = end;
  });

  const ctaFala = falas[falas.length - 1];
  return {
    totalSeconds,
    segmentDuration: segmentos.length ? r2(totalSeconds / segmentos.length) : r2(totalSeconds),
    segmentos,
    whooshes,
    falas,
    legendas,
    overlays: [
      { tipo: "seta_sacolinha", start: r2(Math.max(0, (ctaFala?.start ?? totalSeconds - 3))), end: totalSeconds, posicao: "bottom_left", texto: "TOQUE NA SACOLINHA 👇" },
    ],
    zoomDigital: { ...DIGITAL_ZOOM_CONFIG },
    costura: { zoomDigital: false, kenBurns: false, transicao: "corte_seco", alinhadaAosCortesDoModelo: true },
    syncMode: "whisper_word_level",
    escalonarPelaDuracaoRealDoAudio: true,
  };
}

function resolveVoiceForNiche(body, niche) {
  const manualGender = String(body?.gender || "").toLowerCase();
  const manualVoice = String(body?.voiceId || body?.voice || "").trim();
  const gender = manualGender === "female" || manualGender === "male" ? manualGender : niche.voz.gender;
  return {
    gender,
    voiceId: manualVoice || (gender === niche.voz.gender ? niche.voz.voiceKey : gender === "female" ? "f25_mm_vibrante" : "m25_mm_grave"),
    minimax: gender === niche.voz.gender ? niche.voz.minimax : gender === "female" ? "Lively_Girl" : "Deep_Voice_Man",
    eleven: gender === niche.voz.gender ? niche.voz.eleven : gender === "female" ? "Aria" : "Roger",
    manual: Boolean(manualGender || manualVoice),
  };
}

function buildNexoraDirection(body, nicheInfo, env, variant = 0) {
  const niche = nicheInfo.niche;
  const totalSeconds = resolveTotalVideoSeconds(body);
  const cfg = getBudgetConfig(env, body);
  const plan = chooseBudgetClipPlan(resolveAllowedClipModel(body), FORMULA_CLIP_SECONDS, totalSeconds, cfg);
  const manualStyle = resolveManualStyle(body);
  const productName = String(body?.nomeProduto || body?.productName || "");
  const seed = stableSeed(`${productName}|${body?.videoId || body?.projectId || ""}|${variant}|${body?.variacao ?? ""}`);

  const script = buildNicheScript(niche, totalSeconds, seed);
  const timeline = buildRetentionTimeline({ totalSeconds, plan, script, niche, manualStyle });
  const trilhaManual = Boolean(body?.trilhaPreferida || body?.soundtrackStyle || body?.estiloTrilha);
  const tetoBrl = videoBudgetBrlFor(totalSeconds);
  const estVideoUsd = plan.totalClipsUsd + NON_CLIP_RESERVE_USD;

  return {
    nicho: nicheSummary(nicheInfo),
    estiloPrincipal: manualStyle || niche.estilos[0],
    estiloManual: Boolean(manualStyle),
    sequenciaEstilos: Array.from({ length: plan.clipsNeeded }, (_, i) => {
      const estilo = styleForCut(niche, i, plan.clipsNeeded, manualStyle);
      return {
        clipIndex: i,
        estilo,
        nome: CINEMATIC_STYLES[estilo]?.nome,
        variacaoF: estilo === "F" ? fVariantForCut(i, plan.clipsNeeded) : null,
        templateFormula: clipTemplateFor(i, plan.clipsNeeded),
      };
    }),
    formulaCinema: {
      motor: plan.model,
      header: CINEMA_STYLE_HEADER,
      templates: { showcase: INTERNAL_CUTS.showcase, pov: INTERNAL_CUTS.pov },
      fisicaNicho: (CINEMA_FORMULA[niche.id] || CINEMA_FORMULA.universal).fisica,
    },
    cenario: pickBySeed(niche.cenarios, seed),
    trilha: { estilo: niche.trilha.estilo, lyriaPrompt: niche.trilha.lyria, manual: trilhaManual },
    voz: resolveVoiceForNiche(body, niche),
    detalheMacro: resolveMacroDetail(body, niche),
    roteiro: script,
    timeline,
    negativePrompt: NEGATIVE_PROMPT_TIKTOK_SHOP,
    enquadramento: { clausula: FRAMING_CLAUSE, escalaProdutoPct: PRODUCT_FRAME_SCALE, zoomDigital: { ...DIGITAL_ZOOM_CONFIG } },
    orcamento: {
      model: plan.model,
      clips: plan.clipsNeeded,
      estClipsUsd: plan.totalClipsUsd,
      estVideoUsd: r2(estVideoUsd),
      estVideoBrl: r2(estVideoUsd * cfg.usdToBrl),
      tetoBrl,
      usdToBrl: cfg.usdToBrl,
      dentroDoTeto: !plan.overBudget,
    },
  };
}

// Integra a detecção NEXORA ao banco de prompts/trilhas sem quebrar a API do banco
function applyNicheToSelection(opcoes, niche) {
  const forcedId = resolveNicheId(opcoes.categoriaForcada);
  const keepForced = forcedId && forcedId !== "universal";
  return {
    ...opcoes,
    categoriaForcada: keepForced ? opcoes.categoriaForcada : niche.id !== "universal" ? niche.legacyCat : null,
  };
}

function safeCall(fn, primary, fallback) {
  try {
    return fn(primary);
  } catch (_) {
    return fn(fallback);
  }
}

function fixSelecaoNiche(selecao, nicheInfo) {
  if (!selecao || typeof selecao !== "object") return selecao;
  const niche = nicheInfo.niche;
  const out = { ...selecao, nichoNexora: nicheSummary(nicheInfo) };
  if (niche.id !== "universal" && (!selecao.categoriaDetectada || looksUniversal(selecao.categoriaDetectada))) {
    out.categoriaOriginalBanco = selecao.categoriaDetectada ?? null;
    out.categoriaDetectada = niche.legacyCat;
  }
  return out;
}

function selectTrackForNiche(opcoesBase, niche) {
  const opcoes = applyNicheToSelection(opcoesBase, niche);
  const build = (o) => ({
    nomeProduto: o.nomeProduto,
    detalhesProduto: o.detalhesProduto,
    categoriaForcada: o.categoriaForcada,
    modeloId: o.modeloPreferido && Number(o.modeloPreferido) >= 1 ? Number(o.modeloPreferido) : null,
    trilhaPreferida: o.trilhaPreferida,
    arquivosJaUsados: o.arquivosTrilhaJaUsados,
  });
  let selecao = null;
  try {
    selecao = safeCall(selecionarMelhorTrilha, build(opcoes), build(opcoesBase));
  } catch (_) {
    selecao = null;
  }
  if (!selecao || typeof selecao !== "object") {
    selecao = { lyriaPrompt: niche.trilha.lyria, lyriaNegativePrompt: "vocals, lyrics, speech, low quality, distortion, noise", arquivoMp3: "" };
  }
  return {
    ...selecao,
    nichoNexora: { id: niche.id, nome: niche.nome, estiloTrilha: niche.trilha.estilo },
    lyriaPromptNicho: niche.trilha.lyria,
  };
}

// ============================================================================
// VISÃO COMPUTACIONAL: parse e sanitização do JSON do describe_product
// ============================================================================
function parseVisionJson(text) {
  const s = String(text || "").replace(/```(?:json)?/gi, "").trim();
  const m = s.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const o = JSON.parse(m[0]);
    return o && typeof o === "object" && !Array.isArray(o) ? o : null;
  } catch (_) {
    return null;
  }
}

function normalizeVisionResult(obj) {
  const name = cleanInlineText(obj.product_name || obj.nome || obj.name || "", 70);
  const visual = sanitizePhysicalField(obj.visual_description || obj.descricao_visual || "", 180);
  let macro = sanitizePhysicalField(obj.macro_detail || obj.detalhe_macro || "", 90);
  const info = detectNiche({ nome: name, detalhes: visual, macro, hint: obj.niche || obj.nicho || "" });
  if (!macro) macro = info.niche.macroPadrao;
  return {
    product_name: name,
    visual_description: visual,
    macro_detail: macro,
    niche: info.niche.id,
    niche_label: info.niche.nome,
    niche_confidence: info.confianca,
    legacy_category: info.niche.legacyCat,
    recommended_style: info.niche.estilos[0],
    recommended_voice_gender: info.niche.voz.gender,
    recommended_soundtrack: info.niche.trilha.estilo,
  };
}

function buildCompletedPayload(resJson) {
  const media = extractMediaUrls(resJson);
  const rawText = extractTextOutput(resJson);
  let textOutput = rawText;
  let productDescription = null;
  const parsed = parseVisionJson(rawText);
  if (parsed && (parsed.visual_description || parsed.macro_detail || parsed.product_name)) {
    productDescription = normalizeVisionResult(parsed);
    textOutput = JSON.stringify(productDescription);
  }
  return {
    status: "COMPLETED",
    result: resJson,
    imageUrl: media.imageUrl,
    image_url: media.imageUrl,
    videoUrl: media.videoUrl,
    video_url: media.videoUrl,
    audioUrl: media.audioUrl,
    audio_url: media.audioUrl,
    textOutput,
    ...(productDescription ? { productDescription, textOutputRaw: rawText } : {}),
    chunks: resJson?.chunks || null,
    customVoiceId: resJson?.custom_voice_id || resJson?.voice_id || null,
    url: media.url,
  };
}

// ============================================================================
// NORMALIZAÇÃO DE MÍDIA / FAL
// ============================================================================
function normalizeSingleImage(item, fallbackMime = "image/jpeg") {
  if (!item) return "";
  if (typeof item === "string") {
    const trimmed = item.trim();
    if (!trimmed) return "";
    if (
      trimmed.startsWith("http://") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("data:image/")
    ) {
      return trimmed;
    }
    const cleanB64 = trimmed.replace(/\s+/g, "");
    if (/^[A-Za-z0-9+/=]{100,}$/.test(cleanB64)) {
      return `data:${fallbackMime};base64,${cleanB64}`;
    }
    return "";
  }
  if (typeof item === "object") {
    const mime =
      typeof item.mimeType === "string" && item.mimeType.startsWith("image/")
        ? item.mimeType
        : fallbackMime;
    const nested =
      item.url ||
      item.image_url ||
      item.imageUrl ||
      item.dataUrl ||
      item.base64 ||
      "";
    return normalizeSingleImage(nested, mime);
  }
  return "";
}

function extractImageInput(body) {
  if (!body || typeof body !== "object") return "";
  const mime =
    typeof body.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

  const candidates = [
    body.image_url,
    body.imageUrl,
    body.image,
    body.file,
    body.imageBase64,
    body.image_base64,
    body.dataUrl,
    body.data_url,
  ];
  for (const item of candidates) {
    const norm = normalizeSingleImage(item, mime);
    if (norm) return norm;
  }
  return "";
}

function extractImageInputList(body) {
  const list = [];
  const mime =
    typeof body?.mimeType === "string" && body.mimeType.startsWith("image/")
      ? body.mimeType
      : "image/jpeg";

  const arrCandidates = [body?.referenceImages, body?.imageUrls, body?.image_urls];
  for (const arr of arrCandidates) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      const norm = normalizeSingleImage(item, mime);
      if (norm && !list.includes(norm)) list.push(norm);
    }
  }

  const single = extractImageInput(body);
  if (single && !list.includes(single)) {
    list.unshift(single);
  }

  return list.slice(0, 4);
}

function extractMediaUrls(obj) {
  const empty = { imageUrl: "", videoUrl: "", audioUrl: "", url: "" };
  if (!obj || typeof obj !== "object") return empty;

  let imageUrl = "";
  let videoUrl = "";
  let audioUrl = "";

  if (obj.image && typeof obj.image === "object" && typeof obj.image.url === "string") {
    imageUrl = obj.image.url.trim();
  } else if (typeof obj.image === "string" && obj.image.trim()) {
    imageUrl = obj.image.trim();
  } else if (Array.isArray(obj.images) && obj.images.length > 0) {
    const first = obj.images[0];
    if (typeof first === "string" && first.trim()) imageUrl = first.trim();
    else if (first && typeof first.url === "string" && first.url.trim()) imageUrl = first.url.trim();
  }
  if (!imageUrl && typeof obj.imageUrl === "string" && obj.imageUrl.trim()) imageUrl = obj.imageUrl.trim();
  if (!imageUrl && typeof obj.image_url === "string" && obj.image_url.trim()) imageUrl = obj.image_url.trim();

  if (obj.video && typeof obj.video === "object" && typeof obj.video.url === "string") {
    videoUrl = obj.video.url.trim();
  } else if (typeof obj.video === "string" && obj.video.trim()) {
    videoUrl = obj.video.trim();
  } else if (Array.isArray(obj.videos) && obj.videos.length > 0) {
    const firstV = obj.videos[0];
    if (typeof firstV === "string" && firstV.trim()) videoUrl = firstV.trim();
    else if (firstV && typeof firstV.url === "string" && firstV.url.trim()) videoUrl = firstV.url.trim();
  }
  if (!videoUrl && typeof obj.videoUrl === "string" && obj.videoUrl.trim()) videoUrl = obj.videoUrl.trim();
  if (!videoUrl && typeof obj.video_url === "string" && obj.video_url.trim()) videoUrl = obj.video_url.trim();

  if (obj.audio_file && typeof obj.audio_file === "object" && typeof obj.audio_file.url === "string") {
    audioUrl = obj.audio_file.url.trim();
  } else if (obj.audio && typeof obj.audio === "object" && typeof obj.audio.url === "string") {
    audioUrl = obj.audio.url.trim();
  } else if (typeof obj.audio === "string" && obj.audio.trim()) {
    audioUrl = obj.audio.trim();
  }
  if (!audioUrl && typeof obj.audioUrl === "string" && obj.audioUrl.trim()) audioUrl = obj.audioUrl.trim();
  if (!audioUrl && typeof obj.audio_url === "string" && obj.audio_url.trim()) audioUrl = obj.audio_url.trim();

  if (!imageUrl && !videoUrl && !audioUrl) {
    if (obj.result && typeof obj.result === "object") return extractMediaUrls(obj.result);
    if (obj.data && typeof obj.data === "object") return extractMediaUrls(obj.data);
  }

  const fallbackUrl =
    videoUrl ||
    imageUrl ||
    audioUrl ||
    (typeof obj.url === "string" ? obj.url.trim() : "");

  return { imageUrl, videoUrl, audioUrl, url: fallbackUrl };
}

function extractTextOutput(obj) {
  if (!obj || typeof obj !== "object") return "";
  if (typeof obj.output === "string" && obj.output.trim()) return obj.output.trim();
  if (typeof obj.results === "string" && obj.results.trim()) return obj.results.trim();
  if (typeof obj.text === "string" && obj.text.trim()) return obj.text.trim();
  if (obj.result && typeof obj.result === "object") return extractTextOutput(obj.result);
  if (obj.data && typeof obj.data === "object") return extractTextOutput(obj.data);
  return "";
}

function normalizeFalQueueUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  const s = rawUrl.trim();
  if (!s) return "";
  if (s.startsWith("https://queue.fal.run/")) return s;
  if (s.startsWith("http://queue.fal.run/")) return s.replace("http://", "https://");
  if (s.startsWith("https://fal.run/")) return s.replace("https://fal.run/", "https://queue.fal.run/");
  if (s.startsWith("http://fal.run/")) return s.replace("http://fal.run/", "https://queue.fal.run/");
  if (s.startsWith("/")) return `${FAL_QUEUE_BASE}${s}`;
  return "";
}

function buildQueueUrlFromRequestId(endpoint, requestId) {
  const cleanEp = String(endpoint || "").trim().replace(/^\/+/, "");
  const cleanId = String(requestId || "").trim().replace(/^\/+/, "");
  if (!cleanEp || !cleanId) return "";
  return `${FAL_QUEUE_BASE}/${cleanEp}/requests/${cleanId}/status`;
}

function formatFalError(json, fallback = "Falha na geração fal.ai.") {
  if (!json || typeof json !== "object") return fallback;
  if (typeof json.error === "string" && json.error.trim()) return json.error.trim();
  if (typeof json.detail === "string" && json.detail.trim()) return json.detail.trim();
  if (Array.isArray(json.detail) && json.detail.length > 0) {
    return json.detail
      .map((d) => {
        const loc = Array.isArray(d?.loc) ? d.loc.join(".") : "";
        const msg = d?.msg || JSON.stringify(d);
        return loc ? `${loc}: ${msg}` : msg;
      })
      .join(" | ");
  }
  return fallback;
}

// ============================================================================
// ORÇAMENTO DE CLIPES (10s < R$ 1,20 | 30s < R$ 2,80, interpolado para 15s/20s)
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env) {
  const table = { ...CLIP_COST_USD_DEFAULT };
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (Object.prototype.hasOwnProperty.call(table, k) && Number.isFinite(n) && n > 0) table[k] = n;
    }
  } catch (_) {}
  return table;
}

function getUsdToBrl(env) {
  const n = Number(env?.USD_TO_BRL);
  return Number.isFinite(n) && n > 0 ? n : USD_TO_BRL_DEFAULT;
}

function videoBudgetBrlFor(totalSeconds) {
  const t = Math.max(5, Number(totalSeconds) || 30);
  const slope = (BUDGET_BRL_30S - BUDGET_BRL_10S) / 20; // R$ 0,08 por segundo
  return r2(Math.max(BUDGET_BRL_10S, BUDGET_BRL_10S + (t - 10) * slope));
}

function resolveWanResolution(env, body) {
  const raw = String(body?.resolution || body?.videoResolution || env?.WAN22_RESOLUTION || "").toLowerCase().trim();
  return Object.prototype.hasOwnProperty.call(WAN22_RESOLUTION_COST_MULT, raw) ? raw : WAN22_DEFAULT_RESOLUTION;
}

function getBudgetConfig(env, body = {}) {
  return {
    table: getClipCostTable(env),
    usdToBrl: getUsdToBrl(env),
    resolution: resolveWanResolution(env, body),
    enforce: String(env?.CLIP_ENFORCE_BUDGET ?? "true").toLowerCase() !== "false",
  };
}

function clipBudgetUsdFor(totalSeconds, cfg) {
  return videoBudgetBrlFor(totalSeconds) / cfg.usdToBrl - NON_CLIP_RESERVE_USD;
}

function isWanModel(model) {
  return String(model || "").includes("/wan");
}

function wanFramesForSeconds(sec) {
  const frames = Math.round(Number(sec || FORMULA_CLIP_SECONDS) * WAN_FPS) + 1;
  return Math.min(WAN_MAX_FRAMES, Math.max(WAN_MIN_FRAMES, frames));
}

function clipSecondsFor(model, frames) {
  // Wan 2.2 = (frames - 1) / 16 fps = 5,0s | LTX ~5s
  return isWanModel(model) ? Math.round(((frames - 1) / WAN_FPS) * 100) / 100 : FORMULA_CLIP_SECONDS;
}

function estimateClipUsd(model, frames, cfg) {
  const base = Number(cfg.table[model] ?? CLIP_COST_USD_DEFAULT[CLIP_MODEL_WAN22]);
  if (!isWanModel(model)) return base;
  const frameMult = (frames || WAN_FRAMES) / WAN_FRAMES;
  const resMult = WAN22_RESOLUTION_COST_MULT[cfg.resolution] || 1;
  return base * frameMult * resMult;
}

function resolveTotalVideoSeconds(body) {
  const raw = Number(
    body?.totalDuration ??
      body?.videoDuration ??
      body?.targetDuration ??
      body?.duracaoTotal ??
      body?.totalSeconds
  );
  // Sem informação do front, assume o PIOR caso (30s) para nunca estourar o teto
  if (!Number.isFinite(raw) || raw <= 0) return 30;
  return Math.min(60, Math.max(4, raw));
}

function planBudgetClip(model, requestedSeconds, totalSeconds, cfg) {
  const frames = isWanModel(model) ? wanFramesForSeconds(requestedSeconds) : 0;
  const clipSeconds = clipSecondsFor(model, frames);
  const clipsNeeded = Math.max(1, Math.ceil(totalSeconds / clipSeconds - 0.01));
  const perClipUsd = estimateClipUsd(model, frames, cfg);
  const totalUsd = perClipUsd * clipsNeeded;
  const budgetUsd = clipBudgetUsdFor(totalSeconds, cfg);
  return {
    model,
    frames,
    clipSeconds,
    clipsNeeded,
    resolution: isWanModel(model) ? cfg.resolution : null,
    perClipUsd: Math.round(perClipUsd * 10000) / 10000,
    totalClipsUsd: Math.round(totalUsd * 10000) / 10000,
    budgetClipsUsd: Math.round(budgetUsd * 10000) / 10000,
    tetoBrl: videoBudgetBrlFor(totalSeconds),
    estVideoBrl: r2((totalUsd + NON_CLIP_RESERVE_USD) * cfg.usdToBrl),
    fits: totalUsd <= budgetUsd + 1e-9,
  };
}

function chooseBudgetClipPlan(requestedModel, requestedSeconds, totalSeconds, cfg) {
  if (!cfg.enforce) {
    const p = planBudgetClip(requestedModel, requestedSeconds, totalSeconds, cfg);
    return { ...p, downgraded: false, overBudget: !p.fits };
  }
  const order = [requestedModel, ...ECON_CLIP_CHAIN.filter((m) => m !== requestedModel)];
  for (const m of order) {
    const plan = planBudgetClip(m, requestedSeconds, totalSeconds, cfg);
    if (plan.fits) return { ...plan, downgraded: m !== requestedModel, overBudget: false };
  }
  const cheapest = order
    .map((m) => planBudgetClip(m, requestedSeconds, totalSeconds, cfg))
    .sort((a, b) => a.totalClipsUsd - b.totalClipsUsd)[0];
  return { ...cheapest, downgraded: cheapest.model !== requestedModel, overBudget: true };
}

function stableSeed(str) {
  let h = 0x811c9dc5;
  const s = String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return (h % 2147483646) + 1;
}

function resolveClipSeed(body, userId) {
  const explicit = Number(body?.seed);
  if (Number.isFinite(explicit) && explicit >= 0) return Math.floor(explicit);
  const videoKey = body?.videoId || body?.projectId || body?.sessionId || body?.generationId || "";
  const productKey = body?.nomeProduto || body?.productName || "";
  return stableSeed(`${userId}|${videoKey}|${productKey}`);
}

// ============================================================================
// COSTURA 10s/15s/20s/30s: usa o ÚLTIMO FRAME do clipe anterior como imagem inicial
// (corte seco, SEM zoom digital / Ken Burns)
// ============================================================================
async function extractLastFrameUrl(falKey, videoUrl) {
  if (!/^https?:\/\//i.test(String(videoUrl || ""))) return "";
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const resp = await fetch(`${FAL_SYNC_BASE}/fal-ai/ffmpeg-api/extract-frame`, {
      method: "POST",
      headers: {
        Authorization: `Key ${falKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ video_url: videoUrl, frame_type: "last" }),
      signal: ctrl.signal,
    });
    if (!resp.ok) return "";
    const json = await resp.json().catch(() => ({}));
    return extractMediaUrls(json).imageUrl || "";
  } catch (_) {
    return "";
  } finally {
    clearTimeout(timer);
  }
}

async function resolveClipSourceImage(body, falKey, fallbackImageUrl) {
  const cutIndex = Number(body?.cutIndex ?? body?.clipIndex ?? body?.segmentIndex ?? 0) || 0;

  const explicitLast = normalizeSingleImage(
    body?.lastFrameUrl || body?.last_frame_url || body?.previousLastFrame || body?.prevLastFrameUrl || ""
  );
  if (explicitLast) {
    return { imageUrl: explicitLast, source: "last_frame_explicit", isContinuation: true, cutIndex };
  }

  const prevVideo = String(
    body?.previousClipUrl ||
      body?.prevClipUrl ||
      body?.previousVideoUrl ||
      body?.continueFromVideoUrl ||
      body?.prev_video_url ||
      ""
  ).trim();
  if (prevVideo) {
    const extracted = await extractLastFrameUrl(falKey, prevVideo);
    if (extracted) {
      return { imageUrl: extracted, source: "last_frame_extracted", isContinuation: true, cutIndex };
    }
  }

  const isContinuation = body?.isContinuation === true || (cutIndex > 0 && body?.stitchMode !== "reanchor");
  return {
    imageUrl: fallbackImageUrl || "",
    source: isContinuation ? "frame_from_client" : "reference_image",
    isContinuation,
    cutIndex,
  };
}

// ============================================================================
// CONSTRUÇÃO DO PROMPT DE CLIPE — FÓRMULA DOS 108 PROMPTS CAMPEÕES
// ============================================================================
function cleanInlineText(text, max = 120) {
  return String(text || "")
    .replace(/["“”`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

// Acento de movimento customizado curto (prompts gigantes legados são ignorados)
function sanitizeCustomMotion(text) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s || s.length > 320) return "";
  s = s
    .replace(/\b(?:cut|corte|scene|cena)\s*\d+\s*(?:\([^)]*\))?\s*[:\-–]?/gi, "")
    .replace(/\b\d+(?:[.,]\d+)?\s*-\s*\d+(?:[.,]\d+)?\s*s\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return s.slice(0, 240);
}

// Remove marca/siglas/pesos do nome (evita que a IA "escreva" a marca no produto)
function stripBrandTokens(name) {
  return String(name || "")
    .replace(/[®™©]/g, "")
    .replace(/\d+(?:[.,]\d+)?\s*(?:mcg|mg|kg|g|ml|l|mah|cm|mm|w|hz|un|caps?|capsulas?)\b/gi, "")
    .replace(/\b\d+\b/g, "")
    .split(/\s+/)
    .filter((w) => w && !/^[A-Z0-9][A-Z0-9&.\-]{1,}$/.test(w))
    .slice(0, 4)
    .join(" ")
    .trim()
    .toLowerCase();
}

function buildProductDescriptor(body, formula) {
  const nameHint = stripBrandTokens(cleanInlineText(body?.nomeProduto || body?.productName || "", 80));
  const desc = cleanInlineText(
    sanitizePhysicalField(body?.detalhesProduto || body?.productDetails || body?.visualDescription || body?.visual_description || "", 150),
    140
  );
  return `${formula.produtoEn}${nameHint ? ` (${nameHint})` : ""}${desc ? `, ${desc}` : ""}`;
}

function detectClipContext(body, promptText, niche) {
  const role = String(body?.sceneRole || "").toLowerCase();
  const cat = String(body?.productCategory || body?.categoriaForcada || body?.categoria || "").toLowerCase();
  const txt = `${body?.nomeProduto || ""} ${body?.productName || ""} ${body?.motionPrompt || ""} ${promptText || ""}`;
  const nid = niche?.id || "universal";

  const isWatch = nid === "relogios" || cat === "watch" || role === "person_watch_check";
  const isWatchWear = role === "person_watch_check" || role === "person_reaction";
  const isPersonAfter = !isWatchWear && role === "person_action_2";
  const isPersonAction = !isWatchWear && !isPersonAfter && role.startsWith("person_action");
  const isHuman = isWatchWear || isPersonAfter || isPersonAction;

  const isSupplement = !isWatch && (nid === "suplementos" || cat === "supplement");
  const isBeauty = !isSupplement && !isWatch && (nid === "beleza" || nid === "perfumaria" || cat === "beauty" || cat === "perfume");
  const isAudio =
    !isWatch && !isBeauty && !isSupplement &&
    (cat === "audio" ||
      (nid === "eletronicos" && /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|airpods|headphone|headphones|tws)\b/i.test(txt)));
  const isTech = !isWatch && !isBeauty && !isSupplement && (isAudio || nid === "eletronicos" || cat === "tech" || cat === "vr");
  const isBottle =
    !isWatch && !isTech &&
    (isBeauty || isSupplement ||
      /\b(vitamina|colageno|colágeno|pote|frasco|garrafa|bottle|jar|shampoo|lata|tubo|bisnaga)\b/i.test(txt));

  return { role, cat, nid, isWatch, isWatchWear, isPersonAfter, isPersonAction, isHuman, isSupplement, isBeauty, isAudio, isTech, isBottle };
}

function filterNegConflicts(str, maxLen = 300) {
  return String(str || "")
    .slice(0, maxLen)
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t && !NEG_CONFLICT_RE.test(t))
    .join(", ");
}

function buildClipNegative(ctx, body, niche, template) {
  // Blindagem TikTok Shop LITERAL e SEMPRE em primeiro (nunca truncada)
  const parts = [NEGATIVE_PROMPT_TIKTOK_SHOP, CLIP_NEG_FIDELITY];
  if (template === "pov" || template === "human") parts.push(CLIP_NEG_HANDS);
  if (template === "pov") parts.push("visible face, full body, selfie");
  if (niche.proibeTerno) parts.push("business suit, necktie, blazer, office, boardroom");
  if (typeof NEGATIVE_PROMPT_PADRAO === "string" && NEGATIVE_PROMPT_PADRAO.trim()) {
    const dbNeg = filterNegConflicts(NEGATIVE_PROMPT_PADRAO, 300);
    if (dbNeg) parts.push(dbNeg);
  }
  const customNeg = String(body?.negativePrompt || "").trim();
  if (customNeg && customNeg.length <= 300) {
    const cn = filterNegConflicts(customNeg, 300);
    if (cn) parts.push(cn);
  }

  const seen = new Set();
  const terms = [];
  for (const p of parts) {
    for (const term of String(p).split(",")) {
      const t = term.trim();
      const k = t.toLowerCase();
      if (t && !seen.has(k)) {
        seen.add(k);
        terms.push(t);
      }
    }
  }
  let out = "";
  for (const t of terms) {
    const next = out ? `${out}, ${t}` : t;
    if (next.length > 1200) break;
    out = next;
  }
  return out;
}

function buildCinemaClipPrompt(ctx, body, cutIndex, isContinuation, direction) {
  const { niche, styleId, macroText, totalClips } = direction;
  const formula = CINEMA_FORMULA[niche.id] || CINEMA_FORMULA.universal;
  const idx = Math.max(0, Math.floor(Number(cutIndex) || 0));
  const total = Math.max(1, Math.floor(Number(totalClips) || 1));
  const isFinal = total <= 1 || idx >= total - 1;
  const template = ctx.isHuman ? "human" : clipTemplateFor(idx, total);

  const videoKey = body?.videoId || body?.projectId || body?.sessionId || "";
  const seed = stableSeed(`${body?.nomeProduto || body?.productName || ""}|${videoKey}`);
  const variant = Math.floor(idx / 2);
  const scenario = pickBySeed(niche.cenarios, seed, variant);
  const physicsBase = pickBySeed(formula.fisica, seed, variant + idx);
  const accent = STYLE_PHYSICS_ACCENT[styleId] || "";
  const physics = accent ? `${physicsBase} ${accent}` : physicsBase;
  const noun = formula.produtoEn;
  const descriptor = buildProductDescriptor(body, formula);
  const heroHoldCta = `Centered authoritative hero hold on ${formula.pedestal} with bottom-left quadrant clean for shopping cart CTA.`;

  const lock = `Exact unbranded ${descriptor} strictly identical to clean reference image, completely sterile unmarked surface with ZERO text, ZERO brand names, ZERO logos.`;

  let cuts;
  if (template === "showcase") {
    cuts =
      `Cut 1 (0-1.5s): Fast whip-pan snap-zoom onto the ${noun} in ${scenario} + ${physics}. ` +
      `Cut 2 (1.5-3.2s): Ultra-fast macro tracking glide across ${macroText} (100mm super macro lens). ` +
      `Cut 3 (3.2-5.0s): Dynamic orbital sweep highlighting build quality${isFinal ? `, ending on a centered authoritative hero hold on ${formula.pedestal} with bottom-left quadrant clean for shopping cart CTA` : ""}.`;
  } else if (template === "pov") {
    cuts =
      `Cut 1 (0-2.0s): POV hands/wrist in ${formula.vestimenta} actively using/demonstrating the ${noun} in ${niche.ambienteMaos} (no faces, hands only): ${niche.maos}. ` +
      `Cut 2 (2.0-3.5s): Close-up proof of durability/flexibility/texture: ${formula.prova}. ` +
      `Cut 3 (3.5-5.0s): ${isFinal ? heroHoldCta : `Speed-ramped low-angle hero reveal of the ${noun} on ${formula.pedestal} with ${physicsBase}.`}`;
  } else {
    const action = ctx.isWatchWear
      ? `raises the wrist to check the ${noun} with a calm closed-mouth smile, no talking`
      : `naturally uses the ${noun} in the same setting with a calm closed-mouth expression, no talking`;
    cuts =
      `Cut 1 (0-2.0s): The same person from the first frame, identical face, hair and clothes, ${action}. ` +
      `Cut 2 (2.0-3.5s): Close-up of the hands only: ${formula.prova}. ` +
      `Cut 3 (3.5-5.0s): ${isFinal ? heroHoldCta : `Smooth orbital sweep around the person holding the ${noun} at chest height.`}`;
  }

  let rigidity = "The product stays rigid with its exact shape, proportions and colors in every cut; it never morphs and no text ever appears on it.";
  if (ctx.isWatch) rigidity = "The watch stays rigid with its exact case, dial and bracelet in every cut; light glints travel across the polished metal; no text ever appears.";
  else if (ctx.isTech) rigidity = "The device stays rigid with its exact casing shape and colors in every cut; specular highlights glide along its edges; no text ever appears.";
  else if (ctx.isBottle) rigidity = "The container stays upright and rigid; cap, proportions and surfaces never change and no text ever appears on it.";

  const parts = [CINEMA_STYLE_HEADER, lock, cuts, rigidity, NATIVE_CAMERA_CLAUSE];

  const customMotion = body?.allowCustomMotion === false ? "" : sanitizeCustomMotion(body?.motionPrompt || body?.prompt || "");
  if (customMotion) parts.push(`Extra motion accent: ${customMotion}.`);

  if (isContinuation) {
    parts.push("Seamlessly continues from the first frame's lighting and color grade, same exact product with identical shape and colors.");
  }

  const prompt = applyWardrobeGuard(parts.join(" "), niche).replace(/\s{2,}/g, " ").trim().slice(0, 1800);
  const negative = buildClipNegative(ctx, body, niche, template);

  return { prompt, negative, template, cuts: INTERNAL_CUTS[template], scenario, physics, isFinal };
}

function buildClipPayload(plan, opts, { minimal = false } = {}) {
  const { prompt, negative, imageUrl, seed, body, resolution } = opts;
  if (plan.model.includes("ltx")) {
    return {
      prompt,
      negative_prompt: negative,
      image_url: imageUrl,
      num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 50, 40)),
      guidance_scale: clampNum(body?.guideScale ?? body?.guide_scale ?? body?.guidanceScale, 2, 5, 3.5),
      seed,
    };
  }
  // Wan 2.2 A14B — movimento real de câmera
  const base = {
    prompt,
    negative_prompt: negative,
    image_url: imageUrl,
    num_frames: plan.frames || WAN_FRAMES,
    frames_per_second: WAN_FPS,
    resolution: resolution || WAN22_DEFAULT_RESOLUTION,
    aspect_ratio: "auto", // herda o 9:16 da foto-base → sem recorte/esticamento
    seed,
    enable_prompt_expansion: false, // expansão automática = principal fonte de alucinação
  };
  if (minimal) return base;
  const interpolate = body?.interpolate !== false;
  return {
    ...base,
    num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 27)),
    guidance_scale: clampNum(body?.guideScale ?? body?.guide_scale ?? body?.guidanceScale, 1, 10, 3.5),
    guidance_scale_2: clampNum(body?.guidanceScale2 ?? body?.guidance_scale_2, 1, 10, 4),
    shift: clampNum(body?.shift, 1, 10, 5),
    acceleration: "regular",
    enable_safety_checker: false,
    ...(interpolate
      ? { interpolator_model: "film", num_interpolated_frames: 1, adjust_fps_for_interpolation: true }
      : {}),
  };
}

function budgetSummary(env) {
  const cfg = getBudgetConfig(env, {});
  const durations = [10, 15, 20, 30];
  const perDuration = {};
  for (const d of durations) {
    const plan = chooseBudgetClipPlan(DEFAULT_CLIP_MODEL, FORMULA_CLIP_SECONDS, d, cfg);
    perDuration[`${d}s`] = {
      model: plan.model,
      clips: plan.clipsNeeded,
      cortesInternos: buildInternalCutMap(d, plan.clipsNeeded, plan.clipSeconds).length,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: r2(plan.totalClipsUsd * cfg.usdToBrl),
      estVideoBrl: plan.estVideoBrl,
      tetoBrl: plan.tetoBrl,
      dentroDoTeto: !plan.overBudget,
    };
  }
  return {
    motorPadrao: DEFAULT_CLIP_MODEL,
    resolucao: cfg.resolution,
    usdToBrl: cfg.usdToBrl,
    tetos: { "10s": BUDGET_BRL_10S, "30s": BUDGET_BRL_30S },
    enforceBudget: cfg.enforce,
    zoomDigital: { ...DIGITAL_ZOOM_CONFIG },
    perDuration,
  };
}

function nexoraCatalog() {
  return {
    nexoraNichos: Object.values(NICHE_MATRIX)
      .sort((a, b) => a.ordem - b.ordem)
      .map((n) => ({
        id: n.id,
        ordem: n.ordem,
        nome: n.nome,
        categoriaLegada: n.legacyCat,
        estiloPrincipal: n.estilos[0],
        sequenciaEstilos: n.estilos,
        trilha: n.trilha.estilo,
        vozGenero: n.voz.gender,
        vozId: n.voz.voiceKey,
        produtoEn: (CINEMA_FORMULA[n.id] || CINEMA_FORMULA.universal).produtoEn,
      })),
    nexoraEstilos: CINEMATIC_STYLE_IDS.map((id) => CINEMATIC_STYLES[id]),
    negativePromptTikTokShop: NEGATIVE_PROMPT_TIKTOK_SHOP,
    motorVideo: DEFAULT_CLIP_MODEL,
    formulaCinemaHeader: CINEMA_STYLE_HEADER,
    zoomDigital: { ...DIGITAL_ZOOM_CONFIG },
  };
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function onRequestGet(context) {
  const urlObj = new URL(context.request.url);
  const actionParam = String(urlObj.searchParams.get("action") || "").trim().toLowerCase();

  if (actionParam === "get_options" || actionParam === "catalog" || actionParam === "list_options") {
    return jsonResponse({
      ok: true,
      defaultClipModel: DEFAULT_CLIP_MODEL,
      clipModels: Object.keys(CLIP_MODEL_TIERS),
      clipBudget: budgetSummary(context.env),
      ...listarOpcoesInterface(),
      ...nexoraCatalog(),
    });
  }

  const proxyUrl = urlObj.searchParams.get("proxyUrl");
  if (!proxyUrl) {
    return jsonResponse({ error: "Parâmetro proxyUrl ausente." }, 400);
  }
  try {
    const parsed = new URL(proxyUrl);
    const allowedHosts = ["fal.media", "storage.googleapis.com", "queue.fal.run", "fal.run"];
    const okHost = allowedHosts.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith(`.${h}`)
    );
    if (!okHost) {
      return jsonResponse({ error: "Host não permitido no proxy." }, 403);
    }
    const resp = await fetch(proxyUrl);
    return new Response(resp.body, {
      status: resp.status,
      headers: {
        "Content-Type": resp.headers.get("Content-Type") || "application/octet-stream",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no proxy de mídia: " + (err?.message || "falha") }, 502);
  }
}

function getBearerToken(request) {
  const authHeader = request.headers.get("Authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return "";
  return authHeader.slice(7).trim();
}

function resolveModelCandidate(body) {
  const raw = body?.model ?? body?.engine ?? body?.endpoint ?? "";
  if (typeof raw === "string") return raw.trim().replace(/^\/+/, "");
  if (raw && typeof raw === "object") {
    return String(raw.id || raw.model || raw.endpoint || raw.slug || "").trim().replace(/^\/+/, "");
  }
  return "";
}

function resolvePromptCandidate(body) {
  return String(
    body?.prompt ??
      body?.imagePrompt ??
      body?.motionPrompt ??
      body?.musicPrompt ??
      body?.text ??
      ""
  ).trim();
}

function resolveAllowedSceneModel(body, hasInputImage) {
  const cleaned = resolveModelCandidate(body);
  if (ALLOWED_SCENE_MODELS.has(cleaned)) return cleaned;
  return hasInputImage ? DEFAULT_SCENE_MODEL_EDIT : DEFAULT_SCENE_MODEL_T2I;
}

// Todo pedido (incluindo LTX legado, veo, kling, sora, seedance, wan 2.1) cai no Wan 2.2.
// LTX só é honrado com body.allowLegacyLtx === true (ou como fallback automático no teto).
function resolveAllowedClipModel(body) {
  const cleaned = resolveModelCandidate(body).toLowerCase();
  if (cleaned === CLIP_MODEL_WAN22) return CLIP_MODEL_WAN22;
  if (body?.allowLegacyLtx === true) {
    if (cleaned === CLIP_MODEL_LTX_091 || ["ltx091", "ltx-0.9.1", "ltx_091"].includes(cleaned)) return CLIP_MODEL_LTX_091;
    if (cleaned === CLIP_MODEL_LTX_BASE || ["ltx", "ltx-video", "ltx_video", "ltxv"].includes(cleaned)) return CLIP_MODEL_LTX_BASE;
  }
  return CLIP_MODEL_WAN22;
}

function extractProductSelectionParams(body, fallbackDuration = 6) {
  const nomeProduto = String(
    body?.nomeProduto ?? body?.productName ?? body?.produto ?? ""
  ).trim();
  const detalhesProduto = sanitizePhysicalField(
    body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? "",
    200
  );
  const detalheMacro = sanitizePhysicalField(
    body?.detalheMacro ?? body?.macroDetail ?? body?.macro_detail ?? "",
    90
  );
  const modeloPreferido =
    body?.modeloPreferido ?? body?.conversionModel ?? body?.modeloConversao ?? null;
  const trilhaPreferida =
    body?.trilhaPreferida ?? body?.soundtrackStyle ?? body?.estiloTrilha ?? null;
  const categoriaForcada = body?.categoriaForcada ?? body?.categoria ?? null;
  const idsJaUsados = Array.isArray(body?.idsJaUsados)
    ? body.idsJaUsados
    : Array.isArray(body?.usedPromptIds)
      ? body.usedPromptIds
      : [];
  const arquivosTrilhaJaUsados = Array.isArray(body?.arquivosTrilhaJaUsados)
    ? body.arquivosTrilhaJaUsados
    : Array.isArray(body?.usedTrackFiles)
      ? body.usedTrackFiles
      : [];
  const apenasAmbienteSeco =
    typeof body?.apenasAmbienteSeco === "boolean"
      ? body.apenasAmbienteSeco
      : typeof body?.dryOnly === "boolean"
        ? body.dryOnly
        : null;
  const priorizarMestres = Boolean(body?.priorizarMestres);
  const duracaoSegundos = Number(body?.duracaoSegundos ?? body?.duration ?? fallbackDuration) || fallbackDuration;

  return {
    nomeProduto: nomeProduto || "premium commercial product",
    detalhesProduto:
      detalhesProduto ||
      "exact physical geometry, textures, colors, and finish strictly identical to the clean reference image",
    detalheMacro:
      detalheMacro ||
      "signature surface textures, sculpted edges, and precision craftsmanship",
    categoriaForcada,
    modeloPreferido,
    trilhaPreferida,
    duracaoSegundos,
    idsJaUsados,
    arquivosTrilhaJaUsados,
    apenasAmbienteSeco,
    priorizarMestres,
  };
}

async function getAuthenticatedUser(env, accessToken) {
  if (!accessToken || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const res = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${accessToken}`,
    },
  });
  if (!res.ok) return null;
  const user = await res.json();
  return user && user.id ? user : null;
}

async function deductUserCredits(env, userId, amount, task, description) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/deduct_credits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({
      p_user_id: userId,
      p_amount: amount,
      p_task: task,
      p_description: description,
      p_reference_id: `gen_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    }),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error("Erro ao validar saldo de créditos: " + txt);
  }

  const data = await res.json();
  const row = Array.isArray(data) ? data[0] : data;
  const rawBalance = row?.new_balance ?? row?.remaining_credits ?? row?.credits ?? 0;
  return {
    ok: Boolean(row?.ok),
    newBalance: Number(rawBalance),
  };
}

async function refundUserCredits(env, userId, amount, task, reason) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY || !userId || amount <= 0) return;
  try {
    const rpcRes = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/add_credits`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      },
      body: JSON.stringify({
        p_user_id: userId,
        p_amount: amount,
        p_task: `${task}_refund`,
        p_description: `Estorno automático: ${reason}`,
        p_reference_id: `ref_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      }),
    });

    if (!rpcRes.ok) {
      const getRes = await fetch(
        `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=credits`,
        {
          headers: {
            apikey: env.SUPABASE_SERVICE_ROLE_KEY,
            Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          },
        }
      );
      if (getRes.ok) {
        const rows = await getRes.json();
        const cur = Number(rows?.[0]?.credits ?? 0);
        await fetch(
          `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
          {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json",
              apikey: env.SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({ credits: cur + amount }),
          }
        );
      }
    }
  } catch (_) {}
}

async function falFetch(endpointPath, falKey, method = "POST", bodyObj = null) {
  const cleanPath = String(endpointPath || "").replace(/^\/+/, "");
  const url = `${FAL_QUEUE_BASE}/${cleanPath}`;
  const init = {
    method,
    headers: {
      Authorization: `Key ${falKey}`,
      "Content-Type": "application/json",
    },
  };
  if (bodyObj && method !== "GET") {
    init.body = JSON.stringify(bodyObj);
  }
  const transientStatuses = new Set([429, 500, 502, 503, 504]);
  let lastResult = { ok: false, status: 502, data: { error: "Falha de conexão fal.ai" } };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await fetch(url, init);
      const text = await resp.text();
      let json = null;
      try {
        json = JSON.parse(text);
      } catch (_) {
        json = { raw: text };
      }
      lastResult = { ok: resp.ok, status: resp.status, data: json };
      if (resp.ok || !transientStatuses.has(resp.status) || attempt === 1) {
        return lastResult;
      }
    } catch (err) {
      lastResult = { ok: false, status: 502, data: { error: err?.message || "Erro de rede fal.ai" } };
      if (attempt === 1) return lastResult;
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
  return lastResult;
}

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const body = await request.json();
    const rawAction = String(body.action || body.mode || body.task || "").trim().toLowerCase();
    const action = ACTION_ALIASES[rawAction] || rawAction;

    // AÇÕES GRATUITAS (0 CRÉDITOS)
    if (action === "get_options") {
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
        clipModels: Object.keys(CLIP_MODEL_TIERS),
        clipBudget: budgetSummary(env),
        ...listarOpcoesInterface(),
        ...nexoraCatalog(),
      });
    }

    if (action === "select_prompt") {
      const opcoesBase = extractProductSelectionParams(body, 6);
      const nicheInfo = resolveNicheFromBody(body, "");
      const opcoes = applyNicheToSelection(opcoesBase, nicheInfo.niche);
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      if (quantidade > 1) {
        const pacoteRaw = safeCall((o) => gerarPacoteMultiContas(o, quantidade), opcoes, opcoesBase) || [];
        const pacote = (Array.isArray(pacoteRaw) ? pacoteRaw : []).map((item, i) => ({
          ...fixSelecaoNiche(item, nicheInfo),
          nexora: buildNexoraDirection(body, nicheInfo, env, i),
        }));
        return jsonResponse({
          ok: true,
          defaultClipModel: DEFAULT_CLIP_MODEL,
          pacote,
          selecao: pacote[0],
          nexora: pacote[0]?.nexora || buildNexoraDirection(body, nicheInfo, env, 0),
        });
      }
      const selecao = fixSelecaoNiche(safeCall(selecionarMelhorPrompt, opcoes, opcoesBase), nicheInfo);
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
        selecao,
        nexora: buildNexoraDirection(body, nicheInfo, env, 0),
      });
    }

    const falKey = env.FAL_KEY;
    if (!falKey) {
      return jsonResponse({ error: "Chave de geração não configurada no servidor." }, 500);
    }

    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
      return jsonResponse({ error: "Configuração do banco de dados incompleta no servidor." }, 500);
    }

    const token = getBearerToken(request);
    const user = await getAuthenticatedUser(env, token);
    if (!user) {
      return jsonResponse({ error: "Faça login para gerar imagens, vídeos ou narrações." }, 401);
    }

    const resolvedImageList = extractImageInputList(body);
    const resolvedImageUrl = resolvedImageList[0] || "";

    if (action === "poll") {
      if (body.result && typeof body.result === "object") {
        return jsonResponse(buildCompletedPayload(body.result));
      }

      const rawStatusCandidates = [
        body.statusUrl,
        body.status_url,
        body.pollUrl,
        body.poll_url,
        body.url,
        body.queued?.statusUrl,
        body.queued?.status_url,
      ];

      let statusUrl = "";
      for (const cand of rawStatusCandidates) {
        const norm = normalizeFalQueueUrl(cand);
        if (norm) {
          statusUrl = norm;
          break;
        }
      }

      if (!statusUrl) {
        const reqId =
          body.requestId ||
          body.request_id ||
          body.queued?.requestId ||
          body.queued?.request_id ||
          "";
        const ep =
          resolveModelCandidate(body) ||
          body.queued?.endpoint ||
          "fal-ai/birefnet";
        statusUrl = buildQueueUrlFromRequestId(ep, reqId);
      }

      const rawResponseCandidates = [
        body.responseUrl,
        body.response_url,
        body.resultUrl,
        body.result_url,
        body.queued?.responseUrl,
        body.queued?.response_url,
      ];
      let responseUrl = "";
      for (const cand of rawResponseCandidates) {
        const norm = normalizeFalQueueUrl(cand);
        if (norm) {
          responseUrl = norm;
          break;
        }
      }

      if (!statusUrl) {
        return jsonResponse({ error: "URL de consulta inválida." }, 400);
      }

      const stResp = await fetch(statusUrl, {
        method: "GET",
        headers: { Authorization: `Key ${falKey}` },
      });
      const stJson = await stResp.json().catch(() => ({}));

      if (!stResp.ok && stResp.status >= 400 && stResp.status < 500) {
        const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
        if (refundAmt > 0) {
          await refundUserCredits(env, user.id, refundAmt, "poll_error", formatFalError(stJson, "Falha ao consultar fila"));
        }
        return jsonResponse({
          error: formatFalError(stJson, "Falha ao consultar fila na IA."),
          refunded: refundAmt > 0,
        }, 400);
      }

      if (stJson?.status === "FAILED") {
        const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
        if (refundAmt > 0) {
          await refundUserCredits(env, user.id, refundAmt, "job_failed", formatFalError(stJson, "Falha no processamento"));
        }
        return jsonResponse({
          status: "FAILED",
          error: formatFalError(stJson, "Falha no processamento da mídia."),
          refunded: refundAmt > 0,
        });
      }

      if (stJson?.status === "COMPLETED") {
        const finalUrl = responseUrl || statusUrl.replace(/\/status\/?$/, "");
        const resResp = await fetch(finalUrl, {
          method: "GET",
          headers: { Authorization: `Key ${falKey}` },
        });
        const resJson = await resResp.json().catch(() => ({}));

        if (!resResp.ok) {
          const errDetail = formatFalError(resJson, `Erro no resultado da IA (HTTP ${resResp.status})`);
          const refundAmt = Number(body.charged ?? body.creditCost ?? 0);
          if (refundAmt > 0) {
            await refundUserCredits(env, user.id, refundAmt, "job_result_error", errDetail);
          }
          return jsonResponse({
            status: "FAILED",
            error: errDetail,
            refunded: refundAmt > 0,
          });
        }

        return jsonResponse(buildCompletedPayload(resJson));
      }

      return jsonResponse({
        status: stJson?.status || "IN_QUEUE",
        queue_position: stJson?.queue_position ?? 0,
        queuePosition: stJson?.queue_position ?? 0,
      });
    }

    if ((action === "remove_bg" || action === "generate_angle" || action === "describe_product") && !resolvedImageUrl) {
      return jsonResponse({ error: "Envie a imagem do produto primeiro." }, 400);
    }

    if (action === "submit_tts") {
      const rawText = String(body.text || "");
      if (!rawText.trim()) {
        return jsonResponse({ error: "Digite o texto da narração antes de gerar." }, 400);
      }
      if (rawText.length > 800) {
        return jsonResponse({
          error: `O texto excede o limite de 800 caracteres (${rawText.length}/800). Reduza um pouco o roteiro.`,
        }, 400);
      }
    }

    // MODO HÍBRIDO INSTANTÂNEO DE TRILHA (0 CRÉDITOS, 0 SEGUNDOS DE ESPERA)
    if (action === "submit_music" && String(body.musicMode || "").toLowerCase() === "instant") {
      const opcoes = extractProductSelectionParams(body, 6);
      const nicheInfo = resolveNicheFromBody(body, "");
      const trilhaInstantanea = selectTrackForNiche(opcoes, nicheInfo.niche);
      return jsonResponse({
        status: "COMPLETED",
        engine: "nexora/instant-tracks",
        audioUrl: trilhaInstantanea.arquivoMp3,
        audio_url: trilhaInstantanea.arquivoMp3,
        url: trilhaInstantanea.arquivoMp3,
        trilhaMeta: trilhaInstantanea,
        charged: 0,
      });
    }

    const resolvedSceneModel = resolveAllowedSceneModel(body, resolvedImageList.length > 0);
    const promptText = resolvePromptCandidate(body);

    // Planejamento de clipe dentro do teto por duração (antes de cobrar créditos)
    let clipPlan = null;
    const clipBudgetCfg = getBudgetConfig(env, body);
    const requestedClipSeconds = clampNum(body.duration, 4, 7, FORMULA_CLIP_SECONDS);
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      clipPlan = chooseBudgetClipPlan(
        resolveAllowedClipModel(body),
        requestedClipSeconds,
        totalVideoSeconds,
        clipBudgetCfg
      );
    }

    let creditCost = Object.prototype.hasOwnProperty.call(ACTION_CREDIT_COSTS, action)
      ? ACTION_CREDIT_COSTS[action]
      : 1;
    let actionDesc = ACTION_DESCRIPTIONS[action] || "Geração no estúdio";

    if (action === "submit_clip" && clipPlan) {
      creditCost = CLIP_MODEL_TIERS[clipPlan.model] || 3;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${CLIP_MODEL_LABELS[clipPlan.model] || "Econômico"} ${clipPlan.clipSeconds}s)`;
    }

    let debit = { ok: true, newBalance: null };
    if (creditCost > 0) {
      debit = await deductUserCredits(env, user.id, creditCost, action, actionDesc);
      if (!debit.ok) {
        return jsonResponse({
          error: "Seus créditos acabaram! Recarregue seu saldo ou assine um plano para continuar gerando.",
          code: "INSUFFICIENT_CREDITS",
          credits: debit.newBalance,
        }, 402);
      }
    }

    let upstream = null;
    let usedEndpoint = "";
    let promptMeta = null;
    let trilhaMeta = null;
    let clipMeta = null;
    let sceneDirection = null;

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      // TRAVA OBRIGATÓRIA 9:16 EM TODAS AS IMAGENS E ÂNGULOS 3D
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      const sceneNicheInfo = resolveNicheFromBody(body, promptText);
      const sceneNiche = sceneNicheInfo.niche;

      const rawSceneRole = String(body.sceneRole || "").toLowerCase();
      const rawSceneCat = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();
      const isWatchScenePhoto =
        rawSceneCat === "watch" ||
        rawSceneRole === "person_watch_check" ||
        sceneNiche.id === "relogios";
      const isHumanScenePhoto =
        action === "submit_scene" &&
        (rawSceneRole === "person_action_1" ||
          rawSceneRole === "person_action_2" ||
          (/\b(brazilian woman|brazilian man|brazilian person|brazilian athlete|three-quarter profile|master suite|upscale architectural suite|shoulders-up portrait|fitness gym|park running trail)\b/i.test(promptText) &&
            !isWatchScenePhoto));
      const isMacroScenePhoto =
        /\b(extreme\s+100mm|super\s+macro|macro\s+close-up|filling\s+9[05]%)\b/i.test(promptText) ||
        rawSceneRole === "macro" ||
        rawSceneRole === "product_macro";
      const isProductScenePhoto =
        action === "submit_scene" &&
        !isHumanScenePhoto &&
        !isWatchScenePhoto &&
        !isMacroScenePhoto;

      const isTechHardwareScenePhoto =
        isProductScenePhoto &&
        (sceneNiche.id === "eletronicos" ||
          rawSceneCat === "audio" ||
          rawSceneCat === "tech" ||
          rawSceneCat === "vr");

      const isSecondProductScenePhoto =
        isProductScenePhoto &&
        (rawSceneRole === "product_kinetic_2" ||
          rawSceneRole === "product_showcase" ||
          /\bSCENE\s*3\b|SECOND\s+CINEMATIC/i.test(promptText));

      let cleanedScenePrompt =
        !isWatchScenePhoto && promptText
          ? sanitizeLiteralLetterMarkings(promptText)
          : promptText;

      if (isProductScenePhoto && cleanedScenePrompt) {
        cleanedScenePrompt = sanitizeProductScenePrompt(cleanedScenePrompt, isSecondProductScenePhoto, isTechHardwareScenePhoto);
      } else if (cleanedScenePrompt && action === "submit_scene") {
        cleanedScenePrompt = softenTightFraming(cleanedScenePrompt);
      }

      let finalScenePrompt =
        cleanedScenePrompt || "Ultra-realistic 9:16 vertical commercial studio product photograph";

      const isCleanV42Scene = String(body.promptMode || "").toLowerCase() === "clean_v42";
      const isHandheldDualRefAfter =
        rawSceneRole === "person_action_2" &&
        resolvedImageList.length >= 2 &&
        !isWatchScenePhoto &&
        !["beauty", "perfume", "audio", "women_fashion", "fashion", "sunglasses", "footwear", "vr"].includes(rawSceneCat);
      const hasSoloLock = /SOLO (?:CENTERPIECE STAGE LOCK|PRODUCT HERO SHOT|HARDWARE HERO SHOT)/i.test(cleanedScenePrompt || "");

      const scenePlan = chooseBudgetClipPlan(DEFAULT_CLIP_MODEL, FORMULA_CLIP_SECONDS, totalVideoSeconds, clipBudgetCfg);
      const sceneStyle = resolveSceneStyle(body, sceneNiche, rawSceneRole, {
        isHuman: isHumanScenePhoto,
        totalClips: scenePlan.clipsNeeded,
      });
      const sceneSeed = stableSeed(`${body.nomeProduto || body.productName || ""}|${body.videoId || body.projectId || ""}|${rawSceneRole}`);
      const sceneScenario = pickBySeed(sceneNiche.cenarios, sceneSeed);
      const sceneMacro = resolveMacroDetail(body, sceneNiche);
      const injectStyle = action === "submit_scene" && body.styleInjection !== false && body.injetarEstilo !== false;

      if (isHumanScenePhoto && cleanedScenePrompt && !/unobstructed full-bleed camera lens/i.test(cleanedScenePrompt)) {
        const frontalTwoHandLock =
          isHandheldDualRefAfter && !/symmetrical/i.test(cleanedScenePrompt)
            ? " Symmetrical straight-on frontal pose facing the camera, other equipment stored neatly in the softly blurred background, left hand supporting the left side and right hand supporting the right side of the single product from Reference Image 2, centered at chest height, front facing the camera."
            : "";
        finalScenePrompt = `${cleanedScenePrompt}${frontalTwoHandLock} ${OPEN_LENS_TRACKING_CLAUSE}.`;
      } else if (isProductScenePhoto && !injectStyle && cleanedScenePrompt && !isCleanV42Scene && !hasSoloLock) {
        finalScenePrompt = isTechHardwareScenePhoto
          ? `${TECH_SCENE_SOLO_PREFIX} ${cleanedScenePrompt}`
          : `${PRODUCT_SCENE_SOLO_PREFIX} ${cleanedScenePrompt} ${PRODUCT_SCENE_CENTERPIECE_LOCK}`;
      }

      // INJEÇÃO DOS 6 ESTILOS CINEMATOGRÁFICOS (apenas cenas; kit de 6 ângulos intocado)
      if (injectStyle) {
        if (isMacroScenePhoto) {
          finalScenePrompt = `${finalScenePrompt} ${buildMacroTail(sceneStyle === "H" ? "F" : sceneStyle, sceneMacro)}`;
        } else if (isHumanScenePhoto) {
          if (sceneStyle === "E") {
            finalScenePrompt = buildPovHandsScenePrompt(sceneNiche);
          } else if (sceneNiche.proibeTerno) {
            finalScenePrompt = `${finalScenePrompt} Wardrobe: ${sceneNiche.guardaRoupa}. Setting: ${sceneScenario}.`;
          }
        } else if (isProductScenePhoto) {
          finalScenePrompt = buildStyledProductScene({
            styleId: sceneStyle === "H" ? sceneNiche.estilos[0] : sceneStyle,
            niche: sceneNiche,
            cleaned: cleanedScenePrompt,
            isTech: isTechHardwareScenePhoto,
            macroText: sceneMacro,
            scenario: sceneScenario,
            keepCleanPrompt: isCleanV42Scene || hasSoloLock,
          });
        } else if (isWatchScenePhoto && !rawSceneRole.startsWith("person")) {
          finalScenePrompt = `${finalScenePrompt} ${styleSceneRecipe(sceneStyle === "H" ? "A" : sceneStyle, sceneNiche, sceneMacro, sceneScenario)}`;
        }
      }

      if (action === "submit_scene") {
        finalScenePrompt = applyWardrobeGuard(finalScenePrompt, sceneNiche);
        if ((isProductScenePhoto || (isWatchScenePhoto && !rawSceneRole.startsWith("person"))) && !/generous breathing room around it, smooth cinematic camera glide/i.test(finalScenePrompt)) {
          finalScenePrompt = `${finalScenePrompt} ${FRAMING_CLAUSE}`;
        }
        if (!/clean unbranded smooth product surface/i.test(finalScenePrompt)) {
          finalScenePrompt = `${finalScenePrompt} ${CLEAN_SURFACE_CLAUSE}`;
        }
        if (!/CLEAN FRAME/.test(finalScenePrompt)) finalScenePrompt = `${finalScenePrompt} ${CLEAN_FRAME_CLAUSE}`;
        finalScenePrompt = finalScenePrompt.replace(/\s{2,}/g, " ").trim();
        sceneDirection = {
          nicho: sceneNiche.id,
          nichoNome: sceneNiche.nome,
          nichoFonte: sceneNicheInfo.fonte,
          sceneStyle: sceneStyle === "H" ? null : sceneStyle,
          estiloNome: CINEMATIC_STYLES[sceneStyle]?.nome || "Lifestyle humano",
          cenario: sceneScenario,
          detalheMacro: sceneMacro,
          styleInjected: injectStyle,
          enquadramento: "medium_shot_breathing_room",
          superficieLimpa: true,
        };
      } else if (action === "generate_angle") {
        if (!/clean unbranded smooth product surface/i.test(finalScenePrompt)) {
          finalScenePrompt = `${finalScenePrompt} ${CLEAN_SURFACE_CLAUSE}`.replace(/\s{2,}/g, " ").trim();
        }
      }

      let inputPayload;

      if (usedEndpoint === "fal-ai/nano-banana/edit" && resolvedImageList.length > 0) {
        inputPayload = {
          prompt: finalScenePrompt,
          image_urls: resolvedImageList,
          aspect_ratio: "9:16",
          num_images: 1,
          output_format: outFmt,
        };
      } else if (usedEndpoint === "fal-ai/flux-pro/kontext" && resolvedImageUrl) {
        inputPayload = {
          prompt: finalScenePrompt,
          image_url: resolvedImageUrl,
          aspect_ratio: "9:16",
          num_images: 1,
        };
      } else {
        inputPayload = {
          prompt: finalScenePrompt,
          image_size: "portrait_16_9",
          num_images: 1,
          enable_safety_checker: false,
          ...(resolvedImageUrl ? { image_url: resolvedImageUrl } : {}),
        };
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", inputPayload);
    } else if (action === "describe_product") {
      const engIdx = Number(body.engineIndex || 0);
      const nicheIds = Object.keys(NICHE_MATRIX).join("|");
      const visionPrompt =
        promptText ||
        "Analyze ONLY the exact physical product in this image (read brand, product type and weight/volume printed on the label). " +
          "Return ONLY valid JSON in Brazilian Portuguese (no markdown, no code fences, no extra text) with these keys: " +
          '{"product_name": "nome comercial curto em português com marca e peso/volume se visível (2 a 6 palavras, ex: Creatina FTW 300g)", ' +
          '"visual_description": "SOMENTE formato, cor, material e peças físicas visíveis (tampa, alça, lente, solado, pulseira...). PROIBIDO adjetivos de venda, benefícios, preço ou propaganda. Até 160 caracteres", ' +
          '"macro_detail": "SOMENTE o ponto físico ideal para close extremo 100mm, 3 a 8 palavras (ex: lâminas de inox, engrenagens do mostrador, gotículas no frasco, costura, solado). PROIBIDO propaganda", ' +
          `"niche": "exatamente um destes ids: ${nicheIds}"}`;

      if (engIdx === 0) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "google/gemini-2.5-flash",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 400,
        });
        if (!upstream || !upstream.ok) {
          upstream = await falFetch(usedEndpoint, falKey, "POST", {
            model: "google/gemini-2.5-flash",
            image_url: resolvedImageUrl,
            prompt: visionPrompt,
            max_tokens: 400,
          });
        }
      } else if (engIdx === 1) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "openai/gpt-4o-mini",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 400,
        });
        if (!upstream || !upstream.ok) {
          upstream = await falFetch(usedEndpoint, falKey, "POST", {
            model: "openai/gpt-4o-mini",
            image_url: resolvedImageUrl,
            prompt: visionPrompt,
            max_tokens: 400,
          });
        }
      } else if (engIdx === 2) {
        usedEndpoint = "fal-ai/any-llm/vision";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          model: "google/gemini-2.0-flash-001",
          image_urls: [resolvedImageUrl],
          prompt: visionPrompt,
          max_tokens: 400,
        });
      } else {
        usedEndpoint = "fal-ai/florence-2-large/detailed-caption";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
        });
      }
    } else if (action === "submit_clip") {
      // 1) Costura: último frame do clipe anterior (explícito ou extraído) ou imagem enviada
      const stitch = await resolveClipSourceImage(body, falKey, resolvedImageUrl);
      if (!stitch.imageUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Imagem inicial ausente");
        return jsonResponse({
          error: "Envie a imagem da cena (ou o clipe anterior) para gerar o vídeo.",
          refunded: creditCost > 0,
        }, 400);
      }

      // 2) Nicho + estilo + FÓRMULA MULTI-CORTE dos 108 prompts campeões
      const clipNicheInfo = resolveNicheFromBody(body, promptText);
      const clipNiche = clipNicheInfo.niche;
      const ctx = detectClipContext(body, promptText, clipNiche);
      const { styleId: clipStyle, explicit: clipStyleExplicit } = resolveClipStyle(
        body,
        clipNiche,
        stitch.cutIndex,
        clipPlan.clipsNeeded,
        ctx
      );
      const direction = {
        niche: clipNiche,
        styleId: clipStyle,
        totalClips: clipPlan.clipsNeeded,
        macroText: resolveMacroDetail(body, clipNiche),
      };
      const built = buildCinemaClipPrompt(ctx, body, stitch.cutIndex, stitch.isContinuation, direction);
      const clipPrompt = built.prompt;
      const clipNegative = built.negative;

      // Metadados do banco (apenas UI/trilha — o roteiro legado NÃO é enviado ao modelo)
      if (body.usePromptDatabase === true || body.nomeProduto || body.productName || body.modeloPreferido || body.conversionModel) {
        try {
          const baseOpts = extractProductSelectionParams(body, clipPlan.clipSeconds);
          const selecao = fixSelecaoNiche(
            safeCall(selecionarMelhorPrompt, applyNicheToSelection(baseOpts, clipNiche), baseOpts),
            clipNicheInfo
          );
          promptMeta = {
            idPromptUsado: selecao.idPromptUsado,
            assinaturaUnica: selecao.assinaturaUnica,
            modoSelecao: selecao.modoSelecao,
            categoriaDetectada: selecao.categoriaDetectada,
            modeloId: selecao.modeloId,
            modeloNome: selecao.modeloNome,
            estiloVisual: selecao.estiloVisual,
            duracaoCalibrada: selecao.duracaoCalibrada,
            previewVideo: selecao.previewVideo,
            trilhaRecomendada: selecao.trilhaRecomendada,
            nichoNexora: selecao.nichoNexora,
          };
        } catch (_) {}
      }

      const seed = resolveClipSeed(body, user.id);
      const payloadOpts = {
        prompt: clipPrompt,
        negative: clipNegative,
        imageUrl: stitch.imageUrl,
        seed,
        body,
        resolution: clipBudgetCfg.resolution,
      };

      usedEndpoint = clipPlan.model;
      upstream = await falFetch(usedEndpoint, falKey, "POST", buildClipPayload(clipPlan, payloadOpts));

      // 3) Wan 2.2 recusou parâmetro opcional? Repete com payload mínimo antes de trocar de motor
      if ((!upstream || !upstream.ok) && isWanModel(clipPlan.model) && [400, 422].includes(upstream?.status)) {
        const minimalUp = await falFetch(usedEndpoint, falKey, "POST", buildClipPayload(clipPlan, payloadOpts, { minimal: true }));
        if (minimalUp && minimalUp.ok) upstream = minimalUp;
      }

      // 4) Fallback ESTRITAMENTE ECONÔMICO e dentro do teto (nunca sobe para motor caro)
      if (!upstream || !upstream.ok) {
        const originalModel = clipPlan.model;
        for (const altModel of ECON_CLIP_CHAIN) {
          if (altModel === originalModel) continue;
          const altPlan = planBudgetClip(altModel, requestedClipSeconds, totalVideoSeconds, clipBudgetCfg);
          if (!altPlan.fits && !clipPlan.overBudget) continue;
          if (clipPlan.overBudget && altPlan.totalClipsUsd > clipPlan.totalClipsUsd) continue;
          const altUp = await falFetch(altModel, falKey, "POST", buildClipPayload(altPlan, payloadOpts));
          if (altUp && altUp.ok) {
            usedEndpoint = altModel;
            upstream = altUp;
            clipPlan = { ...altPlan, downgraded: true, overBudget: !altPlan.fits, fallbackFrom: originalModel };
            break;
          }
        }
      }

      const cutScale = clipPlan.clipSeconds / FORMULA_CLIP_SECONDS;
      clipMeta = {
        model: clipPlan.model,
        label: CLIP_MODEL_LABELS[clipPlan.model] || clipPlan.model,
        clipSeconds: clipPlan.clipSeconds,
        frames: clipPlan.frames || null,
        resolution: clipPlan.resolution,
        clipsNeeded: clipPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: clipPlan.perClipUsd,
        estClipsTotalUsd: clipPlan.totalClipsUsd,
        estClipsTotalBrl: r2(clipPlan.totalClipsUsd * clipBudgetCfg.usdToBrl),
        estVideoBrl: clipPlan.estVideoBrl,
        videoBudgetBrl: clipPlan.tetoBrl,
        usdToBrl: clipBudgetCfg.usdToBrl,
        downgraded: Boolean(clipPlan.downgraded),
        overBudget: Boolean(clipPlan.overBudget),
        ...(clipPlan.fallbackFrom ? { fallbackFrom: clipPlan.fallbackFrom } : {}),
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
        seed,
        nicho: clipNiche.id,
        nichoNome: clipNiche.nome,
        nichoFonte: clipNicheInfo.fonte,
        estilo: clipStyle === "H" ? null : clipStyle,
        estiloNome: CINEMATIC_STYLES[clipStyle]?.nome || "Lifestyle humano",
        estiloExplicito: clipStyleExplicit,
        templateFormula: built.template,
        clipeFinalComCta: built.isFinal,
        cenario: built.scenario,
        fisica: built.physics,
        zoomDigital: { ...DIGITAL_ZOOM_CONFIG },
        cortesDeRetencao: built.cuts.map((c, i) => ({
          start: r2(c.start * cutScale),
          end: r2(c.end * cutScale),
          shot: c.shot,
          punchIn: 1.0,
          ...(i > 0 ? { whooshAt: r2(Math.max(0, c.start * cutScale - 0.1)) } : {}),
        })),
        prompt: clipPrompt,
        negativePrompt: clipNegative,
      };
    } else if (action === "submit_music") {
      const engIdx = Number(body.engineIndex || 0);
      const opcoes = extractProductSelectionParams(body, 6);
      const nicheInfo = resolveNicheFromBody(body, "");
      const selecaoTrilha = selectTrackForNiche(opcoes, nicheInfo.niche);
      trilhaMeta = selecaoTrilha;

      const usarPromptDoBanco =
        body.useMusicDatabase !== false &&
        (Boolean(body.trilhaPreferida || body.soundtrackStyle || body.nomeProduto || body.productName) ||
          !promptText ||
          promptText.toLowerCase().includes("upbeat energetic commercial background track"));

      const bancoUniversal =
        looksUniversal(selecaoTrilha.categoria) || looksUniversal(selecaoTrilha.categoriaDetectada);
      const usarTrilhaDoNicho =
        nicheInfo.niche.id !== "universal" && !opcoes.trilhaPreferida && (bancoUniversal || !selecaoTrilha.lyriaPrompt);

      const finalMusicPrompt = usarPromptDoBanco
        ? (usarTrilhaDoNicho ? nicheInfo.niche.trilha.lyria : selecaoTrilha.lyriaPrompt || nicheInfo.niche.trilha.lyria)
        : promptText;
      const finalMusicNegative = String(
        body.musicNegativePrompt || selecaoTrilha.lyriaNegativePrompt || "vocals, lyrics, speech, low quality, distortion, noise"
      ).slice(0, 400);
      const duration = Math.min(45, Math.max(8, Number(body.duration || 15)));

      if (engIdx === 1) {
        usedEndpoint = "fal-ai/stable-audio";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: finalMusicPrompt,
          seconds_total: duration,
        });
      } else {
        usedEndpoint = "fal-ai/lyria2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: finalMusicPrompt,
          ...(finalMusicNegative ? { negative_prompt: finalMusicNegative } : {}),
        });
      }
    } else if (action === "clone_voice") {
      usedEndpoint = "fal-ai/minimax/voice-clone";
      const rawAudioUrl = String(body.audio_url || body.audioUrl || "").trim();
      const rawAudioB64 = String(body.audioBase64 || "").trim();
      const audioMime = String(body.mimeType || "audio/wav").trim();
      const audioDataUrl = rawAudioUrl || (rawAudioB64 ? `data:${audioMime};base64,${rawAudioB64}` : "");
      if (!audioDataUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Áudio de referência ausente");
        return jsonResponse({ error: "Envie um áudio de referência para clonar a voz." }, 400);
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", {
        audio_url: audioDataUrl,
        need_noise_reduction: true,
        need_volume_normalization: true,
      });
    } else if (action === "submit_tts") {
      const textClean = expandPtBrUnitsForSpeech(String(body.text || "")).slice(0, 800);
      const voiceIdRaw = String(body.voiceId || body.voice || "").trim();
      const customVoiceId = String(body.customVoiceId || "").trim();
      const engIdx = Number(body.engineIndex || 0);
      const reqSpeed = Number(body.speed || 1.14);

      const ttsNiche = resolveNicheFromBody(body, "").niche;
      const nicheVoice = resolveVoiceForNiche(body, ttsNiche);
      const gender = nicheVoice.gender;

      const ELEVEN_MAP = {
        roger: "Roger", brian: "Brian", charlie: "Charlie", liam: "Liam",
        will: "Will", eric: "Eric", chris: "Chris", callum: "Callum",
        daniel: "Daniel", george: "George", bill: "Bill",
        aria: "Aria", jessica: "Jessica", sarah: "Sarah", laura: "Laura",
        alice: "Alice", matilda: "Matilda", lily: "Lily", rachel: "Sarah",
        charlotte: "Charlotte",
      };
      const MINIMAX_MAP = {
        m25_mm_grave: "Deep_Voice_Man",
        m26_mm_casual: "Casual_Guy",
        m27_mm_determinado: "Determined_Man",
        m28_mm_elegante: "Elegant_Man",
        m29_mm_imponente: "Imposing_Manner",
        m30_mm_jovem: "Decent_Boy",
        f25_mm_vibrante: "Lively_Girl",
        f26_mm_confiante: "Calm_Woman",
        f27_mm_elegante: "Wise_Woman",
        f28_mm_inspiradora: "Inspirational_girl",
        f29_mm_exuberante: "Exuberant_Girl",
        f30_mm_doce: "Sweet_Girl_2",
      };

      const isMiniMaxChoice = Boolean(customVoiceId) || Boolean(MINIMAX_MAP[voiceIdRaw]);
      let elevenVoice = nicheVoice.eleven;
      for (const [k, v] of Object.entries(ELEVEN_MAP)) {
        if (voiceIdRaw.toLowerCase().includes(k)) {
          elevenVoice = v;
          break;
        }
      }
      const miniVoice = customVoiceId || MINIMAX_MAP[voiceIdRaw] || nicheVoice.minimax;
      const kokoroVoice = gender === "female" ? "pf_dora" : "pm_alex";

      if ((engIdx === 0 && isMiniMaxChoice) || (engIdx === 1 && !isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/minimax/speech-02-hd";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice_setting: {
            voice_id: miniVoice,
            speed: Math.min(1.5, Math.max(0.7, reqSpeed)),
            vol: 1,
            pitch: 0,
          },
          language_boost: "Portuguese",
        });
      } else if (engIdx === 0 || (engIdx === 1 && isMiniMaxChoice)) {
        usedEndpoint = "fal-ai/elevenlabs/tts/multilingual-v2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          text: textClean,
          voice: elevenVoice,
          stability: 0.5,
          similarity_boost: 0.75,
          speed: Math.min(1.2, Math.max(0.7, reqSpeed)),
        });
      } else {
        usedEndpoint = "fal-ai/kokoro/brazilian-portuguese";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          prompt: textClean,
          voice: kokoroVoice,
          speed: Math.min(1.35, Math.max(0.75, reqSpeed)),
        });
      }
    } else if (action === "transcribe_words") {
      usedEndpoint = "fal-ai/whisper";
      const audioUrl = String(body.audio_url || body.audioUrl || "").trim();
      if (!audioUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Áudio ausente para legendas");
        return jsonResponse({ error: "Áudio não encontrado para gerar legendas." }, 400);
      }
      upstream = await falFetch(usedEndpoint, falKey, "POST", {
        audio_url: audioUrl,
        task: "transcribe",
        language: "pt",
        chunk_level: "word",
        version: "3",
      });
    } else if (action === "remove_bg") {
      const engIdx = Number(body.engineIndex || 0);
      if (engIdx === 1) {
        usedEndpoint = "fal-ai/birefnet/v2";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
          output_format: "png",
        });
      } else if (engIdx >= 2) {
        usedEndpoint = "fal-ai/bria/background/remove";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
        });
      } else {
        usedEndpoint = "fal-ai/birefnet";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
          output_format: "png",
        });
      }
    } else {
      if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Ação desconhecida");
      return jsonResponse({ error: "Ação de geração não reconhecida." }, 400);
    }

    if (!upstream || !upstream.ok) {
      const errMsg = formatFalError(upstream?.data, "Falha ao iniciar geração na IA.");
      if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, errMsg);
      return jsonResponse({
        error: errMsg,
        ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance + creditCost } : {}),
        refunded: creditCost > 0,
      }, 502);
    }

    const upData = upstream.data || {};
    const statusUrl =
      normalizeFalQueueUrl(upData.status_url || upData.statusUrl) ||
      buildQueueUrlFromRequestId(usedEndpoint, upData.request_id || upData.requestId);

    const responseUrl =
      normalizeFalQueueUrl(upData.response_url || upData.responseUrl) ||
      (statusUrl ? statusUrl.replace(/\/status\/?$/, "") : "");

    const directMedia = extractMediaUrls(upData);

    return jsonResponse({
      ...upData,
      engine: usedEndpoint,
      statusUrl,
      responseUrl,
      ...(directMedia.imageUrl ? { imageUrl: directMedia.imageUrl, image_url: directMedia.imageUrl } : {}),
      ...(directMedia.videoUrl ? { videoUrl: directMedia.videoUrl, video_url: directMedia.videoUrl } : {}),
      ...(directMedia.audioUrl ? { audioUrl: directMedia.audioUrl, audio_url: directMedia.audioUrl } : {}),
      ...(directMedia.url ? { url: directMedia.url } : {}),
      ...(promptMeta ? { promptMeta } : {}),
      ...(trilhaMeta ? { trilhaMeta } : {}),
      ...(sceneDirection ? { sceneDirection } : {}),
      ...(clipMeta ? { clipMeta, clipSeconds: clipMeta.clipSeconds } : {}),
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}