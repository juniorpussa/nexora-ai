/* NEXORA — HIDDEN PROMPT ENGINE (somente backend; NUNCA expor ao frontend/usuário).
 * Constrói o prompt visual cinematográfico 9:16 (UGC comercial) a partir do PNG limpo do produto + dados do anúncio.
 *   Passo A: briefing estruturado (Gemini Flash multimodal COM a imagem PNG quando há GEMINI_API_KEY; senão/falha → fallback determinístico CAUTELOSO por nicho)
 *   Passo B: montagem determinística no molde blindado universal (8 piloto, 10/15/20/30 s, régua fixa de cortes, PROGRESSÃO NARRATIVA sem repetição)
 *   Passo C: validador nota 10 (auto-correção; erro descritivo se não for possível)
 * v9.6 (ordem do proprietário, substitui a v9.5 em cortes/áudio): MUDANÇA DE CENA = corte seco com zoom-in rápido (5–12%) + whoosh curto; TRILHA instrumental forte, envolvente e dinâmica que acompanha cortes e zooms;
 * PROIBIDO qualquer interface de câmera/HUD (ícones, menus, botões, grade, foco, timer, texto deformado). Continuam proibidos whip-pan, borrão e espelhamento artificiais, texto na tela, legenda e narração.
 * v9.5 — UNIVERSAL e PRODUTO-ESTRELA: o produto é o protagonista de todos os planos principais (luz limpa, detalhes nítidos, zoom suave nos acabamentos, rotação leve);
 * cenário e ação coerentes com o USO REAL do produto (nunca cenário aleatório; líquido/recipiente sempre coerente, nunca vazio); CORTES SECOS (sem whoosh, sem whip-pan, sem borrão/espelhamento);
 * ZERO texto na tela, legenda, narração e música (só o som ambiente natural da cena), para a edição posterior.
 * CommonJS. NÃO gera vídeo e NÃO está ligado à rota de produção por si só. A chave vem de process.env / opts.env (o backend carrega o .env; este módulo não lê arquivos).
 * Rede: com chave presente o Gemini é tentado por padrão (prioridade multimodal); passe { allowNetwork: false } para forçar o modo offline (o teste faz isso).
 * GRAMÁTICA dos campos do briefing (o montador depende disso): setting/surface = sintagma nominal COM artigo ("a bright kitchen…"); hook/context/usage/usage2/reaction = verbo na 3ª pessoa
 * ("opens the lid…"); detail/detail2/result = sintagma nominal ("the fabric and stitching…"). withArticle()/verbPhrase()/nounPhrase() normalizam respostas do Gemini. */
"use strict";

/* régua fixa: duração → { cortes, blocos de tempo } */
/* 8 s = PILOTO (1 clipe único do fornecedor, 5 blocos / 5 cortes); 10–30 s = régua oficial (montagem V5 em etapa futura para > clipe único) */
const RULER = { 8: { cuts: 5, blocks: 5 }, 10: { cuts: 10, blocks: 6 }, 15: { cuts: 10, blocks: 7 }, 20: { cuts: 14, blocks: 8 }, 30: { cuts: 18, blocks: 9 } };
/* progressão narrativa dos blocos CENTRAIS (entre o gancho e o hero): cada bloco tem um FOCO distinto */
const PHASES = { 3: ["demo", "detail", "reaction"], 4: ["context", "demo", "detail", "reaction"], 5: ["context", "demo", "detail", "demo2", "reaction"], 6: ["context", "demo", "detail", "demo2", "detail2", "reaction"], 7: ["context", "demo", "detail", "demo2", "detail2", "benefit", "reaction"] };

const ANCHOR_RX = /\b(logo|marca d.?água|watermark)\b/i;
const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
const clip = (s, n) => { s = norm(s); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") : s; };
const stripEnd = (s) => norm(s).replace(/[.;:,\s]+$/, "");
/* normalizadores de gramática (também aplicados às respostas do Gemini) */
const withArticle = (s) => { s = stripEnd(s); if (!s) return s; return /^(a|an|the|his|her|their|some|two|three)\s/i.test(s) ? s : (/^[aeiou]/i.test(s) ? "an " : "a ") + s; };
const verbPhrase = (s) => { s = stripEnd(s).replace(/^(the\s+)?creator\s+/i, "").replace(/^(to)\s+/i, ""); return s.charAt(0).toLowerCase() + s.slice(1); };
const nounPhrase = (s) => { s = stripEnd(s).replace(/^(a\s+)?close[- ]?up (of|on)\s+/i, "").replace(/^(a\s+)?macro (of|on)\s+/i, ""); return s.charAt(0).toLowerCase() + s.slice(1); };
/* áudio: SOMENTE som ambiente natural (foley). Qualquer trecho de música/trilha/batida/narração vindo do briefing é descartado */
const MUSIC_RX = /\b(music|musical|soundtrack|beat|groove|melody|song|pop|rock|edm|electronic|synth|bass|drum|percussion|jingle|narrat\w*|voice|vocal\w*|speech|spoken|talk\w*)\b/i;
const MUSIC = { supplement: "a powerful, immersive, dynamic instrumental motivational trap-electronic soundtrack with heavy bass, driving drums and rising energy", watch: "a powerful, immersive, dynamic instrumental cinematic electronic soundtrack with a confident groove, deep bass and rising tension", pet: "a powerful, immersive, dynamic instrumental feel-good pop soundtrack with bright claps and a bouncy bassline", baby: "a powerful, immersive, dynamic instrumental uplifting pop soundtrack with warm synths and a gentle but driving beat", fragrance: "a powerful, immersive, dynamic instrumental modern pop soundtrack with a glossy beat and sparkling synths", fitnessgear: "a powerful, immersive, dynamic instrumental high-energy electronic workout soundtrack with a pounding kick and rising builds", apparel: "a powerful, immersive, dynamic instrumental street-pop soundtrack with a snappy snare and a deep groove", tech: "a powerful, immersive, dynamic instrumental modern electronic soundtrack with a clean punchy kick and rising synth builds", tools: "a powerful, immersive, dynamic instrumental rock-electronic soundtrack with heavy drums and a driving bassline", food: "a powerful, immersive, dynamic instrumental upbeat funk-pop soundtrack with a groovy bass and crisp percussion", jewelry: "a powerful, immersive, dynamic instrumental elegant electronic-pop soundtrack with a sleek groove and shimmering synths", home: "a powerful, immersive, dynamic instrumental upbeat acoustic-electronic soundtrack with claps and a driving rhythm", generic: "a powerful, immersive, dynamic instrumental modern electronic-pop soundtrack with a punchy kick, deep bass and rising energy" };
const BG = {"supplement":"other people running on treadmills, lifting weights and training on machines","watch":"passersby walking along the street and people chatting at nearby cafe tables","pet":"other pets and owners walking and playing in the background","baby":"family members moving calmly through the background of the room","fragrance":"people getting ready and moving softly in the background","fitnessgear":"other athletes running, stretching and training in the background","apparel":"people browsing racks and walking through the background","tech":"people working and moving around the space in the background","tools":"workers measuring and building in the background of the workshop","food":"people cooking and serving food in the background of the kitchen","jewelry":"people strolling and chatting softly in the background","home":"family members going about their day in the background of the home","generic":"other people going about the natural activities of the setting in the background"};
const FOLEY_DEFAULT = "natural room ambience, the product being handled and soft movement sounds";
function foleyOnly(s) { let t = stripEnd(s).replace(/^(real\s+)?(ambient\s+)?foley( of| sounds?:?)?\s*/i, ""); const parts = t.split(/[;,]\s*/).map((x) => x.trim()).filter((x) => x && !MUSIC_RX.test(x)); return parts.length ? parts.join(", ") : FOLEY_DEFAULT; }

/* ───────── Passo A — fallback determinístico por nicho (cenário/ação do USO REAL; nada sobre rótulo/estampa/formato) ───────── */
const NICHES = [
  { id: "supplement", rx: /creatina|whey|suplement|prote[ií]na|bcaa|pr[ée]-?treino|col[aá]geno|vitamina|termog[eê]nico|hipercal|energ[eé]tico|isot[oô]nico|barra de prote/i, en: "sports supplement / fitness nutrition",
    persona: "Brazilian man in his late 20s, athletic build, short dark hair, relaxed natural smile, fitted gym t-shirt",
    setting: "a bright real gym with natural light, a bench and weights in the background",
    hook: "steps into frame mid-workout, holds the product up next to his face and shakes it once",
    context: "finishes a hard set, wipes his face and walks to the bench where a shaker bottle and a towel are waiting",
    usage: "opens the tub, takes one level scoop of powder and pours it only into the shaker bottle already filled with water, closes the tub lid and shakes the shaker hard", usage2: "keeps the shaker clearly full of the mixed drink and shakes it once more",
    detail: "the scoop of powder pouring only into the shaker bottle, sharp and close", detail2: "the shaker visibly full of the mixed drink, with droplets and swirling liquid",
    result: "the creator drinking from the visibly full shaker after the workout", reaction: "drinks from the visibly full shaker, wipes his forehead and grins at the camera",
    surface: "a gym bench with soft natural light",
    foley: "weights clanking softly, a treadmill humming and distant gym chatter" },
  { id: "watch", rx: /rel[oó]gio|watch|smartwatch|cronograf/i, en: "wristwatch",
    persona: "Brazilian man in his early 30s, trimmed beard, confident casual look, fitted dark polo or rolled-sleeve shirt",
    setting: "a real sunlit city street terrace with a cafe table and natural light",
    hook: "snaps his wrist up into the camera so the watch flashes in the light",
    context: "steps out of a building into the sunlight, rolls up his sleeve and gets ready for the day",
    usage: "fastens the strap on his wrist and checks the time", usage2: "presses a button, adjusts the crown and turns the wrist under the light to show how it moves",
    detail: "the watch on the wrist in tight macro, with light sliding across the case and dial", detail2: "the strap and the clasp while the wrist moves naturally",
    result: "the creator glancing at the watch with a confident look", reaction: "nods confidently and raises the wrist toward the camera",
    surface: "a dark wooden table with soft natural side light",
    foley: "a strap buckle clicking, a button press, a wrist brushing a sleeve" },
  { id: "pet", rx: /\bpet\b|cachorro|c[aã]o\b|gato|coleira|ra[cç][aã]o|petisco|caminha para|arranhador/i, en: "pet products",
    persona: "Brazilian woman in her late 20s, friendly relaxed look, casual clothes, warm smile",
    setting: "a bright real living room with a pet bed, a window and a happy dog or cat nearby",
    hook: "holds the product up toward the camera while the pet looks at it curiously",
    context: "kneels down beside the pet and gets the product ready to use with it",
    usage: "uses the product with the pet in its real way", usage2: "continues the interaction, rewarding or caring for the pet with it",
    detail: "the product in her hands next to the pet, with its material and finish clearly visible", detail2: "the pet interacting naturally with the product",
    result: "the pet calmly enjoying the product", reaction: "laughs softly and pets the animal, then smiles at the camera",
    surface: "a clean wooden floor or low table beside the pet bed in soft daylight",
    foley: "a bag or lid opening, soft paws on the floor, a gentle tap of the product on a surface" },
  { id: "baby", rx: /beb[eê]|infantil|crian[cç]a|mamadeira|fralda|chupeta|carrinho de beb/i, en: "baby and kids",
    persona: "Brazilian mother or father in their early 30s, gentle caring look, casual home clothes, warm smile",
    setting: "a bright, tidy real nursery or living room with soft natural light",
    hook: "lifts the product toward the camera with a gentle, delighted look",
    context: "settles on the sofa or by the crib and gets the product ready for the child's routine",
    usage: "uses the product exactly as intended in the child's daily routine", usage2: "continues with a second clear, safe gesture of real use",
    detail: "the product in the parent's hands, with its soft materials and finish clearly visible", detail2: "the product in use, calm and safe, with a shallow depth of field",
    result: "the calm, content result of the routine", reaction: "smiles tenderly and nods at the camera",
    surface: "a clean white table or changing station in soft window light",
    foley: "a gentle click or zip, soft fabric movement, a soft tap on a surface" },
  { id: "fragrance", rx: /body\s*splash|perfume|col[oô]nia|fragr[aâ]ncia|spray corporal|desodorante|hidratante|creme|[oó]leo|shampoo|condicionador|sabonete|skincare|s[ée]rum|maquiagem|batom|base facial|esmalte|protetor solar/i, en: "beauty / personal care",
    persona: "Brazilian woman in her mid 20s, natural makeup, loose wavy hair, warm genuine smile, light outfit",
    setting: "a bright real bedroom with a vanity, soft natural window light and a plant in the background",
    hook: "lifts the product toward the camera with a quick playful flick and a surprised smile",
    context: "finishes getting ready in front of the mirror and reaches for the product on the shelf",
    usage: "opens the product and applies it lightly", usage2: "applies it on her wrist, neck or skin and enjoys the result up close",
    detail: "the product in her hand while the cap comes off or the nozzle is pressed, with light catching its surface", detail2: "the fine mist or texture as it is applied, with a soft blurred background",
    result: "the creator looking pleased at her skin or at the product", reaction: "smiles at the camera and gives a small happy nod",
    surface: "a white vanity tray beside a small flower in soft window light",
    foley: "a cap popping off, a fine spray or a soft cream press, fabric rustling" },
  { id: "fitnessgear", rx: /halter|el[aá]stico|tapete de yoga|corda de pular|bicicleta|bola de|luva de|caneleira|garrafa t[eê]rmica|squeeze|mochila de treino|esteira|faixa el|colchonete|roda abdominal|kettlebell|barra fixa/i, en: "fitness and sports gear",
    persona: "Brazilian athletic adult in their late 20s, sporty outfit, confident natural smile",
    setting: "a real sunlit park or outdoor track, or a bright home gym, with natural light",
    hook: "snaps the product into frame in mid-movement and holds it toward the camera",
    context: "gets ready for a workout, setting up the product in the exact spot where it is used",
    usage: "uses the product in a real exercise movement", usage2: "continues with a second, different exercise or use of the same product",
    detail: "the product under tension or in motion, with its material and finish sharp and close", detail2: "the product's grip, seams or mechanism in action",
    result: "the creator finishing the set, energized, with the product in hand", reaction: "catches his breath, smiles and nods to the camera",
    surface: "a clean mat or wooden floor in natural light",
    foley: "an exercise movement, controlled breathing, the product tapping the floor or mat" },
  { id: "apparel", rx: /camiseta|cal[çc]a|jeans|vestido|blusa|jaqueta|bermuda|moletom|t[eê]nis|bota|sand[aá]lia|biqu[ií]ni|meia|cueca|saia|short|casaco|chinelo|sapato/i, en: "apparel / fashion",
    persona: "Brazilian young adult with a natural everyday look, easy smile, styled hair, wearing a simple coherent outfit",
    setting: "a real bedroom with a full-length mirror and daylight from a window",
    hook: "whips the item toward the camera and holds it up with an excited look",
    context: "takes the item from a hanger and gets ready to try it out",
    usage: "puts it on and adjusts the fit", usage2: "walks a few steps and turns to show it from the side",
    detail: "the fabric, the stitching and the fit as the creator moves", detail2: "the item in motion, with the fabric flowing naturally as the creator turns",
    result: "the creator checking the fit in the mirror", reaction: "gives a satisfied nod to the camera",
    surface: "a neutral bed with natural window light",
    foley: "fabric swishing, a zipper or buckle, footsteps on the floor" },
  { id: "tech", rx: /fone|bluetooth|carregador|cabo|c[aâ]mera|caixa de som|mouse|teclado|smart|usb|power\s*bank|tablet|capinha|suporte para celular|webcam|microfone|ring light|fonte|adaptador/i, en: "consumer electronics",
    persona: "Brazilian young adult, casual tech-savvy look, natural expression, t-shirt and short hair",
    setting: "a real desk setup next to a window with daylight, a laptop and a notebook in the background",
    hook: "snaps the device into frame with one hand and taps it once",
    context: "sits at the desk and picks the device up to start using it",
    usage: "connects it and switches it on to start using it", usage2: "uses it in a real everyday gesture while moving around",
    detail: "the device in his hands, with its buttons and surface catching the light", detail2: "the device working during use, with an indicator or movement visible",
    result: "the device working smoothly in the creator's hands", reaction: "smiles, impressed, and nods at the camera",
    surface: "a clean desk with a soft daylight edge",
    foley: "a click, a connector plugging in, a soft tap on the desk" },
  { id: "tools", rx: /ferramenta|furadeira|parafus|chave de|alicate|martelo|trena|automotiv|\bcarro\b|\bmoto\b|pneu|lanterna|serra|lixadeira|pistola|mangueira|jardim/i, en: "tools / auto / DIY",
    persona: "Brazilian man in his mid 30s, practical look, work shirt or casual clothes, confident calm expression",
    setting: "a real garage or workshop with a workbench and natural light from an open door",
    hook: "lifts the product into the camera with a firm confident motion",
    context: "gets the work area ready and takes the product in hand for the task",
    usage: "uses the product on a real task for which it is made", usage2: "continues with a second step of the same job",
    detail: "the product's working part and build quality, sharp and close", detail2: "the product in action on the material or surface",
    result: "the clean, finished result of the job", reaction: "inspects the result, nods and looks at the camera satisfied",
    surface: "a sturdy wooden workbench in natural light",
    foley: "a firm click, the tool working on the material, an object set on a workbench" },
  { id: "food", rx: /caf[eé]|\bch[aá]\b|snack|biscoito|chocolate|molho|tempero|suco|refrigerante|cerveja|vinho|granola|mel\b|azeite|doce|bebida/i, en: "food and drink",
    persona: "Brazilian adult in their late 20s, friendly relaxed look, casual home clothes, genuine appetite and smile",
    setting: "a bright real kitchen or dining table with daylight and fresh ingredients around",
    hook: "lifts the product toward the camera with an appetizing, eager smile",
    context: "gets a plate, cup or glass ready on the table for the product",
    usage: "opens the product and serves it properly", usage2: "prepares or pours it so the glass, cup or plate is clearly filled",
    detail: "the texture, color and freshness of the food or drink, sharp and close", detail2: "the serving, with steam, pouring or crumbs adding real motion",
    result: "the creator about to enjoy a full, well-served portion", reaction: "tastes it and reacts with a genuine happy expression",
    surface: "a wooden table with the product and a full serving in soft daylight",
    foley: "a package opening, liquid pouring into a glass, cutlery or a cup set on the table" },
  { id: "jewelry", rx: /colar|brinco|\banel\b|joia|jóia|bolsa|carteira|[oó]culos|\bmochila\b|bon[eé]|cinto|len[cç]o|necessaire/i, en: "fashion accessories / bags / jewelry",
    persona: "Brazilian woman in her late 20s, stylish natural look, light makeup, confident smile",
    setting: "a bright real bedroom or boutique-style corner with a mirror and soft daylight",
    hook: "lifts the accessory toward the camera so the light catches its finish",
    context: "stands in front of the mirror and picks the accessory to complete her outfit",
    usage: "puts it on or loads it and adjusts it carefully", usage2: "moves naturally to show how it sits, opens or closes",
    detail: "the clasp, stitching or finish of the accessory in tight macro, with light sliding across it", detail2: "the accessory worn or carried while the creator moves",
    result: "the creator admiring the complete look in the mirror", reaction: "smiles at the reflection and then at the camera",
    surface: "a light wooden shelf or marble tray in soft window light",
    foley: "a clasp clicking, a zipper or snap closing, soft fabric movement" },
  { id: "home", rx: /panela|frigideira|fritadeira|liquidificador|cozinha|organizador|vela|difusor|lumin[aá]ria|escova|esponja|limpeza|toalha|len[cç]ol|travesseiro|cortina|tapete|garrafa|marmita|pote|faca|copo|aspirador|vassoura/i, en: "home and kitchen",
    persona: "Brazilian adult with a warm friendly look, casual home clothes, natural smile",
    setting: "a real lived-in kitchen or living room with daylight and everyday items around",
    hook: "lifts the product toward the camera with a surprised look",
    context: "walks in facing a small everyday chore and takes the product in hand",
    usage: "starts using it for its real purpose", usage2: "continues the task with a second clear practical gesture",
    detail: "the product at work on the surface being handled", detail2: "the product's finish and movement in the creator's hands during use",
    result: "the finished, clearly improved result of the task", reaction: "smiles, relieved and satisfied, toward the camera",
    surface: "a clean kitchen counter by a window with natural light",
    foley: "a drawer sliding, water running, an object set on a counter" }
];
const GENERIC = { id: "generic", en: "general consumer product",
  persona: "Brazilian adult in their late 20s, natural everyday look, warm genuine smile, casual coherent clothing",
  setting: "a real, bright, lived-in place where this kind of product is naturally used, with natural window light",
  hook: "snaps the product into the frame with one hand and shows it straight to the camera",
  context: "settles into the space and picks the product up to start using it exactly as intended",
  usage: "starts using the product exactly as intended", usage2: "continues with a second clear practical gesture of real use",
  detail: "the product in the creator's hands during use, with light on its surface", detail2: "the product in motion during use, with a shallow depth of field",
  result: "the visible result of using the product", reaction: "reacts naturally with a satisfied smile and a small nod toward the camera",
  surface: "a clean wooden table with soft natural daylight",
  foley: "the product being handled, a light tap on a surface, soft fabric movement" };

/* âncora CAUTELOSA: só usa cores/materiais/formatos citados EXPLICITAMENTE no título/descrição; nunca chuta rótulo, estampa, tampa ou formato */
const KW = [[/vermelh/, "red"], [/azul/, "blue"], [/preto|preta/, "black"], [/branc/, "white"], [/verde/, "green"], [/rosa/, "pink"], [/dourad/, "gold"], [/prateado/, "silver"], [/amarel/, "yellow"], [/roxo|lil[aá]s/, "purple"], [/laranja/, "orange"], [/cinza/, "gray"], [/marrom/, "brown"], [/transparente/, "transparent"],
  [/silicone/, "silicone"], [/\ba[çc]o\b|inox/, "steel"], [/vidro/, "glass"], [/couro/, "leather"], [/madeira/, "wooden"], [/pote/, "tub"], [/frasco/, "bottle"], [/tampa/, "lid"], [/tonneau/, "tonneau-shaped case"], [/pulseira/, "strap"], [/caixa/, "case"], [/spray|v[aá]lvula/, "spray nozzle"]];
function fallbackAnchor(title, description) {
  const t = norm(title + " " + description).toLowerCase(); let found = KW.filter((k) => k[0].test(t)).map((k) => k[1]);
  if (found.indexOf("tonneau-shaped case") >= 0) found = found.filter((x) => x !== "case");
  return clip("the exact product named \"" + norm(title) + "\", exactly as shown in the reference image" + (found.length ? ", with these features mentioned in the listing: " + found.slice(0, 6).join(", ") : "") + "; do not add, change or invent any label, print, text, part or shape that is not visible in the image", 320);
}
function detectNiche(title, description, category) {
  const text = norm([title, category, description].join(" "));
  const byTitle = norm([title, category].join(" "));
  for (let i = 0; i < NICHES.length; i++) if (NICHES[i].rx.test(byTitle)) return NICHES[i]; /* título/categoria têm prioridade sobre a descrição (evita "pote" na descrição virar cozinha) */
  for (let i = 0; i < NICHES.length; i++) if (NICHES[i].rx.test(text)) return NICHES[i];
  return GENERIC;
}
function fallbackBrief(input) {
  const n = detectNiche(input.title, input.description, input.category);
  return { niche: n.en, productVisualAnchor: fallbackAnchor(input.title, input.description), creatorPersona: n.persona, realWorldSetting: n.setting, hookAction: n.hook, contextAction: n.context, usageAction: n.usage, usageAction2: n.usage2, detailShot: n.detail, detailShot2: n.detail2, resultOrBenefitVisual: n.result, reactionAction: n.reaction, heroClosingSurface: n.surface, audioAtmosphere: n.foley, musicStyle: MUSIC[n.id] || MUSIC.generic, backgroundActivity: BG[n.id] || BG.generic, source: "deterministic" };
}

/* ───────── Passo A — Gemini Flash multimodal (PNG + dados), prioridade quando há chave ───────── */
function parseLooseJson(raw) {
  const s = String(raw || "").replace(/```json|```/gi, "").trim(), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (_) { return null; }
}
const REQ = ["niche", "productVisualAnchor", "creatorPersona", "realWorldSetting", "hookAction", "usageAction", "resultOrBenefitVisual", "heroClosingSurface", "audioAtmosphere"];
const OPT = ["contextAction", "usageAction2", "detailShot", "detailShot2", "reactionAction", "musicStyle", "backgroundActivity"];
function bytesToBase64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
async function loadPngBase64(input) {
  let b64 = input.heroPngBase64 && String(input.heroPngBase64).replace(/^data:image\/\w+;base64,/, "");
  const url = input.heroPngUrl || (/^https?:\/\//i.test(String(input.heroPngBase64 || "")) ? input.heroPngBase64 : "");
  if ((!b64 || /^https?:\/\//i.test(b64)) && url && typeof fetch === "function") { try { const r = await fetch(url); b64 = r.ok ? bytesToBase64(new Uint8Array(await r.arrayBuffer())) : ""; } catch (_) { b64 = ""; } } /* sem Buffer: roda no Cloudflare Workers */
  return b64 && !/^https?:\/\//i.test(b64) ? b64 : "";
}
async function geminiBrief(input, env) {
  const key = (env && env.GEMINI_API_KEY) || (typeof process !== "undefined" && process.env && process.env.GEMINI_API_KEY);
  if (!key || typeof fetch !== "function") return null;
  const prompt = "Look at the attached product image together with the listing data and decide what this product REALLY is and where/how it is REALLY used. Return STRICTLY a valid JSON object (no markdown) with these string keys, all in English, concise, no prices, no brand names, no on-screen text. " +
    "UNIVERSAL RULES: the product must be the absolute star of every main shot (high-end commercial product photography look); the scene and actions must match the product's real use (e.g. gym/running/outdoors for fitness items; a coherent real place for electronics, accessories, home, beauty, pets, food, tools, etc.), NEVER a random or unrelated scene; if powder or any content is scooped, it is poured ONLY into the shaker or glass and NEVER back into the original tub, jar or pouch; if anything is drunk, poured or mixed, every glass, bottle or shaker must visibly contain the liquid (never empty); no speech, no text on screen, and NEVER any camera or phone interface, HUD, icons, menus, buttons, grid lines or focus brackets in the image. " +
    "GRAMMAR MATTERS: keys marked VERB must be a verb phrase in 3rd-person present that continues the sentence 'the creator ...' (e.g. 'opens the lid and smells it'); keys marked NOUN must be a noun phrase without a leading 'close-up' (e.g. 'the stitching and the fabric texture'); keys marked PLACE must be a noun phrase with an article (e.g. 'a sunny kitchen with a wooden table'). " +
    "niche (detected category); backgroundActivity (NOUN: other people seen ONLY in the background of the setting doing natural activities of the niche, e.g. other people running on treadmills and lifting weights; they never touch, hold, open or use the product); productVisualAnchor (exact short physical description of the object IN THE IMAGE: color, shape, material, cap/details; NEVER invent brands, labels or text that you cannot see); creatorPersona (realistic Brazilian creator suited to the niche: age, style, natural expression, coherent clothes); realWorldSetting (PLACE: real lit environment where the product is actually used, never a generic black studio); hookAction (VERB: immediate physical action in the first 1.5s holding/showing the product large in frame); contextAction (VERB: preparing/starting to use the product in the setting); usageAction (VERB: first concrete practical demonstration step); usageAction2 (VERB: a DIFFERENT second use step, never a repeat); detailShot (NOUN: close visual proof such as texture, finish, movement or function); detailShot2 (NOUN: another DIFFERENT close detail); resultOrBenefitVisual (NOUN: clear visible result or benefit); reactionAction (VERB: natural approval reaction); heroClosingSurface (PLACE: real coherent surface where the product ends as hero in the last 1.5-2s); audioAtmosphere (exactly 3 real ambient foley sounds of the scene separated by commas; NO music, NO speech); musicStyle (a powerful, immersive, dynamic INSTRUMENTAL soundtrack style that fits this product's niche and drives the cuts and zooms; no lyrics, no vocals).\n" +
    "Product title: " + norm(input.title) + "\nDescription: " + clip(input.description, 700) + "\nCategory: " + norm(input.category);
  const parts = [{ text: prompt }], b64 = await loadPngBase64(input); if (b64) parts.push({ inline_data: { mime_type: "image/png", data: b64 } });
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.7, responseMimeType: "application/json" } }) });
  if (!r.ok) return null; const j = await r.json().catch(() => null);
  const txt = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts.map((p) => p.text || "").join("");
  const o = parseLooseJson(txt); if (!o) return null;
  for (let i = 0; i < REQ.length; i++) if (typeof o[REQ[i]] !== "string" || !o[REQ[i]].trim()) return null;
  const base = fallbackBrief(input), out = { source: b64 ? "gemini+image" : "gemini (sem imagem)" };
  REQ.concat(OPT).forEach((k) => { out[k] = typeof o[k] === "string" && o[k].trim() ? clip(o[k], 260) : base[k]; });
  if (ANCHOR_RX.test(out.productVisualAnchor)) return null; return out;
}
/* gramática e áudio garantidos independentemente da origem do briefing (Gemini ou determinístico) */
function normalizeBrief(B) {
  const o = Object.assign({}, B);
  ["realWorldSetting", "heroClosingSurface"].forEach((k) => { o[k] = withArticle(o[k]); });
  ["hookAction", "contextAction", "usageAction", "usageAction2", "reactionAction"].forEach((k) => { o[k] = verbPhrase(o[k]); });
  ["detailShot", "detailShot2", "resultOrBenefitVisual"].forEach((k) => { o[k] = nounPhrase(o[k]); });
  o.backgroundActivity = stripEnd(o.backgroundActivity || BG.generic); if (/\b(holds?|holding|opens?|pours?|drinks?|uses?|using|picks?|grabs?|touch\w*)\b/i.test(o.backgroundActivity)) o.backgroundActivity = BG.generic;
  o.productVisualAnchor = stripEnd(o.productVisualAnchor); o.creatorPersona = stripEnd(o.creatorPersona); o.audioAtmosphere = foleyOnly(o.audioAtmosphere); o.musicStyle = clip(stripEnd(o.musicStyle || MUSIC.generic).replace(/\b(lyrics|vocals?|singing|sung|rap(?:ping)?)\b/gi, "").replace(/\s{2,}/g, " "), 200) || MUSIC.generic; if (!/instrumental/i.test(o.musicStyle)) o.musicStyle = "an instrumental " + o.musicStyle.replace(/^(a|an)\s+/i, ""); return o;
}

/* ───────── Passo B — montagem determinística com progressão narrativa ───────── */
function timeline(d) {
  const R = RULER[d], hero = d === 10 ? 1.5 : 2.0, hook = 1.5, mid = d - hook - hero, n = R.blocks - 2, b = [0, hook];
  for (let i = 1; i <= n; i++) b.push(i === n ? d - hero : Math.round((hook + (mid * i) / n) * 2) / 2);
  b.push(d); return b;
}
const T = (x) => Number(x).toFixed(1) + "s";
/* cortes extras por bloco central (soma = cortes − blocos); demo/detalhe recebem primeiro */
function allocateExtra(R) {
  if (R.cuts === 10 && R.blocks === 6) return [0, 1, 1, 1, 0, 1]; /* 10 s: abertura 1 + contexto 2 + demo 2 + detalhe 2 + atmosfera 1 + fecho 2 = 10 */
  const extra = R.cuts - R.blocks, a = new Array(R.blocks).fill(0), ph = PHASES[R.blocks - 2], pref = [];
  ph.forEach((p, i) => { if (/demo|detail/.test(p)) pref.push(i + 1); }); ph.forEach((p, i) => { if (pref.indexOf(i + 1) < 0) pref.push(i + 1); });
  for (let i = 0; i < extra; i++) a[pref[i % pref.length]]++; return a;
}
/* cada foco tem frase principal própria e 3 sub-planos DISTINTOS; todos os cortes são SECOS (nada de whip-pan/whoosh/borrão); o produto é sempre o protagonista */
const SUBS = {
  context: ["a wide establishing shot of the whole place with the product in the foreground and people far behind it", "a quick cutaway of people in the background activity of the setting, in motion, with no contact with the product", "a low-angle shot of the product standing tall on a real surface of the setting with a dramatic beam of light"],
  demo: ["a medium shot of the product rotating slowly with a fast dynamic zoom in", "a dramatic angled close shot of the label side, text kept crisp and undistorted, with a rim light", "a low-angle shot of the product on a real surface of the niche as the camera advances"],
  detail: ["an extreme macro of the surface and the finish with a smooth slow zoom", "the product on a pedestal with soft drifting smoke and a sharp edge light, shape unchanged", "a macro of the edges and construction details as the product keeps turning"],
  demo2: ["a medium shot of the product turning to reveal another side with a dynamic dolly", "an overhead shot of the product rotating on its surface", "the product with water droplets and gentle ripples on a wet surface under a bold light, shape unchanged"],
  detail2: ["a macro with a shallow depth of field and a gentle rotation of the product", "a focus pull from one detail to another on the product", "a slow smooth push-in on the finest detail"],
  benefit: ["a clear shot of a sweep of commercial light gliding across the product", "the product with a bold rim light carving its shape", "a steady close shot of the product glowing under studio light"],
  reaction: ["a medium shot of the product sharp in the foreground with the background activity moving", "a quick cutaway of people training or moving in the setting, in motion, with no contact with the product", "a steady shot of the product still rotating gently in the foreground with a soft glow"]
};
function phaseText(p, B) {
  const main = { context: "Setting context: " + B.realWorldSetting + " with " + B.backgroundActivity + ", the product standing sharp in the foreground on a real surface as the camera advances toward it", demo: "Dynamic product showcase: the product rotates slowly and continuously in the center of the frame while the camera advances with fast dynamic zooms, razor-sharp focus and striking studio-quality commercial lighting suited to this niche", detail: "Product close-up, with a smooth slow zoom on the product's surface, edges and finish, with a gentle elegant rotation of the product", demo2: "Second showcase angle: the product keeps turning in a smooth continuous rotation to reveal another side while the camera pushes in and out in a dynamic dolly", detail2: "Second product close-up, with a slow zoom on the finest details of the product under a shallow depth of field and sharp edge lighting", benefit: "Premium light moment: a striking sweep of commercial light glides across the product while it rotates, making its quality and presence unmistakable", reaction: "Living atmosphere: " + B.backgroundActivity + " moving naturally behind the product, which stays sharp and center-stage and keeps rotating slowly" }[p];
  return { main: main, subs: SUBS[p] };
}
const NO_TRANSITIONS = "no whip-pan, no blur, no mirrored transitions";
const SCENE_FX = "every scene change is a hard cut punched with a fast dynamic zoom-in of about 5-12% over 0.1-0.3 seconds and a very loud, clean, razor-sharp, cutting whoosh";
const NO_MIRROR = "no mirror effect, no kaleidoscope, no mosaic, no split-screen, no duplicated or repeated product, person or scene in any shot or transition";
const NO_REFLECT = "every cut and camera move shows one single full-frame image: no mirrored or reflected edges, no side or top duplication of the picture, no frame overlap, no ghosting, no double exposure and no edge stretching";
const NO_BACKFLOW = "when powder or any content is scooped, measured or prepared, it is poured only into the shaker, glass or preparation container, never poured or returned into the original tub, jar, pouch or packaging";
const NO_SYMMETRY = "natural asymmetric composition of a real environment in every shot: no symmetrical, mirrored or reflected background, walls, floor or ceiling, no twin halves and no kaleidoscopic or tiled patterns, always off-center organic framing";
const NO_HUD = "no camera or phone interface, no HUD, no icons, no menus, no buttons, no grid lines, no focus brackets, no recording indicators, no distorted screen text";
function assemble(B0, d) {
  const B = normalizeBrief(B0), R = RULER[d], b = timeline(d), alloc = allocateExtra(R), last = R.blocks - 1, phases = PHASES[R.blocks - 2], lines = [];
  const open = "Vertical 9:16 high-energy commercial UGC video, " + d + " seconds total, shot as vertical commercial footage with natural lighting and crisp contrast, with a clean frame and no camera interface, matching the exact product from the reference image (" + B.productVisualAnchor + "). Product-first direction: the product is the absolute star of every main shot, rotating smoothly and continuously as the camera advances with dynamic zooms, in a high-end commercial product photography look with clean soft light, gentle rim light, razor-sharp details and a rigid, unchanging shape. Fast-paced, high-energy commercial editing with " + R.cuts + " dynamic cuts, hard cuts only (" + NO_TRANSITIONS + "; " + NO_MIRROR + "; " + NO_REFLECT + "; " + NO_SYMMETRY + "): " + SCENE_FX + ", a powerful dynamic soundtrack follows the rhythm of the cuts and zooms, a constant fast rhythm of short cuts of about 1 second each (never one slow or static shot), and quick camera push-ins inside each shot. High visual diversity: every shot changes angle, scene and lighting effect around the real product (angled label close, real surface of the niche, dramatic light, soft smoke, water ripples or a pedestal) without ever altering the label or the shape of the product:";
  for (let i = 0; i < R.blocks; i++) {
    const t = "[" + T(b[i]) + "-" + T(b[i + 1]) + "]"; let body;
    if (i === 0) body = "Opening product close-up: a clean, razor-sharp commercial view of the product alone in frame from the very first frame, under soft studio light with gentle rim light, with a smooth slow zoom-in; no face and no selfie framing in this opening shot, and any people appear later only as background context figures";
    else if (i === last) body = "Hero close: the product returns in a fresh angle on " + B.heroClosingSurface + ", sharp and centered in the upper-middle safe area with a soft contact shadow and clean empty space around it for the call-to-action" + (alloc[i] ? "; " + (alloc[i] + 1) + " quick cuts in this block: cut 1 is a fast push-in from a low three-quarter angle with a warm rim light from one side, cut 2 is a final higher angle with a cool backlight and a gentle light sweep across the finish, in a natural off-center composition different from every earlier shot" : "");
    else {
      const x = phaseText(phases[i - 1], B), n = alloc[i];
      body = x.main + (n ? "; " + (n + 1) + " quick cuts in this block: cut 1 is " + x.subs[0] + ", cut 2 is " + x.subs[1] + (n >= 2 ? ", and cut 3 is " + x.subs[2] : "") : "; a single quick shot with a fast zoom");
    }
    lines.push(t + " " + body + ".");
  }
  const audio = "Audio: " + B.musicStyle + ", driving the rhythm of every cut and zoom and building energy toward the hero close, with a very loud, clean, razor-sharp, cutting whoosh sound effect on every scene change and a distinctly marked, sharp whoosh right at the cut out of the opening product shot (around 1.5 seconds), and the natural ambient sounds of the scene (" + B.audioAtmosphere + "); no narration, no voice, no lyrics.";
  const rules = "STRICT RULES: People appear only as background or context figures doing natural activities of the setting and never hold, open, pour or interact with the product, the product always rests on a real surface with a soft contact shadow or rotates in place with no floating objects and no broken physics, no spoken words, no lip-sync talking, no subtitles, no on-screen text, no overlaid captions or titles, " + NO_HUD + ", no prices, no watermarks, no extra logos, " + NO_MIRROR + ", " + NO_REFLECT + ", " + NO_SYMMETRY + ", " + NO_BACKFLOW + ", hard cuts only, any glass, bottle or shaker in use visibly contains its liquid and is never empty, keep the product 100% visually consistent with the reference image (rigid object, same shape, colors and component count, no morphing).";
  return [open].concat(lines, [audio, rules, "Timeline lock: total runtime [0.0s-" + d + ".0s]"]).join("\n");
}

/* ───────── Passo C — validador nota 10 ───────── */
const STOP = new Set("the a an and or of to in on at with as is it its his her their from by for into while this that then".split(" "));
const words = (s) => new Set(norm(s).toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jaccard = (a, b) => { let i = 0; a.forEach((w) => { if (b.has(w)) i++; }); return i / (a.size + b.size - i || 1); };
const GRAMMAR_BAD = [[/\b(close-?up|macro)\b[^;.]{0,40}\bclose-?up\b/i, "expressão 'close-up' repetida"], [/\b(\w{3,})\s+\1\b/i, "palavra duplicada em sequência"], [/(?<!\b(?:it|them)\s)(?<![\w-])(on|of|in|with|and|to|the|a|an)\s*[;.]/i, "frase terminada em preposição/artigo"], [/\(\s*\)|\s,|,,|;;|\.\./, "pontuação quebrada"], [/\bthe creator the creator\b/i, "'the creator' duplicado"]];
const FORBIDDEN_EDIT = /\b(whip-?\s?pan|crossfade|cross-?dissolve|dissolve|mirror(?:ed|ing)?\s+(?:transition|effect|flip|cut|clone)|kaleidoscope|motion blur|spin transition|glitch|flash transition)\b/i; /* "mirror" como objeto de cena (espelho do quarto) é permitido; só o EFEITO de espelhamento é proibido */
function validateHiddenPrompt(prompt, durationSec) {
  const p = String(prompt || ""), d = Number(durationSec), fails = [];
  if (!/Vertical 9:16/.test(p)) fails.push("falta 'Vertical 9:16'");
  if (!/background or context figures/.test(p) || !/never hold, open, pour or interact with the product/.test(p)) fails.push("falta a regra: pessoas só no contexto/fundo, sem interagir com o produto");
  if (!/very loud, clean, razor-sharp, cutting whoosh/.test(p) || !/rotates? slowly|rotating smoothly and continuously/.test(p)) fails.push("falta whoosh alto ou rotação contínua do produto");
  if (!/reference image/i.test(p)) fails.push("falta 'reference image'");
  if (!/no spoken words, no lip-sync talking, no subtitles, no on-screen text/.test(p)) fails.push("falta a trava completa 'no spoken words, no lip-sync talking, no subtitles, no on-screen text'");
  if (!p.endsWith(d + ".0s]")) fails.push("não termina exatamente em '" + d + ".0s]'");
  if (!/powerful, immersive, dynamic/.test(p) || !/instrumental/.test(p) || !/no narration, no voice, no lyrics/.test(p)) fails.push("falta a trilha instrumental forte/dinâmica (sem narração/voz/letra)");
  if (!/whoosh sound effect on every scene change/.test(p) || p.indexOf(SCENE_FX) < 0 || !/fast dynamic zoom-in/.test(p)) fails.push("falta zoom rápido + whoosh em cada mudança de cena");
  if (p.indexOf(NO_HUD) < 0) fails.push("falta a trava anti-interface de câmera/HUD");
  if (/\b(smartphone camera|phone camera|camera app|viewfinder|recording (?:icon|indicator|dot)|REC\b)\b/i.test(p.split(NO_HUD).join(" ").replace(/smartphone-style/gi, ""))) fails.push("termo de interface de câmera no prompt");
  if (!/hard cuts only/.test(p) || p.indexOf(NO_TRANSITIONS) < 0) fails.push("falta a trava de cortes secos (sem whip-pan/borrão/espelhamento)");
  if (p.indexOf(NO_MIRROR) < 0) fails.push("falta a trava anti-espelho/mosaico/duplicação");
  if (p.indexOf(NO_REFLECT) < 0) fails.push("falta a trava contra borda espelhada/duplicação lateral-superior/sobreposição de quadro nos cortes");
  if (p.indexOf(NO_BACKFLOW) < 0) fails.push("falta a trava de despejo: conteúdo só no copo/coqueteleira, nunca de volta na embalagem");
  if (/\b(?:back|returns?|returning)\s+(?:in)?to\s+the\s+(?:tub|jar|pouch|sachet|container|packaging)\b/i.test(p.split(NO_BACKFLOW).join(" "))) fails.push("ação de devolver o conteúdo para a embalagem");
  if (!/distinctly marked, sharp whoosh right at the cut out of the opening product shot/.test(p)) fails.push("falta o whoosh marcado na saída da abertura");
  if (!/short cuts of about 1 second each/.test(p) || !/High visual diversity/.test(p)) fails.push("falta o ritmo rápido de cortes curtos e a diversidade visual de ângulos/cenários/efeitos");
  if (d === 10 && /one continuous/.test(p)) fails.push("plano único/lento em vídeo curto (todo bloco deve ter vários cortes)");
  if (p.indexOf(NO_SYMMETRY) < 0) fails.push("falta a trava de composição assimétrica/natural (sem simetria artificial ou fundo/teto espelhado)");
  if (!/Hero close: the product returns in a fresh angle/.test(p) || (d === 10 && !/Hero close:[^\n]*2 quick cuts/.test(p))) fails.push("fecho estático/repetido: o hero final deve voltar em ângulo novo e, em 10 s, com 2 cortes variados");
  if (!/Opening product close-up/.test(p) || !/no face and no selfie framing/.test(p)) fails.push("falta a abertura 100% no produto (close comercial, sem rosto/selfie)");
  const edit = p.split(NO_TRANSITIONS).join(" ").split(NO_MIRROR).join(" ").split(NO_REFLECT).join(" ").split(NO_SYMMETRY).join(" "), fe = edit.match(FORBIDDEN_EDIT); if (fe) fails.push("efeito de transição proibido no prompt: “" + fe[0] + "”");
  if (!/absolute star of every main shot/i.test(p)) fails.push("falta a diretriz produto-estrela");
  GRAMMAR_BAD.forEach((g) => { const m = p.match(g[0]); if (m) fails.push(g[1] + ": “" + m[0] + "”"); });
  const R = RULER[d];
  if (R) {
    const body = p.split("\n").filter((l) => /^\[\d/.test(l)); if (body.length !== R.blocks) fails.push("blocos de tempo = " + body.length + ", esperado " + R.blocks);
    if (!new RegExp("with " + R.cuts + " dynamic cuts").test(p)) fails.push("régua de cortes diferente de " + R.cuts);
    const texts = body.map((l) => l.replace(/^\[[^\]]+\]\s*/, "")), foci = texts.map((t) => t.split(/[:;,]/)[0]);
    if (new Set(foci).size !== foci.length) fails.push("blocos com o mesmo foco repetido");
    /* variação REAL de conteúdo: o corpo do bloco (sem o rótulo inicial) não pode se parecer com o de outro bloco central */
    const core = texts.map((t) => words(t.replace(/^[^:]*:\s*/, "").split(/;\s*\d+ quick cuts|;\s*a single quick shot/)[0])), mid = [];
    for (let i = 1; i < core.length - 1; i++) mid.push(i);
    for (let a = 0; a < mid.length; a++) for (let c = a + 1; c < mid.length; c++) { const j = jaccard(core[mid[a]], core[mid[c]]); if (j > 0.5) fails.push("blocos " + (mid[a] + 1) + " e " + (mid[c] + 1) + " com conteúdo semelhante (" + Math.round(j * 100) + "%)"); }
    /* cortes extras: cada descrição de corte é única em todo o prompt */
    const cuts = []; body.forEach((l) => { const m = l.match(/cut 1 is (.*?), cut 2 is (.*?)(?:, and cut 3 is (.*?))?\.$/); if (m) m.slice(1).filter(Boolean).forEach((c) => cuts.push(c)); });
    if (new Set(cuts).size !== cuts.length) fails.push("cortes extras repetidos entre blocos");
  }
  return { ok: fails.length === 0, fails: fails };
}

/* ───────── API ───────── */
async function buildHiddenVideoPrompt(input, opts) {
  input = input || {}; opts = opts || {};
  const d = Number(input.durationSec); if (!RULER[d]) throw new Error("durationSec inválido (" + input.durationSec + "): use 8 (piloto), 10, 15, 20 ou 30");
  if (!norm(input.title)) throw new Error("title é obrigatório");
  let brief = null, tried = false;
  if (opts.allowNetwork !== false) { tried = true; try { brief = await geminiBrief(input, opts.env); } catch (_) { brief = null; } }
  if (!brief) { brief = fallbackBrief(input); if (tried) brief.source = "deterministic (sem chave Gemini ou chamada visual falhou)"; }
  let prompt = assemble(brief, d), v = validateHiddenPrompt(prompt, d);
  if (!v.ok && !/^deterministic/.test(brief.source)) { brief = fallbackBrief(input); prompt = assemble(brief, d); v = validateHiddenPrompt(prompt, d); } /* auto-correção: briefing do Gemini reprovado ⇒ determinístico */
  if (!v.ok) throw new Error("Prompt oculto reprovado na validação: " + v.fails.join("; "));
  return { prompt: prompt, meta: { durationSec: d, cuts: RULER[d].cuts, timeBlocks: RULER[d].blocks, briefSource: brief.source, niche: brief.niche, brief: brief }, validated: true };
}

module.exports = { buildHiddenVideoPrompt, validateHiddenPrompt, RULER, PHASES, NICHES, GENERIC, fallbackBrief, detectNiche, normalizeBrief, timeline, allocateExtra };
