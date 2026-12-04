import {
  selecionarMelhorPrompt,
  selecionarMelhorTrilha,
  gerarPacoteMultiContas,
  listarOpcoesInterface,
  NEGATIVE_PROMPT_PADRAO,
  resolvePersonaCoherence,
  NICHE_FORBIDDEN_ENV,
} from "./prompts-database.js";

const FAL_QUEUE_BASE = "https://queue.fal.run";
const FAL_SYNC_BASE = "https://fal.run";

// ============================================================================
// v48 (embutido): gerador combinatório local — NÃO depende de novos exports
// de prompts-database.js (compatível com a versão original já publicada).
// ============================================================================
function normalizarTexto(texto = "") {
  return String(texto)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}/**
 * ============================================================================
 * NEXORA.AI — DIREÇÃO CINEMATOGRÁFICA DOS 94 VÍDEOS CAMPEÕES (v48)
 * ============================================================================
 * Estrutura fixa de 5 cortes (base 10s, escalada para 8s):
 *   Cut 1 (0.0–1.6s) Gancho cinético / snap-zoom / unboxing / prova física
 *   Cut 2 (1.6–3.4s) Órbita lateral 45°/90° (perfil, espessura, botões, encaixe)
 *   Cut 3 (3.4–5.4s) Super Macro 100mm extremo com profundidade de campo rasa
 *   Cut 4 (5.4–7.4s) Produto em uso real elegante (prompt seguro p/ filtros fal.ai)
 *   Cut 5 (7.4–10s)  Hero Lock autoritário no MESMO cenário
 * Multiplicador combinatório: Gancho × Cenário × Coreografia × Macro × Ação ×
 * Iluminação × Hero Lock × Ângulo de Copy PT-BR, com histórico anti-repetição.
 * ============================================================================
 */

const CORTES_BASE_10S = [
  [0.0, 1.6],
  [1.6, 3.4],
  [3.4, 5.4],
  [5.4, 7.4],
  [7.4, 10.0]
];

const ORBITAS_GLOBAIS = [
  "smooth 45-degree lateral orbit from front-left to the side profile, revealing true thickness and edge finish",
  "fast but stable 90-degree orbit to the pure side profile, parallax sliding behind the product",
  "low-angle half-orbit rising from the base to a three-quarter view, showing how the parts fit together",
  "tight counter-clockwise orbit at product height, light streaking along the contours and side controls",
  "fast dolly-arc from the right flank to a 45-degree front view, exposing buttons, seams and joints",
  "gimbal orbit with a slight top-down tilt, showing the silhouette and the depth of every edge"
];

const MOVIMENTOS_MACRO = [
  "the 100mm macro lens glides left to right a few millimetres above the surface",
  "a fast macro rack-focus pull from the foreground detail into the core detail while the lens keeps sliding forward",
  "the macro lens drifts diagonally from bottom-left to top-right in razor-thin focus",
  "a gentle push-in that settles on the detail while the product body stays in frame",
  "a fast macro slide following the curve of the surface with creamy bokeh streaking past"
];

const GRADES_LENTES = [
  "35mm anamorphic look, rich filmic micro-contrast, natural true-to-life colors",
  "50mm prime look, clean commercial grade, deep blacks and crisp highlights",
  "high-end TikTok Shop commercial grade, punchy contrast, faithful product colors",
  "cinema camera look with soft highlight roll-off and fine natural grain",
  "glossy advertising grade, accurate whites, specular highlights under control"
];

const ANGULOS_COPY_PTBR = [
  { id: "dor_solucao", nome: "Dor → Solução", instrucao: "abra com uma dor real e cotidiana do público e mostre o produto como a solução imediata" },
  { id: "prova_fisica", nome: "Prova Física", instrucao: "abra com uma prova física/demonstração visível do produto funcionando" },
  { id: "curiosidade", nome: "Curiosidade", instrucao: "abra com uma pergunta curiosa ou um fato surpreendente sobre o produto" },
  { id: "antes_depois", nome: "Antes e Depois", instrucao: "contraste como era antes e como fica depois de usar o produto" },
  { id: "comparativo", nome: "O Comum vs. O Nosso", instrucao: "compare com a versão comum/genérica e mostre a diferença concreta" },
  { id: "presente", nome: "Presente Certeiro", instrucao: "posicione o produto como presente perfeito para alguém especial" },
  { id: "achadinho", nome: "Achadinho TikTok Shop", instrucao: "tom de achadinho descoberto, empolgado e autêntico de comprador real" },
  { id: "objecao", nome: "Quebra de Objeção", instrucao: "antecipe a principal dúvida do comprador e responda de forma convincente" },
  { id: "rotina", nome: "Rotina Real", instrucao: "mostre o produto encaixado na rotina do dia a dia de quem compra" },
  { id: "detalhe", nome: "Detalhe que Vende", instrucao: "foque em um detalhe físico concreto e no benefício que ele entrega" }
];

const N_HERO_LOCKS_GLOBAIS = [
  "the orbit lands on a centered hero framing with the product fully visible, crisp rim light tracing its silhouette",
  "background bokeh streaking with the orbit and landing on a centered heroic low-angle framing",
  "the orbit lands on an authoritative frontal hero composition, a specular highlight sweeping across the surface"
];

const MATRIZ_CINEMA_NICHOS = {
  relogios: {
    nome: "Relógios",
    fidelidade: "exact case outline, bezel and bezel screws, dial layout, hands, indices, subdials, crown, pushers and bracelet links",
    visualPadrao: "caixa metálica com bisel e parafusos, mostrador com ponteiros, índices e subdiais, coroa e pulseira de elos",
    macroPadrao: "mostrador com subdiais, parafusos do bisel e coroa",
    cenarios: [
      "a dark volcanic rock pedestal topped with brushed carbon fiber, thin haze and warm amber bokeh behind",
      "a polished black Nero Marquina marble slab in a dark executive study with distant golden accent lights",
      "a matte graphite plinth inside a moody watchmaker workshop with blurred brass tools far behind",
      "a dark walnut desk beside a leather notebook under warm evening window light",
      "a brushed-steel display cube in a minimal dark boutique with soft spotlight pools"
    ],
    ganchos: [
      "snap-zoom crash-in from wide to the dial as a hard light highlight sweeps across the crystal",
      "unboxing: the lid of a dark presentation box lifts and the watch rises into a beam of light",
      "physical proof: the watch drops onto the set surface and the bracelet settles perfectly, case intact",
      "whip-in from black to a low-angle reveal of the bezel catching a sharp rim light",
      "a fingertip spins the bezel once, the camera snapping in on the rotating edge"
    ],
    orbitas: [
      "90-degree orbit to the side profile showing case thickness, crown and chronograph pushers",
      "45-degree orbit revealing the bracelet links folding into the clasp"
    ],
    macros: ["the dial subdials and polished hands", "the bezel screws and brushed metal finish", "the knurled crown and pushers", "the bracelet links and clasp machining", "the applied indices and crystal edge"],
    acoes: [
      "a hand turning the knurled crown precisely, the second hand of the dial responding",
      "hands fastening the watch on the wrist and closing the clasp with a firm click",
      "a cinematic wrist roll with the watch catching the light as the clasp snaps closed in one fast motion",
      "a wrist raising the watch to check the time, light gliding across the case",
      "hands adjusting the bracelet on the wrist and rotating it to catch the light"
    ],
    luzes: ["low-key light with a crisp warm rim light on the case edges", "volumetric beams through thin haze with amber kicker light", "cool steel key light with a golden backlight", "single hard spotlight from above with deep shadows"],
    herois: ["the watch locked dead-steady on the set surface, dial facing camera at a slight three-quarter", "the watch on the wrist resting still, dial perfectly legible and centered"]
  },
  perfumaria: {
    nome: "Perfumaria",
    fidelidade: "exact bottle shape and facets, glass color, liquid tone, cap, collar and atomizer",
    visualPadrao: "frasco de vidro facetado com líquido colorido, colar metálico, válvula spray e tampa",
    macroPadrao: "facetas do vidro, válvula spray e tampa",
    cenarios: [
      "a heavy smoked-crystal block in an elegant perfume boutique with warm amber glow",
      "a polished dark marble tray with a shallow still-water surface and soft ripples",
      "a cream travertine pedestal surrounded by dried flowers and soft morning light",
      "a black glass plinth with silky mist curling slowly far behind",
      "a marble vanity with a small brass tray and blurred mirror reflections"
    ],
    ganchos: [
      "snap-zoom into the atomizer as a fine mist bursts into a beam of backlight",
      "unboxing: the bottle slides out of its sleeve and the camera punches in on the glass facets",
      "soft light glides along the cut-glass bottle, catching its facets",
      "whip-in to the bottle as the cap is lifted off in one smooth motion",
      "physical proof: two sprays create a visible glowing mist cloud that lingers in the light"
    ],
    orbitas: ["45-degree orbit showing glass thickness and the liquid refracting light", "90-degree orbit revealing the collar, atomizer and cap fit"],
    macros: ["the cut-glass facets refracting light", "the atomizer nozzle and metal collar", "the liquid inside the glass with tiny reflections", "the cap edge and its finish", "mist droplets beading on the glass"],
    acoes: [
      "a hand pressing the atomizer, releasing a fine glowing mist into the backlight",
      "a hand lifting the bottle from the tray and releasing a fine glowing mist into the light",
      "a hand placing the cap back on the bottle with a precise click",
      "the bottle placed back on the brass tray as the last of the mist drifts through the light"
    ],
    luzes: ["warm amber rim light with soft chiaroscuro key", "backlit glow making the liquid luminous", "soft diffused morning light with golden highlights", "low-key light with a single warm spotlight on the glass"],
    herois: ["the bottle locked centered on the set surface, glass glowing with backlight", "the bottle standing still with a last wisp of mist dissolving behind it"]
  },
  beleza: {
    nome: "Beleza & Skincare",
    fidelidade: "exact packaging shape, cap/pump, colors, material finish and texture of the product",
    visualPadrao: "",
    macroPadrao: "",
    cenarios: [
      "a honed white Carrara marble vanity in a bright sunlit bathroom",
      "a modern bathroom counter of light polished marble beside a softly blurred mirror",
      "a lit vanity dressing table with an illuminated round mirror and soft warm bulbs",
      "a pale travertine shelf with soft linen and a round mirror softly blurred",
      "a shallow water surface with gentle ripples and soft morning light",
      "a pastel stone pedestal surrounded by fresh botanicals",
      "a glossy white plinth with soft caustic water reflections behind"
    ],
    ganchos: [
      "snap-zoom onto the exact product standing upright on the marble, label facing the camera",
      "unboxing: the cap twists off and the camera punches in on the texture",
      "physical proof: the exact product held label-forward in a clean empty palm, packaging detail in crisp focus",
      "whip-in to the closed pump and cap, packaging silhouette in sharp focus",
      "the closed product rotates slowly in a clean hand, packaging finish catching the light"
    ],
    orbitas: ["45-degree orbit showing the pump/cap fit and the bottle silhouette", "90-degree orbit revealing packaging thickness and side finish"],
    macros: ["the packaging surface and its glossy finish", "the pump nozzle and collar", "the dropper cap and collar", "the cap thread and finish"],
    acoes: [
      "the exact product standing alone, upright and centered on the clean empty marble counter, packaging in crisp focus",
      "the exact product standing alone, upright and centered on the clean empty marble counter, packaging in crisp focus",
      "the exact product standing alone, upright and centered on the clean empty marble counter, packaging in crisp focus",
      "the exact product standing alone, upright and centered on the clean empty marble counter, packaging in crisp focus"
    ],
    luzes: ["soft diffused morning daylight", "bright airy key light with gentle bloom", "clean beauty light with soft wrap and subtle reflections", "warm golden-hour window light"],
    herois: ["the product centered on the clean dry marble", "the product standing still with soft window light along its packaging"]
  },
  suplementos: {
    nome: "Suplementos/Fitness",
    fidelidade: "exact container shape, lid, colors and label layout as clean unbranded areas",
    visualPadrao: "pote com tampa de rosca, cores da embalagem idênticas à foto e área de rótulo",
    macroPadrao: "pó fino na colher dosadora, tampa e lacre",
    cenarios: [
      "a dark basalt rock pedestal with fine powder particles suspended in the air behind",
      "a dark textured rubber gym bench in a modern gym with dumbbell racks blurred",
      "a matte black gym platform with chalk dust drifting through light beams",
      "a locker-room bench beside a shaker bottle and a towel",
      "a concrete block with cold condensation and teal rim light"
    ],
    ganchos: [
      "snap-zoom as a scoop of powder is dropped into a shaker, a cloud bursting into the light",
      "unboxing: the lid twists off and the seal is peeled back in one motion",
      "physical proof: the shaker is shaken hard and opened, smooth mix with no lumps",
      "whip-in to the container landing with a heavy thud and a puff of chalk",
      "a hand slams the container down in slow motion, powder particles rising"
    ],
    orbitas: ["45-degree orbit showing the lid, side profile and container shape", "low-angle 90-degree orbit making the container look monumental"],
    macros: ["the fine powder grains on the scoop", "the powder dissolving in water", "the lid thread and seal", "capsules tumbling in slow motion", "condensation droplets on the shaker"],
    acoes: [
      "hands preparing a dose with a scoop into a shaker bottle",
      "hands shaking the shaker and twisting the lid shut beside the container",
      "a hand gripping a dumbbell beside the container mid-training",
      "hands pouring the shake into a glass after training"
    ],
    luzes: ["punchy overhead athletic lighting with hard shadows", "volumetric beams through chalk dust with teal rim light", "high-contrast gym light with warm accents", "cold industrial light with a sharp backlight"],
    herois: ["the container locked centered on the set surface, powder haze settling", "the container standing still, shaker blurred beside it"]
  },
  oculos: {
    nome: "Óculos",
    fidelidade: "exact frame shape, lens tint, hinges, temples and bridge",
    visualPadrao: "armação com lentes escuras, ponte, dobradiças metálicas e hastes",
    macroPadrao: "dobradiça metálica, lente e haste",
    cenarios: [
      "a sunlit stone café table on a bright city boulevard",
      "a warm wooden ledge with leaf shadows moving across it",
      "a white concrete plinth by the sea with summer light",
      "a terracotta wall ledge in strong afternoon sun",
      "a glossy black acrylic block reflecting a sunset sky"
    ],
    ganchos: [
      "snap-zoom as the temples unfold with a crisp click in the sunlight",
      "unboxing: the case opens and the glasses are lifted into a warm sunlight",
      "physical proof: the lens reflects the bright street while blocking the glare",
      "whip-in to the glasses sliding across the table into frame",
      "the glasses flip open in one motion and the camera punches in on the lens"
    ],
    orbitas: ["90-degree orbit showing temple thickness and hinge", "45-degree orbit revealing the lens curvature and bridge"],
    macros: ["the metal hinge and screw", "the lens surface reflecting the sky", "the temple tip and its finish", "the nose pads and bridge", "the frame edge texture"],
    acoes: [
      "hands unfolding the temples and lifting the glasses toward the sunny street",
      "hands folding the glasses and placing them on the café table",
      "a hand sliding the glasses into a shirt pocket",
      "hands cleaning the lens with a cloth and holding it to the light"
    ],
    luzes: ["crisp summer sunlight with soft rays", "golden-hour backlight", "bright midday light with hard shadows", "warm sunset rim light"],
    herois: ["the glasses locked open on the ledge facing camera", "the glasses resting folded with sun highlights on the lens"]
  },
  calcados: {
    nome: "Calçados",
    fidelidade: "exact sole shape, upper materials, stitching, laces and colors",
    visualPadrao: "cabedal com costuras, cadarço, entressola e solado com relevo",
    macroPadrao: "costura do cabedal, textura do solado e cadarço",
    cenarios: [
      "a textured urban concrete step on a sunlit street",
      "a sunlit park bench beside a running path",
      "a wet asphalt surface at dusk with neon reflections",
      "a clean grey studio cube with floating dust in a light beam",
      "a basketball court floor with long afternoon shadows"
    ],
    ganchos: [
      "snap-zoom as the shoe stomps onto the ground, dust bursting",
      "unboxing: the box lid flips and the shoe is lifted out by its heel",
      "physical proof: a hand bends the sole and it springs back instantly",
      "whip-in to the shoe landing a step in slow motion",
      "the shoe drops into frame and bounces once, camera punching in"
    ],
    orbitas: ["90-degree orbit showing the side profile and midsole height", "45-degree orbit revealing heel counter and lacing"],
    macros: ["the stitching on the upper", "the outsole tread pattern", "the lace eyelets", "the midsole foam texture", "the heel tab finish"],
    acoes: [
      "hands tying the laces of the shoe resting on the bench",
      "a hand pressing and flexing the sole to show its cushioning",
      "the shoes walking forward on the path, steps light and confident",
      "a hand pulling the heel tab of the shoe on the bench"
    ],
    luzes: ["crisp afternoon sunlight", "neon dusk light with wet reflections", "hard studio spotlight with volumetric dust", "warm golden backlight"],
    herois: ["the shoe locked on the set surface in a perfect side profile", "the pair standing still in a three-quarter hero angle"]
  },
  brinquedos: {
    nome: "Brinquedos",
    fidelidade: "exact toy shape, colors, parts and proportions",
    visualPadrao: "brinquedo com cores vivas, partes móveis e acabamento idêntico à foto",
    macroPadrao: "encaixes, partes móveis e textura do material",
    cenarios: [
      "a light birch play table in a cheerful sunlit playroom",
      "a soft pastel rug with toys softly blurred around",
      "a colorful stacked-block landscape with soft daylight",
      "a white table with confetti bokeh behind",
      "a cozy playroom corner with fairy lights blurred"
    ],
    ganchos: [
      "snap-zoom as the toy pops out of its box",
      "unboxing: hands tear open the box and lift the toy",
      "physical proof: the toy moves/lights up on its own as the camera punches in",
      "whip-in to the toy landing in frame with a bounce",
      "confetti falls as the toy is revealed"
    ],
    orbitas: ["45-degree orbit showing the toy's parts and proportions", "low 90-degree orbit making the toy look heroic"],
    macros: ["the joints and moving parts", "the material texture and colors", "the buttons or lights", "the small details and edges", "the connection points"],
    acoes: [
      "hands playing with the toy and moving its parts on the play table",
      "two pairs of hands building together with the toy",
      "hands lifting the toy happily toward the camera",
      "a hand pressing a button and the toy responding"
    ],
    luzes: ["soft bright daylight", "warm playful light with pastel bokeh", "bright even light with gentle shadows", "sunny window light"],
    herois: ["the toy centered on the table, colors vivid and still", "the toy standing heroically with soft confetti settling"]
  },
  pet: {
    nome: "Pet",
    fidelidade: "exact product shape, colors, materials and details",
    visualPadrao: "produto pet com formato, cores e materiais idênticos à foto",
    macroPadrao: "textura do material, costuras e fecho",
    cenarios: [
      "a light wooden floor beside a soft rug in a bright living room",
      "a cozy cream cushion with warm window light",
      "a sunny backyard lawn with soft bokeh",
      "a clean laundry-room corner with morning light",
      "a park path with leaves gently moving"
    ],
    ganchos: [
      "snap-zoom as a happy pet runs toward the product",
      "unboxing: the product comes out of the package and the pet sniffs it",
      "physical proof: the pet uses the product right away",
      "whip-in to the product being placed down",
      "a paw taps the product as the camera punches in"
    ],
    orbitas: ["45-degree orbit showing the product shape and material", "90-degree orbit revealing thickness and fastening"],
    macros: ["the fabric/material texture", "the stitching and fastener", "the clip or buckle", "the surface details", "the edges and finish"],
    acoes: [
      "hands placing the product for the pet in real everyday use",
      "hands adjusting the product while the happy pet enjoys it",
      "a hand cleaning the product easily",
      "hands fastening the product for the pet gently"
    ],
    luzes: ["warm morning window light", "soft bright daylight", "golden afternoon light", "clean natural light"],
    herois: ["the product centered on the set surface with the pet resting beside it", "the product standing still in warm light"]
  },
  automotivo: {
    nome: "Automotivo",
    fidelidade: "exact product shape, mounting parts, buttons, colors and materials",
    visualPadrao: "produto automotivo com formato, encaixes, botões e materiais idênticos à foto",
    macroPadrao: "encaixe de fixação, botões e acabamento",
    cenarios: [
      "a clean dark car center console in daylight",
      "a modern car dashboard with the road blurred through the windshield",
      "a dark garage with reflections on polished car paintwork",
      "a wet road at night with headlight bokeh",
      "a workshop bench with tools softly blurred",
      "a dark architectural studio with a matte graphite plinth and a single crisp spotlight"
    ],
    ganchos: [
      "snap-zoom as the product clicks into its mount",
      "unboxing: the product is pulled out and placed on the console",
      "physical proof: the product works instantly inside the moving car",
      "whip-in from the steering wheel to the product",
      "headlights flash on as the camera punches in on the product"
    ],
    orbitas: ["90-degree orbit showing the mount and side profile", "45-degree orbit revealing buttons and fit"],
    macros: ["the mounting clip mechanism", "the buttons and controls", "the material texture", "the cable or connector", "the edges and finish"],
    acoes: [
      "hands installing the product in its real place inside the car",
      "one hand on the steering wheel while the other uses the product",
      "hands adjusting the product angle on the dashboard",
      "a hand pressing the product button while driving"
    ],
    luzes: ["natural daylight through the windshield", "night city lights with reflections", "hard garage light with polished reflections", "golden-hour light through the car window"],
    herois: ["the product locked in place on the dashboard", "the product centered on the console, road blurred beyond"]
  },
  bolsas_joias: {
    nome: "Bolsas/Joias",
    fidelidade: "exact shape, metal tone, stones, chain, clasp, hardware and stitching",
    visualPadrao: "peça com acabamento metálico, fecho, ferragens e detalhes idênticos à foto",
    macroPadrao: "fecho, ferragens e brilho do acabamento",
    cenarios: [
      "a deep emerald velvet podium with brushed brass trim in an upscale boutique",
      "a polished dark stone display with soft warm bokeh",
      "a cream silk drape with soft window light",
      "a mirrored tray with reflections and warm spotlights",
      "a marble counter in a luxury boutique"
    ],
    ganchos: [
      "snap-zoom as light catches the metal",
      "unboxing: a gift box opens and the piece rises into a spotlight",
      "physical proof: the clasp opens and closes smoothly",
      "whip-in to the piece sliding across the display surface",
      "the piece swings gently, catching light, camera punching in"
    ],
    orbitas: ["45-degree orbit showing the hardware and shape", "90-degree orbit revealing thickness and stitching"],
    macros: ["the clasp mechanism", "the stones/metal polish", "the stitching and leather grain", "the hardware engraving-free surface", "the chain links"],
    acoes: [
      "a hand fastening the clasp and letting the piece catch the light",
      "hands opening the bag and showing its interior compartments",
      "a hand lifting the bag by its handle",
      "hands placing the piece into an open gift box"
    ],
    luzes: ["warm golden boutique spotlights", "soft window light", "low-key light with jewel highlights", "elegant diffuse light with rim highlights"],
    herois: ["the piece locked centered on its display", "the piece displayed still under a steady soft highlight"]
  },
  casa: {
    nome: "Casa/Cozinha/Utilidades",
    fidelidade: "exact product shape, parts, buttons, colors and materials",
    visualPadrao: "utensílio com formato, peças, botões e cores idênticos à foto",
    macroPadrao: "lâminas, encaixes e botão de acionamento",
    cenarios: [
      "a light quartz kitchen countertop beside a wooden cutting board with fresh ingredients",
      "a sleek honed marble kitchen island in a bright sunlit kitchen",
      "a clean light oak shelf in a tidy modern home",
      "a warm oak countertop with gentle steam far behind",
      "a white minimal laundry/utility room with soft daylight"
    ],
    ganchos: [
      "snap-zoom as the product starts working and the result appears instantly",
      "unboxing: the product is lifted out of the box onto the counter",
      "physical proof: ingredients transformed in seconds by the product",
      "whip-in to a messy before-scene turning tidy",
      "the button is pressed and the camera punches in on the action"
    ],
    orbitas: ["45-degree orbit showing parts and fit", "90-degree orbit revealing size and side profile"],
    macros: ["the blades and inner parts", "the lid locking mechanism", "the button and surface texture", "the food being processed", "the material finish"],
    acoes: [
      "hands using the product in its real kitchen task",
      "hands opening the lid revealing the finished result",
      "hands placing the product neatly after use",
      "hands cleaning the product quickly under running water"
    ],
    luzes: ["warm natural morning sunlight", "bright clean daylight", "soft window light with gentle steam", "airy diffused light"],
    herois: ["the product centered on the set surface with the finished result beside it", "the product standing still in a clean bright setting"]
  },
  tech: {
    nome: "Eletrônicos/Tech",
    fidelidade: "exact casing shape, buttons, ports, seams, LEDs, colors and proportions",
    visualPadrao: "carcaça com cantos arredondados, botões, portas e LEDs idênticos à foto",
    macroPadrao: "botões, portas, grade e acabamento da carcaça",
    cenarios: [
      "a matte carbon-fiber pedestal with a thin glowing edge light and drifting haze",
      "a clean modern creator desk with monitor glow softly blurred",
      "a dark brushed-aluminum stand with cyan and amber light beams",
      "a glossy black surface with neon reflections",
      "a minimal white desk with a laptop and plant blurred"
    ],
    ganchos: [
      "snap-zoom as the device powers on and its LED lights up",
      "unboxing: the box lid lifts and the device rises into a beam",
      "physical proof: the device connects instantly, indicator lighting up",
      "whip-in to the device sliding across the surface into frame",
      "a fingertip taps the device and the camera punches in"
    ],
    orbitas: ["90-degree orbit showing ports, buttons and thickness", "45-degree orbit revealing seams and casing finish"],
    macros: ["the buttons and their texture", "the ports and connectors", "the speaker grille or vents", "the LED indicator", "the casing edge and seams"],
    acoes: [
      "hands operating the device in real use (pressing, connecting or typing)",
      "hands picking up the device and showing it while using it",
      "hands plugging a cable into the device",
      "a hand placing the earbuds into the charging case, the lid closing with a click"
    ],
    luzes: ["sharp cyan and warm amber beams", "crisp neutral key light with cool rim", "neon accent light with glossy reflections", "clean daylight desk light"],
    herois: ["the device locked centered on the set surface, LED glowing", "the device standing still with a light sweep along its edge"]
  },
  moda: {
    nome: "Moda/Vestuário",
    fidelidade: "exact garment cut, fabric color, texture, seams and details",
    visualPadrao: "peça com corte, tecido, cor e costuras idênticos à foto",
    macroPadrao: "trama do tecido, costuras e acabamento",
    cenarios: [
      "an airy sunlit boutique atelier with a clothing rail blurred",
      "a minimalist cream boutique table",
      "a light oak clothing rail with soft golden light",
      "a white studio with fabric gently moving in a breeze",
      "a city street with warm afternoon sun"
    ],
    ganchos: [
      "snap-zoom as the fabric is snapped open in the air",
      "unboxing: tissue paper unfolds revealing the garment",
      "physical proof: the fabric stretches and returns to shape",
      "whip-in to the garment swinging on a hanger",
      "the garment drops onto the table and the camera punches in"
    ],
    orbitas: ["45-degree orbit showing the drape and silhouette", "90-degree orbit revealing seams and fit"],
    macros: ["the fabric weave", "the seams and finish", "the buttons or zipper", "the collar/hem detail", "the texture in the light"],
    acoes: [
      "hands smoothing and adjusting the fabric on a hanger",
      "hands folding the garment neatly on a table",
      "hands stretching the fabric to show its elasticity",
      "a hand smoothing the sleeve cuff of the garment on a light oak clothing rail"
    ],
    luzes: ["soft golden window light", "airy diffused editorial light", "warm afternoon sun", "clean bright studio light"],
    herois: ["the garment displayed centered on the hanger", "the garment folded neatly in a hero composition"]
  },
  universal: {
    nome: "Universal",
    fidelidade: "exact shape, colors, materials, parts and proportions",
    visualPadrao: "",
    macroPadrao: "",
    cenarios: [
      "a dark rock pedestal with volumetric light beams",
      "a clean light stone surface in a bright modern lifestyle interior",
      "a matte off-white pedestal with gentle sunlit bokeh",
      "a dark glossy plinth with warm rim light and haze",
      "a warm wooden table in a cozy real-life setting"
    ],
    ganchos: [
      "snap-zoom crash-in on the product as a light highlight sweeps across it",
      "unboxing: the product is lifted out of its box into the light",
      "physical proof: the product doing its main job right away",
      "whip-in to the product sliding into frame",
      "the product drops into frame and settles, camera punching in"
    ],
    orbitas: ["45-degree orbit showing shape and thickness", "90-degree orbit revealing the side profile and details"],
    macros: ["the material texture", "the edges and joints", "the buttons or functional parts", "the surface finish", "the small construction details"],
    acoes: [
      "hands using the product naturally in its real everyday purpose",
      "hands picking up the product and showing it clearly",
      "hands placing the product down after use",
      "hands demonstrating the product's main function"
    ],
    luzes: ["soft natural daylight", "dramatic volumetric beams with rim light", "warm bokeh light", "clean commercial key light"],
    herois: ["the product locked centered on the set surface", "the product standing still in a heroic three-quarter angle"]
  }
};

const SOLID_CARE_RX = /\b(cortador(es)?\s+de\s+unhas?|corta\s*unhas?|alicate(s)?\s+de\s+(unhas?|cuticulas?)|lixa(s)?\s+de\s+unhas?|manicure|pedicure|barbeador(es)?|aparador(es)?|navalha|lamina(s)?\s+de\s+barbear|depilador\w*|pinca(s)?|tesoura(s)?\s+de\s+(unhas?|sobrancelhas?)|escova(s)?\s+de\s+cabelo|pente(s)?|secador(es)?\s+de\s+cabelo|chapinha|babyliss|modelador(es)?|escova(s)?\s+(alisadora|rotativa|secadora)|escova(s)?\s+de\s+dentes?|massageador(es)?\s+facial|gua\s*sha|rolo\s+facial|pistola\s+massageadora|espatula(s)?|escova(s)?\s+(facial|eletrica)|maquininha(s)?|corretor(es)?\s+postural|palmilha(s)?|medidor(es)?\s+de\s+pressao|oximetro(s)?|termometro(s)?)\b/;
const LIQUID_CARE_RX = /\b(serum|creme|cremes|hidratante|perfume|parfum|shampoo|condicionador|oleo|locao|batom|base\s+liquida|protetor\s+solar|sabonete\s+liquido|esmaltes?|tonico|gloss|rimel|mascara\s+(facial|capilar)|colonia)\b/;
// 'esmalte' sozinho (sem alicate/cortador/lixa etc.) continua liquido; so cai aqui se NAO houver substantivo solido
const SOLID_CARE_LIQUID_ONLY_RX = /^(?!.*\b(cortador|corta|alicate|lixa|pinca|tesoura|espatula|barbeador|aparador|maquininha|depilador|chapinha|secador|escova|massageador|oximetro|termometro|corretor|palmilha)\b).*\b(serum|creme|hidratante|shampoo|condicionador|batom|locao|esmaltes?)\b/;
function isSolidCareText(t) { return SOLID_CARE_RX.test(t) && !LIQUID_CARE_RX.test(t); }

// Sub-cenário SECO para acessórios sólidos de higiene/manicure/barba/cabelo (nunca água, piscina nem frasco de creme)
MATRIZ_CINEMA_NICHOS.beleza_seco = {
  ...MATRIZ_CINEMA_NICHOS.beleza,
  nome: "Utensílios & Cuidados Sólidos",
  fidelidade: "exact shape, handle, working edge or bristles, colors and metal or plastic finish of the accessory",
  visualPadrao: "acessório sólido com cabo e acabamento metálico ou plástico, cores e formato idênticos à foto, sem frasco nem creme",
  macroPadrao: "borda de corte, articulação e acabamento do metal",
  cenarios: [
    "a dry honed light Carrara marble bathroom counter beside a softly blurred lit mirror",
    "a modern bright bathroom vanity of pale marble with warm bulbs around a softly blurred mirror",
    "a dry illuminated dressing table with a round mirror and a clean white towel folded beside it",
    "a clean pale stone shelf in a modern bathroom with soft daylight and a blurred mirror",
    "a glossy dry white marble tray on a lit vanity with soft warm reflections"
  ],
  ganchos: [
    "snap-zoom onto the accessory resting on the dry marble counter",
    "unboxing: the accessory is lifted from its case and the camera punches in on its edge",
    "physical proof: the accessory opens or clicks with a crisp precise motion",
    "whip-in as the accessory slides onto the counter and settles",
    "the accessory turns slowly in the vanity light revealing its clean finish"
  ],
  orbitas: ["45-degree orbit showing the handle and the working edge", "90-degree orbit revealing thickness and side profile"],
  macros: ["the sharp working edge and its polished finish", "the hinge, pivot or spring mechanism", "the handle grip texture", "the metal surface and its soft highlights", "the closing latch or switch"],
  acoes: [
    "the exact accessory standing alone on the dry marble counter, no hands, turning slowly to show its precise working edge",
    "the exact accessory resting alone on the dry marble counter, no hands, showing its clean silhouette and finish",
    "the exact accessory alone beside the lit mirror, no hands, highlighting its mechanism and ergonomic grip",
    "the exact accessory standing alone on the dry marble counter, no hands, closing in on its metal finish"
  ],
  luzes: ["soft warm vanity-bulb light with gentle bloom", "bright airy morning daylight on the marble", "clean beauty light with soft wrap and subtle reflections"],
  herois: ["the accessory centered on the dry marble counter, lit mirror softly blurred behind", "the accessory standing still in a heroic three-quarter angle on the marble"]
};

const ALIAS_NICHOS_CINEMA = {
  relogios: "relogios", watch: "relogios", smartwatch: "relogios",
  perfumaria: "perfumaria", perfumes: "perfumaria", perfume: "perfumaria",
  beleza: "beleza", beleza_seco: "beleza_seco", cosmeticos: "beleza", beauty: "beleza",
  suplementos: "suplementos", supplement: "suplementos",
  oculos: "oculos", eyewear: "oculos", sunglasses: "oculos",
  calcados: "calcados", footwear: "calcados",
  brinquedos: "brinquedos", toys: "brinquedos",
  pet: "pet",
  automotivo: "automotivo", home_auto_car: "automotivo",
  bolsas_joias: "bolsas_joias", joias: "bolsas_joias", jewelry: "bolsas_joias", bag_wallet: "bolsas_joias",
  casa: "casa", home_auto: "casa", ferramentas: "automotivo", tools: "automotivo",
  tech: "tech", eletronicos: "tech", audio: "tech", vr: "tech",
  moda: "moda", fashion: "moda", moda_feminina: "moda", women_fashion: "moda",
  acessorios: "universal", universal: "universal"
};

const PERSONAL_CARE_RX = /\b(cortador(es)?\s+de\s+unhas?|corta\s*unhas?|alicate(s)?\s+de\s+(unhas?|cuticulas?)|unhas?|manicure|pedicure|cuticulas?|esmaltes?|lixa(s)?\s+de\s+unhas?|barbeador(es)?|barba|aparador(es)?\s+de\s+(pelos?|barba)|navalha|depilador\w*|depilacao|pinca(s)?|sobrancelhas?|cabelos?|pente(s)?|escova(s)?\s+de\s+cabelo|higiene\s+pessoal|cuidados?\s+pessoais|cotonetes?|escova(s)?\s+de\s+dentes?|fio\s+dental|massageador(es)?\s+facial|gua\s*sha|necessaire|removedor\s+de\s+cravos?|tesoura\s+de\s+(unhas?|sobrancelhas?))\b/;
const REGEX_NICHOS_CINEMA = [
  ["relogios", /\b(relogios?|smartwatch|cronografo|watch(es)?)\b/],
  ["perfumaria", /\b(perfumes?|parfum|eau de|colonia|fragrancias?|body splash)\b/],
  ["oculos", /\b(oculos|sunglasses|eyewear|armacao)\b/],
  ["calcados", /\b(tenis|sapatos?|botas?|sandalias?|chinelos?|calcados?|sneakers?)\b/],
  ["suplementos", /\b(whey|creatina|suplementos?|pre.?treino|bcaa|colageno|termogenico|proteina|vitaminas?)\b/],
  ["beleza", /\b(serum|creme|hidratante|protetor|batom|maquiagem|shampoo|skincare|sabonete|gloss)\b/],
  ["brinquedos", /\b(brinquedos?|boneca|boneco|lego|pelucia|infantil)\b/],
  ["pet", /\b(pet|cachorro|gato|coleira|racao|arranhador)\b/],
  ["automotivo", /\b(automotiv\w*|veicular|carro|moto|volante|painel|ferramentas?|parafusadeira|furadeira|martelo|chave\s+(de\s+fenda|inglesa|philips|combinada)|trena|serra|compressor|calibrador|multimetro)\b/],
  ["bolsas_joias", /\b(bolsas?|mochila|carteira|colar|corrente|pulseira|anel|brincos?|joias?|semijoias?)\b/],
  ["tech", /\b(fones?|earbuds?|headset|bluetooth|caixa de som|mouse|teclado|carregador|power ?bank|celular|camera|microfone|drone|gamer|vr|eletronicos?)\b/],
  ["moda", /\b(camiseta|camisa|blusa|vestido|saia|calca|jaqueta|moletom|legging|conjunto|roupas?)\b/],
  ["casa", /\b(cozinha|processador|triturador|panelas?|air.?fryer|organizador|aspirador|mop|garrafa|pote|luminaria)\b/]
];

function resolverNichoCinema(hint = "", textoProduto = "") {
  const h = normalizarTexto(String(hint || "")).replace(/[\s-]+/g, "_");
  // higiene, manicure, barba, cabelo, pele e cuidados pessoais → SEMPRE Beleza (nunca cozinha/casa)
  const tNorm = normalizarTexto(textoProduto);
  // v95: PRIORIDADE MAXIMA — qualquer produto solido/mecanico de cuidado pessoal vai para Utensilios & Cuidados Solidos (nunca Beleza & Skincare)
  if (tNorm && SOLID_CARE_RX.test(tNorm) && !/\b(pet|cachorro|gato|cao)\b/.test(tNorm) && !SOLID_CARE_LIQUID_ONLY_RX.test(tNorm) && !['perfumaria', 'perfumes', 'suplementos'].includes(h)) return "beleza_seco";
  // cosméticos líquidos/skincare (sérum com vitamina C, creme, hidratante) nunca viram "suplementos"
  if (tNorm && /\b(serum|skincare|facial|creme|hidratante)\b/.test(tNorm) && !isSolidCareText(tNorm) && !["perfumaria", "perfumes"].includes(h)) return "beleza";
  // acessórios SÓLIDOS (cortador de unhas, barbeador, escova...) → sub-cenário seco, sem água nem frasco de creme
  if (tNorm && isSolidCareText(tNorm) && !/\b(pet|cachorro|gato|cao)\b/.test(tNorm) && !["perfumaria", "perfumes", "suplementos"].includes(h)) return "beleza_seco";
  if (tNorm && PERSONAL_CARE_RX.test(tNorm) && !/\b(pet|cachorro|gato|cao)\b/.test(tNorm) && !["perfumaria", "perfumes", "suplementos"].includes(h)) return LIQUID_CARE_RX.test(tNorm) ? "beleza" : "beleza_seco"; // v95: so liquido/cosmetico vira Beleza & Skincare
  // ferramentas → Automotivo/Garagem (mesmo que a interface mande "casa")
  if (h === "casa" && /\b(ferramentas?|parafusadeira|furadeira|martelo|chave\s+(de\s+fenda|inglesa|philips|combinada)|trena|serra|compressor|calibrador|multimetro)\b/.test(tNorm)) return "automotivo";
  if (h && ALIAS_NICHOS_CINEMA[h]) {
    const k = ALIAS_NICHOS_CINEMA[h];
    if (k !== "universal") return k;
  }
  const t = normalizarTexto(textoProduto);
  if (t) {
    for (const [k, rx] of REGEX_NICHOS_CINEMA) if (rx.test(t)) return k;
  }
  return h && ALIAS_NICHOS_CINEMA[h] ? ALIAS_NICHOS_CINEMA[h] : "universal";
}

function descricaoPadraoNicho(hint = "", textoProduto = "") {
  const k = resolverNichoCinema(hint, textoProduto);
  const n = MATRIZ_CINEMA_NICHOS[k] || MATRIZ_CINEMA_NICHOS.universal;
  return { nicho: k, nichoNome: n.nome, visual_description: n.visualPadrao, macro_detail: n.macroPadrao };
}

function contarCombinacoesNicho(k) {
  const n = MATRIZ_CINEMA_NICHOS[k] || MATRIZ_CINEMA_NICHOS.universal;
  return (
    n.ganchos.length *
    n.cenarios.length *
    (ORBITAS_GLOBAIS.length + n.orbitas.length) *
    n.macros.length *
    MOVIMENTOS_MACRO.length *
    n.acoes.length *
    n.luzes.length *
    (N_HERO_LOCKS_GLOBAIS.length + n.herois.length) *
    GRADES_LENTES.length *
    ANGULOS_COPY_PTBR.length
  );
}

// Histórico em memória do isolate (o cliente também envia o próprio histórico)
const HISTORICO_ROTEIROS_SERVIDOR = new Set();

function rngSeeded(seed) {
  let s = (Number(seed) >>> 0) || Math.floor(Math.random() * 2147483646) + 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
    s = Math.imul(s ^ (s >>> 13), 3266489909) >>> 0;
    return ((s ^ (s >>> 16)) >>> 0) / 4294967296;
  };
}

function fmtT(n) {
  return `${(Math.round(n * 10) / 10).toFixed(1)}s`;
}

/**
 * Gera direção de 5 cortes inédita para o produto.
 * opcoes.fixo = { cenarioSeed, luzSeed } mantém o MESMO cenário/luz em todos os clipes de um vídeo.
 * opcoes.historico = assinaturas já usadas (cliente) — nunca repete.
 */
function gerarDirecaoCinematografica({
  nicho = "",
  nomeProduto = "the product",
  detalhesProduto = "",
  detalheMacro = "",
  duracaoSegundos = 10,
  historico = [],
  fixo = null,
  papel = "product"
} = {}) {
  const k = resolverNichoCinema(nicho, `${nomeProduto} ${detalhesProduto}`);
  const N = MATRIZ_CINEMA_NICHOS[k] || MATRIZ_CINEMA_NICHOS.universal;
  const usados = new Set([...(Array.isArray(historico) ? historico : []), ...HISTORICO_ROTEIROS_SERVIDOR]);
  const rnd = Math.random;
  const pick = (arr, r = rnd) => Math.floor(r() * arr.length);

  const fixRng = fixo && (fixo.cenarioSeed != null || fixo.luzSeed != null) ? rngSeeded(Number(fixo.cenarioSeed) * 31 + Number(fixo.luzSeed || 0)) : null;
  const cenIdx = fixo && fixo.cenarioSeed != null ? Math.abs(Number(fixo.cenarioSeed)) % N.cenarios.length : pick(N.cenarios);
  const luzIdx = fixo && fixo.luzSeed != null ? Math.abs(Number(fixo.luzSeed)) % N.luzes.length : pick(N.luzes);
  const gradeIdx = fixRng ? pick(GRADES_LENTES, fixRng) : pick(GRADES_LENTES);

  const orbitas = [...N.orbitas, ...ORBITAS_GLOBAIS];
  const herois = [...N.herois, ...N_HERO_LOCKS_GLOBAIS];

  let escolha = null;
  for (let tent = 0; tent < 80; tent++) {
    const c = {
      g: pick(N.ganchos),
      o: pick(orbitas),
      m: pick(N.macros),
      mm: pick(MOVIMENTOS_MACRO),
      a: pick(N.acoes),
      h: pick(herois),
      cp: pick(ANGULOS_COPY_PTBR)
    };
    const assinatura = `${k}|c${cenIdx}|l${luzIdx}|g${c.g}|o${c.o}|m${c.m}.${c.mm}|a${c.a}|h${c.h}|cp${c.cp}`;
    escolha = { ...c, assinatura };
    if (!usados.has(assinatura)) break;
  }
  HISTORICO_ROTEIROS_SERVIDOR.add(escolha.assinatura);
  if (HISTORICO_ROTEIROS_SERVIDOR.size > 5000) HISTORICO_ROTEIROS_SERVIDOR.clear();

  const d = Math.max(4, Math.min(15, Number(duracaoSegundos) || 10));
  const f = d / 10;
  const tempos = CORTES_BASE_10S.map(([a, b]) => [fmtT(a * f), fmtT(b * f)]);
  const macroAlvo = String(detalheMacro || "").trim();
  const macroTxt = macroAlvo && !/^signature surface textures/i.test(macroAlvo) ? `${N.macros[escolha.m]} (${macroAlvo})` : N.macros[escolha.m];

  // v50: MOVIMENTO OBRIGATÓRIO EM 100% DOS CORTES (produto + câmera), zero poses estáticas
  const dinamizar = (s) =>
    String(s || "")
      .replace(/\blocked dead-steady\b/gi, "centered")
      .replace(/\blocked\b/gi, "centered")
      .replace(/\b(standing|resting|displayed) still\b/gi, "$1")
      .replace(/\s+and still\b/gi, "")
      .replace(/\bperfectly still\b/gi, "");
  const fechoAlvo = k === "relogios" ? "front, side and clasp" : "front, side and back or closure details";
  const cortes = [
    {
      corte: 1, inicio: tempos[0][0], fim: tempos[0][1], tipo: "gancho",
      texto: `quick clean whip-pan landing on a medium-wide frame revealing the full product already in motion, entire product clearly visible in sharp focus with breathing room around it, ${dinamizar(N.ganchos[escolha.g])}`
    },
    {
      corte: 2, inicio: tempos[1][0], fim: tempos[1][1], tipo: "orbita",
      texto: `fluid 180-degree orbital spin in medium-wide framing showing ${fechoAlvo} with dynamic reflections, full product clearly visible in sharp focus with breathing room around it, smooth continuous rotation, ${dinamizar(orbitas[escolha.o])}`
    },
    {
      corte: 3, inicio: tempos[2][0], fim: tempos[2][1], tipo: "macro_100mm",
      texto: `the ONLY detail shot: controlled medium close-up favoring ${macroTxt}, ${MOVIMENTOS_MACRO[escolha.mm]}, the product body still mostly in frame, never overly cropped or blurry, subject in crisp sharp focus, moderate depth of field`
    },
    {
      corte: 4, inicio: tempos[3][0], fim: tempos[3][1], tipo: "acao_humana",
      texto: `dynamic real-use interaction in fluid cinematic motion, medium-wide framing: ${N.acoes[escolha.a]}, elegant real product-in-use moment, full product visible, sharp and centered with breathing room`
    },
    {
      corte: 5, inicio: tempos[4][0], fim: tempos[4][1], tipo: "hero_lock",
      texto: `one single uninterrupted authoritative hero take in medium-wide framing, the full product centered and razor sharp with breathing room, slow smooth low-angle drift with light beams sweeping across the surface, no repeated or alternating angles, ${dinamizar(herois[escolha.h])}`
    }
  ];

  const cenario = N.cenarios[cenIdx];
  const luz = N.luzes[luzIdx];
  const grade = GRADES_LENTES[gradeIdx];
  const nome = String(nomeProduto || "the product").trim();
  const det = String(detalhesProduto || "").trim();

  const prompt = [
    `Vertical 9:16 premium TikTok Shop commercial, ${d} seconds, five hard cuts inside ONE single set with ONE consistent lighting setup.`,
    `Set: ${cenario}. Lighting: ${luz}. ${grade}.`,
    `Product: the exact ${nome}${det ? ` (${det})` : ""} shown in the reference images — every reference image is the same physical product seen from a different angle.`,
    `Preserve 100% of its geometry, colors and proportions: ${N.fidelidade}. Clean unbranded surfaces, zero gibberish text, zero distorted letters.`,
    ...cortes.map((c) => `Cut ${c.corte} (${c.inicio}-${c.fim}): ${c.texto}.`),
    `Framing rule: medium-wide or full framing in every cut, the entire product clearly visible in sharp focus with breathing room around it; at most one controlled medium close-up, never extreme macro, never overly cropped or blurry.`,
    `Smooth motion in every cut: continuous gentle rotation, dynamic light sweep, fluid cinematic camera moves, no frozen frames; transitions are quick and clean, every scene fully sharp, and the last cut is a single uninterrupted take.`,
    `Same set, same lighting and the same identical product in every cut; product always sharp and the most important element in frame.`,
    `Strictly never show or set the scene in: ${NICHE_FORBIDDEN_ENV[k] || NICHE_FORBIDDEN_ENV.universal}.`,
    `No on-screen text, no subtitles, no watermark, no logos, no speech.`
  ].join(" ").replace(/\s{2,}/g, " ").trim();

  const copy = ANGULOS_COPY_PTBR[escolha.cp];
  return {
    nicho: k,
    nichoNome: N.nome,
    papel,
    assinatura: escolha.assinatura,
    cenario,
    luz,
    grade,
    cortes,
    anguloCopy: copy,
    prompt,
    fidelidade: N.fidelidade,
    totalCombinacoes: contarCombinacoesNicho(k)
  };
}

function sortearAnguloCopy(excluirIds = []) {
  const ex = new Set(Array.isArray(excluirIds) ? excluirIds : []);
  const pool = ANGULOS_COPY_PTBR.filter((c) => !ex.has(c.id));
  const src = pool.length ? pool : ANGULOS_COPY_PTBR;
  return src[Math.floor(Math.random() * src.length)];
}


// ============================================================================
// MOTOR DE IMAGEM/ÂNGULOS (v48): Nano Banana 2.1 Edit → Flux-3 Edit → Nano Banana Edit
// ============================================================================
const SCENE_MODEL_NB21_EDIT = "google/nano-banana-2.1/edit";
const SCENE_MODEL_FLUX3_EDIT = "blackforestlabs/flux-3/edit-image";
const SCENE_MODEL_NB_EDIT_LEGACY = "fal-ai/nano-banana/edit";
const ANGLE_MODEL_NB_PRO_EDIT = "fal-ai/nano-banana-pro/edit";
const ANGLE_MODEL_KONTEXT = "fal-ai/flux-pro/kontext";
const ANGLE_MODEL_KONTEXT_MULTI = "fal-ai/flux-pro/kontext/multi";
const ANGLE_MODEL_FLUX2_EDIT = "fal-ai/flux-2/edit";
const ANGLE_MODEL_SEEDREAM_EDIT = "fal-ai/bytedance/seedream/v3/edit";
const SCENE_EDIT_CHAIN = [SCENE_MODEL_NB21_EDIT, SCENE_MODEL_FLUX3_EDIT, SCENE_MODEL_NB_EDIT_LEGACY];

const ALLOWED_SCENE_MODELS = new Set([
  SCENE_MODEL_NB21_EDIT,
  SCENE_MODEL_FLUX3_EDIT,
  "fal-ai/nano-banana/edit",
  "fal-ai/nano-banana",
  "fal-ai/flux-pro/v1.1",
  "fal-ai/flux-pro/kontext",
  "fal-ai/flux/dev",
  "fal-ai/flux/schnell",
]);

// ============================================================================
// MOTOR DE VÍDEO (v48) — troque aqui: "seedance-2.5" | "h3-max" | "wan-2.2"
// (override sem deploy de código: env VIDEO_ENGINE ou body.videoEngine)
// ============================================================================
// V53: motor padrão econômico = MiniMax H3-Max (reference-to-video → image-to-video → turbo → Wan 2.2)
// V101: motor padrão = Veo 3.1 (econômico: lite sem áudio; "veo-3.1-native": fast com trilha+SFX nativos)
const VIDEO_ENGINE = "veo-3.1";

const CLIP_MODEL_SEEDANCE25_REF = "bytedance/seedance-2.5/us/reference-to-video";
const CLIP_MODEL_H3_MAX_REF = "minimax/h3-max/reference-to-video";
const CLIP_MODEL_H3_MAX = "minimax/h3-max/image-to-video";
const CLIP_MODEL_H3_MAX_TURBO = "minimax/h3-max-turbo/image-to-video";
const CLIP_MODEL_WAN22_A14B = "fal-ai/wan/v2.2-a14b/image-to-video";
const CLIP_MODEL_VEO31_LITE = "fal-ai/veo3.1/lite/image-to-video";
const CLIP_MODEL_VEO31_FAST = "fal-ai/veo3.1/fast/image-to-video";
const VEO_CLIP_SECONDS = 8;

// Cadeia de fallback por motor (rede de segurança final: Wan 2.2 A14B)
const VIDEO_ENGINE_CHAINS = {
  "veo-3.1": [CLIP_MODEL_VEO31_LITE, CLIP_MODEL_VEO31_FAST, CLIP_MODEL_H3_MAX, CLIP_MODEL_WAN22_A14B],
  "veo-3.1-native": [CLIP_MODEL_VEO31_FAST, CLIP_MODEL_VEO31_LITE, CLIP_MODEL_H3_MAX, CLIP_MODEL_WAN22_A14B],
  "h3-max": [CLIP_MODEL_H3_MAX_REF, CLIP_MODEL_H3_MAX, CLIP_MODEL_H3_MAX_TURBO, CLIP_MODEL_WAN22_A14B],
  "seedance-2.5": [CLIP_MODEL_SEEDANCE25_REF, CLIP_MODEL_H3_MAX, CLIP_MODEL_WAN22_A14B],
  "wan-2.2": [CLIP_MODEL_WAN22_A14B],
};

// Créditos cobrados do usuário por clipe (mantido 3 — sistema de créditos intacto)
const CLIP_MODEL_TIERS = {
  [CLIP_MODEL_VEO31_LITE]: 3,
  [CLIP_MODEL_VEO31_FAST]: 3,
  [CLIP_MODEL_SEEDANCE25_REF]: 3,
  [CLIP_MODEL_H3_MAX_REF]: 3,
  [CLIP_MODEL_H3_MAX]: 3,
  [CLIP_MODEL_H3_MAX_TURBO]: 3,
  [CLIP_MODEL_WAN22_A14B]: 3,
};

const CLIP_MODEL_LABELS = {
  [CLIP_MODEL_VEO31_LITE]: "Veo 3.1 Lite",
  [CLIP_MODEL_VEO31_FAST]: "Veo 3.1 Fast",
  [CLIP_MODEL_SEEDANCE25_REF]: "Seedance 2.5 Reference (multi-corte)",
  [CLIP_MODEL_H3_MAX_REF]: "MiniMax H3-Max Reference",
  [CLIP_MODEL_H3_MAX]: "MiniMax H3-Max",
  [CLIP_MODEL_H3_MAX_TURBO]: "MiniMax H3-Max Turbo",
  [CLIP_MODEL_WAN22_A14B]: "Wan 2.2 A14B",
};

// Segundos por clipe de cada motor
const SEEDANCE_RESOLUTION = "720p";
const H3_MAX_DURATION = 6;
const H3_MAX_RESOLUTION = "768P";

// Custo US$ por SEGUNDO (tabela fal.ai em 02/12/2026; Wan é preço fixo por clipe de 5s = 0,15/5).
// Ajustável via env FAL_CLIP_COSTS_JSON (valores por segundo), ex: {"minimax/h3-max/image-to-video":0.08}
const CLIP_COST_USD_PER_SEC_DEFAULT = {
  [CLIP_MODEL_VEO31_LITE]: 0.05, // estimativa (ajuste via FAL_CLIP_COSTS_JSON)
  [CLIP_MODEL_VEO31_FAST]: 0.15, // estimativa conservadora (com áudio nativo)
  [CLIP_MODEL_SEEDANCE25_REF]: 0.473,
  [CLIP_MODEL_H3_MAX_REF]: 0.05, // V53: reference-to-video US$ 0,05/s
  [CLIP_MODEL_H3_MAX]: 0.03, // V53: image-to-video US$ 0,03/s
  [CLIP_MODEL_H3_MAX_TURBO]: 0.03, // estimativa (ajuste via FAL_CLIP_COSTS_JSON)
  [CLIP_MODEL_WAN22_A14B]: 0.03,
};

// TETOS POR VÍDEO COMPLETO (informativos; só bloqueiam se CLIP_ENFORCE_BUDGET=true)
const BUDGET_BRL_10S = 2.77;
const BUDGET_BRL_30S = 5.5;
// false = NUNCA bloqueia (orçamento apenas informativo)
const CLIP_ENFORCE_BUDGET = false;
const NON_CLIP_RESERVE_USD = 0.05; // cena-base + margem de narração
const USD_TO_BRL_DEFAULT = 5.47; // override: env USD_TO_BRL

const DEFAULT_SCENE_MODEL_EDIT = SCENE_MODEL_NB21_EDIT;
const DEFAULT_SCENE_MODEL_T2I = "fal-ai/flux-pro/v1.1";
const DEFAULT_CLIP_MODEL = VIDEO_ENGINE_CHAINS[VIDEO_ENGINE][0];

// Trava universal de fidelidade + limpeza de marca para imagens/ângulos
const IMAGE_FIDELITY_CLEAN_LOCK =
  "Preserve 100% of the real product's geometry, colors, proportions, dial layout, screws, buttons, ports, seams and hardware exactly as in the reference images; erase ONLY trademark logos and brand names — clean unbranded surfaces, zero gibberish text, zero distorted letters.";

// Wan 2.2 A14B: 81 frames @ 16 fps = 5,0s por clipe (custo fixo e previsível)
const WAN22_FPS = 16;
const WAN22_FRAMES = 81;
const WAN22_CLIP_SECONDS = 5;
const WAN22_RESOLUTION_DEFAULT = "480p"; // override: env WAN22_RESOLUTION (480p | 580p | 720p)

// ============================================================================
// TRAVAS DE FIDELIDADE (geometria do produto idêntica em TODOS os cortes)
// ============================================================================
const NO_MIRROR_CLAUSE =
  "NEVER horizontally flip or mirror the product; keep all asymmetric components (knobs, dials, buttons, pins, blades, crowns) on their exact original physical side as shown in the reference image.";

const NO_HANDS_CLAUSE =
  "Strictly NO hands, NO fingers, NO human body parts; the product stands or rotates solo on the surface.";

const PRODUCT_GEOMETRY_LOCK =
  `Exact same product geometry, case shape, bezel, dial layout and strap as the reference image — zero redesign, zero model substitution. ${NO_MIRROR_CLAUSE}`;

const WATCH_GEOMETRY_DETAIL_LOCK =
  "The watch keeps its exact case outline (an octagonal case stays octagonal, a round case stays round), the same bezel and bezel screws, the same number and position of chronograph subdials, the same hands, indices, crown, pushers and bracelet links as the reference.";

const WATCH_DEBRAND_CLAUSE =
  "Dial, bezel, case and strap surfaces are clean and unbranded: no brand names, no logos, no wordmarks or lettering anywhere on the watch — keep only indices, hands and subdial markings.";

// Kit 6 Ângulos (nano-banana-2.1/edit): remove SOMENTE texto/logotipo de marca; geometria, cores e texturas idênticas
// Unidade única & cor única: nunca misturar variações de cor nem unidades duplicadas no mesmo ângulo
const SINGLE_UNIT_CLAUSE =
  "If the reference shows multiple units or several color variations side by side (for example a kit in black, pink and white), render ONLY ONE single unit: the darkest, sharpest and most prominent color variant (for example the black one), centered alone in the frame. Remove every duplicate unit and every other color variant; never blend colors and never show two units. Never render any box, outer packaging, blister, cardboard sleeve or price tag: show only the bare product.";

const ANGLE_BRAND_REMOVAL_CLAUSE =
  "Remove only the brand name text and logo from the product surface, dial or label; keep 100% of the geometry, colors and textures identical to the reference, with every other detail untouched.";

// Direção do perfil nos ângulos do Kit (o Ângulo 3 saía virado para a direita como o Ângulo 2)
const ANGLE_LEFT_CLAUSE =
  "Object facing LEFT: the product points toward the LEFT edge of the image, its left side flank in the foreground facing the camera, the opposite side from the right profile, 3/4 left profile view. Never facing right.";
const ANGLE_RIGHT_CLAUSE =
  "Object facing RIGHT: the product points toward the RIGHT edge of the image, its right side flank facing the camera, 3/4 right profile view. Never facing left.";

const PRODUCT_DEBRAND_CLAUSE =
  "Clean unbranded surface, dial and label: all brand names, logos, wordmarks and trademark lettering are removed from the product surface; keep the exact same shape, colors, materials and label layout as clean unbranded areas, zero brand logo text.";

// ============================================================================
// CENÁRIO ÉPICO POR NICHO (composição dos vídeos campeões, já na cena-base)
// ============================================================================
const EPIC_NICHE_SETS = {
  watch: {
    dry: "standing on a dark volcanic rock pedestal topped with a brushed carbon-fiber plate, dramatic volumetric studio light beams cutting through thin haze from above, deep charcoal background with warm amber bokeh, low-key cinematic lighting with a crisp rim light tracing the case edges",
    wet: "fine water droplets beaded on the dark rock surface",
  },
  supplement: {
    dry: "standing on a dark basalt rock pedestal, a subtle cloud of fine powder particles suspended in the air behind the product, hard volumetric light beams through thin haze, deep black background with cool teal rim light and warm amber accents",
    wet: "cold water droplets and a light condensation sheen on the rock",
  },
  beauty: {
    dry: "standing on a polished black marble pedestal, soft volumetric light beams through light mist, warm champagne bokeh background, elegant soft rim light",
    wet: "a shallow still water surface around the pedestal with fine droplets and gentle ripples",
  },
  tech: {
    dry: "standing on a matte carbon-fiber pedestal with a thin glowing edge light, subtle drifting haze, sharp cyan and warm amber light beams, dark gradient tech background with soft bokeh",
    wet: "",
  },
  solidcare: {
    dry: "resting on a dry polished light marble bathroom counter beside a softly blurred illuminated mirror, soft warm vanity-bulb light, clean bright elegant look",
    wet: "",
  },
  default: {
    dry: "standing on a dark rock pedestal, dramatic volumetric studio light beams through thin haze, deep dark background with warm bokeh, crisp rim light",
    wet: "fine water droplets on the pedestal surface",
  },
};

const EPIC_SET_SAFETY =
  "all effects stay behind and around the product, never covering it; the product is the sharpest and best-lit element in frame";

function buildEpicNicheSet(nicheKey, dryOnly) {
  const s = EPIC_NICHE_SETS[nicheKey] || EPIC_NICHE_SETS.default;
  return [s.dry, !dryOnly && s.wet ? s.wet : "", EPIC_SET_SAFETY].filter(Boolean).join(", ");
}

function nicheKeyFromCtx(ctx) {
  if (ctx.isWatch) return "watch";
  if (ctx.isSupplement) return "supplement";
  if (ctx.isSolidCare) return "solidcare";
  if (ctx.isBeauty) return "beauty";
  if (ctx.isTech) return "tech";
  return "default";
}

// Troca "fundo liso/branco" do prompt do front pelo cenário cinematográfico
function neutralizePlainBackground(text) {
  return String(text || "")
    .replace(
      /\b(?:on\s+an?\s+|against\s+an?\s+|with\s+an?\s+)?(?:plain|clean|seamless|solid|pure|simple|blank|empty)\s+(?:white\s+|grey\s+|gray\s+|neutral\s+|light\s+|beige\s+)?(?:studio\s+)?(?:background|backdrop|sweep)\b/gi,
      "within a cinematic environment"
    )
    .replace(/\s{2,}/g, " ")
    .trim();
}

// ============================================================================
// SANITIZADOR DE MARCAS REGISTRADAS (anti-punição TikTok Shop)
// marca+modelo → termo genérico; marca de moda/luxo sozinha → removida
// Extras via env BRAND_BLOCKLIST_EXTRA="Marca1,Marca2"
// ============================================================================
const TRADEMARK_RULES_BASE = [
  // ---- Relógios ----
  { brand: "invicta", models: "zeus|bolt|pro\\s*diver|reserve|subaqua|venom|speedway|russian\\s+diver|excursion|aviator|specialty|lupah|coalition\\s+forces|s1\\s+rally|magnu[mn]|grand\\s+diver|marvel|dc\\s+comics", pt: "relógio", en: "watch", bare: true },
  // "Magnun" (grafia comum de linha de relógio de marca) → sempre removida, mesmo sem a marca
  { brand: "magnun", models: "", pt: "", en: "", bare: false },
  { brand: "rolex", models: "submariner|daytona|datejust|gmt[\\s-]?master(?:\\s*ii)?|yacht[\\s-]?master|day[\\s-]?date|oyster(?:\\s+perpetual)?|explorer|sea[\\s-]?dweller|milgauss|sky[\\s-]?dweller|cosmograph", pt: "relógio", en: "watch", bare: true },
  { brand: "omega(?!\\s*-?\\s*\\d)", models: "speedmaster|seamaster|constellation|de\\s+ville|aqua\\s+terra|moonwatch|planet\\s+ocean", pt: "relógio", en: "watch", bare: true },
  { brand: "tag[\\s-]?heuer", models: "carrera|monaco|aquaracer|formula\\s*1|autavia", pt: "relógio", en: "watch", bare: true },
  { brand: "audemars(?:\\s+piguet)?", models: "royal\\s+oak|offshore", pt: "relógio", en: "watch", bare: true },
  { brand: "patek(?:\\s+philippe)?", models: "nautilus|aquanaut|calatrava", pt: "relógio", en: "watch", bare: true },
  { brand: "hublot", models: "big\\s+bang|classic\\s+fusion", pt: "relógio", en: "watch", bare: true },
  { brand: "cartier", models: "santos|tank|ballon\\s+bleu|panth[eè]re|pasha", pt: "relógio", en: "watch", bare: true },
  { brand: "breitling", models: "navitimer|superocean|chronomat|avenger|premier", pt: "relógio", en: "watch", bare: true },
  { brand: "richard\\s+mille", models: "rm\\s*\\d+", pt: "relógio", en: "watch", bare: true },
  { brand: "casio", models: "g[\\s-]?shock|edifice|vintage|pro\\s*trek|baby[\\s-]?g", pt: "relógio", en: "watch", bare: true },
  { brand: "g[\\s-]?shock", models: "", pt: "relógio", en: "watch", bare: true },
  { brand: "seiko|citizen|tissot|technos|bulova|fossil|swatch|longines|iwc|panerai|tudor|mondaine", models: "", pt: "relógio", en: "watch", bare: true },
  // ---- Apple / Samsung / áudio ----
  { brand: "apple\\s+watch", models: "series\\s*\\d+|ultra(?:\\s*\\d)?|se", pt: "smartwatch", en: "smartwatch", bare: true },
  { brand: "(?:apple\\s+)?airpods", models: "pro(?:\\s*\\d)?|max|\\d", pt: "fones sem fio", en: "wireless earbuds", bare: true },
  { brand: "(?:apple\\s+)?iphone(?:\\s*\\d+)?", models: "pro|max|plus|mini|se", pt: "celular", en: "smartphone", bare: true },
  { brand: "(?:apple\\s+)?ipad", models: "pro|air|mini", pt: "tablet", en: "tablet", bare: true },
  { brand: "(?:apple\\s+)?macbook", models: "pro|air", pt: "notebook", en: "laptop", bare: true },
  { brand: "apple", models: "", pt: "", en: "", bare: false },
  { brand: "(?:samsung\\s+)?galaxy\\s+watch(?:\\s*\\d+)?", models: "classic|ultra|active|pro", pt: "smartwatch", en: "smartwatch", bare: true },
  { brand: "(?:samsung\\s+)?galaxy\\s+buds(?:\\s*\\d+)?", models: "pro|live|fe|plus", pt: "fones sem fio", en: "wireless earbuds", bare: true },
  { brand: "samsung(?:\\s+galaxy)?", models: "", pt: "", en: "", bare: false },
  { brand: "jbl|bose|beats\\s+by\\s+dre|beats\\s+(?:studio|solo|fit|flex)|sony|xiaomi|huawei|garmin", models: "", pt: "", en: "", bare: false },
  // ---- Tênis ----
  { brand: "(?:nike\\s+)?air\\s+(?:max|force(?:\\s*1)?|jordan|zoom)(?:\\s*\\d+)?", models: "", pt: "tênis", en: "sneakers", bare: true },
  { brand: "nike\\s+dunk", models: "low|high", pt: "tênis", en: "sneakers", bare: true },
  { brand: "(?:adidas\\s+)?yeezy", models: "boost(?:\\s*\\d+)?", pt: "tênis", en: "sneakers", bare: true },
  { brand: "adidas", models: "superstar|samba|ultraboost|forum|campus|gazelle|stan\\s+smith", pt: "tênis", en: "sneakers", bare: false },
  { brand: "nike|puma|new\\s+balance|asics|mizuno|reebok|under\\s+armour", models: "", pt: "", en: "", bare: false },
  // ---- Perfumes (marca+modelo → "perfume"; marca sozinha → removida) ----
  { brand: "dior", models: "sauvage|j[’']?adore|homme|fahrenheit|miss\\s+dior|poison|hypnotic\\s+poison", pt: "perfume", en: "perfume", bare: false },
  { brand: "chanel", models: "n[º°o.]?\\s*5|bleu(?:\\s+de\\s+chanel)?|coco(?:\\s+mademoiselle)?|chance|allure", pt: "perfume", en: "perfume", bare: false },
  { brand: "paco\\s+rabanne|rabanne", models: "1\\s*million|one\\s+million|invictus|phantom|lady\\s+million|olymp[eé]a|fame", pt: "perfume", en: "perfume", bare: false },
  { brand: "carolina\\s+herrera", models: "good\\s+girl|212(?:\\s+vip)?(?:\\s+men)?|bad\\s+boy", pt: "perfume", en: "perfume", bare: false },
  { brand: "yves\\s+saint\\s+laurent|saint\\s+laurent|ysl", models: "y|libre|black\\s+opium|l[’']homme|myslf", pt: "perfume", en: "perfume", bare: false },
  { brand: "lanc[oô]me", models: "la\\s+vie\\s+est\\s+belle|id[oô]le|tr[eé]sor", pt: "perfume", en: "perfume", bare: false },
  { brand: "jean\\s+paul\\s+gaultier", models: "le\\s+male|le\\s+beau|scandal|la\\s+belle", pt: "perfume", en: "perfume", bare: false },
  { brand: "azzaro", models: "wanted|chrome|the\\s+most\\s+wanted", pt: "perfume", en: "perfume", bare: false },
  { brand: "giorgio\\s+armani", models: "acqua\\s+di\\s+gi[oò]|my\\s+way|code", pt: "perfume", en: "perfume", bare: false },
  { brand: "dolce\\s*(?:&|e|and)\\s*gabbana", models: "light\\s+blue|the\\s+one", pt: "perfume", en: "perfume", bare: false },
  // ---- Moda / luxo (apenas remove) ----
  { brand: "gucci|louis\\s+vuitton|prada|versace|herm[eè]s|balenciaga|fendi|burberry|givenchy|michael\\s+kors|calvin\\s+klein|tommy\\s+hilfiger|polo\\s+ralph\\s+lauren|ralph\\s+lauren|hugo\\s+boss|emporio\\s+armani|armani\\s+exchange|armani|ray[\\s-]?ban|oakley|victoria[’']?s\\s+secret|lacoste|bvlgari|bulgari|tiffany\\s*&\\s*co\\.?|pandora|swarovski|montblanc|mont\\s+blanc", models: "", pt: "", en: "", bare: false },
];

function escapeRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileTrademarkRule(rule) {
  const modelsPart = rule.models ? `((?:[\\s-]+(?:${rule.models}))*)` : "()";
  const src = `(?<![\\p{L}\\p{N}])((?:d[aoe]s?|by|from|of|da\\s+marca|do\\s+modelo)\\s+)?(?:${rule.brand})${modelsPart}(?![\\p{L}\\p{N}])`;
  return { ...rule, src };
}

const TRADEMARK_RULES_COMPILED = TRADEMARK_RULES_BASE.map(compileTrademarkRule);
let TRADEMARK_EXTRA_KEY = "";
let TRADEMARK_EXTRA_RULES = [];

function configureTrademarkExtras(env) {
  const raw = String(env?.BRAND_BLOCKLIST_EXTRA || "").trim();
  if (raw === TRADEMARK_EXTRA_KEY) return;
  TRADEMARK_EXTRA_KEY = raw;
  TRADEMARK_EXTRA_RULES = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2)
    .map((name) =>
      compileTrademarkRule({
        brand: escapeRegex(name).replace(/\s+/g, "[\\s-]?"),
        models: "",
        pt: "",
        en: "",
        bare: false,
      })
    );
}

function getTrademarkRules() {
  return TRADEMARK_EXTRA_RULES.length ? [...TRADEMARK_RULES_COMPILED, ...TRADEMARK_EXTRA_RULES] : TRADEMARK_RULES_COMPILED;
}

function hasTrademark(text) {
  const s = String(text || "");
  if (!s.trim()) return false;
  return getTrademarkRules().some((r) => new RegExp(r.src, "iu").test(s));
}

function sanitizeTrademarks(input, lang = "pt") {
  let text = String(input ?? "");
  if (!text.trim()) return { text: "", removed: [] };
  const removed = [];
  text = text.replace(/[®™©]/g, "");

  for (const rule of getTrademarkRules()) {
    const re = new RegExp(rule.src, "giu");
    text = text.replace(re, (match, prep, models, offset, whole) => {
      removed.push(match.trim());
      const hasModel = Boolean(models && models.trim());
      const noun = hasModel || rule.bare ? (lang === "en" ? rule.en : rule.pt) || "" : "";
      if (!noun) return " ";
      const before = String(whole).slice(Math.max(0, offset - 40), offset).toLowerCase().replace(/\s+$/u, "");
      const nouns = [rule.pt, rule.en].filter(Boolean).map((n) => n.toLowerCase());
      const precededByNoun = nouns.some(
        (n) => before.endsWith(n) && !/\p{L}$/u.test(before.slice(0, before.length - n.length))
      );
      if (precededByNoun) return " ";
      return `${prep || ""}${noun}`;
    });
  }

  if (removed.length === 0) return { text: String(input ?? "").replace(/[®™©]/g, ""), removed };

  text = text
    .replace(/\(\s*\)/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([,.;:!?])/g, "$1")
    .replace(/([,;:])\s*(?=[,;:.!?])/g, "")
    .replace(/(?<!\p{L})(\p{L}+)(?:\s+\1)+(?!\p{L})/giu, "$1")
    .replace(/^[\s,;:.-]+/, "")
    .replace(/(^|[.!?]\s+)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase())
    .trim();

  return { text, removed: [...new Set(removed)] };
}

// ============================================================================
// V53: BLINDAGEM ANTI-BANIMENTO (TikTok Shop) — texto de narração/legenda/CTA
//  1) demonstrativos duplicados ("esse este relógio" → "este relógio")
//  2) escassez falsa (enquanto ainda tem estoque, últimas unidades, antes que acabe...)
//  3) características ausentes dos prints (ex.: à prova d'água) — só passam se a ficha técnica afirmar
// ============================================================================
const DEMONSTRATIVE_WORD = "(?:est[ea]s?|ess[ea]s?|aquel(?:e|a|es|as))";
const DUP_DEMONSTRATIVE_RX = new RegExp(String.raw`(?<![\p{L}])${DEMONSTRATIVE_WORD}(?:\s+${DEMONSTRATIVE_WORD})+(?![\p{L}])`, "giu");
const SCARCITY_RXS = [
  /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:enquanto|até)\s+(?:ainda\s+)?(?:tem|tiver|houver|há|durar)\s+(?:o\s+)?estoque/giu,
  /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*antes\s+que\s+(?:o\s+estoque\s+)?(?:acabe|esgote|termine|acaba)(?:\s+o\s+estoque)?/giu,
  /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:[úu]ltimas?\s+unidades?|[úu]ltimas?\s+pe[çc]as?|[úu]ltimo\s+lote|estoque\s+(?:limitado|acabando|baixo|quase\s+esgotado)|quase\s+esgotad[oa]s?|corre\s+que\s+(?:est[áa]\s+)?acabando|restam\s+poucas?\s+unidades?|poucas?\s+unidades?\s+(?:restantes?|dispon[íi]veis?))/giu,
];
const WATERPROOF_RX = /\s*(?:,|(?<![\p{L}])e(?![\p{L}]))?\s*(?:totalmente\s+|100%\s+)?(?:[àa]\s+prova\s+d['’´`]?\s*[áa]gua|resistente\s+[àa]\s+[áa]gua|imperme[áa]vel|waterproof)(?:\s+e(?![\p{L}]))?/giu;

function specsAffirmWaterproof(specs) {
  const t = String(specs || "");
  WATERPROOF_RX.lastIndex = 0;
  const has = WATERPROOF_RX.test(t);
  WATERPROOF_RX.lastIndex = 0;
  if (!has) return false;
  return !/(?<![\p{L}])(n[ãa]o|sem|nunca)(?![\p{L}])[^.;,]{0,24}(?:prova\s+d|resistente|imperme|waterproof)/iu.test(t);
}

// Remove palavra repetida em sequência ("no no", "de de", "o o"), sem diferenciar maiúsculas/minúsculas
function dedupeConsecutiveWords(text) {
  return String(text || "").replace(/(?<![\p{L}\p{N}])([\p{L}]+)(?:[ \t]+\1)+(?![\p{L}\p{N}])/giu, "$1");
}

function sanitizeCopyClaims(input, opts = {}) {
  let t = String(input ?? "");
  if (!t.trim()) return t;
  t = t.replace(DUP_DEMONSTRATIVE_RX, (m) => m.trim().split(/\s+/).pop());
  t = dedupeConsecutiveWords(t);
  for (const rx of SCARCITY_RXS) t = t.replace(rx, "");
  if (!specsAffirmWaterproof(opts.specs)) t = t.replace(WATERPROOF_RX, "");
  return t
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;])\s*([.!?])/g, "$2")
    .replace(/,\s*,/g, ",")
    .replace(/([.!?])\s*[,;]/g, "$1")
    .replace(/^[\s,;]+/, "")
    .replace(/(?<![\p{L}])(?:com|e|de|do|da|em|para)\s*([.!?])/giu, "$1")
    .trim();
}

// Limpa campos de roteiro/prompt vindos do banco de prompts (select_prompt)
const SCRIPT_KEY_RE = /(roteiro|script|narra|legenda|caption|hook|cta|fala|copy|titulo|title|nomeProduto|productName)/i;
const PROMPT_KEY_RE = /prompt/i;
const SKIP_KEY_RE = /(url|arquivo|mp3|mp4|preview|assinatura|negative|^id$|Id$)/i;

function sanitizeScriptFieldsDeep(value, key = "", depth = 0) {
  if (depth > 6 || value == null) return value;
  if (typeof value === "string") {
    if (!key || SKIP_KEY_RE.test(key)) return value;
    if (PROMPT_KEY_RE.test(key)) return sanitizeTrademarks(value, "en").text;
    if (SCRIPT_KEY_RE.test(key)) return sanitizeCopyClaims(sanitizeTrademarks(value, "pt").text);
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => sanitizeScriptFieldsDeep(v, key, depth + 1));
  if (typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = sanitizeScriptFieldsDeep(v, k, depth + 1);
    return out;
  }
  return value;
}

// ============================================================================
// PROMPTS DE VÍDEO (curtos, afirmativos, 1 ação + 1 movimento de câmera por clipe)
// ============================================================================
const CAMERA_MOVES_PRODUCT = [
  "The camera whip-pans quickly into a medium-wide frame with the full product sharp and centered while it keeps rotating.",
  "The camera sweeps in a fast arc from left to right around the rotating product, creating strong background parallax and a dynamic light sweep.",
  "The camera rises in a dynamic crane-up move while the product turns continuously and stays centered.",
  "The camera sweeps in a fast arc from right to left around the rotating product with strong parallax and light beams sliding across its surface.",
  "The camera pulls back in a fast dolly-out while the product keeps spinning, revealing the environment.",
  "The camera makes a gentle push-in with a slight upward tilt while the product rotates, ending on a sharp medium-wide front view with the whole product in frame.",
];

const CAMERA_MOVES_HUMAN = [
  "The camera tracks smoothly toward the product in use in medium-wide framing with a light sweep, the whole product visible and sharp.",
  "The camera whips sideways alongside the product in use, keeping it centered in frame with continuous motion.",
  "The camera pushes in gently toward the product, ending on a crisp controlled medium close-up that never crops the product.",
];

const CLIP_NEG_BASE =
  "duplicate product, second product lying on the counter, extra copy of the product in the background, small bottle in hand, bathrobe, spa robe, woman in robe, towel turban, cream drop on palm, white flash, overexposed frame, flash frame, cream drop in palm, white blob on hand, liquid in palm, dollop of cream, droplet on hand, static first frame, wet shine on hands, oily hands, glossy wet hands, lotion on hands, fictional skincare routine, abrupt zoom, exaggerated zoom, rubbing hands together, applying cream, applying lotion, applying serum, oil on hands, empty-hand skincare gesture, hidden dial, missing wheel, flattened buttons, static image, still frame, frozen, no motion, slideshow, stutter, jitter, flicker, blurry, low quality, worst quality, jpeg artifacts, overexposed, oversaturated, color shift, subtitles, captions, text overlay, watermark, morphing, warping, melting, deformed, distorted, changing shape, duplicate product, extra objects, cropped product, scene cut, transition, starburst, star flare, lens flare, sparkles, sparks, glitter, twinkling stars, light flares, fake light effects";
const CLIP_NEG_PRODUCT =
  "warped label, garbled text, changing logo, extra lid, stacked lids, bent container, stretched product, floating extra parts, different product model, redesigned product";
const CLIP_NEG_WATCH =
  "different watch model, round case replacing angular case, octagonal case turning round, redesigned bezel, missing subdials, extra subdials, changed dial layout, changed strap, model substitution, melting bracelet, fast spinning watch";
// v49: sem termos anatômicos (disparavam o content checker da fal.ai)
const CLIP_NEG_HUMAN =
  "duplicated product, product changing shape, product melting, crowd in background, walking backwards, dropping the product, cluttered frame";
const CLIP_NEG_DEBRAND = "brand logo, brand name, wordmark, lettering on product";

// ============================================================================
// v49: BLINDAGEM CONTRA O CONTENT CHECKER DA FAL.AI
// 1) Nenhum prompt enviado à fal.ai contém rosto/face/skin/body ou termos
//    anatômicos negativos — cenas de uso viram "produto em uso elegante".
// 2) Bloqueio (content checker / flagged) → fallback imediato com prompt 100%
//    focado no produto: imagem → fal-ai/nano-banana/edit, vídeo → H3-Max.
// ============================================================================
const FAL_UNSAFE_TERMS_RX =
  /\b(rostos?|faces?|facial|skin|pele|body|bodies|corpo|heads?|eyes?|olhos?|portraits?|lips?|neck(?:line)?s?|pesco[cç]o|chest|torso|cheeks?|cheekbones?|collarbones?|anatom\w*|fingers?|fingertips?|dedos?|limbs?|nude|naked|nudity|bare|flesh|shirtless|deformed|disfigured|mutated|mutilated|blink\w*|smil\w*|breath\w*|kiss\w*|sexy|sensual\w*|lingerie|bikini|underwear|cleavage|child(?:ren)?|kids?|bab(?:y|ies)|crian[cç]as?|infantil)\b/i;

const FAL_SAFE_REPLACEMENTS = [
  [/\b(?:full\s+)?(?:upright\s+)?(front|rear|back|main|hero|top|bottom|side)\s+faces?\b/gi, "$1 side"],
  [/\bwatch\s+faces?\b/gi, "dial"],
  [/\bdial\s*\/\s*faces?\b/gi, "dial"],
  [/\bfaces?\s+of\s+the\b/gi, "front of the"],
  [/\bclock\s+faces?\b/gi, "dial"],
  [/\bbody\s+(?:splash|mist)\b/gi, "fragrance mist"],
  [/\bcar\s+body(?:work)?\b/gi, "car paintwork"],
  [/\bcase\s+body\b/gi, "case"],
  [/\b(?:product|bottle|device|main)\s+body\b/gi, "product"],
  [/\bbody\s+of\s+the\s+(product|bottle|device|watch|case)\b/gi, "$1"],
  [/\bface\s*down\b/gi, "upside down"],
  [/\bface\s*up\b/gi, "upright"],
];

// V53: remove 100% dos efeitos artificiais (estrelinhas/faíscas/starburst/lens flare fake) de qualquer prompt enviado
const FAKE_FX_RX = /(?<![A-Za-z])(sparks?|sparkl\w*|starbursts?|star\s*burst\w*|glints?|flares?|flaring|twinkl\w*|glitter\w*|glisten\w*|shimmering\s+stars?)(?![A-Za-z])/i;
function stripFakeEffects(text) {
  const s = String(text || "");
  if (!FAKE_FX_RX.test(s)) return s;
  const out = [];
  for (const sen of s.split(/(?<=[.;!?])\s+/)) {
    if (!FAKE_FX_RX.test(sen)) {
      out.push(sen);
      continue;
    }
    const keep = sen.split(/,\s*|\s+[—–-]\s+/).filter((c) => c.trim() && !FAKE_FX_RX.test(c));
    if (keep.length) out.push(keep.join(", ").replace(/[,\s]+$/, "") + ".");
  }
  return out.join(" ").replace(/\.{2,}/g, ".").replace(/\s{2,}/g, " ").trim();
}

function toFalSafePrompt(text, maxLen = 1800) {
  let s = stripFakeEffects(text);
  if (!s.trim()) return "";
  for (const [rx, rep] of FAL_SAFE_REPLACEMENTS) s = s.replace(rx, rep);
  // Remove cada frase/cláusula que ainda contenha um termo de risco (inclusive negações tipo "no faces")
  const sentences = s.split(/(?<=[.;!?])\s+/);
  const keptSentences = [];
  for (const sen of sentences) {
    if (!FAL_UNSAFE_TERMS_RX.test(sen)) {
      keptSentences.push(sen);
      continue;
    }
    const clauses = sen.split(/,\s*|\s+[—–-]\s+|:\s+/);
    const keep = clauses.filter((c) => c.trim() && !FAL_UNSAFE_TERMS_RX.test(c));
    if (keep.length) keptSentences.push(keep.join(", ").replace(/[,\s]+$/, "") + ".");
  }
  return keptSentences
    .join(" ")
    .replace(/\s+([,.;])/g, "$1")
    .replace(/([,;])\s*([.;])/g, "$2")
    .replace(/\.{2,}/g, ".")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLen);
}

function isContentFlagged(errLike) {
  let s = "";
  try {
    s = typeof errLike === "string" ? errLike : JSON.stringify(errLike || {});
  } catch (_) {
    s = String(errLike || "");
  }
  return /content[\s_-]*checker|flagged|content[\s_-]*polic|policy[\s_-]*violation|nsfw|sensitive\s+content|safety\s+(?:checker|filter|system)|moderation|prohibited/i.test(s);
}

// Cena de uso real elegante por nicho (sem pessoas descritas, sem anatomia)
const SAFE_USE_SCENES = {
  relogios: [
    "Luxury wristwatch worn cleanly on a wrist cuff next to a dark leather sleeve, warm cinematic studio lighting, macro product photography",
    "the exact watch worn on a crisp shirt cuff resting on a dark walnut desk beside a leather notebook, warm evening light, macro product photography",
  ],
  perfumaria: [
    "the exact perfume bottle held elegantly by a hand in a cream knit sleeve above a marble vanity, a fine glowing mist in the backlight, luxury fragrance commercial photography",
    "the exact perfume bottle on a brass tray on a marble vanity with its cap lifted, a fine glowing mist drifting in soft morning light, luxury fragrance commercial photography",
  ],
  beleza: [
    "the exact beauty product standing closed on a white marble vanity, nothing spilled or smeared, soft morning daylight, premium skincare commercial photography",
    "the exact beauty product standing alone, no hands, on a bright bathroom vanity, soft diffused daylight, premium beauty commercial photography",
  ],
  suplementos: [
    "the exact supplement container on a gym bench beside a shaker bottle and a scoop of powder, punchy athletic lighting, sports nutrition commercial photography",
    "a hand in an athletic sleeve holding a scoop of powder above the exact supplement container next to a shaker bottle, dramatic gym lighting, sports nutrition commercial photography",
  ],
  oculos: [
    "the exact sunglasses unfolded on a sunlit café table beside a coffee cup on a bright city boulevard, crisp summer light, eyewear commercial photography",
    "the exact sunglasses held by a hand in a light summer sleeve against a bright sunny street, golden warm sunlight, eyewear commercial photography",
  ],
  calcados: [
    "the exact shoe on a sunlit park bench beside a running path with its laces neatly tied, crisp afternoon light, footwear commercial photography",
    "the exact shoes stepping onto an urban concrete step in crisp afternoon sun, dynamic footwear commercial photography",
  ],
  brinquedos: [
    "the exact toy in action on a light birch play table in a cheerful sunlit playroom with pastel toys blurred behind, toy commercial photography",
    "the exact toy being played with on a soft pastel rug, colorful bokeh, bright daylight, toy commercial photography",
  ],
  pet: [
    "the exact pet product in everyday use on a light wooden floor of a bright living room with a happy pet nearby, warm window light, pet product commercial photography",
    "the exact pet product placed on a cozy cream cushion with a happy pet resting beside it, warm morning light, pet product commercial photography",
  ],
  automotivo: [
    "the exact product installed in its real place inside a clean modern car interior, daylight through the windshield, automotive accessory commercial photography",
    "the exact product in use on a modern car dashboard with the road softly blurred beyond the windshield, automotive commercial photography",
  ],
  bolsas_joias: [
    "the exact piece displayed on a deep emerald velvet podium in an upscale boutique, warm golden spotlights and soft bokeh, luxury accessory commercial photography",
    "the exact piece worn cleanly on an elegant silk sleeve cuff at a boutique counter, warm spotlights, luxury accessory commercial photography",
  ],
  casa: [
    "the exact product in use on a bright quartz kitchen countertop with fresh ingredients and a wooden cutting board, warm morning sunlight, home product commercial photography",
    "a hand in a rolled-up linen sleeve using the exact product on a sunlit kitchen counter, the finished result beside it, home product commercial photography",
  ],
  tech: [
    "the exact device in use on a clean modern creator desk with a monitor glow softly blurred, crisp neutral key light with a subtle cool rim, tech commercial photography",
    "a hand in a dark-grey sweatshirt sleeve operating the exact device on a matte desk mat, sleek tech commercial photography",
  ],
  moda: [
    "the exact garment on a hanger on a light oak clothing rail in an airy sunlit boutique atelier, soft golden window light, fashion commercial photography",
    "the exact garment folded neatly on a minimalist cream boutique table with its fabric texture visible, soft golden light, fashion commercial photography",
  ],
  universal: [
    "the exact product in elegant everyday use in a bright clean modern interior, soft natural daylight, premium commercial product photography",
    "the exact product held by a hand in a neutral sleeve in a bright real-life setting, soft natural daylight, premium commercial product photography",
  ],
};

const SAFE_PRODUCT_SETS = {
  relogios: "on a polished black marble slab, warm cinematic studio lighting with a crisp rim light, macro product photography",
  perfumaria: "on a smoked-crystal block, warm amber backlight with a soft glow, luxury product photography",
  beleza: "on a honed white marble vanity, soft morning daylight, premium product photography",
  suplementos: "on a dark basalt pedestal, punchy studio lighting with a teal rim light, product photography",
  oculos: "on a warm wooden ledge in crisp summer light, product photography",
  calcados: "on a textured concrete step in crisp afternoon light, product photography",
  brinquedos: "on a light birch play table in bright daylight, product photography",
  pet: "on a light wooden floor in warm window light, product photography",
  automotivo: "on a clean dark car console in daylight, product photography",
  bolsas_joias: "on a deep emerald velvet podium with warm golden spotlights, luxury product photography",
  casa: "on a bright quartz kitchen countertop in warm morning sunlight, product photography",
  tech: "on a matte carbon-fiber pedestal with a thin glowing edge light, tech product photography",
  moda: "on a minimalist cream boutique table in soft golden light, product photography",
  universal: "on a clean stone pedestal, warm cinematic studio lighting, premium product photography",
};

function safeNicheKey(body, text = "") {
  try {
    const k = resolverNichoCinema(
      body?.nicheKey || body?.productCategory || body?.categoriaForcada || body?.categoria || "",
      `${body?.nomeProduto || ""} ${body?.productName || ""} ${text}`
    );
    // v95: o cliente ja classificou como solido (nicheSub) => nunca Beleza & Skincare, mesmo sem o nome no payload do clipe
    if (k === "beleza" && String(body?.nicheSub || "").toLowerCase() === "solido") return "beleza_seco";
    return k;
  } catch (_) {
    return "universal";
  }
}

function safeProductName(body, fallback = "product") {
  const raw = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en").text;
  const clean = toFalSafePrompt(cleanInlineText(raw, 60), 60).replace(/[.]+$/, "");
  return clean || fallback;
}

const SAFE_FIDELITY_TAIL =
  "The product is identical to the reference image in shape, colors, materials and proportions, with clean unbranded surfaces, zero gibberish text, zero distorted letters. Vertical 9:16, sharp focus, true-to-life colors.";

function buildSafeUseScenePrompt(body, variant = 1) {
  const k = safeNicheKey(body);
  const pool = SAFE_USE_SCENES[k] || SAFE_USE_SCENES.universal;
  const scene = pool[(Math.max(1, variant) - 1) % pool.length];
  return toFalSafePrompt(`Ultra-realistic vertical 9:16 commercial photograph: ${scene}. ${SAFE_FIDELITY_TAIL}`);
}

function buildSafeProductImagePrompt(body) {
  const k = safeNicheKey(body);
  const set = SAFE_PRODUCT_SETS[k] || SAFE_PRODUCT_SETS.universal;
  return toFalSafePrompt(
    `Ultra-realistic vertical 9:16 commercial photograph of the exact ${safeProductName(body)} from the reference image standing alone and centered ${set}. Only the product appears in this shot. ${SAFE_FIDELITY_TAIL}`
  );
}

function buildSafeProductClipPrompt(body) {
  const k = safeNicheKey(body);
  const set = SAFE_PRODUCT_SETS[k] || SAFE_PRODUCT_SETS.universal;
  return toFalSafePrompt(
    `Premium vertical commercial video of the exact ${safeProductName(body)} shown in the first frame, centered ${set}. High motion: the product rotates continuously through 180 degrees while the camera sweeps in a fast orbital arc and a dynamic light sweep races across its surfaces, zero static poses. Exact same shape, colors and proportions in every frame, clean unbranded surfaces. No text, no logos, single continuous shot.`
  );
}

// ---------------------------------------------------------------------------
// Fallback no meio da fila (bloqueio aparece só no resultado): o plano seguro
// vai ASSINADO (HMAC) dentro do statusUrl, que o frontend devolve em cada poll.
// O mapeamento job original → job de fallback fica em KV (env.NX_JOBS_KV, se
// existir) + Cache API + memória, para nunca resubmeter o mesmo corte 2 vezes.
// ---------------------------------------------------------------------------
const SAFE_FALLBACK_ENDPOINTS = new Set([SCENE_MODEL_NB_EDIT_LEGACY, "minimax/h3-max/image-to-video"]);
const FALLBACK_TTL_SEC = 7200;
const FALLBACK_MEMO = new Map();

function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64urlDecode(s) {
  const b = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b + "=".repeat((4 - (b.length % 4)) % 4));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function fallbackSecret(env) {
  return String(env?.NX_FALLBACK_SECRET || env?.SUPABASE_SERVICE_ROLE_KEY || env?.FAL_KEY || "");
}

async function signFallbackPlan(env, plan) {
  const secret = fallbackSecret(env);
  if (!secret) return "";
  const body = b64urlEncode(JSON.stringify(plan));
  return `${body}.${await hmacHex(secret, body)}`;
}

async function verifyFallbackPlan(env, token, userId) {
  try {
    const [body, sig] = String(token || "").split(".");
    if (!body || !sig) return null;
    const secret = fallbackSecret(env);
    if (!secret || (await hmacHex(secret, body)) !== sig) return null;
    const plan = JSON.parse(b64urlDecode(body));
    if (!plan || plan.uid !== userId || Number(plan.exp) < Date.now() / 1000) return null;
    if (!SAFE_FALLBACK_ENDPOINTS.has(plan.endpoint) || !plan.payload || typeof plan.payload !== "object") return null;
    return plan;
  } catch (_) {
    return null;
  }
}

function attachFallbackToken(statusUrl, token) {
  if (!statusUrl || !token) return statusUrl;
  return `${statusUrl}${statusUrl.includes("?") ? "&" : "?"}nxfb=${token}`;
}

function splitFallbackToken(url) {
  const s = String(url || "");
  const m = s.match(/[?&]nxfb=([^&#]+)/);
  if (!m) return { url: s, token: "" };
  const clean = s.replace(/([?&])nxfb=[^&#]+&?/, "$1").replace(/[?&]$/, "");
  return { url: clean, token: m[1] };
}

function requestIdFromQueueUrl(url) {
  const m = String(url || "").match(/\/requests\/([^/?#]+)/);
  return m ? m[1] : "";
}

// v88_nocream_angles: reaproveitamento/cache de clipes DESATIVADO (nunca devolve clipe/cena antiga)
const NX_DISABLE_CLIP_REUSE = true;
async function fallbackMapGet(env, reqId) {
  if (!reqId || NX_DISABLE_CLIP_REUSE) return null;
  if (FALLBACK_MEMO.has(reqId)) return FALLBACK_MEMO.get(reqId);
  try {
    if (env?.NX_JOBS_KV) {
      const v = await env.NX_JOBS_KV.get(`nxfb:${reqId}`, "json");
      if (v) return v;
    }
  } catch (_) {}
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const r = await caches.default.match(`https://nexora-fallback.internal/${reqId}`);
      if (r) return await r.json();
    }
  } catch (_) {}
  return null;
}

async function fallbackMapSet(env, reqId, value) {
  if (!reqId || NX_DISABLE_CLIP_REUSE) return;
  FALLBACK_MEMO.set(reqId, value);
  if (FALLBACK_MEMO.size > 2000) FALLBACK_MEMO.delete(FALLBACK_MEMO.keys().next().value);
  try {
    if (env?.NX_JOBS_KV) await env.NX_JOBS_KV.put(`nxfb:${reqId}`, JSON.stringify(value), { expirationTtl: FALLBACK_TTL_SEC });
  } catch (_) {}
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        `https://nexora-fallback.internal/${reqId}`,
        new Response(JSON.stringify(value), { headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${FALLBACK_TTL_SEC}` } })
      );
    }
  } catch (_) {}
}

// Cláusula afirmativa de lente desobstruída nas cenas humanas (foto-base)
const OPEN_LENS_TRACKING_CLAUSE =
  "completely open unobstructed full-bleed camera lens view edge to edge across wide clear empty foreground air directly in front of the person, smooth steady direct tracking glide";

// Foto-base de produto: produto MAIOR no quadro (~42%) para o rótulo sobreviver ao vídeo
function buildProductSoloPrefix(set) {
  return `SOLO PRODUCT HERO SHOT (VERTICAL 9:16): The single product from Reference Image 1, centered in the middle of the frame and occupying about 42% of the frame width, fully visible with comfortable space above its cap and on both sides, ${
    set || "standing on a matte studio plinth inside a rich full-bleed commercial environment that fills all four corners with soft depth-of-field background"
  }.`;
}

function buildTechSoloPrefix(set) {
  return `SOLO HARDWARE HERO SHOT (VERTICAL 9:16): Only the single main assembled device from Reference Image 1, centered and occupying about 40% of the frame width, fully visible with clear margins, exact casing shape and colors, crisp specular highlights, ${
    set || "on a clean dry matte studio plinth with a softly blurred studio background filling the whole frame"
  }.`;
}

function buildWatchSoloPrefix(set) {
  return `SOLO WATCH HERO SHOT (VERTICAL 9:16): The single watch from Reference Image 1, centered and occupying about 45% of the frame width, dial facing the camera at a slight three-quarter angle, fully visible with clear margins, ${
    set || "displayed on a matte stand in a softly blurred premium studio environment"
  }.`;
}

const PRODUCT_SCENE_CENTERPIECE_LOCK =
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color, single front label and typography identical to Reference Image 1; sharp focus on the product, soft even key light with a gentle rim light.";

const PRODUCT_SCENE_CENTERPIECE_LOCK_DEBRAND =
  "FIDELITY LOCK: exact original shape, proportions, cap/lid color and label layout identical to Reference Image 1, with every brand name, logo and wordmark removed as clean unbranded surfaces; sharp focus on the product, soft even key light with a gentle rim light.";

const ACTION_CREDIT_COSTS = {
  get_options: 0,
  select_prompt: 0,
  sanitize_script: 0,
  generate_script: 0,
  submit_scene: 1,
  generate_angle: 1,
  describe_product: 0,
  analyze_product_screenshots: 0,
  generate_seo: 0,
  fetch_product_link: 0,
  proxy_image: 0,
  pick_single_unit_photo: 0,
  verify_angle_fidelity: 0,
  count_products: 0,
  creative_director: 0,
  fill_visual_fields: 0,
  audit_scene_frame: 0,
  verify_distinct_angle: 0,
  triage_product_photos: 0,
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
  sanitize_script: "Remoção de marcas registradas do roteiro",
  generate_script: "Roteiro de narração persuasiva inédito (IA)",
  submit_scene: "Geração de cena visual 9:16",
  generate_angle: "Geração de ângulo 3D do produto",
  describe_product: "Descrição visual automática do produto",
  analyze_product_screenshots: "Extração automática de dados a partir dos prints do anúncio",
  generate_seo: "SEO completo (título, descrição e hashtags)",
  fetch_product_link: "Importação do produto por link",
  proxy_image: "Proxy de imagem do anúncio (anti-CORS)",
  pick_single_unit_photo: "Escolha da foto com UMA única unidade do produto",
  verify_angle_fidelity: "Verificação de fidelidade de ângulo 3D",
  count_products: "Auditoria: contagem de produtos e creme na mão",
  creative_director: "Diretor Criativo IA (visão)",
  fill_visual_fields: "Preenchimento real de macro e descrição visual",
  audit_scene_frame: "Auditoria do frame-base da cena",
  verify_distinct_angle: "Verificação de ângulo distinto",
  triage_product_photos: "Triagem das fotos + preenchimento dos campos em 1 chamada",
  submit_clip: "Geração de clipe de vídeo cinematográfico",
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
  sanitize_script: "sanitize_script",
  sanitize_brands: "sanitize_script",
  limpar_marcas: "sanitize_script",
  generate_script: "generate_script",
  gerar_roteiro: "generate_script",
  script: "generate_script",
  narration_script: "generate_script",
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
  analyze_product_screenshots: "analyze_product_screenshots",
  generate_seo: "generate_seo",
  seo: "generate_seo",
  fetch_product_link: "fetch_product_link",
  import_link: "fetch_product_link",
  proxy_image: "proxy_image",
  pick_single_unit_photo: "pick_single_unit_photo",
  verify_angle_fidelity: "verify_angle_fidelity",
  count_products: "count_products",
  creative_director: "creative_director",
  fill_visual_fields: "fill_visual_fields",
  audit_scene_frame: "audit_scene_frame",
  veo_director: "veo_director",
  audit_video_pillars: "audit_video_pillars",
  verify_distinct_angle: "verify_distinct_angle",
  triage_product_photos: "triage_product_photos",
  triage_photos: "triage_product_photos",
  check_single_unit: "pick_single_unit_photo",
  analisar_prints: "analyze_product_screenshots",
  extract_prints: "analyze_product_screenshots",
  product_screenshots: "analyze_product_screenshots",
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
    .replace(/(\d+(?:[.,]\d+)?)\s*g(?=\s|[.,;!?)]|$)/gi, (_, n) => `${n} ${n === "1" ? "grama" : "gramas"}`)
    .replace(/(\d+(?:[.,]\d+)?)\s*l(?=\s|[.,;!?)]|$)/gi, (_, n) => `${n} ${n === "1" ? "litro" : "litros"}`)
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

// Foto-base de produto: remove acessórios soltos e normaliza a escala para ~42%
function sanitizeProductScenePrompt(text, isSecondProductScene = false, isTechHardwareScene = false) {
  let out = String(text || "").trim();
  if (!out) return "";

  const targetScaleStr = isTechHardwareScene ? "~40% frame width" : "~42% frame width";

  out = out
    .replace(
      /(?:,\s*|\s+e\s+|\s+com\s+|\s+and\s+|\s+with\s+)(?:4\s+|quatro\s+|pares?\s+de\s+|extra\s+|spare\s+|loose\s+)?(?:borrachinhas?|ponteiras?(?:\s+de\s+silicone)?|ear\s*tips?|silicone\s+tips?|cabo(?:\s+de\s+carregamento|\s+usb(?:-c)?)?|usb(?:-c)?\s+cable|charging\s+cable|manual(?:\s+de\s+instrucoes)?|acessorios?\s+extras?|loose\s+accessories?)(?:\s+(?:extras?|avulsas?|soltas?|de\s+reposicao|usb(?:-c)?|de\s+carregamento))?/gi,
      ""
    )
    .replace(/\s*Highlight\s+real\s+craftsmanship\s+detail:[^.]{1,180}\.?/gi, "")
    .replace(/\s+showcasing\s+crisp\s+(?:(?!\b(?:positioned|resting|angled|photographed|suspended|floating|levitating|placed|in\s+a|inside|above|on\s+a)\b)[^.;]){2,140}/gi, "")
    .replace(/~\d{2}%\s*(?:of\s+the\s+)?(?:frame\s*)?(?:scale|width)/gi, targetScaleStr);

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
// ORÇAMENTO (informativo por padrão — Wan 2.2 A14B NUNCA é rebaixado)
// ============================================================================
function clampNum(raw, min, max, fallback) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function getClipCostTable(env) {
  const table = { ...CLIP_COST_USD_PER_SEC_DEFAULT };
  try {
    const overrides = JSON.parse(env?.FAL_CLIP_COSTS_JSON || "{}");
    for (const [k, v] of Object.entries(overrides || {})) {
      const n = Number(v);
      if (Object.prototype.hasOwnProperty.call(table, k) && Number.isFinite(n) && n > 0) table[k] = n;
    }
  } catch (_) {}
  return table;
}

function getRuntimeConfig(env) {
  const num = (v, fb) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fb;
  };
  const enforceRaw = String(env?.CLIP_ENFORCE_BUDGET ?? "").trim().toLowerCase();
  const res = String(env?.WAN22_RESOLUTION || "").trim().toLowerCase();
  return {
    usdToBrl: num(env?.USD_TO_BRL, USD_TO_BRL_DEFAULT),
    budgetBrl10s: num(env?.BUDGET_BRL_10S, BUDGET_BRL_10S),
    budgetBrl30s: num(env?.BUDGET_BRL_30S, BUDGET_BRL_30S),
    enforceBudget: enforceRaw ? enforceRaw === "true" || enforceRaw === "1" : CLIP_ENFORCE_BUDGET,
    resolution: ["480p", "580p", "720p"].includes(res) ? res : WAN22_RESOLUTION_DEFAULT,
    costTable: getClipCostTable(env),
    videoEngine: normalizeVideoEngine(env?.VIDEO_ENGINE) || VIDEO_ENGINE,
  };
}

function normalizeVideoEngine(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "";
  if (/veo/.test(s)) return /native|nativ|cinema|audio/.test(s) ? "veo-3.1-native" : "veo-3.1";
  if (/seedance/.test(s)) return "seedance-2.5";
  if (/h3|minimax|hailuo/.test(s)) return "h3-max";
  if (/wan/.test(s)) return "wan-2.2";
  return "";
}

function resolveVideoEngine(body, cfg) {
  return normalizeVideoEngine(body?.videoEngine || body?.video_engine) || cfg.videoEngine || VIDEO_ENGINE;
}

// Duração do clipe Seedance: "8" ou "10" (body.seedanceDuration força; padrão 8s p/ vídeos ≤10s, 10s acima)
function resolveSeedanceDuration(body, totalSeconds) {
  const forced = String(body?.seedanceDuration ?? body?.clipDurationSeedance ?? "").trim();
  if (forced === "8" || forced === "10") return forced;
  return totalSeconds <= 10 ? "8" : "10";
}

const isVeoModel = (m) => m === CLIP_MODEL_VEO31_LITE || m === CLIP_MODEL_VEO31_FAST;
const isH3Model = (m) => m === CLIP_MODEL_H3_MAX || m === CLIP_MODEL_H3_MAX_REF || m === CLIP_MODEL_H3_MAX_TURBO;

function clipSecondsForModel(model, body, totalSeconds) {
  if (model === CLIP_MODEL_SEEDANCE25_REF) return Number(resolveSeedanceDuration(body, totalSeconds));
  if (isVeoModel(model)) return VEO_CLIP_SECONDS;
  if (isH3Model(model)) return H3_MAX_DURATION;
  return WAN22_CLIP_SECONDS;
}

function budgetBrlForSeconds(sec, cfg) {
  if (sec <= 10) return cfg.budgetBrl10s;
  if (sec <= 30) return cfg.budgetBrl10s + ((sec - 10) / 20) * (cfg.budgetBrl30s - cfg.budgetBrl10s);
  return cfg.budgetBrl30s * (sec / 30);
}

function resolveTotalVideoSeconds(body) {
  const raw = Number(
    body?.totalDuration ??
      body?.videoDuration ??
      body?.targetDuration ??
      body?.duracaoTotal ??
      body?.totalSeconds
  );
  if (!Number.isFinite(raw) || raw <= 0) return 30;
  return Math.min(60, Math.max(5, raw));
}

function planClip(totalSeconds, cfg, model = CLIP_MODEL_WAN22_A14B, clipSeconds = WAN22_CLIP_SECONDS) {
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const perSecUsd = Number(cfg.costTable[model] ?? 0.03);
  const perClipUsd = perSecUsd * clipSeconds;
  const clipsNeeded = Math.max(1, Math.ceil(totalSeconds / clipSeconds - 0.01));
  const clipsUsd = perClipUsd * clipsNeeded;
  const videoUsd = clipsUsd + NON_CLIP_RESERVE_USD;
  const videoBrl = videoUsd * cfg.usdToBrl;
  const budgetBrl = budgetBrlForSeconds(totalSeconds, cfg);
  return {
    model,
    frames: WAN22_FRAMES,
    clipSeconds,
    clipsNeeded,
    perClipUsd: r4(perClipUsd),
    perClipBrl: r2(perClipUsd * cfg.usdToBrl),
    totalClipsUsd: r4(clipsUsd),
    totalClipsBrl: r2(clipsUsd * cfg.usdToBrl),
    estVideoUsd: r4(videoUsd),
    estVideoBrl: r2(videoBrl),
    budgetBrl: r2(budgetBrl),
    fits: videoBrl <= budgetBrl + 1e-9,
    downgraded: false,
  };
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
  // Mesma seed em todos os cortes do mesmo vídeo = textura/iluminação consistentes na costura
  const videoKey = body?.videoId || body?.projectId || body?.sessionId || body?.generationId || "";
  const productKey = body?.nomeProduto || body?.productName || "";
  return stableSeed(`${userId}|${videoKey}|${productKey}`);
}

// ============================================================================
// COSTURA 10s/15s/20s/30s
// stitchMode "reanchor" = cada corte parte da imagem-base (máxima fidelidade, sem deriva acumulada)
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
  const forceReanchor = String(body?.stitchMode || "").toLowerCase() === "reanchor";

  if (!forceReanchor) {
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
  }

  const isContinuation = !forceReanchor && (body?.isContinuation === true || cutIndex > 0);
  return {
    imageUrl: fallbackImageUrl || "",
    source: forceReanchor ? "reanchor_reference" : isContinuation ? "frame_from_client" : "reference_image",
    isContinuation,
    cutIndex,
  };
}

// ============================================================================
// CONSTRUÇÃO DE PROMPT DE CLIPE
// ============================================================================
function cleanInlineText(text, max = 120) {
  return String(text || "")
    .replace(/["“”`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function sanitizeCustomMotion(text) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (!s || s.length > 320) return "";
  s = s
    .replace(/\b(?:cut|corte|scene|cena)\s*\d+\s*[:\-–]?/gi, "")
    .replace(/\b(?:whip-?pan|crash-?zoom|fpv)\b[^.,;]*/gi, "")
    .replace(/\b\d+\s*(?:-?\s*degrees?|°|graus)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  return sanitizeTrademarks(s, "en").text.slice(0, 260);
}

function detectClipContext(body, promptText) {
  const role = String(body?.sceneRole || "").toLowerCase();
  const cat = String(body?.productCategory || body?.categoriaForcada || body?.categoria || "").toLowerCase();
  const txt = `${body?.nomeProduto || ""} ${body?.productName || ""} ${body?.motionPrompt || ""} ${promptText || ""}`;

  const isWatch =
    cat === "watch" ||
    role === "person_watch_check" ||
    /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch)\b/i.test(txt);
  const isWatchWear = role === "person_watch_check" || role === "person_reaction";
  const isPersonAfter = !isWatchWear && role === "person_action_2";
  const isPersonAction = !isWatchWear && !isPersonAfter && role.startsWith("person_action");
  const isHuman = isWatchWear || isPersonAfter || isPersonAction;

  const isSupplement =
    !isWatch &&
    (cat === "supplement" ||
      /\b(whey|creatina|creatine|suplemento|supplement|pre.?treino|pre.?workout|glutamina|bcaa|termogenico|hipercalorico|albumina)\b/i.test(txt));
  const isSolidCare = !isWatch && isSolidCareText(normalizarTexto(txt));
  const isBeauty =
    !isSupplement &&
    !isSolidCare &&
    (cat === "beauty" ||
      cat === "perfume" ||
      /\b(serum|sérum|creme|hidratante|protetor|skincare|beauty|perfume|parfum|fragrancia|fragrância|unhas?|manicure|pedicure|cut[ií]culas?|esmaltes?|barbeador|barba|depilador\w*|pin[cç]as?|sobrancelhas?|cabelos?|higiene pessoal|cuidados pessoais)\b/i.test(txt));
  const isAudio =
    !isWatch &&
    !isBeauty &&
    !isSupplement &&
    (cat === "audio" ||
      /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|airpods|headphone|headphones|tws)\b/i.test(txt));
  const isTech =
    !isWatch &&
    !isBeauty &&
    !isSupplement &&
    (isAudio ||
      cat === "tech" ||
      cat === "vr" ||
      /\b(mouse|teclado|carregador|powerbank|camera|câmera|microfone|caixa de som|speaker|gadget|eletronico|eletrônico|drone|console|headset|vr)\b/i.test(txt));
  const isBottle =
    !isWatch &&
    !isTech &&
    (isBeauty ||
      isSupplement ||
      /\b(vitamina|colageno|colágeno|pote|frasco|garrafa|bottle|jar|shampoo|lata|tubo|bisnaga)\b/i.test(txt));

  return { role, cat, isWatch, isWatchWear, isPersonAfter, isPersonAction, isHuman, isSupplement, isBeauty, isSolidCare, isAudio, isTech, isBottle };
}

// ============================================================================
// V53: ESCALA PROPORCIONAL DE CENAS (~2,5s por cena) — 10s=4 | 15s=6 | 20s=8 | 30s=12
// Cena 1 revelação (frente + perfil direito) → Cena 2 perfil esquerdo → Cena 3 detalhe controlado
// → intermediárias (ângulos 4/5/6 + benefícios, sem repetir) → Cena final de uso real + fechamento limpo.
// ============================================================================
const SCENE_SECONDS = 2.5;

function sceneCountForDuration(sec) {
  const d = Number(sec) || 10;
  if (d <= 12) return 4;
  if (d <= 17) return 6;
  if (d <= 24) return 8;
  return 12;
}

// Detalhe de acabamento (cena 3) e uso humano real (cena final) por nicho
const NICHE_SCENE_COPY = {
  relogios: { detail: "the dial with its real subdials, bezel screws, crown and polished case finish", use: "the watch worn on a wrist cuff, the wrist turning gently to show the dial" },
  perfumaria: { detail: "the faceted glass, the real spray valve and the cap finish", use: "a hand lifting the bottle and pressing the spray valve once" },
  beleza: { detail: "the real pump or applicator, the cap and the product texture", use: "the exact product standing alone on the clean empty marble counter, nothing else in the frame, no hands, no cream, no drops" },
  suplementos: { detail: "the screw cap, the seal and the container finish", use: "a hand scooping the powder beside a shaker bottle" },
  oculos: { detail: "the metal hinge, the lens finish and the temple", use: "a hand unfolding the glasses and lifting them toward the camera" },
  calcados: { detail: "the stitching, the laces and the textured sole", use: "the shoe stepping onto a clean surface at an easy pace" },
  brinquedos: { detail: "the joints, moving parts and material texture", use: "a hand playing with the toy on a bright table" },
  pet: { detail: "the material texture, the stitching and the fastener", use: "the product in everyday use with the pet resting nearby" },
  automotivo: { detail: "the mounting fixture, the buttons and the finish", use: "a hand fitting the product in place inside a clean car interior" },
  bolsas_joias: { detail: "the clasp, the hardware and the metal finish", use: "the piece worn on a silk sleeve cuff at a boutique counter" },
  casa: { detail: "the blades or parts, the fittings and the activation button", use: "a hand using the product on a bright kitchen counter" },
  tech: { detail: "the buttons, ports, grille and casing finish", use: "a hand operating the device on a clean desk" },
  moda: { detail: "the fabric weave, the seams and the finishing", use: "the garment handled and smoothed by a hand on a boutique table" },
  universal: { detail: "the finish, the material texture and the real components", use: "a hand using the product in a bright, real-life setting" },
};

// Cenas intermediárias — todas distintas entre si (usadas em 15s, 20s e 30s)
// Segundo bloco de detalhe (durações maiores) — componente diferente do primeiro
const NICHE_DETAIL2 = {
  relogios: "the bracelet links, clasp and the crown with its pushers",
  perfumaria: "the label area, the collar and the liquid color through the glass",
  beleza: "the lid, the label layout and the finish of the container",
  suplementos: "the label layout, the container texture and the scoop",
  oculos: "the lens surface, the bridge and the frame texture",
  calcados: "the upper material, the heel and the sole pattern",
  brinquedos: "the colors, the edges and the assembly details",
  pet: "the fastener, the seams and the padding",
  automotivo: "the connectors, the grip surface and the build quality",
  bolsas_joias: "the stitching, the surface texture and the engraving-free finish",
  casa: "the handle, the base and the build quality",
  tech: "the surface finish, the edges and the indicator details",
  moda: "the stitching, the collar or cuff and the texture",
  universal: "the edges, the surface texture and the build quality",
};

// Sub-cenário seco (acessórios sólidos de higiene/manicure/barba/cabelo): sem água, piscina nem frasco de creme
SAFE_USE_SCENES.beleza_seco = [
  "the exact accessory standing alone, no hands, on a dry light-marble bathroom counter beside a softly blurred lit mirror, soft diffused daylight, premium beauty commercial photography",
  "the exact accessory resting on a dry honed marble vanity with warm bulb light and a folded white towel beside it, premium beauty commercial photography",
];
SAFE_PRODUCT_SETS.beleza_seco = "on a dry honed light marble bathroom counter beside a softly blurred lit mirror, soft morning daylight, premium product photography";
NICHE_SCENE_COPY.beleza_seco = { detail: "the sharp working edge, the hinge and the metal finish", use: "the exact accessory standing alone on the dry light-marble bathroom counter beside a softly blurred lit mirror, nothing else in the frame, no hands, nothing liquid, no cream jar and no bottle" };
NICHE_DETAIL2.beleza_seco = "the handle grip, the closing latch and the surface finish";

const MACRO_TRAVEL =
  "Horizontal 100mm macro travelling: the camera glides sideways in one smooth slow slide across the product's main detail, the product in subtle continuous motion, sharp focus on texture, craftsmanship and materials, the whole silhouette never cut off";

const SCENE_RICH_SET =
  "Keep the SAME room, the same surface and the same lighting as every other shot, with real depth in the background (softly blurred walls, mirror or window light, layered foreground and background) — never an empty plain grey or seamless backdrop and never a different room.";

// Cenário UNIFICADO: todas as cenas no MESMO cômodo/bancada/luz/paleta; só mudam ângulo e movimento de câmera
const NICHE_ROOM_LOCK = {
  beleza: "a clean white Carrara marble counter of a modern bathroom / a minimalist illuminated vanity with a softly blurred lit mirror, soft diffused daylight",
  beleza_seco: "a clean dry white Carrara marble counter of a modern bathroom / a minimalist illuminated vanity with a softly blurred lit mirror, soft diffused daylight",
};
function buildEnvironmentLock(nicheKey, lockedEnv = "") {
  const k = NICHE_ROOM_LOCK[nicheKey] ? nicheKey : (SAFE_PRODUCT_SETS[nicheKey] ? nicheKey : "universal");
  const lockedRoom = String(lockedEnv || "").replace(/[\r\n]+/g, " ").trim().slice(0, 400);
  const room = lockedRoom || NICHE_ROOM_LOCK[k] || String(SAFE_PRODUCT_SETS[k] || SAFE_PRODUCT_SETS.universal).replace(/^on /, "");
  const careExtra = NICHE_ROOM_LOCK[k] ? " Absolutely no kitchen, no microwave, no oven, no home appliances, no food, no meat, no steak, no fruit, no dining table, no cooking, no cutlery and no plates anywhere in the frame or background." : "";
  const forb = NICHE_FORBIDDEN_ENV[k] || NICHE_FORBIDDEN_ENV[nicheKey] || NICHE_FORBIDDEN_ENV.universal;
  return `UNIFIED ENVIRONMENT LOCK: EVERY shot of this video takes place in the EXACT SAME room, on the SAME surface, with the SAME lighting and the SAME background color palette — ${room}. Only the camera angle and camera movement change between shots; NEVER switch rooms, never add a sofa, living room or any other set.${careExtra} Never show: ${forb}.`;
}

const SCENE_HARD_CUT =
  "Hard cut with zero transition: no dissolve, no crossfade, no overlay and no ghosting — nothing from the previous shot (especially hands or hand silhouettes) remains visible.";

const MACRO_PUSH =
  "Controlled 100mm macro zoom-in push with the product in subtle continuous motion, smooth progressive zoom from 1.0x to 1.55x, filling 75-85% of the frame with sharp focus on texture, craftsmanship, materials and key components, without cutting off the main silhouette of the product";

// Cenas de movimento: produto em movimento contínuo + zoom progressivo simultâneo (1.0x → 1.35x)
const SCENE_TWO_PROFILES =
  "Throughout the shot the real product keeps turning smoothly and continuously, showing its right profile (Angle 2) and its left profile (Angle 3) in turn, never static.";

const SCENE_MOTION_ZOOM =
  "The product keeps rotating smoothly and continuously while the camera zooms and orbits fluidly as described, never an abrupt jerk, always keeping the full product crisp, well-framed and never overly cropped.";

// Ângulo do Kit usado por cada cena intermediária (mesma ordem de sceneMiddlePool)
const MID_SCENE_KITS = [["top_down"], ["bottom_up"], ["back_180"], ["frontal"], ["frontal"], ["right_45", "frontal"], ["frontal"], ["bottom_up"]];

function sceneMiddlePool(copy, nicheKey) {
  return [
    "Camera tilts down to a 60-degree top-down view of the product (top-down kit angle), steady and sharp, the whole product in frame.",
    "Camera rises from a low angle looking up at the product (low-to-high kit angle), heroic medium shot, the whole product in frame.",
    "Smooth 180-degree orbit to the rear of the product (rear kit angle), showing its back side and construction, the whole product in frame.",
    `${MACRO_PUSH}, highlighting a practical benefit: ${copy.detail}.`,
    `${MACRO_PUSH}, on a different component than before: ${NICHE_DETAIL2[nicheKey] || NICHE_DETAIL2.universal}.`,
    "Gentle arc from the right profile back to the front, the product keeping its exact geometry throughout.",
    "Slow pull-back revealing the product on its set with the silhouette fully visible and sharp.",
    "Steady low three-quarter view with a soft light moving across the surface, the whole product in frame.",
  ];
}

// Coreografia UNIVERSAL cíclica (10s/4, 15s/6, 20s/8, 30s/12 cenas): Direita rotacional → Esquerda rotacional → Baixo p/ Cima → Cima p/ Baixo
function sceneCycleText(c, copy) {
  if (c === 0) return "RIGHT PROFILE + ROTATIONAL ZOOM-IN: starting at 0.0s from the 3/4 hero view, a continuous zoom-in (push-in of about 25%) combined with a smooth 35-degree orbital rotation toward the product's RIGHT PROFILE (right flank toward the camera), revealing depth and lateral thickness from the very first frame, never a static image; the whole silhouette and every part stay visible, using the right-side and front reference images.";
  if (c === 1) return "OPPOSITE LEFT PROFILE + ORBIT: starting at 0.0s from the opposite lateral view, a continuous 40-degree rotation toward the product's LEFT PROFILE (left flank toward the camera, the opposite side of the previous shot, never repeating its side) with a gentle zoom-in, anchored on the left side reference image; keep every protruding part visible and never close into a narrow edge-on angle.";
  if (c === 2) return `LOW-TO-HIGH + ROTATIONAL MACRO ZOOM: starting at 0.0s from a low angle looking up (contre-plongee), a smooth tilt-up with a macro zoom closing in on the main details (${copy.detail}) while the product slowly rotates on its own axis; the whole silhouette stays in frame, using the low-angle reference image.`;
  return "TOP-TO-BOTTOM HERO + ROTATIONAL ZOOM-OUT: starting at 0.0s from a high angle looking down (plongee), a smooth tilt-down with a gentle pull-back zoom-out (about 20%) and a final 30-degree rotation that settles the product alone as the closing Hero frame, the whole silhouette in frame, using the top-down reference image.";
}
const CYCLE_KITS = [["right_45", "frontal"], ["left_60"], ["bottom_up", "frontal"], ["top_down", "frontal"]];
const CYCLE_ROLES = ["reveal", "left_profile", "detail", "middle"];

function buildSceneBlueprint(totalSec, nicheKey, personaGender, useHands = false) {
  const copy = NICHE_SCENE_COPY[nicheKey] || NICHE_SCENE_COPY.universal;
  const total = sceneCountForDuration(totalSec);
  const persona = resolvePersonaCoherence(nicheKey, personaGender);
  const scenes = [];
  for (let i = 0; i < total; i++) {
    let role, text, kit;
    if (i === total - 1) {
      role = "final_use";
      kit = ["top_down", "frontal"];
      text = useHands
        ? `${sceneCycleText(3, copy)} It settles into a clean presentation: ${copy.use}. Single product cleanly held in real use, zero duplicate object, zero ghosting, single clean continuous shot without any repeated cut; the hand gently presents the product and turns it slightly while the camera performs a smooth progressive zoom-in, then it settles into a clean, authoritative closing Hero Lock frame. ${PRODUCT_PRESENTATION_LOCK} ${ACTION_LOCK_NO_CREAM} ${CLEAN_DRY_HANDS_LOCK} ${persona.clause}`
        : `${sceneCycleText(3, copy)} Final Hero shot: 100% SOLO PRODUCT ONLY on the same clean, empty surface — no hands, no people, no bottles, no drops, no food, no props. ${PRODUCT_PRESENTATION_LOCK} ${NO_HANDS_CLAUSE} ${STRICT_SINGLE_ITEM_RULE}`;
    } else {
      const c = i % 4;
      role = i < 3 ? CYCLE_ROLES[i] : "middle";
      kit = CYCLE_KITS[c];
      text = sceneCycleText(c, copy);
      text = `${text} ${SCENE_MOTION_ZOOM} ${NO_HANDS_CLAUSE}`; // mão SOMENTE na cena final de uso real
    }

    const BG_LOCK = " Keep the exact same background wall, lighting, and surface from scene 1, no room change, no new furniture or wall between cuts.";
    const HERO_END = " FINAL SCENE MANDATORY: smooth tilt-down from above combined with a soft pull-back zoom-out, ending on the WHOLE product, full body, completely visible and well framed inside the TikTok safe zone with free margin at top and bottom; never cropped and never too close at the end.";
    const t2 = text + BG_LOCK + (i === total - 1 ? HERO_END : "");
    scenes.push({ index: i, total, role, kitKeys: kit, seconds: SCENE_SECONDS, text: t2 });
  }
  return scenes;
}

const ANGLE_LEGEND_LABELS = {
  frontal: "front view",
  right_45: "right side profile (+45 to +90 degrees)",
  left_60: "left side profile (-45 to -90 degrees)",
  top_down: "60-degree top-down view",
  bottom_up: "low-to-high upward view",
  back_180: "rear 180-degree view",
};

// "Image N is the <ângulo>" — a ordem vem do frontend (kitAngleKeys alinhado a kitAngleUrls / reference_image_urls)
function buildAngleLegend(body) {
  const keys = Array.isArray(body?.kitAngleKeys) ? body.kitAngleKeys.slice(0, 7) : [];
  if (!keys.length) return "Image 1 is the exact real product; the other reference images show the same product from other angles.";
  return `${keys.map((k, i) => `Image ${i + 1} is the exact real product, ${ANGLE_LEGEND_LABELS[k] || "another angle"}`).join("; ")}.`;
}

const STRUCTURAL_INTEGRITY_LOCK =
  "STRUCTURAL INTEGRITY LOCK: Every protruding part, dial, wheel, rotary gear, button, clasp, blade guard, and surface detail visible in the reference angles MUST remain 100% intact, solid, and clearly visible throughout the entire shot — NEVER flatten, morph, or hide structural parts during camera rotation.";

const PRODUCT_PRESENTATION_LOCK =
  "PRODUCT PRESENTATION ONLY LOCK: Focus 100% on presenting the product clearly. Clean, completely dry matte hands — strictly NO cream, NO lotion, NO oil, NO wet shine, NO rubbing. Hands only hold or showcase the product naturally and steadily.";

const CLEAN_DRY_HANDS_LOCK =
  "CLEAN DRY HANDS ONLY: completely dry, bare, clean skin on both hands and palms, zero cream, zero white drop, zero lotion, zero liquid, zero substance on the palm or fingers. Hands hold only the solid product cleanly. CLEAN BARE DRY HANDS ONLY: both hands and palms are 100% dry, bare skin, completely empty except for holding the single product. Strictly NO white cream drop, NO lotion, NO small bottle, NO liquid on hands.";
const GEOMETRY_MOTION_LOCK_ORBIT =
  "CAMERA MOTION: fluid dolly-in plus a smooth 25 to 35 degree orbit around the product starting at 0.0s with visible movement from the first frame; keep the exact product silhouette, the exact number of teeth/points of every star wheel or disc, the exact transparent guard, upright orientation (never upside down), zero morphing, zero invented parts.";
const COHERENT_HANDS_LOCK =
  "ONE SINGLE PERSON'S HANDS ONLY: both hands belong to the exact same person with identical skin tone, natural anatomical wrists entering smoothly from the bottom/lower-front frame holding the single product cleanly at a 35-degree 3/4 angle so all key details (such as the 6-tooth star wheel and pink rivet) remain clearly visible. Strictly NO mismatched hands, NO disembodied hands from opposite sides, NO white cream, NO bottle.";
const SOLID_PRODUCTS_NO_HANDS_LOCK =
  "100% SOLO PRODUCT ONLY, ZERO HANDS, ZERO ARMS, ZERO PEOPLE, ZERO CREAMS, ZERO DROPS, ZERO FOAM, ZERO BOTTLES, ZERO FOOD, EXACTLY 1 SINGLE UNIT of the product on the same clean, empty surface in every shot of this video.";
const GEOMETRY_MOTION_LOCK =
  "CAMERA MOTION: continuous, smooth and controlled (no jerks, no whip, no spinning wildly); keep the exact product silhouette, the exact number of teeth/points of every star wheel or disc, the exact transparent guard, upright orientation (never upside down), zero morphing, zero invented parts.";
// v95: sanitizador final — remove qualquer frase que cite maos/pessoas/frascos/liquidos (exceto negacoes) em produtos solidos
const SOLID_PRODUCT_RX = new RegExp(SOLID_CARE_RX.source + "|" + /\b(utensilios?|abridor(es)?|descascador(es)?|organizador(es)?|prendedor(es)?|lanterna|chave|ferramentas?|suporte|fones?|relogios?|smartwatch|oculos|joias?|bijuteria|semijoias?|acessorios?\s+automotivos?)\b/.source);
const SOLID_BAD_TERMS_RX = /\b(hands?|fingers?|fingertips?|palms?|wrists?|arms?|forearms?|person|people|human|holding|holds|held|bottles?|pumps?|dispensers?|cream|serum|liquids?|jars?|sinks?)\b/i;
const SOLID_NEGATION_RX = /\b(no|zero|never|strictly|without|nothing|not|absolutely|forbidden)\b/i;
const SOLID_TAIL = "100% SOLO PRODUCT STANDING ALONE ON CLEAN EMPTY SURFACE, ZERO HANDS, ZERO PEOPLE, ZERO BOTTLES, ZERO LIQUIDS, EXACTLY 1 SINGLE UNIT";
function isSolidProductBody(body, nicheKey = "") {
  if (nicheKey === "beleza_seco" || String(body?.nicheSub || "").toLowerCase() === "solido") return true;
  const t = normalizarTexto(`${body?.nomeProduto || ""} ${body?.productName || ""} ${body?.detalhesProduto || ""} ${body?.visualDescription || ""}`);
  return Boolean(t) && SOLID_PRODUCT_RX.test(t) && !SOLID_CARE_LIQUID_ONLY_RX.test(t);
}
function sanitizeSolidProductPrompt(prompt, isSolidProduct) {
  const src = String(prompt || "");
  if (!isSolidProduct) return src;
  const sentences = src.split(/(?<=[.!?])\s+/);
  const kept = sentences.filter((sn) => !SOLID_BAD_TERMS_RX.test(sn) || SOLID_NEGATION_RX.test(sn));
  return kept.join(" ").replace(/\s{2,}/g, " ").trim();
}
const STRICT_SINGLE_ITEM_RULE =
  "STRICT SINGLE-ITEM RULE: Exactly ONE (1) single product unit in the entire frame. The background countertop/surface behind and around the product MUST be 100% empty and clean — strictly ZERO duplicate products lying down, ZERO extra items, ZERO reflections/copies, ZERO boxes.";
const ACTION_LOCK_NO_CREAM =
  "ACTION LOCK: Start the shot IMMEDIATELY with hands cleanly holding or demonstrating the solid physical product in proper ergonomic grip — NEVER rub hands together, NEVER apply cream, lotion, serum, or oil, and NEVER show empty-hand skincare gestures.";

const SCENE_STRUCTURAL_LOCK =
  "Exact same product geometry from the reference image, zero design alteration: same shape, proportions, colors, materials and component layout in every frame. NEVER horizontally flip or mirror the product; keep all asymmetric components (knobs, dials, buttons, pins, blades, crowns) on their exact original physical side as shown in the reference image. Natural realistic lighting only, no starburst, no sparks, no lens flare, no glitter.";

function buildEconomicClipPrompt(ctx, body, cutIndex, isContinuation) {
  const rawName = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en").text;
  const rawDesc = sanitizeTrademarks(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", "en").text;
  const productName = cleanInlineText(rawName, 80) || (ctx.isWatch ? "the watch" : "the product");
  const productDesc = cleanInlineText(rawDesc, 140);
  const customMotion = sanitizeCustomMotion(body?.motionPrompt || body?.prompt || "");
  const idx = Math.max(0, Math.floor(cutIndex));

  const parts = [];

  if (ctx.isHuman) {
    // v49: cena de uso real descrita só como "produto em uso elegante" (zero anatomia/rosto/pele no prompt)
    const useScene = (SAFE_USE_SCENES[safeNicheKey(body)] || SAFE_USE_SCENES.universal)[idx % 2];
    let action;
    if (ctx.isWatchWear || ctx.isWatch) {
      action =
        "Premium vertical commercial video: the exact wristwatch from the first frame worn cleanly on a crisp shirt cuff next to a dark leather sleeve; the sleeve moves slightly and soft steady light moves across the polished case and bracelet.";
    } else if (ctx.isAudio) {
      action = `Premium vertical commercial video: the exact ${productName} from the first frame in real everyday use in a bright modern room, soft daylight gliding across its glossy casing.`;
    } else if (ctx.isSupplement) {
      action = `Premium vertical commercial video: the exact ${productName} from the first frame on a gym bench beside a shaker bottle, a scoop of powder lifted above it with a steady rhythm, punchy athletic light.`;
    } else {
      action = `Premium vertical commercial video: the exact ${productName} from the first frame in an elegant real-use moment, ${useScene}; the product stays steady, sharp and centered.`;
    }
    parts.push(action);
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
    parts.push(CAMERA_MOVES_HUMAN[idx % CAMERA_MOVES_HUMAN.length]);
    parts.push("Gentle natural movement, soft even lighting, background softly out of focus.");
  } else {
    parts.push(
      `Premium vertical commercial video of ${productName}${productDesc ? ` (${productDesc})` : ""}, the exact same product shown in the first frame, centered in frame.`
    );
    parts.push(PRODUCT_GEOMETRY_LOCK);
    if (ctx.isWatch) {
      parts.push(WATCH_GEOMETRY_DETAIL_LOCK);
      parts.push(
        ctx.epic
          ? "The watch keeps its exact shape while it rotates continuously; soft steady light moves across the polished case and bracelet, volumetric light beams cross the haze in the background."
          : "The watch keeps its exact shape while it rotates continuously; soft steady light moves across the polished case and metal bracelet while warm bokeh lights streak in the background."
      );
    } else if (ctx.isTech) {
      parts.push(
        `The device keeps its exact casing shape and colors while it rotates continuously; bright specular highlights sweep along its edges while thin haze${ctx.epic ? " drifts slowly through the light beams" : " drifts slowly"} behind it.`
      );
    } else if (ctx.isBottle) {
      parts.push(
        `The product keeps its exact cap, proportions and front label while it rotates continuously. Dynamic light reflections sweep across its surface, ${ctx.epic ? "fine particles float through the volumetric light beams" : "fine mist and dust particles float through the air"}, and the background bokeh drifts gently.`
      );
    } else {
      parts.push(
        `The product keeps its exact shape, colors and details while it rotates continuously; dynamic light reflections sweep across its surface while ${ctx.epic ? "soft haze drifts through the light beams" : "atmospheric particles drift"} in the background.`
      );
    }
    parts.push(CAMERA_MOVES_PRODUCT[idx % CAMERA_MOVES_PRODUCT.length]);
  }

  // V53: cada clipe de 6s cobre 2 cenas (0,0–2,5s e 3,0–5,5s) com estrutura obrigatória por duração
  const sceneTotalSec = Number(body?.sceneTotalSeconds ?? body?.totalDuration ?? body?.videoDuration ?? 0);
  const idxList = (Array.isArray(body?.sceneIndices) ? body.sceneIndices : [body?.sceneIndex])
    .filter((v) => v !== undefined && v !== null && v !== "")
    .map((v) => Math.max(0, Math.floor(Number(v)) || 0))
    .slice(0, 2);
  let sceneMode = false;
  let sceneUseHands = false;
  if (sceneTotalSec > 0 && idxList.length) {
    const useHands = sceneUseHands = body?.useRealHands === true && !SOLID_CARE_RX.test(normalizarTexto(`${body?.nomeProduto || ''} ${body?.productName || ''}`)); // v94: sem maos por padrao e SEMPRE sem maos em produto solido
    const bp = buildSceneBlueprint(sceneTotalSec, safeNicheKey(body), body?.personaGender || body?.voiceGender, useHands);
    const scs = idxList.map((i) => bp[Math.min(bp.length - 1, i)]).filter(Boolean);
    if (scs.length) {
      sceneMode = true;
      parts.length = 0;
      const subject = `${productName}${productDesc ? ` (${productDesc})` : ""}`;
      parts.push(buildAngleLegend(body));
      parts.push("Locked studio: keep the exact same background wall, lighting, and surface from scene 1, no room change between cuts.");
      parts.push("TikTok safe-zone framing: product centered, free margin at top and bottom, never crop the top of the product, product stays fully inside the frame at all times.");
      { const ess = cleanInlineText(String(body?.realProductEssence || ""), 300); if (ess) parts.push(`What this product really is (do not invent any other function): ${ess}`); }
      if (scs.length === 1) {
        parts.push(`Premium vertical commercial video of ${subject}, a single continuous take with NO cut inside the shot. ${scs[0].text}`);
      } else {
        parts.push(`Premium vertical commercial video of ${subject} with two distinct shots in one continuous take. From 0.0s to 2.5s: ${scs[0].text} At 3.0s a hard cut (0.05s) takes us to the next shot, lasting until 5.5s: ${scs[1].text} ${SCENE_HARD_CUT}`);
      }
      if (ctx.isWatch) parts.push(PRODUCT_GEOMETRY_LOCK, WATCH_GEOMETRY_DETAIL_LOCK);
      parts.push(SCENE_STRUCTURAL_LOCK, STRUCTURAL_INTEGRITY_LOCK, STRICT_SINGLE_ITEM_RULE, buildEnvironmentLock(safeNicheKey(body), body?.lockedEnvironmentPrompt));
      if (useHands && scs[scs.length - 1] && scs[scs.length - 1].role === "final_use") parts.push(CLEAN_DRY_HANDS_LOCK, COHERENT_HANDS_LOCK, `Same environment as shots 1, 2 and 3: ${(NICHE_ROOM_LOCK[safeNicheKey(body)] || "the exact same room, surface and lighting")}; never a kitchen or home appliances.`);
      parts.push(GEOMETRY_MOTION_LOCK);
      if (!useHands) parts.push(SOLID_PRODUCTS_NO_HANDS_LOCK);
    }
  }

  if (customMotion && !sceneMode) parts.push(`Motion detail: ${customMotion}.`);

  if (isContinuation && !sceneMode) {
    parts.push("This shot continues seamlessly from the first frame: same lighting, same colors, same composition and the same product with identical geometry, shape and colors.");
  }

  if (ctx.debrand) {
    parts.push(ctx.isWatch ? "The dial and case remain clean and unbranded, with no lettering or logos." : "The product surfaces remain clean and unbranded, with no logos or brand names.");
  }

  parts.push("Photorealistic, smooth continuous motion, sharp focus, single continuous shot.");

  // modo cena leva legenda + 2 cenas + travas (estrutural/mão/espelho): 2400 cortava justamente as travas do final do prompt
  const solidNow = isSolidProductBody(body, safeNicheKey(body));
  let prompt = toFalSafePrompt(sanitizeSolidProductPrompt(parts.join(" ").replace(/\s{2,}/g, " ").trim(), solidNow), (sceneMode ? 3600 : 2400) - (solidNow ? SOLID_TAIL.length + 2 : 0));
  if (solidNow) prompt = `${prompt} ${SOLID_TAIL}`;

  const productNeg = ctx.isWatch ? CLIP_NEG_WATCH : CLIP_NEG_PRODUCT;
  let negative = ctx.isHuman
    ? `${CLIP_NEG_BASE}, ${CLIP_NEG_HUMAN}${ctx.isWatch ? `, ${CLIP_NEG_WATCH}` : ""}`
    : `${CLIP_NEG_BASE}, ${productNeg}`;
  if (ctx.debrand) negative = `${negative}, ${CLIP_NEG_DEBRAND}`;
  if (sceneMode) {
    const nk = safeNicheKey(body);
    negative = `${negative}, food, meat, steak, butter, plate, kitchen stove, refrigerator, kitchen sink, duplicate product, second color variant`;
    if (!sceneUseHands) negative = `${negative}, hands, fingers, person, kitchen sink, faucet, raw meat, steak, food, white bottle, small bottle, cream drop, upside down product, morphed star wheel`;
    if (NICHE_ROOM_LOCK[nk]) negative = `${negative}, kitchen, microwave, oven, refrigerator, kitchen appliances, mismatched hands, disembodied hands, different skin tones, white cream, bottle`;
    negative = `${negative}, ${NICHE_FORBIDDEN_ENV[nk] || NICHE_FORBIDDEN_ENV.universal}${NICHE_ROOM_LOCK[nk] ? ", kitchen, food, meat, steak, fruit, dining table, cooking, sofa, living room" : ""}`;
  }
  const customNeg = String(body?.negativePrompt || "").trim();
  if (customNeg && customNeg.length <= 300) negative = `${negative}, ${customNeg}`;
  // v49: negativos também passam pelo filtro (nada de "deformed face", "extra fingers" etc.)
  negative = negative
    .split(/\s*,\s*/)
    .filter((t) => t && !FAL_UNSAFE_TERMS_RX.test(t))
    .join(", ")
    .slice(0, 1000);

  return { prompt, negative };
}

// Payload oficial Wan 2.2 A14B (qualidade máxima: acceleration "none", sem expansão de prompt)
function buildClipPayload(plan, { prompt, negative, imageUrl, seed, body, resolution }) {
  return {
    prompt,
    negative_prompt: negative,
    image_url: imageUrl,
    num_frames: plan.frames || WAN22_FRAMES,
    frames_per_second: WAN22_FPS,
    resolution: resolution || WAN22_RESOLUTION_DEFAULT,
    aspect_ratio: "auto", // herda o 9:16 da imagem → sem recorte/esticamento do produto
    num_inference_steps: Math.round(clampNum(body?.numInferenceSteps ?? body?.num_inference_steps, 20, 40, 27)),
    guidance_scale: clampNum(body?.guidanceScale ?? body?.guidance_scale ?? body?.guideScale, 1, 10, 3.5),
    guidance_scale_2: clampNum(body?.guidanceScale2 ?? body?.guidance_scale_2, 1, 10, 4),
    shift: clampNum(body?.shift, 1, 10, 5),
    acceleration: "none",
    enable_safety_checker: false,
    enable_prompt_expansion: false, // expansão automática = principal fonte de alucinação
    seed,
  };
}

// ---------------------------------------------------------------------------
// v48: payloads dos motores primário/secundário
// ---------------------------------------------------------------------------
function buildSeedancePayload({ prompt, imageUrls, duration, seed }) {
  return {
    prompt,
    image_urls: imageUrls,
    aspect_ratio: "9:16",
    resolution: SEEDANCE_RESOLUTION,
    duration: String(duration),
    generate_audio: false, // trilha + voz + SFX são mixados no app
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

function buildH3MaxPayload({ prompt, imageUrl, seed }) {
  return {
    prompt,
    image_url: imageUrl,
    duration: H3_MAX_DURATION,
    resolution: H3_MAX_RESOLUTION,
    // Na API real do H3-Max não existe "prompt_optimizer": o equivalente é prompt_expansion_mode "disabled"
    prompt_expansion_mode: "disabled",
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// V53: reference-to-video (US$ 0,05/s) — recebe as URLs limpas do produto + Kit 6 Ângulos, sem foto intermediária
// Campo oficial (fal.ai): reference_image_urls (lista). Nunca enviado vazio.
function buildH3MaxRefPayload({ prompt, imageUrls, seed }) {
  const refs = (Array.isArray(imageUrls) ? imageUrls : []).filter((u) => typeof u === "string" && u.trim());
  return {
    prompt,
    reference_image_urls: refs,
    aspect_ratio: "9:16",
    duration: H3_MAX_DURATION,
    resolution: H3_MAX_RESOLUTION,
    prompt_expansion_mode: "disabled",
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

// Coleta as URLs do Kit de 6 Ângulos PNG + imagem da cena (máx. 9 referências)
function collectClipReferenceImages(body, primaryImageUrl) {
  const out = [];
  const add = (v) => {
    const n = normalizeSingleImage(v, "image/png");
    if (n && !out.includes(n)) out.push(n);
  };
  add(primaryImageUrl);
  const lists = [body?.kitAngleUrls, body?.kitImageUrls, body?.angleKitUrls, body?.referenceImages, body?.image_urls, body?.imageUrls];
  for (const arr of lists) if (Array.isArray(arr)) arr.forEach(add);
  return out.slice(0, 9);
}

// ============================================================================
// V101: VEO 3.1 — Diretor Comercial IA + Arquitetura Modular de 6 Blocos (Manual de Blindagem TikTok Shop)
// ============================================================================
function buildVeoPayload({ prompt, imageUrl, audio, seed }) {
  return {
    prompt,
    image_url: imageUrl,
    aspect_ratio: "9:16",
    duration: `${VEO_CLIP_SECONDS}s`,
    resolution: "720p",
    generate_audio: audio === true,
    ...(Number.isFinite(seed) ? { seed } : {}),
  };
}

const VEO_BLOCK2_DYNAMICS =
  "Fast-paced editing with rapid dry cuts, sharp whip zooms and punch zooms onto product details, crisp visual effects and punchy sound effects, driving high-energy upbeat soundtrack.";
const VEO_BLOCK6_NEGATIVE =
  "Natural hand anatomy with five natural fingers per hand, sharp product consistency, no spoken voiceover, no text overlays, no subtitles, no watermarks, no brand logos.";

function veoCleanEn(v, max) {
  const t = sanitizeTrademarks(String(v || ""), "en").text;
  return cutAtBoundary(cleanInlineText(t, max + 40), max).replace(/[<>{}"]/g, "").trim();
}

// Monta os 6 blocos em inglês. `d` = campos do Diretor (ou fallback determinístico). Só a tomada muda entre os clipes.
function buildVeoSixBlockPrompt(d, shotIdx = 0, shotTotal = 1) {
  const audience = veoCleanEn(d.audience, 80) || "Brazilian TikTok Shop shoppers looking for smart everyday finds";
  const identity = veoCleanEn(d.identity, 420) || "the exact product shown in the reference photo, same colors, textures, proportions and finish";
  const hand = veoCleanEn(d.hand, 40) || "natural hand";
  const surface = veoCleanEn(d.surface, 90) || "clean modern tabletop";
  const details =
    (Array.isArray(d.details) ? d.details : String(d.details || "").split(/[;|]/))
      .map((x) => veoCleanEn(x, 70))
      .filter(Boolean)
      .slice(0, 5)
      .join(", ") || "the real surface finish, edges, proportions and ergonomics";
  const n = Math.max(1, shotTotal | 0);
  const i = Math.min(Math.max(0, shotIdx | 0), n - 1);
  const shot =
    n === 1
      ? "Single continuous take: presentation in hand and on the table with punch zooms, macro detail beats, ending on a clean hero frame"
      : i === 0
        ? "Shot 1: presentation of the product on the table and in hand with punch zooms"
        : i === n - 1
          ? "Final shot: macro close-ups of the real details, ending on a clean hero frame"
          : `Shot ${i + 1}: slow orbit and macro detail beats around the product, same set and lighting as the other shots`;
  const blocks = [
    `Ultra-dynamic vertical 9:16 product showcase commercial for TikTok Shop aimed at ${audience}.`,
    VEO_BLOCK2_DYNAMICS,
    `Product identity (keep 100% faithful to the reference image): ${identity}. No logos, brand names or trademarks on the product or on any secondary object.`,
    `The product is always held steadily in a ${hand} or resting flat on its side / stable base on a ${surface} — never standing upright on narrow tips and never floating.`,
    `Safe demonstration scope: only real structural close-ups of ${details}, shine and ergonomics; no complex mechanical simulation — never inserting, cutting, pouring liquids or snapping together millimetric parts. ${shot}. Same locked set and lighting in every shot.`,
    VEO_BLOCK6_NEGATIVE,
  ];
  return blocks.join(" ").replace(/\s{2,}/g, " ").slice(0, 2400);
}

const HASHTAG_SPAM_RX = /^(fyp|foryou|foryoupage|viral|viralvideo|parati|followforfollow|f4f|l4l|like4like|trending|explore|comprar|barato|gratis|promocao|ultimaunidade|urgente)$/;
// Exatamente 3 hashtags, do MENOR para o MAIOR volume de busca (nicho → categoria → ampla). Sem spam/promessas.
function finalThreeHashtags(list, productName = "") {
  const norm = (h) => String(h || "").replace(/^#+/, "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  const out = [];
  const push = (h) => {
    const w = norm(h);
    if (w.length < 4 || w.length > 28 || HASHTAG_SPAM_RX.test(w) || hasTrademark(w) || out.includes(`#${w}`)) return;
    out.push(`#${w}`);
  };
  (Array.isArray(list) ? list : []).forEach(push);
  const first = norm(String(productName || "").split(/\s+/).find((x) => norm(x).length >= 4) || "");
  if (out.length < 3 && first) push(first);
  ["achadinhostiktok", "tiktokshopbrasil", "tiktokshop"].forEach((h) => { if (out.length < 3) push(h); });
  return out.slice(0, 3);
}

async function veoDirector(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.imageUrl || body?.directorImage, "image/jpeg");
  const nome = stripDemonstratives(sanitizeTrademarks(String(body?.productName || body?.nomeProduto || "").trim(), "pt").text) || "";
  const det = cutAtBoundary(sanitizeTrademarks(String(body?.visualDescription || body?.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body?.macroDetail || body?.detalheMacro || ""), 160);
  const fallback = {
    audience: "",
    identity: [nome, det].filter(Boolean).join(", "),
    hand: "natural hand",
    surface: "",
    details: macro ? [macro] : [],
  };
  const fb = () => ({ ok: true, fallback: true, fields: fallback, hashtags: finalThreeHashtags([], nome), prompt: buildVeoSixBlockPrompt(fallback, 0, 1) });
  if (!img) return fb();
  const prompt = [
    "You are the commercial director of a TikTok Shop video studio. Look at the single clean product photo and describe it for an image-to-video model.",
    nome ? `Product name (Portuguese): ${nome}.` : "",
    det ? `Known description: ${det}.` : "",
    "Return ONLY valid JSON (no markdown) with these English fields:",
    '{"audience":"specific target buyer, max 12 words","identity":"exact physical description of EVERY visible part: color, texture, proportions, finish, max 60 words, no brand names or logos","hand":"which natural hand holds it, e.g. right hand with neutral nails","surface":"realistic real-world surface/set for this product niche where it rests flat on a stable base, max 14 words","details":["4 to 5 REAL technical details visible in the photo, each max 8 words"],"hashtags":["exactly 3 Brazilian Portuguese hashtags without spaces, ordered from LOWEST to HIGHEST search volume, no spam like fyp/viral, no false promises"],"niche":"one word"}',
    "Never mention logos, brands, text or prices. Never describe mechanical actions (cutting, inserting, pouring, snapping parts).",
  ].filter(Boolean).join("\n");
  const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: LLM_PRIMARY_MODEL, image_urls: [img], prompt, temperature: 0.5, max_tokens: 700 }, 40000);
  const txt = r.ok ? extractTextOutput(r.data) : "";
  const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return fb();
  try {
    const p = JSON.parse(m[0]);
    const fields = {
      audience: String(p.audience || ""),
      identity: String(p.identity || "") || fallback.identity,
      hand: String(p.hand || "natural hand"),
      surface: String(p.surface || ""),
      details: Array.isArray(p.details) ? p.details.map(String) : fallback.details,
    };
    return { ok: true, fallback: false, model: r.data?.model, niche: String(p.niche || ""), fields, hashtags: finalThreeHashtags(p.hashtags, nome), prompt: buildVeoSixBlockPrompt(fields, 0, 1) };
  } catch (_) {
    return fb();
  }
}

// Auditoria pós-geração dos 5 pilares do Manual (frames do vídeo gerado vs. foto de referência)
async function auditVideoPillars(body, falKey) {
  const frames = (Array.isArray(body?.frames) ? body.frames : []).map((f) => normalizeSingleImage(f, "image/jpeg")).filter(Boolean).slice(0, 3);
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  if (!frames.length) return { ok: false, error: "envie frames" };
  const prompt = [
    ref ? "Image 1 is the REFERENCE product photo. The following images are frames from the generated product video." : "The images are frames from a generated product video.",
    "Audit the video frames and answer ONLY with JSON:",
    '{"watermark_free":true|false (no watermark/logo/text in any corner),"product_fidelity":true|false (same product, color and shape as the reference, nothing deformed or duplicated),"physics_ok":true|false (product rests on a stable base or is held steadily, never floating or standing on narrow tips),"five_fingers":true|false (every visible hand has exactly five natural fingers; true if no hand visible),"dynamic_pace":true|false (frames show different compositions/zoom levels, not a static shot),"issues":["short Portuguese notes, max 3"]}',
  ].join("\n");
  const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: LLM_PRIMARY_MODEL, image_urls: [...(ref ? [ref] : []), ...frames], prompt, temperature: 0, max_tokens: 300 }, 40000);
  const txt = r.ok ? extractTextOutput(r.data) : "";
  const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
  if (!m) return { ok: false, error: "auditoria indisponível" };
  try {
    const p = JSON.parse(m[0]);
    const b = (v) => v === true || String(v).toLowerCase() === "true";
    const pillars = { watermark_free: b(p.watermark_free), product_fidelity: b(p.product_fidelity), physics_ok: b(p.physics_ok), five_fingers: b(p.five_fingers), dynamic_pace: b(p.dynamic_pace) };
    const score = Object.values(pillars).filter(Boolean).length;
    return { ok: true, pillars, score, pass: score === 5, issues: (Array.isArray(p.issues) ? p.issues : []).map((x) => String(x).slice(0, 120)).slice(0, 3) };
  } catch (_) {
    return { ok: false, error: "auditoria inválida" };
  }
}

function buildSeedanceDirection(body, ctx, durationSec) {
  const fixoRaw = body?.directorLock || body?.nxDirectorLock || null;
  const fixo =
    fixoRaw && typeof fixoRaw === "object"
      ? { cenarioSeed: Number(fixoRaw.cenarioSeed), luzSeed: Number(fixoRaw.luzSeed) }
      : null;
  const nomeEn = sanitizeTrademarks(body?.nomeProduto || body?.productName || "", "en").text;
  const detEn = sanitizeTrademarks(body?.detalhesProduto || body?.productDetails || body?.visualDescription || "", "en").text;
  return gerarDirecaoCinematografica({
    nicho: body?.nicheKey || body?.productCategory || body?.categoriaForcada || (ctx.isWatch ? "watch" : ""),
    nomeProduto: cleanInlineText(nomeEn, 80) || (ctx.isWatch ? "watch" : "product"),
    detalhesProduto: cleanInlineText(detEn, 160),
    detalheMacro: cutAtBoundary(cleanInlineText(body?.detalheMacro || body?.macroDetail || "", 160), 140),
    duracaoSegundos: durationSec,
    historico: Array.isArray(body?.usedDirectionSignatures) ? body.usedDirectionSignatures.slice(-300) : [],
    fixo: fixo && Number.isFinite(fixo.cenarioSeed) ? fixo : null,
    papel: ctx.isHuman || /hands/.test(ctx.role) ? "hands" : "product",
  });
}

function budgetSummary(env) {
  const cfg = getRuntimeConfig(env);
  const perDuration = {};
  const engineModel = VIDEO_ENGINE_CHAINS[cfg.videoEngine][0];
  for (const d of [10, 15, 20, 30]) {
    const plan = planClip(d, cfg, engineModel, clipSecondsForModel(engineModel, {}, d));
    perDuration[`${d}s`] = {
      model: plan.model,
      clips: plan.clipsNeeded,
      estClipsUsd: plan.totalClipsUsd,
      estClipsBrl: plan.totalClipsBrl,
      estVideoBrl: plan.estVideoBrl,
      budgetBrl: plan.budgetBrl,
      fits: plan.fits,
    };
  }
  return {
    videoEngine: cfg.videoEngine,
    lockedModel: engineModel,
    fallbackChain: VIDEO_ENGINE_CHAINS[cfg.videoEngine],
    resolution: cfg.resolution,
    usdToBrl: cfg.usdToBrl,
    budgetBrl10s: cfg.budgetBrl10s,
    budgetBrl30s: cfg.budgetBrl30s,
    enforceBudget: cfg.enforceBudget,
    perDuration,
  };
}

// ============================================================================
// v48: ROTEIRO DE NARRAÇÃO INÉDITO VIA IA (temperature 0.95 + ângulo de copy sorteado)
// ============================================================================
// Modelos LLM/visão suportados (fal-ai/any-llm): principal + fallback automático
// v99: a cascata de modelos fica DENTRO de callOpenRouterVisionOrText; aqui so existe um rotulo (evita chamadas duplicadas)
const LLM_PRIMARY_MODEL = "openrouter-cascade";
const LLM_MODELS = [LLM_PRIMARY_MODEL];
const SCRIPT_LLM_MODELS = LLM_MODELS;

// ===========================================================================
// v99: TODA IA de visao/texto passa EXCLUSIVAMENTE pelo OpenRouter (cascata de modelos) com OPENROUTER_API_KEY
// ===========================================================================
let OPENROUTER_API_KEY = "";
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MODELS = ["google/gemini-2.5-flash-preview", "google/gemini-3-flash-preview", "google/gemini-2.0-flash-001", "openai/gpt-4o-mini"];
const OPENROUTER_MODEL = OPENROUTER_MODELS[0];
function isLlmEndpoint(endpointPath) {
  return /^\/?fal-ai\/any-llm(\/vision)?\/?$/.test(String(endpointPath || ""));
}
async function callOpenRouterVisionOrText(bodyObj, timeoutMs) {
  if (!OPENROUTER_API_KEY) {
    return { ok: false, status: 500, data: { error: "OPENROUTER_API_KEY não configurada no servidor" } };
  }
  const imgs = [];
  (Array.isArray(bodyObj?.image_urls) ? bodyObj.image_urls : []).forEach((u) => { if (u) imgs.push(String(u)); });
  if (bodyObj?.image_url) imgs.push(String(bodyObj.image_url));
  const content = [{ type: "text", text: String(bodyObj?.prompt || "") }];
  imgs.slice(0, 6).forEach((u) => content.push({ type: "image_url", image_url: { url: u } }));
  const messages = [];
  if (bodyObj?.system_prompt) messages.push({ role: "system", content: String(bodyObj.system_prompt) });
  messages.push({ role: "user", content: imgs.length ? content : String(bodyObj?.prompt || "") });
  let last = { ok: false, status: 502, data: { error: "nenhum modelo OpenRouter respondeu" } };
  const t0 = Date.now();
  for (const model of OPENROUTER_MODELS) {
    const left = (timeoutMs || 30000) - (Date.now() - t0);
    if (left < 4000 && last.status !== 502) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.max(6000, left));
    try {
      const resp = await fetch(OPENROUTER_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${OPENROUTER_API_KEY}`, "Content-Type": "application/json", "X-Title": "NEXORA" },
        body: JSON.stringify({
          model,
          messages,
          temperature: typeof bodyObj?.temperature === "number" ? bodyObj.temperature : 0.4,
          max_tokens: Number(bodyObj?.max_tokens) || 1000,
        }),
        signal: ctrl.signal,
      });
      const json = await resp.json().catch(() => ({}));
      const txt = json?.choices?.[0]?.message?.content;
      const out = Array.isArray(txt) ? txt.map((x) => x?.text || "").join("") : String(txt || "");
      if (resp.ok && out.trim()) return { ok: true, status: 200, data: { status: "COMPLETED", output: out.trim(), model } };
      const msg = json?.error?.message || (resp.ok ? "resposta vazia do OpenRouter" : `HTTP ${resp.status}`);
      last = { ok: false, status: resp.ok ? 502 : resp.status, data: { error: `${model}: ${msg}` } };
      // chave invalida / sem credito valem para todos os modelos: nao adianta cascatear
      if (resp.status === 401 || resp.status === 402) break;
      // modelo indisponivel (404/400/"no longer available") ou qualquer outra falha: segue para o proximo da lista
    } catch (err) {
      last = { ok: false, status: 504, data: { error: `${model}: ${err?.message || "timeout"}` } };
    } finally {
      clearTimeout(timer);
    }
  }
  return last;
}

async function falSyncFetch(endpointPath, falKey, bodyObj, timeoutMs = 25000) {
  if (isLlmEndpoint(endpointPath)) return callOpenRouterVisionOrText(bodyObj, timeoutMs);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(`${FAL_SYNC_BASE}/${String(endpointPath).replace(/^\/+/, "")}`, {
      method: "POST",
      headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(bodyObj),
      signal: ctrl.signal,
    });
    const json = await resp.json().catch(() => ({}));
    return { ok: resp.ok, status: resp.status, data: json };
  } catch (err) {
    return { ok: false, status: 504, data: { error: err?.message || "timeout" } };
  } finally {
    clearTimeout(timer);
  }
}

function cleanScriptOutput(raw) {
  let s = String(raw || "")
    .replace(/```[a-z]*|```/gi, "")
    .replace(/\*\*|__/g, "")
    .replace(/^\s*(roteiro|narra[cç][aã]o|script|texto)\s*[:\-–]\s*/i, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/\*\*|__|\*/g, "")
    .replace(/\[[^\]]{0,40}\]/g, "")
    .replace(/^["“”']+|["“”']+$/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  s = s.replace(/R\$\s*\d+[.,]?\d*/g, "");
  return s;
}

async function generateNarrationScript(body, falKey) {
  // v51: nunca "esse este relógio" — remove demonstrativos iniciais antes de montar o roteiro
  const nome = stripDemonstratives(sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "pt").text) || "produto";
  const curto = stripDemonstratives(sanitizeTrademarks(String(body.shortName || "").trim(), "pt").text) || nome;
  const visual = cutAtBoundary(sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body.macroDetail || body.detalheMacro || ""), 140);
  const specs = cutAtBoundary(sanitizeTrademarks(String(body.specsSummary || "").trim(), "pt").text, 480);
  const restricoes = (Array.isArray(body.restrictions) ? body.restrictions : [])
    .map((x) => cutAtBoundary(String(x || ""), 80))
    .filter(Boolean)
    .slice(0, 6);
  const sec = Math.min(60, Math.max(5, Number(body.durationSec || body.duration || 10) || 10));
  const targetChars = Math.min(900, Math.max(120, Number(body.targetChars) || (sec <= 12 ? 205 : sec <= 17 ? 308 : sec <= 24 ? 410 : 615)));
  const platform = String(body.platform || "tiktok").toLowerCase();
  const nicho = resolverNichoCinema(body.nicheKey || body.nicheId || body.productCategory || "", `${nome} ${visual}`);
  const copy = sortearAnguloCopy(Array.isArray(body.usedCopyAngles) ? body.usedCopyAngles.slice(-4) : []);
  const anteriores = (Array.isArray(body.previousScripts) ? body.previousScripts : [])
    .slice(-3)
    .map((t) => String(t || "").slice(0, 160))
    .filter(Boolean);
  const temperature = Math.min(1.3, Math.max(0.2, Number(body.temperature ?? 0.95)));
  const ctaPlat =
    platform.includes("insta") || platform.includes("reels")
      ? "chame para tocar no link/produto marcado"
      : platform.includes("shopee")
        ? "chame para tocar no produto aqui embaixo"
        : "chame para tocar no carrinho laranja aqui embaixo";

  const systemPrompt =
    "Você é um copywriter brasileiro especialista em vídeos campeões de vendas do TikTok Shop. Escreve narrações curtas, naturais, faladas em português do Brasil, sem clichês robóticos.";
  const prompt = [
    `Escreva UMA narração inédita em português do Brasil para um vídeo vertical de ${sec} segundos vendendo: "${curto}".`,
    visual ? `Características físicas reais: ${visual}.` : "",
    macro ? `Detalhe físico de destaque: ${macro}.` : "",
    specs ? `Ficha técnica REAL do anúncio (use só estes fatos): ${specs}.` : "",
    restricoes.length ? `Restrições reais — NUNCA prometa o contrário: ${restricoes.join("; ")}.` : "",
    `Nicho: ${nicho}. Ângulo de copy obrigatório: ${copy.nome} — ${copy.instrucao}.`,
    nicho === "beleza_seco" ? "PRODUTO SÓLIDO/MECÂNICO (utensílio de cuidado pessoal): fale exclusivamente de precisão, corte limpo, praticidade mecânica, acabamento, ergonomia e durabilidade. PROIBIDO usar: aplica, espalha, pele, hidrata, sérum, creme, frasco, pump, loção, textura." : "",
    `Estrutura: gancho forte na primeira frase (até 8 palavras) → benefício concreto ligado às características físicas → prova/desejo → CTA final que ${ctaPlat}.`,
    `Tamanho: entre ${Math.round(targetChars * 0.9)} e ${Math.round(targetChars * 1.1)} caracteres.`,
    "Regras: NUNCA cite marcas registradas nem nomes de modelos famosos; não invente preço, desconto, frete ou números de estoque; PROIBIDO escassez falsa (enquanto ainda tem estoque, últimas unidades, antes que acabe, estoque limitado); NUNCA afirme característica que não esteja na ficha técnica (ex.: à prova d'água); não use dois pronomes demonstrativos seguidos (esse este); não prometa resultados médicos; sem emojis, sem hashtags, sem aspas, sem rótulos como 'Gancho:'; um único parágrafo de texto corrido pronto para locução.",
    anteriores.length ? `Não repita ganchos nem frases destes roteiros anteriores: ${anteriores.map((t) => `«${t}»`).join(" ")}` : "",
    `Variação #${String(body.variationNonce || Date.now()).slice(-12)}. Responda SOMENTE com o texto da narração.`,
  ]
    .filter(Boolean)
    .join("\n");

  let lastErr = "";
  for (const model of SCRIPT_LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm", falKey, {
      model,
      system_prompt: systemPrompt,
      prompt,
      temperature,
      max_tokens: 600,
    });
    const raw = r.ok ? extractTextOutput(r.data) : "";
    if (!raw) {
      lastErr = formatFalError(r.data, `HTTP ${r.status}`);
      continue;
    }
    const cleaned = cleanScriptOutput(raw);
    const scan = sanitizeTrademarks(cleaned, "pt");
    const text = sanitizeCopyClaims(scan.text, { specs: specs }).replace(/\s{2,}/g, " ").trim();
    if (text.length < 60) {
      lastErr = "roteiro curto demais";
      continue;
    }
    return { ok: true, text, model, copy, nicho, removedBrands: scan.removed, temperature };
  }
  return { ok: false, error: lastErr || "Falha ao gerar roteiro na IA." };
}

// ============================================================================
// v51: PRINTS DO ANÚNCIO → dados reais do produto (Gemini Vision)
// ============================================================================
// Remove pronomes demonstrativos iniciais ("este", "esse", "aquele"...), inclusive repetidos ("esse este relógio").
function stripDemonstratives(text) {
  let s = String(text || "").trim();
  const rx = /^\s*(?:est[ea]s?|ess[ea]s?|aquel(?:e|a|es|as)|isto|isso|aquilo)\s+/i;
  for (let i = 0; i < 4 && rx.test(s); i++) s = s.replace(rx, "");
  return s.trim();
}

// Corta em fronteira de palavra/oração (nunca no meio de uma palavra) e remove conectivos pendurados no fim.
function cutAtBoundary(text, max) {
  let s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length > max) {
    s = s.slice(0, max);
    const cut = Math.max(s.lastIndexOf(","), s.lastIndexOf(";"), s.lastIndexOf("."), s.lastIndexOf(" "));
    if (cut > max * 0.55) s = s.slice(0, cut);
  }
  return s
    .replace(/\s+(de|da|do|das|dos|e|com|em|para|a|o|ou|um|uma|and|with|of)$/i, "")
    .replace(/^[,;.\s]+|[,;.\s]+$/g, "")
    .trim();
}

// Texto majoritariamente em inglês / "mistura de idiomas"
function looksEnglish(text) {
  const t = String(text || "").toLowerCase();
  if (!t) return false;
  const en = (t.match(/\b(the|with|and|of|shows?|image|this|that|features?|made|has|is|are|for|in a|on a|watch|stainless|steel|black|silver|gold)\b/g) || []).length;
  const pt = (t.match(/\b(de|da|do|com|e|em|para|um|uma|aço|inox|preto|prata|dourado|tampa|caixa|pulseira|botões?|lente)\b/g) || []).length;
  return en >= 2 && en > pt;
}

// ============================================================================
// V53: SEO COMPLETO (TikTok Shop, Instagram Reels, YouTube Shorts, Facebook) — título, descrição e hashtags
// ============================================================================
const SEO_PLATFORMS = {
  tiktok: { label: "TikTok Shop", titleMax: 80, descMax: 300, tags: [4, 6] },
  instagram: { label: "Instagram Reels", titleMax: 90, descMax: 400, tags: [5, 8] },
  youtube: { label: "YouTube Shorts", titleMax: 95, descMax: 400, tags: [3, 5] },
  facebook: { label: "Facebook", titleMax: 90, descMax: 300, tags: [2, 4] },
};

function cleanSeoText(v, max) {
  const t = sanitizeCopyClaims(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ""), "pt").text);
  return cutAtBoundary(t.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/\s+/g, " "), max);
}

function cleanSeoHashtags(list, extra, max) {
  const raw = Array.isArray(list) ? list : String(list || "").split(/[\s,]+/);
  const out = [];
  for (const h of [...raw, ...extra]) {
    const w = String(h || "").replace(/^#+/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
    if (w.length < 3 || w.length > 30 || hasTrademark(w) || out.includes(`#${w}`)) continue;
    out.push(`#${w}`);
    if (out.length >= max) break;
  }
  return out;
}

async function generateSeoPack(body, falKey) {
  const nome = stripDemonstratives(sanitizeTrademarks(String(body.productName || body.nomeProduto || "").trim(), "pt").text) || "produto";
  const visual = cutAtBoundary(sanitizeTrademarks(String(body.visualDescription || body.detalhesProduto || "").trim(), "pt").text, 240);
  const macro = cutAtBoundary(String(body.macroDetail || body.detalheMacro || ""), 160);
  const specs = cutAtBoundary(sanitizeTrademarks(String(body.specsSummary || "").trim(), "pt").text, 480);
  const restricoes = (Array.isArray(body.restrictions) ? body.restrictions : []).map((x) => cutAtBoundary(String(x || ""), 80)).filter(Boolean).slice(0, 6);
  const prompt = [
    `Crie SEO em português do Brasil para vender: "${nome}".`,
    visual ? `Características físicas reais: ${visual}.` : "",
    macro ? `Detalhe de destaque: ${macro}.` : "",
    specs ? `Ficha técnica REAL (use só estes fatos): ${specs}.` : "",
    restricoes.length ? `Restrições reais — NUNCA afirme o contrário: ${restricoes.join("; ")}.` : "",
    'Responda APENAS com JSON válido (sem markdown) neste formato: {"tiktok":{"title":"","description":"","hashtags":[]},"instagram":{"title":"","description":"","hashtags":[]},"youtube":{"title":"","description":"","hashtags":[]},"facebook":{"title":"","description":"","hashtags":[]}}.',
    `Limites: tiktok título até ${SEO_PLATFORMS.tiktok.titleMax} e descrição até ${SEO_PLATFORMS.tiktok.descMax} caracteres, 4 a 6 hashtags; instagram título até ${SEO_PLATFORMS.instagram.titleMax}, descrição até ${SEO_PLATFORMS.instagram.descMax}, 5 a 8 hashtags; youtube título até ${SEO_PLATFORMS.youtube.titleMax}, descrição até ${SEO_PLATFORMS.youtube.descMax}, 3 a 5 hashtags (inclua shorts); facebook título até ${SEO_PLATFORMS.facebook.titleMax}, descrição até ${SEO_PLATFORMS.facebook.descMax}, 2 a 4 hashtags.`,
    "Regras: palavras-chave de busca no início do título; benefícios concretos ligados às características reais; NUNCA cite marcas registradas; sem escassez falsa (últimas unidades, enquanto tem estoque); não invente preço, frete, desconto nem características ausentes da ficha (ex.: à prova d'água); sem emojis; sem repetir palavras em sequência; hashtags sem espaços e sem o símbolo # nas strings; em CADA plataforma use EXATAMENTE 3 hashtags, ordenadas do MENOR para o MAIOR volume de busca (nicho, categoria, ampla), sem spam (fyp/viral) e sem promessas enganosas.",
    `Variação #${String(body.variationNonce || Date.now()).slice(-10)}.`,
  ].filter(Boolean).join("\n");

  let lastErr = "";
  for (const model of SCRIPT_LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm", falKey, {
      model,
      system_prompt: "Você é especialista em SEO de e-commerce e vídeos curtos no Brasil. Responde somente JSON válido.",
      prompt,
      temperature: Math.min(1.2, Math.max(0.3, Number(body.temperature ?? 0.8))),
      max_tokens: 1400,
    }, 40000);
    const raw = r.ok ? extractTextOutput(r.data) : "";
    const m = String(raw || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) {
      lastErr = formatFalError(r.data, "resposta sem JSON");
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(m[0]);
    } catch (_) {
      lastErr = "JSON inválido";
      continue;
    }
    const baseTags = [nome.split(/\s+/)[0], "tiktokshop", "achadinhos", "oferta"].filter(Boolean);
    const seo = {};
    for (const [key, cfg] of Object.entries(SEO_PLATFORMS)) {
      const src = parsed[key] || {};
      const title = cleanSeoText(src.title, cfg.titleMax);
      const description = cleanSeoText(src.description, cfg.descMax);
      if (!title && !description) continue;
      const extra = key === "youtube" ? ["shorts", ...baseTags] : baseTags;
      seo[key] = { label: cfg.label, title, description, hashtags: finalThreeHashtags(cleanSeoHashtags(src.hashtags, extra, 8), nome) };
    }
    if (Object.keys(seo).length) return { ok: true, seo, model };
    lastErr = "SEO vazio";
  }
  return { ok: false, error: lastErr || "Falha ao gerar o SEO." };
}

// ============================================================================
// V53: IMPORTAÇÃO POR LINK (TikTok Shop / loja) — segue redirecionamentos, extrai og:tags + JSON estruturado,
// escolhe a melhor foto com Gemini Vision e devolve os campos prontos. Bloqueio (captcha/code 100000) → aviso amigável.
// ============================================================================
const LINK_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";

function isPrivateHost(host) {
  const h = String(host || "").toLowerCase();
  if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return true;
  if (h.includes(":")) return true;
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const a = Number(m[1]), b = Number(m[2]);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return false;
}

async function fetchFollowing(urlStr, { accept = "text/html,application/xhtml+xml", maxBytes = 2_000_000, referer = "", maxHops = 6, timeoutMs = 15000 } = {}) {
  let url = urlStr;
  for (let hop = 0; hop <= maxHops; hop++) {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || isPrivateHost(u.hostname)) throw new Error("Link inválido.");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let resp;
    try {
      resp = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: { "User-Agent": LINK_UA, Accept: accept, "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5", ...(referer ? { Referer: referer } : {}) },
      });
    } finally {
      clearTimeout(timer);
    }
    if (resp.status >= 300 && resp.status < 400 && resp.headers.get("location")) {
      url = new URL(resp.headers.get("location"), url).toString();
      continue;
    }
    const buf = await resp.arrayBuffer();
    return { finalUrl: url, status: resp.status, contentType: String(resp.headers.get("content-type") || ""), bytes: new Uint8Array(buf.byteLength > maxBytes ? buf.slice(0, maxBytes) : buf) };
  }
  throw new Error("Redirecionamentos demais.");
}

function decodeHtmlEntities(t) {
  return String(t || "")
    .replace(/&([aeiouAEIOU])(acute|grave|circ|tilde);/g, (m, v, k) => ({ a: { acute: "á", grave: "à", circ: "â", tilde: "ã" }, e: { acute: "é", circ: "ê" }, i: { acute: "í" }, o: { acute: "ó", circ: "ô", tilde: "õ" }, u: { acute: "ú" }, A: { acute: "Á", grave: "À", circ: "Â", tilde: "Ã" }, E: { acute: "É", circ: "Ê" }, I: { acute: "Í" }, O: { acute: "Ó", circ: "Ô", tilde: "Õ" }, U: { acute: "Ú" } }[v] || {})[k] || m)
    .replace(/&ccedil;/g, "ç").replace(/&Ccedil;/g, "Ç")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

function metaContents(html, prop) {
  const out = [];
  const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*?content=["']([^"']*)["']`, "gi");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*?(?:property|name)=["']${prop}["']`, "gi");
  for (const re of [re1, re2]) {
    let m;
    while ((m = re.exec(html))) out.push(decodeHtmlEntities(m[1]).trim());
  }
  return out.filter(Boolean);
}

function collectJsonLdProducts(html) {
  const found = [];
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  const walk = (n) => {
    if (!n || typeof n !== "object") return;
    if (Array.isArray(n)) return n.forEach(walk);
    const type = [].concat(n["@type"] || []).join(",");
    if (/Product/i.test(type)) found.push(n);
    Object.values(n).forEach((v) => typeof v === "object" && walk(v));
  };
  while ((m = re.exec(html))) {
    try { walk(JSON.parse(m[1])); } catch (_) {}
  }
  return found;
}

const BAD_IMAGE_RX = /(avatar|emoji|favicon|sprite|logo|icon|badge|tos-cn-avt|placeholder|qrcode|banner-ad)/i;

function collectImageUrls(html, baseUrl) {
  const urls = [];
  const add = (u) => {
    try {
      const abs = new URL(decodeHtmlEntities(String(u)), baseUrl).toString();
      if (/^https?:/i.test(abs) && !BAD_IMAGE_RX.test(abs) && !urls.includes(abs)) urls.push(abs);
    } catch (_) {}
  };
  ["og:image", "og:image:secure_url", "twitter:image"].forEach((p) => metaContents(html, p).forEach(add));
  for (const p of collectJsonLdProducts(html)) [].concat(p.image || []).forEach((i) => add(typeof i === "string" ? i : i && i.url));
  const flat = html.replace(/\\u002F/gi, "/").replace(/\\\//g, "/");
  const re = /https?:\/\/[^"'\\\s<>)]+?\.(?:jpe?g|png|webp)(?:\?[^"'\\\s<>)]*)?/gi;
  let m;
  while ((m = re.exec(flat)) && urls.length < 30) add(m[0]);
  return urls.slice(0, 12);
}

function looksBlockedPage(status, html) {
  const head = html.slice(0, 250000);
  if ([401, 403, 429, 503].includes(status)) return true;
  return /captcha|verify-?center|security check|access denied|px-captcha|"code"\s*:\s*100000|slide to verify/i.test(head);
}

function bytesToDataUrl(bytes, mime) {
  let bin = "";
  const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
  return `data:${mime};base64,${btoa(bin)}`;
}

// Detecta o formato real pelos primeiros bytes (CDNs às vezes devolvem application/octet-stream)
function sniffImageMime(b) {
  if (b.length > 12) {
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
    if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70 && b[8] === 0x61 && b[9] === 0x76 && b[10] === 0x69) return "image/avif";
  }
  return "";
}

async function downloadImageAsDataUrl(imgUrl, referer, { allowAvif = false } = {}) {
  try {
    const r = await fetchFollowing(imgUrl, { accept: "image/avif,image/webp,image/*,*/*;q=0.8", maxBytes: 6_000_000, referer, timeoutMs: 20000 });
    const declared = r.contentType.split(";")[0].trim().toLowerCase();
    const sniffed = sniffImageMime(r.bytes);
    const mime = sniffed || declared;
    const okType = /^image\/(jpeg|png|webp)$/.test(mime) || (allowAvif && mime === "image/avif");
    if (r.status !== 200 || !okType || r.bytes.length < 4000 || r.bytes.length >= 6_000_000) return "";
    return bytesToDataUrl(r.bytes, mime);
  } catch (_) {
    return "";
  }
}

// Dados do anúncio a partir de HTML (fetch direto / ScraperAPI)
function extractFromHtml(html, baseUrl) {
  const ldProducts = collectJsonLdProducts(html);
  const title = decodeHtmlEntities((metaContents(html, "og:title")[0] || (ldProducts[0] && ldProducts[0].name) || (html.match(/<title[^>]*>([^<]*)<\/title>/i) || [])[1] || "")).trim();
  const description = (metaContents(html, "og:description")[0] || metaContents(html, "description")[0] || (ldProducts[0] && ldProducts[0].description) || "").toString().trim();
  const props = ldProducts.flatMap((p) => [].concat(p.additionalProperty || [])).map((x) => x && x.name && x.value ? `${x.name}: ${x.value}` : "").filter(Boolean).join("; ");
  return { title, description, props, images: collectImageUrls(html, baseUrl) };
}

// Dados do anúncio a partir do markdown do Jina Reader (título, descrição, ficha técnica e imagens)
function extractFromMarkdown(md, baseUrl) {
  const text = String(md || "");
  const title = ((text.match(/^Title:\s*(.+)$/m) || text.match(/^#\s+(.+)$/m) || [])[1] || "").replace(/\s*[|\-–]\s*TikTok.*$/i, "").trim();
  const body = text
    .replace(/^(Title|URL Source|Published Time|Markdown Content|Warning):.*$/gim, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[*_`>#]+/g, " ");
  const lines = body.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const specs = [];
  const prose = [];
  for (const l of lines) {
    const m = l.match(/^[-•\s]*([^:]{2,40}):\s*(.{1,90})$/);
    if (m && specs.length < 14) specs.push(`${m[1].trim()}: ${m[2].trim()}`);
    else if (l.length >= 25) prose.push(l);
  }
  return { title, description: prose.join(" ").slice(0, 700), props: specs.join("; "), images: collectImageUrls(text, baseUrl) };
}

const enoughProductData = (d) => !!(d && d.images.length && (d.title || d.description));

function markdownLooksBlocked(md) {
  return /captcha|verify to continue|security check|access denied|slide to verify|"code"\s*:\s*100000|verification required/i.test(String(md || "").slice(0, 4000));
}

async function fetchViaJina(url) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 28000);
    try {
      const r = await fetch(`https://r.jina.ai/${url}`, {
        signal: ctrl.signal,
        headers: { Accept: "text/markdown", "X-Return-Format": "markdown", "X-With-Images-Summary": "true", "X-Locale": "pt-BR" },
      });
      if (!r.ok) return null;
      const md = (await r.text()).slice(0, 400000);
      if (md.length < 80 || markdownLooksBlocked(md)) return null;
      return extractFromMarkdown(md, url);
    } finally {
      clearTimeout(timer);
    }
  } catch (_) {
    return null;
  }
}

async function fetchViaScraperApi(url, apiKey, diag = []) {
  if (!apiKey) return null;
  const tiktok = isTikTokHost(new URL(url).hostname);
  // TikTok exige proxies residenciais "ultra_premium" (que já inclui premium); demais lojas usam render padrão
  const attempts = tiktok ? ["&ultra_premium=true&render=true", "&premium=true&render=true"] : ["&render=true", "&premium=true&render=true"];
  for (const flags of attempts) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 40000);
      try {
        const r = await fetch(`https://api.scraperapi.com?api_key=${encodeURIComponent(apiKey)}&url=${encodeURIComponent(url)}${flags}&country_code=br`, { signal: ctrl.signal });
        if (!r.ok) { diag.push({ stage: "scraperapi", flags, ok: false, status: r.status }); continue; }
        const html = (await r.text()).slice(0, 2_000_000);
        const d = extractFromHtml(html, url);
        if (looksBlockedPage(r.status, html) && !enoughProductData(d)) { diag.push({ stage: "scraperapi", flags, ok: false, note: "página bloqueada/sem dados" }); continue; }
        if (enoughProductData(d)) { diag.push({ stage: "scraperapi", flags, ok: true }); return d; }
        diag.push({ stage: "scraperapi", flags, ok: false, note: "sem título/fotos no HTML" });
      } finally {
        clearTimeout(timer);
      }
    } catch (_) {}
  }
  return null;
}

function isTikTokHost(host) {
  return /(^|\.)tiktok\.com$|(^|\.)tiktokv\.com$|(^|\.)tiktokshop\.com$/i.test(String(host || ""));
}

// URL canônica: remove parâmetros de rastreio (utm_*, share_*, _r, _t, checksum, sec_*, ...) e fragmento
function canonicalProductUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    u.hash = "";
    const keepShop = new Set(["region", "locale", "language", "sku_id", "product_id"]);
    const drop = /^(utm_|share_|social_|sec_|_r$|_t$|_d$|_svg$|u_code$|link_reason$|checksum$|timestamp$|user_id$|enter_from$|enter_method$|refer$|referer$|source$|is_copy_url$|is_from_webapp$|sender_device$|sender_web_id$|tt_from$|ug_|share$|app$|did$|iid$|ref$|fbclid$|gclid$|igshid$|spm$|scm$)/i;
    for (const k of [...u.searchParams.keys()]) {
      const isShop = isTikTokHost(u.hostname) && /\/(view\/)?product\//i.test(u.pathname);
      if (drop.test(k) || (isTikTokHost(u.hostname) && !isShop) || (isShop && !keepShop.has(k.toLowerCase()))) u.searchParams.delete(k);
    }
    return u.toString();
  } catch (_) {
    return urlStr;
  }
}

// Converte um item JSON do Apify (formato variável entre actors) em {title, description, props, images}
function extractFromApifyItems(items, baseUrl) {
  const list = (Array.isArray(items) ? items : []).filter((x) => x && typeof x === "object");
  if (!list.length) return null;
  const pick = (o, keys) => { for (const k of keys) { const v = o[k]; if (typeof v === "string" && v.trim()) return v.trim(); } return ""; };
  const imgs = [];
  const addImg = (v) => {
    if (!v) return;
    if (typeof v === "string") { if (/^https?:|^\/\//i.test(v)) try { const a = new URL(v, baseUrl).toString(); if (!BAD_IMAGE_RX.test(a) && !imgs.includes(a)) imgs.push(a); } catch (_) {} return; }
    if (Array.isArray(v)) return v.forEach(addImg);
    if (typeof v === "object") {
      const u = v.url || v.src || v.originUrl || v.origin_url || v.hd || v.large || (Array.isArray(v.urlList) ? v.urlList[0] : "") || (Array.isArray(v.url_list) ? v.url_list[0] : "");
      addImg(u);
    }
  };
  let title = "", description = "";
  const specs = [];
  for (const it of list.slice(0, 3)) {
    const pi = it.product_info && Array.isArray(it.product_info.products) ? it.product_info.products[0] : null;
    let o = it.product && typeof it.product === "object" ? { ...it, ...it.product } : it;
    if (pi && typeof pi === "object") {
      o = { ...o, ...pi };
      if (pi.media) { addImg(pi.media.image_urls); addImg(pi.media.images); }
      if (!pick(o, ["description", "desc"]) && pi.additional && typeof pi.additional === "object") description = description || pick(pi.additional, ["description", "product_description", "desc"]);
    }
    title = title || pick(o, ["title", "name", "productName", "product_name", "productTitle"]);
    description = description || pick(o, ["description", "productDescription", "desc", "subtitle", "summary"]);
    for (const k of ["images", "imageUrls", "image_urls", "gallery", "imageList", "image_list", "productImages", "photos", "thumbnails", "image", "imageUrl", "cover", "coverUrl", "mainImage", "main_image"]) addImg(o[k]);
    const attrs = o.specifications || o.specs || o.attributes || o.productAttributes || o.properties || o.details;
    if (Array.isArray(attrs)) attrs.forEach((a) => { if (a && typeof a === "object") { const n = a.name || a.key || a.title || a.attribute; const v = a.value || a.val || (Array.isArray(a.values) ? a.values.join(", ") : ""); if (n && v) specs.push(`${n}: ${v}`); } else if (typeof a === "string") specs.push(a); });
    else if (attrs && typeof attrs === "object") Object.entries(attrs).forEach(([k, v]) => { if (typeof v === "string" || typeof v === "number") specs.push(`${k}: ${v}`); });
  }
  const text = (description || "").slice(0, 900);
  return { title: title.slice(0, 200), description: text, props: specs.slice(0, 16).join("; "), images: imgs.slice(0, 12) };
}

function apifyToken(env) {
  return env && (env.APIFY_TOKEN || env.APIFY_API_TOKEN) ? String(env.APIFY_TOKEN || env.APIFY_API_TOKEN) : "";
}
function scraperKey(env) {
  return env && (env.SCRAPER_API_KEY || env.SCRAPERAPI_KEY) ? String(env.SCRAPER_API_KEY || env.SCRAPERAPI_KEY) : "";
}
// product_id numérico do TikTok Shop (…/product/<id>, ?product_id=<id> ou "product_id":"<id>" no HTML)
function extractTikTokProductId(urlStr, html = "") {
  try {
    const u = new URL(urlStr);
    const m = u.pathname.match(/\/product\/(\d{8,})/i) || u.pathname.match(/\/(\d{12,})(?:\/|$)/);
    if (m) return m[1];
    const q = u.searchParams.get("product_id") || u.searchParams.get("productId");
    if (q && /^\d{8,}$/.test(q)) return q;
  } catch (_) {}
  const h = String(html || "").match(/"product_?[iI]d"\s*:\s*"?(\d{12,})/);
  return h ? h[1] : "";
}
// O link curto do TikTok Shop termina em https://www.tiktok.com/login?redirect_url=<produto codificado várias vezes>.
// Esse redirect carrega o product_id e o og_info (título + foto principal do cartão do produto): dá para ler sem login.
function unwrapTikTokLogin(urlStr) {
  try {
    const u = new URL(urlStr);
    if (!isTikTokHost(u.hostname) || !/^\/login/i.test(u.pathname)) return null;
    let target = String(u.searchParams.get("redirect_url") || "");
    for (let i = 0; i < 4 && target && !/^https?:\/\//i.test(target); i++) {
      try { target = decodeURIComponent(target); } catch (_) { break; }
    }
    if (!/^https?:\/\//i.test(target)) return null;
    const t = new URL(target);
    const productId = extractTikTokProductId(target) || String(t.searchParams.get("product_id") || "");
    let og = String(t.searchParams.get("og_info") || "");
    for (let i = 0; i < 4 && og && !/^\s*\{/.test(og); i++) {
      try { og = decodeURIComponent(og); } catch (_) { break; }
    }
    let title = "", image = "";
    try {
      const j = JSON.parse(og);
      title = String(j.title || "").replace(/\+/g, " ").trim();
      image = String(j.image || "").trim();
      for (let i = 0; i < 3 && image && !/^https?:\/\//i.test(image); i++) { try { image = decodeURIComponent(image); } catch (_) { break; } }
    } catch (_) {}
    if (!productId && !title) return null;
    return { productId, title, image: /^https:\/\//i.test(image) ? image : "", target };
  } catch (_) {
    return null;
  }
}
// Atores do Apify com input schema conferido na API pública (https://api.apify.com/v2/acts/<ator>/builds/default).
// O ator antigo clockworks~tiktok-shop-scraper só aceita "keywords" (busca) e devolvia 400 invalid-input para URL.
//  1) cunning_soil~tiktok-shop-product-scraper-mobile-api: productInput/productIds (ID ou URL) + region (aceita BR), sem navegador, ~US$0,01/produto
//  2) herus13~tiktok-shop-scraper: product_urls (aceita o link de compartilhamento /view/product/<id>), region; NÃO suporta BR (usa US)
function apifyActorPlans(env, url, productId) {
  const plans = [];
  const custom = env && env.APIFY_ACTOR ? String(env.APIFY_ACTOR).replace(/\//g, "~") : "";
  if (custom) plans.push({ id: custom, query: "timeout=50", input: { startUrls: [{ url }], productUrls: [url], urls: [url], ...(productId ? { productId, productIds: [productId] } : {}) } });
  plans.push({
    id: "cunning_soil~tiktok-shop-product-scraper-mobile-api",
    query: "timeout=35&memory=512",
    input: { productInput: productId || url, ...(productId ? { productIds: [productId] } : {}), region: "BR", outputMode: "full_readable" },
  });
  plans.push({
    id: "herus13~tiktok-shop-scraper",
    query: "timeout=45",
    input: { product_urls: [productId ? `https://www.tiktok.com/view/product/${productId}` : url], region: "US" },
  });
  return plans;
}
async function fetchViaApify(url, env, productId = "", diag = []) {
  const token = apifyToken(env);
  if (!token) return null;
  const deadline = Date.now() + 80000;
  for (const plan of apifyActorPlans(env, url, productId)) {
    if (Date.now() > deadline - 8000) break;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), Math.min(55000, deadline - Date.now()));
      try {
        const auth = { Authorization: `Bearer ${token}` };
        // run assíncrono: start + waitForFinish=25 (devolve assim que termina), depois lê o dataset; nunca fica preso em run-sync
        const r = await fetch(`https://api.apify.com/v2/acts/${plan.id}/runs?${plan.query}&waitForFinish=25`, {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", ...auth },
          body: JSON.stringify(plan.input),
        });
        if (!r.ok) {
          const et = (await r.text().catch(() => "")).slice(0, 200).replace(/\s+/g, " ");
          diag.push({ stage: "apify", actor: plan.id, ok: false, status: r.status, error: et });
          continue;
        }
        let run = ((await r.json().catch(() => ({}))) || {}).data || {};
        if (run.id && !/^(SUCCEEDED|FAILED|ABORTED|TIMED-OUT)$/.test(run.status || "")) {
          const r2 = await fetch(`https://api.apify.com/v2/actor-runs/${run.id}?waitForFinish=20`, { signal: ctrl.signal, headers: auth });
          run = ((await r2.json().catch(() => ({}))) || {}).data || run;
        }
        if (run.status !== "SUCCEEDED" || !run.defaultDatasetId) {
          if (run.id && run.status === "RUNNING") fetch(`https://api.apify.com/v2/actor-runs/${run.id}/abort`, { method: "POST", headers: auth }).catch(() => {});
          diag.push({ stage: "apify", actor: plan.id, ok: false, status: run.status || "sem-run" });
          continue;
        }
        const ri = await fetch(`https://api.apify.com/v2/datasets/${run.defaultDatasetId}/items?clean=true&limit=3`, { signal: ctrl.signal, headers: auth });
        const items = await ri.json().catch(() => null);
        const d = extractFromApifyItems(items, url);
        const ok = enoughProductData(d);
        diag.push({ stage: "apify", actor: plan.id, ok, items: Array.isArray(items) ? items.length : 0, images: d ? d.images.length : 0 });
        if (ok) return d;
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      diag.push({ stage: "apify", actor: plan.id, ok: false, error: String((e && e.message) || e).slice(0, 120) });
    }
  }
  return null;
}

async function fetchProductLink(body, falKey, env = {}) {
  const raw = String(body.url || body.link || "").trim();
  let startUrl;
  try {
    startUrl = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).toString();
  } catch (_) {
    return { ok: false, status: 400, error: "Cole um link válido do produto (https://...)." };
  }
  if (isPrivateHost(new URL(startUrl).hostname)) return { ok: false, status: 400, error: "Cole um link válido do produto (https://...)." };

  // 1) resolve o link curto (vt.tiktok.com) seguindo Location com UA mobile até a URL canônica do produto + tenta ler a página
  let finalUrl = startUrl;
  let data = null;
  let source = "direto";
  let productId = "";
  let loginSeed = null;
  const diag = [];
  try {
    // a) segue o redirect do link curto (vt.tiktok.com) com UA mobile até a URL canônica e pega o product_id
    const page = await fetchFollowing(startUrl);
    finalUrl = canonicalProductUrl(page.finalUrl);
    const html = new TextDecoder("utf-8", { fatal: false }).decode(page.bytes);
    productId = extractTikTokProductId(page.finalUrl, html);
    const un = unwrapTikTokLogin(page.finalUrl);
    if (un) {
      loginSeed = un;
      productId = un.productId || productId;
      finalUrl = un.productId ? `https://www.tiktok.com/view/product/${un.productId}` : canonicalProductUrl(un.target);
      diag.push({ stage: "redirect", note: "link curto → tela de login; product_id e og_info extraídos", productId: !!un.productId, hasTitle: !!un.title, hasImage: !!un.image });
    }
    data = loginSeed ? null : extractFromHtml(html, page.finalUrl);
    if (html.length < 500 || !enoughProductData(data) || (looksBlockedPage(page.status, html) && !enoughProductData(data))) data = null;
  } catch (_) {
    data = null;
    finalUrl = canonicalProductUrl(startUrl);
    productId = extractTikTokProductId(startUrl);
  }
  const safeFinal = !isPrivateHost(new URL(finalUrl).hostname);
  const onTikTok = isTikTokHost(new URL(finalUrl).hostname);
  // URL canônica limpa para os scrapers
  const scrapeUrl = onTikTok && productId && !/\/(view\/)?product\/\d+/i.test(new URL(finalUrl).pathname) ? `https://www.tiktok.com/view/product/${productId}` : finalUrl;

  // b) cascata com renderização completa: 1º Apify (proxy residencial BR) → 2º ScraperAPI render+premium BR → 3º Jina Reader
  diag.push({ stage: "config", apifyConfigured: !!apifyToken(env), scraperApiConfigured: !!scraperKey(env) });
  if (!data && safeFinal && onTikTok && apifyToken(env)) {
    const ap = await fetchViaApify(scrapeUrl, env, productId, diag);
    if (enoughProductData(ap)) { data = ap; source = "apify"; }
  }
  if (!data && safeFinal && scraperKey(env)) {
    const sc = await fetchViaScraperApi(scrapeUrl, scraperKey(env), diag);
    if (enoughProductData(sc)) { data = sc; source = "scraperapi"; }
  }
  if (!data && safeFinal) {
    const j = await fetchViaJina(scrapeUrl);
    diag.push({ stage: "jina", ok: enoughProductData(j) });
    if (enoughProductData(j)) { data = j; source = "jina"; }
  }
  // 4) Sem scraper pago: usa título + foto principal do próprio link compartilhado (og_info do redirect de login)
  if (!data && loginSeed && loginSeed.image && loginSeed.title) {
    data = { title: loginSeed.title, description: "", props: "", images: [loginSeed.image] };
    source = "link-compartilhado";
  } else if (data && loginSeed && loginSeed.image && !data.images.includes(loginSeed.image)) {
    data.images.push(loginSeed.image);
  }

  if (!data) {
    return { ok: true, blocked: true, diagnostics: diag, message: "O TikTok bloqueou a leitura automática desse link (verificação anti-robô) e as alternativas gratuitas não trouxeram dados. Use o upload de Foto + Prints logo abaixo — funciona igual." };
  }
  const { title, description, props, images } = data;
  const page = { finalUrl };

  // Gemini Vision: escolhe a melhor foto (fundo mais limpo, ângulo mais nítido) e extrai os campos
  const hint = stripDemonstratives(sanitizeTrademarks(title.slice(0, 140), "pt").text);
  const candidates = images.slice(0, 6);
  const visionPrompt =
    `Você recebeu ${candidates.length} fotos candidatas de um anúncio de produto (numeradas de 0 a ${candidates.length - 1}, na ordem enviada). ` +
    `Título da página: "${hint}". Descrição: "${description.slice(0, 500)}". Especificações: "${props.slice(0, 500)}". ` +
    "Escolha a MELHOR foto para recortar o produto: só o produto inteiro, fundo mais limpo, ângulo mais nítido, sem texto/colagem/modelo cobrindo o produto. " +
    "Extraia SOMENTE fatos presentes nos dados; se uma característica aparece como Nenhum/Não, nunca a afirme (coloque em restrictions). " +
    'Responda APENAS com JSON válido, em português do Brasil, com EXATAMENTE as chaves: {"bestIndex": 0, "productName": "2 a 6 palavras, sem marca registrada, sem preço, sem este/esse no início", "specsSummary": "ficha técnica real até 420 caracteres", "restrictions": [], "macroDetail": "60 a 140 caracteres com detalhes físicos reais para macro 100mm", "visualDescription": "80 a 220 caracteres, só características físicas visíveis, sem texto de venda"}';

  let parsed = null;
  let model = "";
  if (candidates.length) {
    for (const m of LLM_MODELS) {
      const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model: m, image_urls: candidates, prompt: visionPrompt, temperature: 0.2, max_tokens: 1100 }, 50000);
      const txt = r.ok ? extractTextOutput(r.data) : "";
      const mm = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
      if (!mm) continue;
      try { parsed = JSON.parse(mm[0]); model = m; break; } catch (_) {}
    }
  }

  const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
  const specsSummary = scrub(parsed?.specsSummary || props, 480);
  const restrictions = (Array.isArray(parsed?.restrictions) ? parsed.restrictions : []).map((x) => scrub(x, 80)).filter((x) => x.length > 2).slice(0, 6);
  const claimSpecs = `${specsSummary} ${restrictions.join(" ")}`;
  const productName = cutAtBoundary(stripDemonstratives(scrub(parsed?.productName || title, 60)), 52);
  let macroDetail = cutAtBoundary(sanitizeCopyClaims(scrub(parsed?.macroDetail, 160), { specs: claimSpecs }), 140);
  let visualDescription = cutAtBoundary(sanitizeCopyClaims(scrub(parsed?.visualDescription || description, 240), { specs: claimSpecs }), 220);
  {
    const fx = await ensureVisualFields({ macroDetail, visualDescription }, { title: productName || title, description, specs: specsSummary || props }, candidates.slice(0, 3), falKey);
    macroDetail = fx.macroDetail; visualDescription = fx.visualDescription;
  }

  const bestIdx = Math.min(Math.max(0, Math.floor(Number(parsed?.bestIndex) || 0)), Math.max(0, candidates.length - 1));
  const order = [bestIdx, ...candidates.map((_, i) => i).filter((i) => i !== bestIdx)].slice(0, 3);
  let imageUrl = "";
  let imageDataUrl = "";
  const referer = new URL(page.finalUrl).origin + "/";
  for (const i of order) {
    imageDataUrl = await downloadImageAsDataUrl(candidates[i], referer);
    if (imageDataUrl) { imageUrl = candidates[i]; break; }
  }
  if (!imageDataUrl) {
    return { ok: true, blocked: true, message: "Achei o produto, mas o servidor da loja não liberou o download das fotos. Use o upload de Foto + Prints logo abaixo." };
  }
  return { ok: true, blocked: false, diagnostics: diag, finalUrl: page.finalUrl, pageTitle: title, productName, specsSummary, restrictions, macroDetail, visualDescription, images: candidates, imageUrl, imageDataUrl, model: model || "sem-visao", source };
}

// Gemini Vision: diz quais fotos mostram APENAS UMA unidade do produto (e quais são kits com várias unidades/cores)
async function pickSingleUnitPhoto(body, falKey) {
  const mime = typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg";
  const imgs = (Array.isArray(body?.images) ? body.images : [])
    .map((x) => normalizeSingleImage(x, mime))
    .filter(Boolean)
    .slice(0, 8);
  if (!imgs.length) return { ok: false, singleUnitIndexes: [], multiUnitIndexes: [], bestIndex: -1, error: "sem imagens" };
  const prompt =
    `Você recebeu ${imgs.length} foto(s) do MESMO produto, numeradas de 0 a ${imgs.length - 1} na ordem enviada. ` +
    "Para CADA foto, diga se ela mostra EXATAMENTE UMA única unidade do produto (single) ou se mostra 2 ou mais unidades, variações de cor lado a lado, kit, combo ou colagem (multi). " +
    "Fotos com o produto sozinho, inteiro e nítido, mesmo com fundo branco, são single só se houver UM produto, SEM caixa, embalagem, blister ou cartela ao lado; se aparecerem 2 ou mais produtos (ex.: um preto, um rosa e um branco juntos) OU o produto junto da caixa/embalagem, é multi. " +
    'Responda APENAS com JSON válido: {"single":[índices],"multi":[índices],"best":índice da melhor foto single (produto inteiro, único, nítido, sem texto promocional grande) ou -1}.';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imgs, prompt, temperature: 0.1, max_tokens: 300 }, 40000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const clean = (a) => (Array.isArray(a) ? a.map((n) => Math.floor(Number(n))).filter((n) => Number.isFinite(n) && n >= 0 && n < imgs.length) : []);
      const single = clean(p.single);
      const multi = clean(p.multi).filter((n) => !single.includes(n));
      let best = Math.floor(Number(p.best));
      if (!single.includes(best)) best = single.length ? single[0] : -1;
      return { ok: true, singleUnitIndexes: single, multiUnitIndexes: multi, bestIndex: best, model };
    } catch (_) {}
  }
  return { ok: false, singleUnitIndexes: [], multiUnitIndexes: [], bestIndex: -1, error: "visão indisponível" };
}

// Texto genérico/placeholder ou em inglês nunca vale para os campos de direção visual
const GENERIC_FIELD_RX = /textura do material|bordas e encaixes|detalhes? do produto|acabamento do produto|the image shows|this image|the product (?:is|has)|a imagem mostra/i;
const fieldBad = (txt, min) => { const t = String(txt || "").trim(); return t.length < min || looksEnglish(t) || GENERIC_FIELD_RX.test(t); };

// 1 chamada extra (só quando faltou/veio genérico/inglês): reescreve os dois campos em PT-BR, específicos e com UMA única unidade
async function rewriteVisualFields(ctx, imgs, falKey) {
  const prompt =
    `Produto: "${String(ctx.title || "").slice(0, 160)}". Descrição do anúncio: "${String(ctx.description || "").slice(0, 600)}". Especificações: "${String(ctx.specs || "").slice(0, 500)}". ` +
    "Olhe as fotos (se houver) e escreva em PORTUGUÊS DO BRASIL, nunca em inglês, sem marcas registradas. " +
    '1) macro_detail: os 3 detalhes físicos reais mais impressionantes DESTE produto específico (materiais reais, acabamento, mecanismo, lâmina, engrenagem, costura, textura, LED etc.), separados por vírgula, 80 a 200 caracteres, NUNCA genérico como uma frase genérica que serviria para qualquer objeto. ' +
    "2) visual_description: 200 a 340 caracteres descrevendo UMA ÚNICA unidade na cor principal: formato exato, peças, botões, proporções, materiais e funcionalidades; nunca descreva par, kit ou duplicata; nunca comece com \"A imagem mostra\". " +
    'Responda APENAS com JSON válido: {"macro_detail": "...", "visual_description": "..."}';
  for (const model of LLM_MODELS) {
    const payload = imgs && imgs.length ? { model, image_urls: imgs.slice(0, 4), prompt, temperature: 0.2, max_tokens: 700 } : { model, prompt, temperature: 0.2, max_tokens: 700 };
    const r = await falSyncFetch(imgs && imgs.length ? "fal-ai/any-llm/vision" : "fal-ai/any-llm", falKey, payload, 30000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const sc = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
      const macroDetail = sc(p.macro_detail, 200), visualDescription = sc(p.visual_description, 340);
      if (!fieldBad(macroDetail, 20) || !fieldBad(visualDescription, 40)) return { macroDetail: fieldBad(macroDetail, 20) ? "" : macroDetail, visualDescription: fieldBad(visualDescription, 40) ? "" : visualDescription };
    } catch (_) {}
  }
  return { macroDetail: "", visualDescription: "" };
}
async function ensureVisualFields(fields, ctx, imgs, falKey) {
  let { macroDetail, visualDescription } = fields;
  if (fieldBad(macroDetail, 20)) macroDetail = "";
  if (fieldBad(visualDescription, 40)) visualDescription = "";
  if (!macroDetail || !visualDescription) {
    const r = await rewriteVisualFields(ctx, imgs, falKey);
    macroDetail = macroDetail || r.macroDetail;
    visualDescription = visualDescription || r.visualDescription;
  }
  return { macroDetail, visualDescription };
}

// UMA chamada Gemini 2.5 Flash: escolhe a foto limpa (produto sozinho), os prints de specs e já devolve nome + macro + descrição visual
async function triageProductPhotos(body, falKey) {
  const mime = typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg";
  const imgs = (Array.isArray(body?.images) ? body.images : [])
    .map((x) => normalizeSingleImage(x, mime))
    .filter(Boolean)
    .slice(0, 8);
  if (!imgs.length) return { ok: false, error: "sem imagens" };
  const hint = stripDemonstratives(sanitizeTrademarks(String(body.productHint || "").slice(0, 120), "pt").text);
  const ctxTitle = String(body.pageTitle || "").slice(0, 160), ctxDesc = String(body.pageDescription || "").slice(0, 500), ctxSpecs = String(body.pageSpecs || "").slice(0, 400);
  const prompt =
    `Você recebeu ${imgs.length} foto(s) de um anúncio do MESMO produto, numeradas de 0 a ${imgs.length - 1} na ordem enviada. ` +
    (hint ? `Dica do vendedor: "${hint}". ` : "") +
    "Tarefas: (1) clean_product_index = índice da foto que mostra SOMENTE O PRODUTO SOZINHO, UMA única unidade, SEM caixa/embalagem, SEM texto sobreposto e SEM várias cores/unidades juntas (se nenhuma for perfeita, a mais próxima disso). " +
    "(2) print_indices = até 3 índices (diferentes do clean_product_index) de fotos com texto, tabelas de especificações ou detalhes técnicos. " +
    "(3) product_name = nome comercial curto (2 a 6 palavras) em português, sem marcas registradas, sem preço, sem emojis. " +
    (ctxTitle || ctxDesc || ctxSpecs ? `Dados do anúncio — título: "${ctxTitle}"; descrição: "${ctxDesc}"; especificações: "${ctxSpecs}". ` : "") +
    '(4) macro_detail = os 3 detalhes físicos reais mais impressionantes DESTE produto específico (materiais reais, acabamento, mecanismo, lâmina, engrenagem, costura, textura, LED etc.), separados por vírgula, 80 a 200 caracteres, NUNCA genérico como uma frase genérica que serviria para qualquer objeto. ' +
    "(5) visual_description = 200 a 340 caracteres descrevendo UMA ÚNICA unidade na cor principal: formato exato, peças, botões, proporções, materiais e funcionalidades vistos nas fotos e no anúncio; nunca descreva par, kit ou duplicata; nunca comece com \"A imagem mostra\"; sem texto de venda e sem marcas. " +
    "Tudo em português do Brasil, frases completas. Responda APENAS com JSON válido, sem markdown, exatamente neste formato: " +
    '(6) photos = para CADA foto (todas, pelo indice) conte unit_count (quantas unidades do produto aparecem: variacoes de cor lado a lado, kits e pares contam como varias) e has_text_overlay (true se tem texto, infografico, selo ou tabela sobreposta). ' +
    '{"clean_product_index": 0, "print_indices": [1, 2], "product_name": "...", "macro_detail": "...", "visual_description": "...", "photos": [{"index": 0, "unit_count": 1, "has_text_overlay": false}]}';
  let lastErr = "";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imgs, prompt, temperature: 0.1, max_tokens: 1100 }, 45000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) { lastErr = "resposta sem JSON"; continue; }
    let p;
    try { p = JSON.parse(m[0]); } catch (_) { lastErr = "JSON inválido"; continue; }
    const idx = (n) => { n = Math.floor(Number(n)); return Number.isFinite(n) && n >= 0 && n < imgs.length ? n : -1; };
    const clean = idx(p.clean_product_index);
    const prints = (Array.isArray(p.print_indices) ? p.print_indices : []).map(idx).filter((n, i, a) => n >= 0 && n !== clean && a.indexOf(n) === i).slice(0, 3);
    const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
    const productName = cutAtBoundary(stripDemonstratives(scrub(p.product_name, 60)), 52);
    const fixed = await ensureVisualFields(
      { macroDetail: cutAtBoundary(scrub(p.macro_detail, 220), 200), visualDescription: cutAtBoundary(scrub(p.visual_description, 360), 340) },
      { title: productName || ctxTitle || hint, description: ctxDesc, specs: ctxSpecs },
      imgs,
      falKey
    );
    if (clean < 0 && !productName) { lastErr = "triagem vazia"; continue; }
    // v97: ESCOLHA ESTRITA — proibido foto com unit_count > 1 ou has_text_overlay como principal; a maior resolucao (bytes) entre as validas
    const info = new Map();
    (Array.isArray(p.photos) ? p.photos : []).forEach((ph) => {
      const i = idx(ph && ph.index);
      if (i >= 0) info.set(i, { unit: Math.max(0, Math.floor(Number(ph.unit_count)) || 0), text: ph.has_text_overlay === true || String(ph.has_text_overlay).toLowerCase() === "true" });
    });
    const sizeOf = (i) => String(imgs[i] || "").length;
    const valid = [];
    for (let i = 0; i < imgs.length; i++) { const f = info.get(i); if (f && f.unit === 1 && !f.text) valid.push(i); }
    let chosen = clean, needsIsolation = false;
    if (valid.length) {
      chosen = valid.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
    } else if (info.size) {
      // nenhuma foto perfeita: a mais nitida (maior) sem texto sobreposto, e o cliente isola 1 unidade via kontext ANTES de salvar e gerar os angulos
      const noText = [...info.keys()].filter((i) => !info.get(i).text);
      const pool = noText.length ? noText : [...info.keys()];
      chosen = pool.slice().sort((a, b) => sizeOf(b) - sizeOf(a))[0];
      needsIsolation = true;
    }
    const unitCounts = imgs.map((_, i) => (info.get(i) ? info.get(i).unit : null));
    return { ok: true, model, cleanProductIndex: chosen, printIndices: prints.filter((n) => n !== chosen), productName, macroDetail: fixed.macroDetail, visualDescription: fixed.visualDescription, needsIsolation, unitCounts };
  }
  return { ok: false, error: lastErr || "visão indisponível" };
}

// v97: preenche DE VERDADE macro + descricao visual (PT-BR especificos) lendo a foto da unica unidade + titulo + prints
async function fillVisualFields(body, falKey) {
  const mime = "image/jpeg";
  const main = normalizeSingleImage(body?.image, mime);
  if (!main) return { ok: false, error: "envie image" };
  const prints = (Array.isArray(body?.prints) ? body.prints : []).slice(0, 3).map((x) => normalizeSingleImage(x, mime)).filter(Boolean);
  const imgs = [main, ...prints];
  const ctx = {
    title: stripDemonstratives(sanitizeTrademarks(String(body?.productName || "").slice(0, 160), "pt").text),
    description: String(body?.pageDescription || body?.description || "").slice(0, 500),
    specs: String(body?.pageSpecs || body?.specsSummary || "").slice(0, 400),
  };
  const r = await rewriteVisualFields(ctx, imgs, falKey);
  const macro = cutAtBoundary(String(r?.macroDetail || ""), 200);
  const visual = cutAtBoundary(String(r?.visualDescription || ""), 340);
  if (fieldBad(macro, 20) || fieldBad(visual, 40)) return { ok: false, error: "campos genericos" };
  return { ok: true, macroDetail: macro, visualDescription: visual };
}

// Gemini 2.5 Flash compara um ângulo gerado com o Frontal (Imagem 1): mesma unidade, peças salientes/rodas/discos/botões intactos e visíveis?
async function verifyAngleFidelity(body, falKey) {
  const mime = "image/jpeg";
  const ref = normalizeSingleImage(body?.referenceImage, mime);
  const cand = normalizeSingleImage(body?.candidateImage, mime);
  if (!ref || !cand) return { ok: false, error: "envie referenceImage e candidateImage" };
  const prompt =
    "Image 0 is the reference product (front view). Image 1 is a generated angle of the same product. " +
    "Does Image 1 show the EXACT same single product with all protruding parts, wheels, dials, buttons, and silhouette intact and clearly visible (not hidden in a narrow edge-on view and not missing parts)? " +
    'Also answer faithful=false if there are duplicate units, a different color, packaging, hands, or a different product. Answer ONLY with JSON: {"faithful": true or false, "reason": "short reason"}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [ref, cand], prompt, temperature: 0, max_tokens: 200 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      return { ok: true, faithful: p.faithful !== false && String(p.faithful).toLowerCase() !== "false", reason: String(p.reason || "").slice(0, 200), model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// ===========================================================================
// v96: DIRETOR CRIATIVO IA (Gemini 2.5 Flash com VISAO) — essencia real do produto + roteiro PT-BR + cenario unico, sem caixas de nicho
// ===========================================================================
const DIRECTOR_STYLE_DNA =
  "Estilo cinematografico (apenas camera, ritmo, luz e composicao, nunca o conteudo): cortes secos de ~2,5s, movimento de camera suave e continuo (dolly, orbita, tilt), luz de estudio suave e direcional com reflexos controlados, composicao Hollywood com produto em destaque, fundo desfocado com profundidade, paleta coerente do inicio ao fim.";
const DIRECTOR_INCOMPAT_RX = /(espalh\w*|absorv\w*|textura\s+leve|pele\s+hidratad\w*|hidrat\w*|s[eé]rum|serum|cremos\w*|creme|lo[cç][aã]o|f[oó]rmula|aplic(a|ar|ando|[aá]vel)\b|sabor|del[ií]cios\w*|caimento|tecido)/i;
async function creativeDirector(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.directorImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie a foto do produto (image)" };
  const nome = cleanInlineText(String(body?.productName || body?.nomeProduto || ""), 160);
  const desc = cleanInlineText(String(body?.description || body?.visualDescription || ""), 400);
  const specs = cleanInlineText(String(body?.specsSummary || ""), 500);
  const macroField = cleanInlineText(String(body?.macroDetail || ""), 240);
  const sec = Number(body?.durationSec || body?.sec || 10) || 10;
  const targetChars = sec <= 12 ? 205 : sec <= 17 ? 308 : sec <= 24 ? 410 : 615;
  const universe = cleanInlineText(String(body?.universeScene || ""), 300);
  const ctaPlat = String(body?.platform || "tiktok").toLowerCase().includes("shopee") ? "aponte para o carrinho da Shopee" : "aponte para o carrinho laranja do TikTok Shop";
  const extraImgs = (Array.isArray(body?.images) ? body.images : []).slice(0, 2).map((x) => normalizeSingleImage(x, "image/jpeg")).filter(Boolean);
  const imageUrls = [img, ...extraImgs];

  const build = (rejected) => [
    "Voce e o DIRETOR CRIATIVO de anuncios de TikTok Shop. Olhe a(s) foto(s) do produto e o titulo e descreva APENAS o que o objeto realmente e.",
    nome ? `Titulo do anuncio: "${nome}".` : "",
    desc ? `Descricao visual: ${desc}.` : "",
    macroField ? `Detalhe tecnico para super macro: ${macroField}.` : "",
    specs ? `Ficha tecnica real: ${specs}.` : "",
    DIRECTOR_STYLE_DNA,
    universe ? `O usuario escolheu manualmente o universo visual: "${universe}". O cenario unico DEVE usar esse universo.` : "O cenario unico deve ser sob medida para o produto visto na foto (ex.: bancada de marmore minimalista com luz natural de estudio para acessorios de precisao; mesa escura de madeira e metal escovado para relogios/tech; estudio dark neon para eletronicos/fitness).",
    `Responda SOMENTE com JSON valido (sem markdown) com EXATAMENTE as chaves: {"productName": "nome comercial curto em portugues", "productCategoryType": "solid_tool_device" | "cosmetic_liquid" | "wearable_accessory" | "home_decor" | "food_beverage" | "automotive" | "pet" | "general", "macroDetail": "6 a 18 palavras em portugues com os 3 detalhes fisicos REAIS e visiveis deste produto para macro 100mm (material, mecanismo, acabamento, costura, lamina, LED...)", "visualDescription": "somente caracteristicas fisicas visiveis em portugues (formato, cor, materiais, partes)", "realProductEssence": "em portugues, 1 a 3 frases: o que o produto e, como funciona na pratica e seus beneficios reais; PROIBIDO inventar atributos de cosmetico, creme, comida ou roupa se o objeto nao for isso", "isCosmeticOrLiquid": true ou false (true SOMENTE se for creme, liquido, sérum, perfume ou cosmetico), "narrationScriptPTBR": "roteiro comercial persuasivo em portugues do Brasil, entre ${Math.round(targetChars * 0.9)} e ${Math.round(targetChars * 1.1)} caracteres, falando 100% das funcoes reais do produto visto na foto: gancho forte (ate 8 palavras) > beneficio concreto > prova > CTA final em que voce ${ctaPlat}. Sem marcas registradas, sem preco, sem escassez falsa", "singleUnifiedStudioScene": "(lockedStudioScene) em INGLES, 1 UNICO cenario cinematografico de estudio, com elementos fixos de primeiro plano e de segundo plano (fundo desfocado), sem pessoas, sem maos, SEM comida, carne, manteiga, prato, fogao, geladeira ou pia, sem outros produtos"}.`,
    rejected ? `ATENCAO: a versao anterior foi REJEITADA por conter palavras incompativeis com este objeto (${rejected}). Reescreva sem elas, falando so das funcoes reais do produto.` : "",
  ].filter(Boolean).join("\n");

  let rejected = "";
  let last = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    let parsed = null;
    let usedModel = "";
    for (const model of LLM_MODELS) {
      const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: imageUrls, prompt: build(rejected), temperature: attempt === 0 ? 0.6 : 0.9, max_tokens: 1100 }, 40000);
      const txt = r.ok ? extractTextOutput(r.data) : "";
      const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
      if (!m) continue;
      try { parsed = JSON.parse(m[0]); usedModel = model; break; } catch (_) {}
    }
    if (!parsed) continue;
    const essence = cleanInlineText(String(parsed.realProductEssence || ""), 600);
    const scene = cleanInlineText(String(parsed.singleUnifiedStudioScene || ""), 500);
    const catType = String(parsed.productCategoryType || "general").toLowerCase().trim();
    const isCosmetic = catType === "cosmetic_liquid" || (!parsed.productCategoryType && (parsed.isCosmeticOrLiquid === true || String(parsed.isCosmeticOrLiquid).toLowerCase() === "true"));
    const dirName = cleanInlineText(String(parsed.productName || ""), 120);
    const dirMacro = cleanInlineText(String(parsed.macroDetail || ""), 220);
    const dirVisual = cleanInlineText(String(parsed.visualDescription || ""), 400);
    let script = String(parsed.narrationScriptPTBR || "").replace(/\s+/g, " ").trim();
    script = sanitizeTrademarks(script, "pt").text;
    last = { essence, scene, isCosmetic, script, usedModel, catType, dirName, dirMacro, dirVisual };
    const bad = !isCosmetic && script ? (script.match(new RegExp(DIRECTOR_INCOMPAT_RX.source, "gi")) || []) : [];
    if (script.length >= 60 && scene && !bad.length) {
      return { ok: true, productName: dirName, productCategoryType: catType, macroDetail: dirMacro, visualDescription: dirVisual, lockedStudioScene: scene, realProductEssence: essence, isCosmeticOrLiquid: isCosmetic, narrationScriptPTBR: expandPtBrUnitsForSpeech(script), singleUnifiedStudioScene: scene, model: usedModel, attempts: attempt + 1 };
    }
    rejected = bad.length ? Array.from(new Set(bad.map((w) => w.toLowerCase()))).join(", ") : "roteiro ou cenario vazio";
  }
  if (last && last.scene) {
    // ultimo recurso: remove as frases incompativeis; se sobrar pouco, devolve sem roteiro (o cliente usa o modelo local)
    const sentences = last.script.split(/(?<=[.!?])\s+/).filter((sn) => last.isCosmetic || !DIRECTOR_INCOMPAT_RX.test(sn));
    const cleaned = sentences.join(" ").trim();
    return { ok: true, productName: last.dirName, productCategoryType: last.catType, macroDetail: last.dirMacro, visualDescription: last.dirVisual, lockedStudioScene: last.scene, realProductEssence: last.essence, isCosmeticOrLiquid: last.isCosmetic, narrationScriptPTBR: cleaned.length >= 120 ? expandPtBrUnitsForSpeech(cleaned) : "", singleUnifiedStudioScene: last.scene, model: last.usedModel, attempts: 3, scriptRejected: cleaned.length < 120 };
  }
  return { ok: false, error: "visão indisponível" };
}

// Auditoria Gemini 2.5 Flash: conta unidades do produto e detecta creme/liquido/frasco na mao ANTES de gastar GPU de video
async function countProducts(body, falKey) {
  const img = normalizeSingleImage(body?.image || body?.candidateImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie image" };
  const prompt =
    "Count how many separate units of the main product appear in this image (including copies lying down, in the background, or reflections shown as a separate object). " +
    "Also say whether any hand in the image has cream, lotion, a white drop, liquid, or a small bottle/tube on or in it. " +
    'Answer ONLY with JSON: {"product_count": integer, "has_cream_or_bottle": true or false}';
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [img], prompt, temperature: 0, max_tokens: 120 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const n = Math.max(0, Math.floor(Number(p.product_count)) || 0);
      return { ok: true, product_count: n, has_cream_or_bottle: p.has_cream_or_bottle === true || String(p.has_cream_or_bottle).toLowerCase() === "true", model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// Auditoria do frame-base de cena (Gemini 2.5 Flash) ANTES de qualquer modelo de video
async function auditSceneFrame(body, falKey) {
  const img = normalizeSingleImage(body?.image, "image/jpeg");
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  if (!img) return { ok: false, error: "envie image" };
  const prompt =
    (ref ? "Image 0 is the reference product. Image 1 is the frame to audit. " : "Audit this frame. ") +
    "Answer ONLY with JSON: {\"has_cream_or_drop\": true/false (cream, lotion, white drop or liquid anywhere on a hand or surface), \"has_bottle_or_prop\": true/false (any bottle, tube, jar or extra object that is not the product), \"has_food_or_meat\": true/false, \"product_count\": integer (units of the main product, including copies lying down or reflected as separate objects), \"shape_altered\": true/false" +
    (ref ? " (true if the product geometry differs from Image 0: missing/changed wheel, disc, star points, guard or upside-down)" : " (true if the product looks deformed or upside down)") + "}";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: ref ? [ref, img] : [img], prompt, temperature: 0, max_tokens: 160 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const t = (v) => v === true || String(v).toLowerCase() === "true";
      const out = { has_cream_or_drop: t(p.has_cream_or_drop), has_bottle_or_prop: t(p.has_bottle_or_prop), has_food_or_meat: t(p.has_food_or_meat), product_count: Math.floor(Number(p.product_count)) || 0, shape_altered: t(p.shape_altered) };
      out.clean = !out.has_cream_or_drop && !out.has_bottle_or_prop && !out.has_food_or_meat && out.product_count === 1 && !out.shape_altered;
      return { ok: true, ...out, model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// O novo angulo e a mesma pose do Frontal (ou a geometria foi distorcida)?
async function verifyDistinctAngle(body, falKey) {
  const ref = normalizeSingleImage(body?.referenceImage, "image/jpeg");
  const cand = normalizeSingleImage(body?.candidateImage, "image/jpeg");
  if (!ref || !cand) return { ok: false, error: "envie referenceImage e candidateImage" };
  const prompt = "Are these two images showing the same camera angle/pose, or is the product geometry/star-wheel distorted? Return JSON: { \"is_duplicate_pose\": boolean, \"geometry_faithful\": boolean }";
  for (const model of LLM_MODELS) {
    const r = await falSyncFetch("fal-ai/any-llm/vision", falKey, { model, image_urls: [ref, cand], prompt, temperature: 0, max_tokens: 100 }, 25000);
    const txt = r.ok ? extractTextOutput(r.data) : "";
    const m = String(txt || "").replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) continue;
    try {
      const p = JSON.parse(m[0]);
      const t = (v) => v === true || String(v).toLowerCase() === "true";
      return { ok: true, is_duplicate_pose: t(p.is_duplicate_pose), geometry_faithful: p.geometry_faithful === undefined ? true : t(p.geometry_faithful), model };
    } catch (_) {}
  }
  return { ok: false, error: "visão indisponível" };
}

// CDNs de imagem aceitas pelo proxy anti-CORS (TikTok e principais lojas) — evita virar proxy aberto
const PROXY_IMAGE_HOSTS_RX = /(^|\.)(tiktokcdn(-us|-eu)?\.com|ttcdn(-us|-eu)?\.com|tiktokv\.(com|us)|ibytedtos\.com|byteoversea\.com|ttwstatic\.com|muscdn\.com|byteimg\.com|ibyteimg\.com|shopee\.(com|com\.br|com\.mx|sg|co\.id|ph|vn|co\.th|tw)|shopeemobile\.com|susercontent\.com|mlstatic\.com|mercadolibre\.com(\.[a-z]{2})?|mercadolivre\.com\.br|media-amazon\.com|ssl-images-amazon\.com|alicdn\.com|aliexpress\.(com|us)|aliexpress-media\.com|magazineluiza\.com\.br)$/i;

async function proxyImage(body) {
  let u;
  try {
    u = new URL(String(body.url || "").trim());
  } catch (_) {
    return { ok: false, status: 400, error: "URL de imagem inválida." };
  }
  if (u.protocol !== "https:" || isPrivateHost(u.hostname) || !PROXY_IMAGE_HOSTS_RX.test(u.hostname)) {
    return { ok: false, status: 403, error: "Domínio de imagem não permitido pelo proxy." };
  }
  const referer = isTikTokHost(u.hostname) || /(tiktok|byte|muscdn|ttw)/i.test(u.hostname) ? "https://www.tiktok.com/" : `${u.origin}/`;
  const dataUrl = await downloadImageAsDataUrl(u.toString(), referer, { allowAvif: true });
  if (!dataUrl) return { ok: false, status: 502, error: "Não consegui baixar essa imagem (a loja bloqueou ou o formato não é suportado)." };
  return { ok: true, dataUrl };
}

async function analyzeProductScreenshots(body, falKey) {
  const images = extractImageInputList({ ...body, referenceImages: body.screenshots || body.referenceImages, imageUrls: body.imageUrls || body.image_urls })
    .slice(0, 3);
  if (!images.length) return { ok: false, status: 400, error: "Envie de 1 a 3 prints do anúncio do produto." };

  const hint = stripDemonstratives(sanitizeTrademarks(String(body.productHint || body.productName || "").slice(0, 120), "pt").text);
  const visionPrompt =
    "Você recebeu de 1 a 3 PRINTS de uma página de anúncio de produto (TikTok Shop, Shopee, Mercado Livre ou similar). " +
    "Leia o título, a descrição, as tabelas de especificações e as fotos. Extraia SOMENTE fatos que aparecem nos prints; nunca invente. Se a tabela de especificações disser \"Nenhum\", \"Não\" ou equivalente para uma característica (ex.: resistência à água), NUNCA afirme essa característica e coloque-a em restrictions. " +
    (hint ? `Dica do vendedor sobre o produto: "${hint}". ` : "") +
    "Responda APENAS com JSON válido (sem markdown, sem crases, sem texto extra), tudo em português do Brasil (nunca misture idiomas), com EXATAMENTE estas chaves: " +
    '{"productName": "nome comercial limpo e curto (2 a 6 palavras, ex: Relógio Cronógrafo Prata). SEM marcas registradas (use termo genérico), SEM preço, SEM emojis e SEM pronomes demonstrativos no início (nada de este/esse/aquele)", ' +
    '"specsSummary": "ficha técnica REAL em até 420 caracteres: materiais, movimento/tipo, funções, medidas, o que acompanha na caixa e RESTRIÇÕES explícitas (ex: não resistente à água, não acompanha carregador). Só o que está nos prints", ' +
    '"restrictions": ["cada limitação que o produto TEM, curta, ex: não resistente à água; se não houver, lista vazia"], ' +
    '"macroDetail": "texto técnico rico (60 a 140 caracteres) com os melhores detalhes FÍSICOS reais para um macro 100mm: partes, texturas, acabamentos e mecanismos visíveis. Frase completa, sem cortes", ' +
    '"visualDescription": "descrição visual fiel (80 a 220 caracteres) só com características físicas visíveis: formato, cores, materiais e partes. Sem texto de venda, sem marcas, frase completa, sem cortes"}';

  const models = LLM_MODELS;
  let lastErr = "";
  for (const model of models) {
    const r = await falSyncFetch(
      "fal-ai/any-llm/vision",
      falKey,
      { model, image_urls: images, prompt: visionPrompt, temperature: 0.2, max_tokens: 1100 },
      50000
    );
    const raw = r.ok ? extractTextOutput(r.data) : "";
    if (!raw) {
      lastErr = formatFalError(r.data, `HTTP ${r.status}`);
      continue;
    }
    const m = raw.replace(/```json|```/gi, "").match(/\{[\s\S]*\}/);
    if (!m) {
      lastErr = "resposta sem JSON";
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(m[0]);
    } catch (_) {
      lastErr = "JSON inválido";
      continue;
    }
    const scrub = (v, max) => cutAtBoundary(sanitizeTrademarks(String(v || "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ""), "pt").text, max);
    const productName = cutAtBoundary(stripDemonstratives(scrub(parsed.productName ?? parsed.product_name, 60)), 52);
    const specsSummary = scrub(parsed.specsSummary ?? parsed.specs_summary, 480);
    const restrictions = (Array.isArray(parsed.restrictions) ? parsed.restrictions : [])
      .map((x) => scrub(x, 80))
      .filter((x) => x.length > 2)
      .slice(0, 6);
    const claimSpecs = `${specsSummary} ${restrictions.join(" ")}`;
    let macroDetail = cutAtBoundary(sanitizeCopyClaims(scrub(parsed.macroDetail ?? parsed.macro_detail, 160), { specs: claimSpecs }), 140);
    let visualDescription = cutAtBoundary(sanitizeCopyClaims(scrub(parsed.visualDescription ?? parsed.visual_description, 240), { specs: claimSpecs }), 220);
    // mistura de idiomas / texto truncado → devolve vazio para o cliente completar com o padrão coerente do nicho
    {
      const fx = await ensureVisualFields({ macroDetail, visualDescription }, { title: productName || hint, description: "", specs: specsSummary }, images, falKey);
      macroDetail = fx.macroDetail; visualDescription = fx.visualDescription;
    }
    if (!productName && !specsSummary && !macroDetail && !visualDescription) {
      lastErr = "nada extraído dos prints";
      continue;
    }
    return { ok: true, model, productName, specsSummary, restrictions, macroDetail, visualDescription, imagesRead: images.length };
  }
  return { ok: false, status: 502, error: lastErr || "Não foi possível ler os prints. Tente prints mais nítidos." };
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

// TRAVA: qualquer modelo pedido (veo, kling, sora, seedance, ltx, wan 2.1...) → Wan 2.2 A14B
function resolveAllowedClipModel(_body) {
  return CLIP_MODEL_WAN22_A14B;
}

function categoriaForcadaRaw(body) {
  return String(body?.categoriaForcada ?? body?.categoria ?? "");
}

function extractProductSelectionParams(body, fallbackDuration = 6) {
  const nomeProduto = sanitizeTrademarks(
    String(body?.nomeProduto ?? body?.productName ?? body?.produto ?? "").trim(),
    "pt"
  ).text;
  const detalhesProduto = sanitizeTrademarks(
    String(body?.detalhesProduto ?? body?.productDetails ?? body?.visualDescription ?? body?.visual_description ?? "").trim(),
    "pt"
  ).text;
  const detalheMacro = String(
    body?.detalheMacro ?? body?.macroDetail ?? body?.macro_detail ?? ""
  ).trim();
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

  // v48: padrões específicos do nicho real (nunca "rótulo frontal" para relógio/eletrônico)
  const nichoPadrao = descricaoPadraoNicho(
    body?.nicheKey || body?.productCategory || categoriaForcadaRaw(body),
    `${nomeProduto} ${detalhesProduto}`
  );
  const macroInvalido =
    /r[oó]tulo/i.test(detalheMacro) && ["relogios", "tech", "oculos", "calcados", "bolsas_joias", "moda"].includes(nichoPadrao.nicho);

  return {
    nomeProduto: nomeProduto || "premium commercial product",
    detalhesProduto: detalhesProduto || nichoPadrao.visual_description,
    detalheMacro: (!macroInvalido && detalheMacro) || nichoPadrao.macro_detail,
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
  if (isLlmEndpoint(endpointPath) && method !== "GET") return callOpenRouterVisionOrText(bodyObj, 45000);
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
    configureTrademarkExtras(env);
    OPENROUTER_API_KEY = String(env.OPENROUTER_API_KEY || "").trim();
    const runtimeCfg = getRuntimeConfig(env);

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
      });
    }

    if (action === "sanitize_script") {
      const lang = String(body.lang || "pt").toLowerCase() === "en" ? "en" : "pt";
      const result = sanitizeTrademarks(String(body.text ?? body.script ?? ""), lang);
      const finalText = lang === "pt" ? sanitizeCopyClaims(result.text, { specs: body.specsSummary || "" }) : result.text;
      return jsonResponse({ ok: true, text: finalText, removedBrands: result.removed });
    }

    if (action === "select_prompt") {
      const opcoes = extractProductSelectionParams(body, 6);
      const quantidade = Math.min(10, Math.max(1, Number(body?.quantidade || 1)));
      if (quantidade > 1) {
        const pacote = sanitizeScriptFieldsDeep(gerarPacoteMultiContas(opcoes, quantidade));
        return jsonResponse({
          ok: true,
          defaultClipModel: DEFAULT_CLIP_MODEL,
          pacote,
          selecao: pacote[0],
        });
      }
      const selecao = sanitizeScriptFieldsDeep(selecionarMelhorPrompt(opcoes));
      return jsonResponse({
        ok: true,
        defaultClipModel: DEFAULT_CLIP_MODEL,
        selecao,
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

    // v48: roteiro de narração inédito (0 créditos, exige login)
    if (action === "generate_script") {
      if (body.useCreativeDirector === true && (body.directorImage || body.image)) {
        const dir = await creativeDirector({ ...body, productName: body.productName || body.nomeProduto, description: body.visualDescription || body.description, macroDetail: body.macroDetail }, falKey);
        if (dir.ok && dir.narrationScriptPTBR) {
          return jsonResponse({ ok: true, status: "COMPLETED", script: dir.narrationScriptPTBR, narrationText: dir.narrationScriptPTBR, text: dir.narrationScriptPTBR, engine: `fal-ai/any-llm/vision:${dir.model}`, director: true, realProductEssence: dir.realProductEssence, singleUnifiedStudioScene: dir.singleUnifiedStudioScene, isCosmeticOrLiquid: dir.isCosmeticOrLiquid, charged: 0 });
        }
      }
      const gen = await generateNarrationScript(body, falKey);
      if (!gen.ok) {
        return jsonResponse({ error: gen.error, code: "SCRIPT_LLM_FAILED" }, 502);
      }
      const narrationText = expandPtBrUnitsForSpeech(gen.text);
      return jsonResponse({
        ok: true,
        status: "COMPLETED",
        script: narrationText,
        narrationText,
        text: narrationText,
        engine: `fal-ai/any-llm:${gen.model}`,
        temperature: gen.temperature,
        anguloCopy: gen.copy,
        nicho: gen.nicho,
        removedBrands: gen.removedBrands,
        charged: 0,
      });
    }

    // v51: prints do anúncio → nome/ficha técnica/macro/descrição visual (0 créditos, exige login)
    if (action === "analyze_product_screenshots") {
      const out = await analyzeProductScreenshots(body, falKey);
      if (!out.ok) {
        return jsonResponse({ error: out.error, code: "SCREENSHOTS_ANALYSIS_FAILED" }, out.status || 502);
      }
      return jsonResponse({
        ok: true,
        status: "COMPLETED",
        productName: out.productName,
        specsSummary: out.specsSummary,
        restrictions: out.restrictions,
        macroDetail: out.macroDetail,
        visualDescription: out.visualDescription,
        imagesRead: out.imagesRead,
        engine: `fal-ai/any-llm/vision:${out.model}`,
        charged: 0,
      });
    }

    if (action === "triage_product_photos") {
      const out = await triageProductPhotos(body, falKey);
      if (!out.ok) return jsonResponse({ error: out.error, code: "TRIAGE_FAILED" }, 502);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "fill_visual_fields") {
      const out = await fillVisualFields(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "creative_director") {
      const out = await creativeDirector(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "veo_director") {
      const out = await veoDirector(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "audit_video_pillars") {
      const out = await auditVideoPillars(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "audit_scene_frame") {
      const out = await auditSceneFrame(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "verify_distinct_angle") {
      const out = await verifyDistinctAngle(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "count_products") {
      const out = await countProducts(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "verify_angle_fidelity") {
      const out = await verifyAngleFidelity(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "pick_single_unit_photo") {
      const out = await pickSingleUnitPhoto(body, falKey);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "proxy_image") {
      const out = await proxyImage(body);
      if (!out.ok) return jsonResponse({ error: out.error, code: "PROXY_IMAGE_FAILED" }, out.status || 502);
      return jsonResponse({ status: "COMPLETED", charged: 0, dataUrl: out.dataUrl });
    }

    if (action === "fetch_product_link") {
      const out = await fetchProductLink(body, falKey, env);
      if (out.ok === false) return jsonResponse({ error: out.error, code: "LINK_INVALID" }, out.status || 400);
      return jsonResponse({ status: "COMPLETED", charged: 0, ...out });
    }

    if (action === "generate_seo") {
      const out = await generateSeoPack(body, falKey);
      if (!out.ok) return jsonResponse({ error: out.error, code: "SEO_FAILED" }, 502);
      return jsonResponse({ ok: true, status: "COMPLETED", seo: out.seo, engine: `fal-ai/any-llm:${out.model}`, charged: 0 });
    }

    if (action === "poll") {
      if (body.result && typeof body.result === "object") {
        const media = extractMediaUrls(body.result);
        return jsonResponse({
          status: "COMPLETED",
          result: body.result,
          imageUrl: media.imageUrl,
          image_url: media.imageUrl,
          videoUrl: media.videoUrl,
          video_url: media.videoUrl,
          audioUrl: media.audioUrl,
          audio_url: media.audioUrl,
          textOutput: extractTextOutput(body.result),
          chunks: body.result?.chunks || null,
          customVoiceId: body.result?.custom_voice_id || body.result?.voice_id || null,
          url: media.url,
        });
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

      // v49: plano seguro assinado (nxfb) → nunca vai para a fal; se o job original já foi
      // re-roteado por bloqueio do content checker, consulta o job de fallback no lugar dele.
      const fbStatus = splitFallbackToken(statusUrl);
      statusUrl = fbStatus.url;
      let fbToken = fbStatus.token;
      if (responseUrl) {
        const fbResp = splitFallbackToken(responseUrl);
        responseUrl = fbResp.url;
        fbToken = fbToken || fbResp.token;
      }
      const origReqId = requestIdFromQueueUrl(statusUrl);
      const reroutedJob = fbToken && origReqId ? await fallbackMapGet(env, origReqId) : null;
      if (reroutedJob?.statusUrl) {
        statusUrl = reroutedJob.statusUrl;
        responseUrl = reroutedJob.responseUrl || "";
      }

      const tryContentReroute = async (errLike) => {
        if (!fbToken || reroutedJob || !origReqId || !isContentFlagged(errLike)) return null;
        const plan = await verifyFallbackPlan(env, fbToken, user.id);
        if (!plan) return null;
        const sub = await falFetch(plan.endpoint, falKey, "POST", plan.payload);
        if (!sub || !sub.ok) return null;
        const d = sub.data || {};
        const fbStatusUrl = normalizeFalQueueUrl(d.status_url || d.statusUrl) || buildQueueUrlFromRequestId(plan.endpoint, d.request_id || d.requestId);
        if (!fbStatusUrl) return null;
        const fbResponseUrl = normalizeFalQueueUrl(d.response_url || d.responseUrl) || fbStatusUrl.replace(/\/status\/?$/, "");
        await fallbackMapSet(env, origReqId, { statusUrl: fbStatusUrl, responseUrl: fbResponseUrl, endpoint: plan.endpoint, at: Date.now() });
        return jsonResponse({
          status: "IN_QUEUE",
          queue_position: 0,
          queuePosition: 0,
          rerouted: true,
          safeFallback: true,
          engine: plan.endpoint,
          reason: "content_checker",
        });
      };

      const stResp = await fetch(statusUrl, {
        method: "GET",
        headers: { Authorization: `Key ${falKey}` },
      });
      const stJson = await stResp.json().catch(() => ({}));

      if (!stResp.ok && stResp.status >= 400 && stResp.status < 500) {
        const rr = await tryContentReroute(stJson);
        if (rr) return rr;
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
        let failInfo = stJson;
        if (fbToken && !reroutedJob && !isContentFlagged(stJson) && responseUrl) {
          // o motivo do bloqueio costuma vir só no corpo do resultado
          failInfo = await fetch(responseUrl, { method: "GET", headers: { Authorization: `Key ${falKey}` } })
            .then((r) => r.json())
            .catch(() => stJson);
        }
        const rr = await tryContentReroute(failInfo);
        if (rr) return rr;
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
          const rr = await tryContentReroute(resJson);
          if (rr) return rr;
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

        const media = extractMediaUrls(resJson);
        return jsonResponse({
          status: "COMPLETED",
          ...(reroutedJob ? { safeFallback: true, engine: reroutedJob.endpoint } : {}),
          result: resJson,
          imageUrl: media.imageUrl,
          image_url: media.imageUrl,
          videoUrl: media.videoUrl,
          video_url: media.videoUrl,
          audioUrl: media.audioUrl,
          audio_url: media.audioUrl,
          textOutput: extractTextOutput(resJson),
          chunks: resJson?.chunks || null,
          customVoiceId: resJson?.custom_voice_id || resJson?.voice_id || null,
          url: media.url,
        });
      }

      return jsonResponse({
        status: stJson?.status || "IN_QUEUE",
        queue_position: stJson?.queue_position ?? 0,
        queuePosition: stJson?.queue_position ?? 0,
      });
    }

    const isSceneKeyframe = action === "generate_angle" && body.sceneKeyframe === true; // v96: keyframe de cena (master + follow) via kontext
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
      const trilhaInstantanea = selecionarMelhorTrilha({
        nomeProduto: opcoes.nomeProduto,
        detalhesProduto: opcoes.detalhesProduto,
        categoriaForcada: opcoes.categoriaForcada,
        modeloId: opcoes.modeloPreferido && Number(opcoes.modeloPreferido) >= 1 ? Number(opcoes.modeloPreferido) : null,
        trilhaPreferida: opcoes.trilhaPreferida,
        arquivosJaUsados: opcoes.arquivosTrilhaJaUsados,
      });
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

    // Planejamento do clipe (v48): motor primário do VIDEO_ENGINE (orçamento apenas informativo, salvo enforce=true)
    let clipPlan = null;
    let videoEngine = VIDEO_ENGINE;
    const totalVideoSeconds = resolveTotalVideoSeconds(body);
    if (action === "submit_clip") {
      videoEngine = resolveVideoEngine(body, runtimeCfg);
      const primaryModel = VIDEO_ENGINE_CHAINS[videoEngine][0];
      clipPlan = planClip(totalVideoSeconds, runtimeCfg, primaryModel, clipSecondsForModel(primaryModel, body, totalVideoSeconds));
      if (runtimeCfg.enforceBudget && !clipPlan.fits) {
        return jsonResponse({
          error: `Este vídeo de ${totalVideoSeconds}s custaria ~R$ ${clipPlan.estVideoBrl.toFixed(2)} e ultrapassa o teto de R$ ${clipPlan.budgetBrl.toFixed(2)}. Reduza a duração ou troque o motor de vídeo.`,
          code: "BUDGET_EXCEEDED",
          clipBudget: budgetSummary(env),
        }, 422);
      }
    }

    let creditCost = Object.prototype.hasOwnProperty.call(ACTION_CREDIT_COSTS, action)
      ? ACTION_CREDIT_COSTS[action]
      : 1;
    let actionDesc = ACTION_DESCRIPTIONS[action] || "Geração no estúdio";
    // retry automático do Kit 3D (mesmo ângulo / mesmo recorte): não cobra de novo — o kit é cobrado 1x
    if ((action === "generate_angle" || action === "remove_bg") && body.kitRetry === true) creditCost = 0;
    if (isSceneKeyframe) creditCost = 0; // keyframes fazem parte do custo do clipe

    if (action === "submit_clip" && clipPlan) {
      creditCost = CLIP_MODEL_TIERS[clipPlan.model] || 3;
      actionDesc = `${ACTION_DESCRIPTIONS.submit_clip} (${CLIP_MODEL_LABELS[clipPlan.model]} ${clipPlan.clipSeconds}s)`;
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
    let sceneMeta = null;
    let ttsMeta = null;
    let fallbackToken = ""; // v49: plano seguro assinado (content checker no resultado)

    if (action === "submit_scene" || action === "generate_angle") {
      usedEndpoint = action === "generate_angle" ? DEFAULT_SCENE_MODEL_EDIT : resolvedSceneModel;
      // TRAVA OBRIGATÓRIA 9:16 EM TODAS AS IMAGENS E ÂNGULOS 3D
      const outFmt = action === "generate_angle" ? "png" : "jpeg";

      const rawSceneRole = String(body.sceneRole || "").toLowerCase();
      const rawSceneCat = String(body.productCategory || body.categoriaForcada || body.categoria || "").toLowerCase();

      // Blindagem de marcas: detecta no texto bruto, depois limpa o prompt
      const rawBrandSource = `${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""} ${body.productDetails || ""} ${promptText}`;
      const productHasTrademark = hasTrademark(rawBrandSource);
      const scenePromptText = sanitizeTrademarks(promptText, "en").text;
      const safeNameForDetection = sanitizeTrademarks(`${body.nomeProduto || ""} ${body.productName || ""}`, "en").text;

      const isWatchScenePhoto =
        rawSceneCat === "watch" ||
        rawSceneRole === "person_watch_check" ||
        /\b(watch|relogio|relógio|cronografo|cronógrafo|smartwatch|wrist)\b/i.test(`${safeNameForDetection} ${scenePromptText}`);
      const isHumanScenePhoto =
        action === "submit_scene" &&
        (rawSceneRole === "person_action_1" ||
          rawSceneRole === "person_action_2" ||
          (/\b(brazilian woman|brazilian man|brazilian person|brazilian athlete|three-quarter profile|master suite|upscale architectural suite|shoulders-up portrait|fitness gym|park running trail)\b/i.test(scenePromptText) &&
            !isWatchScenePhoto));
      const isMacroScenePhoto =
        /\b(extreme\s+100mm|super\s+macro|macro\s+close-up|filling\s+9[05]%)\b/i.test(scenePromptText);
      const isProductScenePhoto =
        action === "submit_scene" &&
        !isHumanScenePhoto &&
        !isWatchScenePhoto &&
        !isMacroScenePhoto;
      const isWatchHeroScene =
        action === "submit_scene" &&
        isWatchScenePhoto &&
        !isMacroScenePhoto &&
        !rawSceneRole.startsWith("person") &&
        !/\b(wrist|hand|hands|arm|person|man|woman|model wearing|worn)\b/i.test(scenePromptText);

      const isTechHardwareScenePhoto =
        isProductScenePhoto &&
        (rawSceneCat === "audio" ||
          rawSceneCat === "tech" ||
          rawSceneCat === "vr" ||
          /\b(fone|fones|earbud|earbuds|earhook|earphone|earphones|airpod|headphone|bluetooth|tws|mouse|teclado|carregador|powerbank|camera|microfone|speaker|headset|vr)\b/i.test(
            `${safeNameForDetection} ${scenePromptText}`
          ));

      const isSecondProductScenePhoto =
        isProductScenePhoto &&
        (rawSceneRole === "product_kinetic_2" ||
          rawSceneRole === "product_showcase" ||
          /\bSCENE\s*3\b|SECOND\s+CINEMATIC/i.test(scenePromptText));

      // Cenário épico do nicho (apenas cenas de produto/relógio herói, não humanas nem macro)
      const sceneCtx = detectClipContext(body, scenePromptText);
      const nicheKey = isTechHardwareScenePhoto ? "tech" : nicheKeyFromCtx(sceneCtx);
      const dryOnly = body.apenasAmbienteSeco === true || body.dryOnly === true || nicheKey === "tech" || nicheKey === "solidcare";
      const wantsEpic = action === "submit_scene" && body.epicSet !== false && body.epicScene !== false;
      const epicSet = wantsEpic && (isProductScenePhoto || isWatchHeroScene) ? buildEpicNicheSet(nicheKey, dryOnly) : "";
      // v48: limpeza de logotipos/marcas SEMPRE ativa (salvo keepBrandOnProduct === true)
      const debrand = action === "generate_angle" ? true : body.keepBrandOnProduct !== true;

      let cleanedScenePrompt =
        !isWatchScenePhoto && scenePromptText
          ? sanitizeLiteralLetterMarkings(scenePromptText)
          : scenePromptText;

      if (isProductScenePhoto && cleanedScenePrompt) {
        cleanedScenePrompt = sanitizeProductScenePrompt(cleanedScenePrompt, isSecondProductScenePhoto, isTechHardwareScenePhoto);
      }
      if (epicSet && cleanedScenePrompt) {
        cleanedScenePrompt = neutralizePlainBackground(cleanedScenePrompt);
      }

      let finalScenePrompt =
        cleanedScenePrompt || "Ultra-realistic 9:16 vertical commercial studio product photograph";

      const isCleanV42Scene = String(body.promptMode || "").toLowerCase() === "clean_v42";
      const isHandheldDualRefAfter =
        rawSceneRole === "person_action_2" &&
        resolvedImageList.length >= 2 &&
        !isWatchScenePhoto &&
        !["beauty", "perfume", "audio", "women_fashion", "fashion", "sunglasses", "footwear", "vr"].includes(rawSceneCat);
      const hasSoloLock = /SOLO (?:CENTERPIECE STAGE LOCK|PRODUCT HERO SHOT|HARDWARE HERO SHOT|WATCH HERO SHOT)/i.test(cleanedScenePrompt || "");
      const promptHasEpic = /\b(sparks?|pedestal|droplets?|light\s+beams?|volumetric)\b/i.test(cleanedScenePrompt || "");
      let epicApplied = false;

      // v49: cena de USO REAL → reescrita 100% como "produto em uso elegante" (sem pessoas/anatomia no prompt)
      const origRole = String(body.originalSceneRole || "").toLowerCase();
      const sceneStyleRaw = String(body.sceneStyle || "").toLowerCase();
      const isUseScene =
        action === "submit_scene" &&
        (isHumanScenePhoto ||
          /^(person_|hands_in_use)/.test(rawSceneRole) ||
          /^person_/.test(origRole) ||
          /^hands_in_use/.test(sceneStyleRaw));
      const useVariant =
        rawSceneRole === "person_action_2" || origRole === "person_action_2" || sceneStyleRaw === "hands_in_use_result" || Number(body.handsVariant) === 2 ? 2 : 1;
      void isHandheldDualRefAfter;

      if (isUseScene) {
        finalScenePrompt = buildSafeUseScenePrompt(body, useVariant);
      } else if (isProductScenePhoto && cleanedScenePrompt && !isCleanV42Scene && !hasSoloLock) {
        const lock = debrand ? PRODUCT_SCENE_CENTERPIECE_LOCK_DEBRAND : PRODUCT_SCENE_CENTERPIECE_LOCK;
        finalScenePrompt = isTechHardwareScenePhoto
          ? `${buildTechSoloPrefix(epicSet)} ${cleanedScenePrompt}`
          : `${buildProductSoloPrefix(epicSet)} ${cleanedScenePrompt} ${lock}`;
        epicApplied = Boolean(epicSet);
      } else if (isWatchHeroScene && !hasSoloLock) {
        finalScenePrompt = `${buildWatchSoloPrefix(epicSet)} ${cleanedScenePrompt || ""}`.trim();
        epicApplied = Boolean(epicSet);
      }

      if (!isUseScene && !epicApplied && epicSet && !promptHasEpic) {
        finalScenePrompt = `${finalScenePrompt} Cinematic set: ${epicSet}.`;
        epicApplied = true;
      }

      // TRAVA ANATÔMICA RÍGIDA (todas as cenas e ângulos)
      finalScenePrompt = `${finalScenePrompt} ${PRODUCT_GEOMETRY_LOCK}`;
      if (isWatchScenePhoto) finalScenePrompt = `${finalScenePrompt} ${WATCH_GEOMETRY_DETAIL_LOCK}`;
      if (debrand) finalScenePrompt = `${finalScenePrompt} ${isWatchScenePhoto ? WATCH_DEBRAND_CLAUSE : PRODUCT_DEBRAND_CLAUSE} ${IMAGE_FIDELITY_CLEAN_LOCK}`;
      finalScenePrompt = `${finalScenePrompt} ${STRICT_SINGLE_ITEM_RULE} No hands, no cream, no liquid, no small bottle.`;
      if (debrand && action === "generate_angle") finalScenePrompt = `${finalScenePrompt} ${ANGLE_BRAND_REMOVAL_CLAUSE}`;
      if (action === "generate_angle") finalScenePrompt = `${finalScenePrompt} ${SINGLE_UNIT_CLAUSE}`;
      if (action === "generate_angle") finalScenePrompt = `${finalScenePrompt} CAMERA ORBIT OVERRIDE: the geometry/identity locks above apply to the product's shape, colors and materials ONLY, NOT to the viewpoint. The camera MUST move to the new perspective described at the start of this prompt; the output must never repeat the static pose, framing or viewing angle of the reference image. NEVER an edge-on 0-degree narrow blind view: always an open 3/4 view between 35 and 70 degrees with every protruding part, wheel, dial and button fully visible.`;
      if (action === "generate_angle") {
        const rawAnglePrompt = String(promptText || "");
        if (/facing\s+left|left[-\s]facing|left\s+3\/4/i.test(rawAnglePrompt)) finalScenePrompt = `${finalScenePrompt} ${ANGLE_LEFT_CLAUSE}`;
        else if (/facing\s+right|right[-\s]facing|right\s+3\/4/i.test(rawAnglePrompt)) finalScenePrompt = `${finalScenePrompt} ${ANGLE_RIGHT_CLAUSE}`;

        // v100: rotacao REAL de camera por angulo (mesma cor, mesma geometria, 1 unica unidade)
        const KEEP = "Keep 100% of the same single color, exact geometry and exactly 1 single unit.";
        let persp = "";
        if (/\bREAR\b|back_180|180-degree/i.test(rawAnglePrompt)) persp = "Rear three-quarter 180-degree back view showing the back side of the product.";
        else if (/top-down|from above|\bABOVE\b/i.test(rawAnglePrompt)) persp = "High-angle top-down 60-degree elevated shot looking down at the top mechanism and blade housing.";
        else if (/upward|low-angle|from below|\bBELOW\b/i.test(rawAnglePrompt)) persp = "Dramatic low-angle upward hero shot looking up from base level, emphasizing height and structure.";
        else if (/Pure LEFT side|LEFT 3\/4 PROFILE|facing\s+left|left[-\s]facing/i.test(rawAnglePrompt)) persp = "Strict opposite side profile view rotated 90 degrees to the left, showing the opposite side profile.";
        else if (/Pure RIGHT side|facing\s+right|right[-\s]facing|right\s+3\/4/i.test(rawAnglePrompt)) persp = "Strict side profile view rotated 90 degrees to the right, showing the full side silhouette and handle curve.";
        if (persp) finalScenePrompt = `${persp} ${KEEP} ${finalScenePrompt}`;
      }
      // v49: filtro final — nenhum termo de rosto/pele/corpo/anatomia chega à fal.ai
      {
        const solidImg = isSolidProductBody(body, safeNicheKey(body));
        finalScenePrompt = toFalSafePrompt(sanitizeSolidProductPrompt(finalScenePrompt.replace(/\s{2,}/g, " ").trim(), solidImg), 3600 - (solidImg ? SOLID_TAIL.length + 2 : 0));
        if (solidImg) finalScenePrompt = `${finalScenePrompt} ${SOLID_TAIL}`;
      }
      if (action === "generate_angle" && !isSceneKeyframe) finalScenePrompt = `${finalScenePrompt} Strictly 1 single unit, identical single color as the reference image, no color change, no duplicate objects, no horizontal mirroring, 100% structural fidelity.`;

      if (isSceneKeyframe) {
        // v96: prompt exato do Diretor (ancora de cenario + angulo), sem as travas de "estudio branco" do Kit
        finalScenePrompt = toFalSafePrompt(String(body.imagePrompt || promptText || "").replace(/\s{2,}/g, " ").trim(), 1900);
        finalScenePrompt = `${finalScenePrompt} ${STRICT_SINGLE_ITEM_RULE} Keep the exact product geometry, colors and number of parts unchanged.`;
        if (isSolidProductBody(body, safeNicheKey(body))) finalScenePrompt = `${finalScenePrompt} ${SOLID_TAIL}`;
      }
      // Prompt de emergência 100% focado no produto (usado se o content checker bloquear)
      const safeScenePrompt = action === "generate_angle" ? finalScenePrompt : buildSafeProductImagePrompt(body);
      const safeSceneRefs = resolvedImageList.slice(0, 1);
      const buildLegacySafePayload = () => ({ prompt: safeScenePrompt, image_urls: safeSceneRefs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt });

      sceneMeta = {
        niche: nicheKey,
        epicSetApplied: epicApplied || (Boolean(epicSet) && promptHasEpic),
        geometryLock: true,
        debranded: debrand,
        useScene: isUseScene,
        safePrompt: true,
      };

      let inputPayload;
      const isEditChainModel = SCENE_EDIT_CHAIN.includes(usedEndpoint) || (action === "generate_angle" && usedEndpoint === DEFAULT_SCENE_MODEL_EDIT);

      if (isEditChainModel && resolvedImageList.length > 0) {
        // v48/v49: Nano Banana 2.1 Edit → Flux-3 Edit → Nano Banana Edit
        // Bloqueio por content checker → pula direto p/ fal-ai/nano-banana/edit com prompt seguro
        // Ângulos 3D: só 2 modelos rápidos (NB2.1 em 1K → nano-banana legado); o Flux-3 2K era o gargalo de 40-60 s
        // Ângulos: fal-ai/nano-banana/edit (rápido) primeiro, NB2.1 como reserva — SEMPRE só com a imagem do Frontal como entrada
        // v92: Kit 6 Angulos = flux-pro/kontext (preserva geometria da Imagem 1) -> flux-2/edit -> seedream edit -> reservas
        const chainAll = isSceneKeyframe ? (resolvedImageList.length > 1 ? [ANGLE_MODEL_KONTEXT_MULTI, ANGLE_MODEL_KONTEXT, ANGLE_MODEL_NB_PRO_EDIT] : [ANGLE_MODEL_KONTEXT, ANGLE_MODEL_NB_PRO_EDIT]) : action === "generate_angle" ? [ANGLE_MODEL_KONTEXT, ANGLE_MODEL_FLUX2_EDIT, ANGLE_MODEL_SEEDREAM_EDIT, ANGLE_MODEL_NB_PRO_EDIT, SCENE_MODEL_NB_EDIT_LEGACY] : SCENE_EDIT_CHAIN;
        const editImgs = isSceneKeyframe ? resolvedImageList.slice(0, 2) : (action === "generate_angle" ? resolvedImageList.slice(0, 1) : resolvedImageList);
        const chain = chainAll.slice(Math.max(0, chainAll.indexOf(usedEndpoint)));
        const tried = [];
        for (const ep of chain) {
          let payload;
          if (ep === ANGLE_MODEL_NB_PRO_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: "png", resolution: "1K" };
          } else if (ep === ANGLE_MODEL_FLUX2_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, image_size: "portrait_16_9", num_images: 1, output_format: "png", enable_safety_checker: false };
          } else if (ep === ANGLE_MODEL_SEEDREAM_EDIT) {
            payload = { prompt: finalScenePrompt, image_url: editImgs[0], image_urls: editImgs, image_size: "portrait_16_9", num_images: 1 };
          } else if (ep === ANGLE_MODEL_KONTEXT_MULTI) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: "png" };
          } else if (ep === ANGLE_MODEL_KONTEXT) {
            payload = { prompt: finalScenePrompt, image_url: isSceneKeyframe ? editImgs[editImgs.length - 1] : editImgs[0], aspect_ratio: "9:16", num_images: 1, output_format: "png" };
          } else if (ep === SCENE_MODEL_NB21_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt, resolution: action === "generate_angle" ? "1K" : "2K", limit_generations: true };
          } else if (ep === SCENE_MODEL_FLUX3_EDIT) {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", resolution: "2k", output_format: outFmt === "png" ? "png" : "jpeg", enable_prompt_expansion: false };
          } else {
            payload = { prompt: finalScenePrompt, image_urls: editImgs, aspect_ratio: "9:16", num_images: 1, output_format: outFmt };
          }
          upstream = await falFetch(ep, falKey, "POST", payload);
          const flagged = !upstream?.ok && isContentFlagged(upstream?.data);
          tried.push({ endpoint: ep, ok: Boolean(upstream?.ok), status: upstream?.status, ...(flagged ? { flagged: true } : {}) });
          usedEndpoint = ep;
          if (upstream && upstream.ok) break;
          if (flagged) {
            usedEndpoint = SCENE_MODEL_NB_EDIT_LEGACY;
            upstream = await falFetch(usedEndpoint, falKey, "POST", buildLegacySafePayload());
            tried.push({ endpoint: usedEndpoint, ok: Boolean(upstream?.ok), status: upstream?.status, safeFallback: true });
            sceneMeta.contentCheckerFallback = true;
            break;
          }
        }
        sceneMeta.engineChain = tried;

        // Bloqueio que só aparece no RESULTADO: plano seguro assinado vai junto do statusUrl
        if (upstream?.ok && usedEndpoint !== SCENE_MODEL_NB_EDIT_LEGACY && safeSceneRefs.length) {
          fallbackToken = await signFallbackPlan(env, {
            uid: user.id,
            exp: Math.floor(Date.now() / 1000) + FALLBACK_TTL_SEC,
            kind: "image",
            endpoint: SCENE_MODEL_NB_EDIT_LEGACY,
            payload: buildLegacySafePayload(),
          });
        }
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
      if (inputPayload) upstream = await falFetch(usedEndpoint, falKey, "POST", inputPayload);
    } else if (action === "describe_product") {
      const engIdx = Number(body.engineIndex || 0);
      // v48: exemplos de macro POR NICHO — "rótulo" só para embalagens com rótulo (nunca relógios/eletrônicos)
      const visionPrompt =
        promptText ||
        "Analyze the exact physical product in this image (identify its product type first). Return ONLY valid JSON with four keys (the first three in Brazilian Portuguese) (no markdown, no code fences, no extra text): " +
          '{"product_name": "nome comercial curto e claro em português com tipo de produto e peso/volume se visível (2 a 6 palavras, ex: Creatina 300g, Relógio Cronógrafo Prata, Fone Bluetooth TWS). NUNCA inclua marcas registradas (Invicta, Rolex, Apple, Nike, Dior etc.) — use termo genérico", ' +
          '"visual_description": "SOMENTE características físicas visíveis em português: formato, cores, materiais, partes (ex.: caixa, bisel, mostrador, botões, portas, tampa, alças, solado) em 80 a 200 caracteres (frase completa, sem cortes, sem misturar idiomas), sem texto de venda e sem marcas", ' +
          '"macro_detail": "6 a 18 palavras em português (60 a 140 caracteres, frase completa, sem cortes) com os melhores detalhes FÍSICOS para macro 100mm, coerentes com o tipo do produto. Exemplos: relógio → mostrador com subdiais, parafusos do bisel e coroa; eletrônico/fone → botões, portas e grade do alto-falante; perfume → facetas do vidro e válvula spray; tênis → costura do cabedal e solado; roupa → trama do tecido e costuras; joia → fecho e brilho do metal; pote/suplemento/cosmético → textura do produto, tampa e lacre. Use rótulo APENAS se for embalagem com rótulo impresso.", ' +
          '"multiple_units": "true se a foto mostra 2 ou mais unidades OU variações de cor do mesmo produto lado a lado (kit, combo, várias cores); caso contrário false"}';

      if (engIdx <= 2) {
        // Gemini 2.5 Flash → fallback Gemini 2.5 Flash Lite (formato image_urls e depois image_url)
        usedEndpoint = "fal-ai/any-llm/vision";
        for (const model of LLM_MODELS) {
          upstream = await falFetch(usedEndpoint, falKey, "POST", { model, image_urls: [resolvedImageUrl], prompt: visionPrompt, max_tokens: 500 });
          if (!upstream || !upstream.ok) {
            upstream = await falFetch(usedEndpoint, falKey, "POST", { model, image_url: resolvedImageUrl, prompt: visionPrompt, max_tokens: 500 });
          }
          if (upstream && upstream.ok) break;
        }
      } else {
        usedEndpoint = "fal-ai/florence-2-large/detailed-caption";
        upstream = await falFetch(usedEndpoint, falKey, "POST", {
          image_url: resolvedImageUrl,
        });
      }
    } else if (action === "submit_clip") {
      // 1) Costura: último frame do clipe anterior, ou imagem-base (stitchMode "reanchor")
      const stitch = await resolveClipSourceImage(body, falKey, resolvedImageUrl);
      if (!stitch.imageUrl) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Imagem inicial ausente");
        return jsonResponse({
          error: "Envie a imagem da cena (ou o clipe anterior) para gerar o vídeo.",
          refunded: creditCost > 0,
        }, 400);
      }

      // 2) Prompt com trava anatômica + cenário épico + blindagem de marca
      const ctx = detectClipContext(body, promptText);
      const rawBrandSource = `${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""} ${promptText}`;
      ctx.epic = body.epicSet !== false && body.epicScene !== false;
      ctx.debrand = body.keepBrandOnProduct !== true || ctx.isWatch || hasTrademark(rawBrandSource);

      const { prompt: clipPrompt, negative: clipNegative } = buildEconomicClipPrompt(
        ctx,
        body,
        stitch.cutIndex,
        stitch.isContinuation
      );

      // Metadados do banco (apenas para UI/trilha — o roteiro de 4 cortes NÃO é enviado ao modelo)
      if (body.usePromptDatabase === true || body.nomeProduto || body.productName || body.modeloPreferido || body.conversionModel) {
        try {
          const selecao = selecionarMelhorPrompt(extractProductSelectionParams(body, clipPlan.clipSeconds));
          promptMeta = sanitizeScriptFieldsDeep({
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
          });
        } catch (_) {}
      }

      const seed = resolveClipSeed(body, user.id);
      const requestedModel = resolveModelCandidate(body);

      // 3) v48: direção cinematográfica de 5 cortes (gancho → órbita → macro 100mm → mãos → hero lock)
      const chain = VIDEO_ENGINE_CHAINS[videoEngine] || VIDEO_ENGINE_CHAINS[VIDEO_ENGINE];
      const seedanceDuration = resolveSeedanceDuration(body, totalVideoSeconds);
      let direcao = null;
      try {
        direcao = buildSeedanceDirection(body, ctx, Number(seedanceDuration));
      } catch (_) {}

      const sceneRef = resolvedImageUrl || stitch.imageUrl;
      const refImages = collectClipReferenceImages(body, sceneRef);
      const cutIdxSafe = Math.max(0, Math.floor(stitch.cutIndex || 0));
      const hasSceneIndex = (body?.sceneIndex !== undefined && body?.sceneIndex !== null && body?.sceneIndex !== "") || (Array.isArray(body?.sceneIndices) && body.sceneIndices.length > 0);
      const singleShotPrompt = toFalSafePrompt(
        direcao
          ? (hasSceneIndex
              ? `${clipPrompt} Set and light: ${direcao.cenario}; ${direcao.luz}. Never in: ${NICHE_FORBIDDEN_ENV[direcao.nicho] || NICHE_FORBIDDEN_ENV.universal}.`
              : `${clipPrompt} Set and light: ${direcao.cenario}; ${direcao.luz}. Never in: ${NICHE_FORBIDDEN_ENV[direcao.nicho] || NICHE_FORBIDDEN_ENV.universal}. Shot: ${direcao.cortes[1 + (cutIdxSafe % 4)].texto}.`
            ).replace(/\s{2,}/g, " ")
          : clipPrompt,
        2800
      );
      if (direcao) direcao.prompt = toFalSafePrompt(direcao.prompt, 3800);

      // v49: plano de emergência 100% produto (H3-Max) caso o content checker bloqueie
      const safeClipPrompt = buildSafeProductClipPrompt(body);
      const kitFirst = (Array.isArray(body.kitAngleUrls) ? body.kitAngleUrls : []).find((u) => /^https?:\/\//i.test(String(u || "")));
      const safeClipImage = kitFirst || stitch.imageUrl;
      const buildSafeH3Payload = () => buildH3MaxPayload({ prompt: safeClipPrompt, imageUrl: safeClipImage, seed });

      // V101: prompt Veo = 6 blocos (campos do Diretor IA vindos do cliente + tomada atual); sem 6 ângulos obrigatórios
      const veoNativeAudio = videoEngine === "veo-3.1-native";
      const veoFields = body?.veoDirector && typeof body.veoDirector === "object" ? body.veoDirector : {};
      const veoPromptFinal = toFalSafePrompt(
        buildVeoSixBlockPrompt(
          { ...veoFields, identity: veoFields.identity || sanitizeTrademarks(`${body?.nomeProduto || body?.productName || ""} ${body?.detalhesProduto || ""}`, "en").text, details: veoFields.details || [body?.detalheMacro || ""] },
          cutIdxSafe,
          Math.max(1, Math.floor(Number(body?.sceneTotal) || 1))
        ),
        2600
      );
      const attempts = [];
      let usedModel = "";
      let usedPrompt = clipPrompt;
      // Timeout do motor primário no cliente (50s) → clipChainSkip pula motores lentos já tentados (Seedance → H3-Max → Wan 2.2)
      const chainSkip = Math.floor(clampNum(body?.clipChainSkip, 0, Math.max(0, chain.length - 1), 0));
      for (const model of chain.slice(chainSkip)) {
        let payload = null;
        let promptForModel = clipPrompt;
        if (model === CLIP_MODEL_SEEDANCE25_REF) {
          if (!direcao || refImages.length === 0) {
            attempts.push({ model, skipped: "sem direção ou sem imagens de referência" });
            continue;
          }
          promptForModel = direcao.prompt;
          payload = buildSeedancePayload({ prompt: promptForModel, imageUrls: refImages, duration: seedanceDuration, seed });
        } else if (isVeoModel(model)) {
          if (!stitch.imageUrl) {
            attempts.push({ model, skipped: "sem image_url" });
            continue;
          }
          promptForModel = veoPromptFinal;
          payload = buildVeoPayload({ prompt: promptForModel, imageUrl: stitch.imageUrl, audio: veoNativeAudio && model === CLIP_MODEL_VEO31_FAST, seed });
        } else if (model === CLIP_MODEL_H3_MAX_REF) {
          if (refImages.length === 0) {
            attempts.push({ model, skipped: "sem imagens de referência" });
            continue;
          }
          promptForModel = singleShotPrompt;
          payload = buildH3MaxRefPayload({ prompt: promptForModel, imageUrls: refImages.slice(0, 7), seed });
        } else if (model === CLIP_MODEL_H3_MAX || model === CLIP_MODEL_H3_MAX_TURBO) {
          if (!stitch.imageUrl) {
            attempts.push({ model, skipped: "sem image_url" });
            continue;
          }
          promptForModel = singleShotPrompt;
          payload = buildH3MaxPayload({ prompt: promptForModel, imageUrl: stitch.imageUrl, seed });
        } else {
          payload = buildClipPayload(clipPlan, {
            prompt: clipPrompt,
            negative: clipNegative,
            imageUrl: stitch.imageUrl,
            seed,
            body,
            resolution: runtimeCfg.resolution,
          });
        }
        upstream = await falFetch(model, falKey, "POST", payload);
        if ((!upstream || !upstream.ok) && model === CLIP_MODEL_WAN22_A14B) {
          await new Promise((r) => setTimeout(r, 2500));
          upstream = await falFetch(model, falKey, "POST", payload);
        }
        const flagged = !upstream?.ok && isContentFlagged(upstream?.data);
        attempts.push({ model, ok: Boolean(upstream?.ok), status: upstream?.status, ...(upstream?.ok ? {} : { error: formatFalError(upstream?.data, "falha") }), ...(flagged ? { flagged: true } : {}) });
        if (upstream && upstream.ok) {
          usedModel = model;
          usedPrompt = promptForModel;
          break;
        }
        if (flagged) {
          // Bloqueio do content checker → H3-Max imediato com prompt seguro focado no produto
          upstream = await falFetch(CLIP_MODEL_H3_MAX, falKey, "POST", buildSafeH3Payload());
          attempts.push({ model: CLIP_MODEL_H3_MAX, ok: Boolean(upstream?.ok), status: upstream?.status, safeFallback: true });
          if (upstream && upstream.ok) {
            usedModel = CLIP_MODEL_H3_MAX;
            usedPrompt = safeClipPrompt;
            break;
          }
        }
      }

      // Bloqueio que só aparece no resultado do Seedance: plano H3 seguro assinado junto do statusUrl
      if (usedModel === CLIP_MODEL_SEEDANCE25_REF && safeClipImage) {
        fallbackToken = await signFallbackPlan(env, {
          uid: user.id,
          exp: Math.floor(Date.now() / 1000) + FALLBACK_TTL_SEC,
          kind: "video",
          endpoint: CLIP_MODEL_H3_MAX,
          payload: buildSafeH3Payload(),
        });
      }
      usedEndpoint = usedModel || chain[chain.length - 1];
      const finalClipSeconds = clipSecondsForModel(usedEndpoint, body, totalVideoSeconds);
      if (usedModel && usedModel !== clipPlan.model) {
        clipPlan = planClip(totalVideoSeconds, runtimeCfg, usedModel, finalClipSeconds);
      }

      clipMeta = {
        model: usedEndpoint,
        label: CLIP_MODEL_LABELS[usedEndpoint],
        videoEngine,
        engineAttempts: attempts,
        modelLocked: true,
        ...(requestedModel && requestedModel !== usedEndpoint ? { requestedModelIgnored: requestedModel } : {}),
        veoNativeAudio: isVeoModel(usedEndpoint) && veoNativeAudio && usedEndpoint === CLIP_MODEL_VEO31_FAST,
        resolution:
          isVeoModel(usedEndpoint) ? "720p" : usedEndpoint === CLIP_MODEL_SEEDANCE25_REF ? SEEDANCE_RESOLUTION : isH3Model(usedEndpoint) ? H3_MAX_RESOLUTION : runtimeCfg.resolution,
        referenceImagesSent: usedEndpoint === CLIP_MODEL_SEEDANCE25_REF || usedEndpoint === CLIP_MODEL_H3_MAX_REF ? refImages.length : 1,
        ...(direcao
          ? {
              direcao: {
                assinatura: direcao.assinatura,
                nicho: direcao.nicho,
                cenario: direcao.cenario,
                luz: direcao.luz,
                cortes: direcao.cortes,
                anguloCopy: direcao.anguloCopy,
              },
            }
          : {}),
        clipSeconds: clipPlan.clipSeconds,
        frames: clipPlan.frames,
        clipsNeeded: clipPlan.clipsNeeded,
        totalVideoSeconds,
        estPerClipUsd: clipPlan.perClipUsd,
        estPerClipBrl: clipPlan.perClipBrl,
        estClipsTotalUsd: clipPlan.totalClipsUsd,
        estClipsTotalBrl: clipPlan.totalClipsBrl,
        estVideoTotalBrl: clipPlan.estVideoBrl,
        videoBudgetBrl: clipPlan.budgetBrl,
        withinBudget: clipPlan.fits,
        enforceBudget: runtimeCfg.enforceBudget,
        downgraded: false,
        stitchSource: stitch.source,
        stitchFrameUrl: stitch.source === "last_frame_extracted" ? stitch.imageUrl : undefined,
        cutIndex: stitch.cutIndex,
        geometryLock: true,
        debranded: ctx.debrand,
        epicMotion: ctx.epic,
        seed,
        prompt: usedPrompt,
      };
    } else if (action === "submit_music") {
      const engIdx = Number(body.engineIndex || 0);
      const opcoes = extractProductSelectionParams(body, 6);
      const selecaoTrilha = selecionarMelhorTrilha({
        nomeProduto: opcoes.nomeProduto,
        detalhesProduto: opcoes.detalhesProduto,
        categoriaForcada: opcoes.categoriaForcada,
        modeloId: opcoes.modeloPreferido && Number(opcoes.modeloPreferido) >= 1 ? Number(opcoes.modeloPreferido) : null,
        trilhaPreferida: opcoes.trilhaPreferida,
        arquivosJaUsados: opcoes.arquivosTrilhaJaUsados,
      });
      trilhaMeta = selecaoTrilha;

      const usarPromptDoBanco =
        body.useMusicDatabase !== false &&
        (Boolean(body.trilhaPreferida || body.soundtrackStyle || body.nomeProduto || body.productName) ||
          !promptText ||
          promptText.toLowerCase().includes("upbeat energetic commercial background track"));

      const musicCalmNiche = /\b(bebe|baby|recem|sono|dormir|sleep|meditac\w*|relax\w*|aromaterapia|mindful)\b/.test(normalizarTexto(`${body.nomeProduto || ""} ${body.productName || ""} ${body.detalhesProduto || ""}`));
      const finalMusicPrompt = (musicCalmNiche ? "" : "Upbeat, energetic, modern-beat TV commercial track, bright and dynamic from the first second, no slow intro, ") + (usarPromptDoBanco ? selecaoTrilha.lyriaPrompt : promptText);
      const finalMusicNegative = String(
        body.musicNegativePrompt || selecaoTrilha.lyriaNegativePrompt || ""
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
      // BLINDAGEM ANTI-MARCA: remove Invicta, Rolex, Apple, Nike, Dior... antes de narrar
      const brandScan = sanitizeTrademarks(String(body.text || ""), "pt");
      const textClean = expandPtBrUnitsForSpeech(sanitizeCopyClaims(brandScan.text, { specs: body.specsSummary || "" })).slice(0, 800);
      if (!textClean) {
        if (creditCost > 0) await refundUserCredits(env, user.id, creditCost, action, "Texto vazio após remover marcas");
        return jsonResponse({
          error: "O roteiro ficou vazio após remover marcas registradas. Descreva o produto com termos genéricos.",
          refunded: creditCost > 0,
        }, 400);
      }
      ttsMeta = { narrationText: textClean, brandsRemoved: brandScan.removed };

      const voiceIdRaw = String(body.voiceId || body.voice || "").trim();
      const customVoiceId = String(body.customVoiceId || "").trim();
      const gender = String(body.gender || "male").toLowerCase();
      const engIdx = Number(body.engineIndex || 0);
      const reqSpeed = Number(body.speed || 1.14);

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
      let elevenVoice = gender === "female" ? "Aria" : "Roger";
      for (const [k, v] of Object.entries(ELEVEN_MAP)) {
        if (voiceIdRaw.toLowerCase().includes(k)) {
          elevenVoice = v;
          break;
        }
      }
      const miniVoice =
        customVoiceId ||
        MINIMAX_MAP[voiceIdRaw] ||
        (gender === "female" ? "Lively_Girl" : "Deep_Voice_Man");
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
    // v49: token do plano seguro viaja no statusUrl (o frontend o devolve em cada poll)
    const statusUrlOut = fallbackToken ? attachFallbackToken(statusUrl, fallbackToken) : statusUrl;

    return jsonResponse({
      ...upData,
      engine: usedEndpoint,
      statusUrl: statusUrlOut,
      ...(fallbackToken ? { status_url: statusUrlOut, safeFallbackArmed: true } : {}),
      responseUrl,
      ...(directMedia.imageUrl ? { imageUrl: directMedia.imageUrl, image_url: directMedia.imageUrl } : {}),
      ...(directMedia.videoUrl ? { videoUrl: directMedia.videoUrl, video_url: directMedia.videoUrl } : {}),
      ...(directMedia.audioUrl ? { audioUrl: directMedia.audioUrl, audio_url: directMedia.audioUrl } : {}),
      ...(directMedia.url ? { url: directMedia.url } : {}),
      ...(promptMeta ? { promptMeta } : {}),
      ...(trilhaMeta ? { trilhaMeta } : {}),
      ...(sceneMeta ? { sceneMeta } : {}),
      ...(ttsMeta ? { ttsMeta, narrationText: ttsMeta.narrationText } : {}),
      ...(clipMeta ? { clipMeta, clipSeconds: clipMeta.clipSeconds } : {}),
      ...(typeof debit.newBalance === "number" ? { credits: debit.newBalance } : {}),
      charged: creditCost,
    });
  } catch (err) {
    return jsonResponse({ error: "Erro no servidor de geração: " + (err?.message || "erro interno") }, 500);
  }
}