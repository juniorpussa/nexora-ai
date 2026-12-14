/* NEXORA — HIDDEN PROMPT ENGINE (somente backend; NUNCA expor ao frontend/usuário).
 * Constrói o prompt visual cinematográfico 9:16 (UGC comercial) a partir do PNG limpo do produto + dados do anúncio.
 *   Passo A: briefing estruturado (Gemini Flash multimodal COM a imagem PNG quando há GEMINI_API_KEY; senão/falha → fallback determinístico CAUTELOSO)
 *   Passo B: montagem determinística no molde blindado universal (10/15/20/30 s, régua fixa de cortes, PROGRESSÃO NARRATIVA sem repetição)
 *   Passo C: validador nota 10 (auto-correção; erro descritivo se não for possível)
 * CommonJS. NÃO gera vídeo e NÃO está ligado à rota de produção. A chave vem de process.env / opts.env (o backend carrega o .env; este módulo não lê arquivos).
 * Rede: com chave presente o Gemini é tentado por padrão (prioridade multimodal); passe { allowNetwork: false } para forçar o modo offline (o teste faz isso).
 * GRAMÁTICA dos campos do briefing (o montador depende disso): setting/surface = sintagma nominal COM artigo ("a bright kitchen…"); hook/context/usage/usage2/reaction = verbo na 3ª pessoa
 * ("opens the lid…"); detail/detail2/result = sintagma nominal ("the fabric and stitching…"). withArticle()/verbPhrase() normalizam respostas do Gemini. */
"use strict";

/* régua fixa: duração → { cortes, blocos de tempo } */
/* 8 s = PILOTO (Etapa 2: 1 clipe único do fornecedor, 5 blocos / 5 cortes); 10–30 s = régua oficial (montagem V5 em etapa futura) */
const RULER = { 8: { cuts: 5, blocks: 5 }, 10: { cuts: 7, blocks: 6 }, 15: { cuts: 10, blocks: 7 }, 20: { cuts: 14, blocks: 8 }, 30: { cuts: 18, blocks: 9 } };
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

/* ───────── Passo A — fallback determinístico por nicho (ações genéricas do USO; nada sobre rótulo/estampa/formato) ───────── */
const NICHES = [
  { id: "supplement", rx: /creatina|whey|suplement|prote[ií]na|bcaa|pr[ée]-?treino|col[aá]geno|vitamina|termog[eê]nico|hipercal/i, en: "sports supplement",
    persona: "Brazilian man in his late 20s, athletic build, short dark hair, relaxed natural smile, fitted gym t-shirt and cap",
    setting: "a bright real home kitchen with daylight from a window, a shaker and a glass of water on the counter",
    hook: "abruptly pulls the product into frame with one hand and shakes it once toward the camera",
    context: "puts the shaker bottle and a glass of water on the counter and gets the product ready for his pre-workout routine",
    usage: "opens the product and measures a portion into the shaker bottle", usage2: "adds water, closes the shaker and shakes it hard",
    detail: "the opened product in his hand and the portion being measured, sharp and close", detail2: "the mixture swirling inside the transparent shaker, with droplets and motion visible",
    result: "the creator taking a long satisfied drink", reaction: "flexes lightly and grins at the camera with a satisfied nod",
    surface: "a light wooden kitchen counter with soft daylight from a window",
    audio: "energetic modern gym-pop beat with punchy bass; real foley of a lid twisting open, a scoop tapping a container, water and ice splashing in a shaker" },
  { id: "watch", rx: /rel[oó]gio|watch|smartwatch|pulseira|cronograf/i, en: "wristwatch",
    persona: "Brazilian man in his early 30s, trimmed beard, confident casual look, fitted dark polo or rolled-sleeve shirt",
    setting: "a real sunlit city street terrace with a cafe table and natural light",
    hook: "snaps his wrist up into the camera so the watch flashes in the light",
    context: "steps out of a building into the sunlight, rolls up his sleeve and gets ready for the day",
    usage: "fastens the strap on his wrist and checks the time", usage2: "presses a button, adjusts the crown and turns the wrist under the light to show how it moves",
    detail: "the watch on the wrist in tight macro, with light sliding across the case and dial", detail2: "the strap and the clasp while the wrist moves naturally",
    result: "the creator glancing at the watch with a confident look", reaction: "nods confidently and raises the wrist toward the camera",
    surface: "a dark wooden table with soft natural side light",
    audio: "confident upbeat electronic groove with crisp percussion; real foley of a strap buckle clicking, a button press, a wrist brushing a sleeve" },
  { id: "fragrance", rx: /body\s*splash|perfume|col[oô]nia|fragr[aâ]ncia|spray corporal|desodorante|hidratante|creme|[oó]leo|shampoo|condicionador|sabonete|skincare|s[ée]rum/i, en: "personal care / fragrance",
    persona: "Brazilian woman in her mid 20s, natural makeup, loose wavy hair, warm genuine smile, light summer outfit",
    setting: "a bright real bedroom with a vanity, soft natural window light and a plant in the background",
    hook: "lifts the product toward the camera with a quick playful flick and a surprised smile",
    context: "finishes getting ready in front of the mirror and reaches for the product on the shelf",
    usage: "opens the product and applies it lightly", usage2: "applies it on her wrist and neck and smells it with her eyes closed",
    detail: "the product in her hand while the cap comes off or the nozzle is pressed, with light catching its surface", detail2: "the fine mist or texture as it is applied, with a soft blurred background",
    result: "the creator opening her eyes with a delighted look", reaction: "smiles at the camera and gives a small happy nod",
    surface: "a white vanity tray beside a small flower in soft window light",
    audio: "bright feel-good pop beat with light claps; real foley of a cap popping off, a fine spray mist, fabric rustling" },
  { id: "apparel", rx: /camiseta|cal[çc]a|jeans|vestido|blusa|jaqueta|bermuda|moletom|t[eê]nis|bota|sand[aá]lia|bolsa|mochila|biqu[ií]ni/i, en: "apparel / fashion",
    persona: "Brazilian young adult with a natural everyday look, easy smile, styled hair, wearing a simple coherent outfit",
    setting: "a real bedroom with a full-length mirror and daylight from a window",
    hook: "whips the item toward the camera and holds it up with an excited look",
    context: "takes the item from a hanger and gets ready to try it out",
    usage: "puts it on and adjusts the fit", usage2: "walks a few steps and turns to show it from the side",
    detail: "the fabric, the stitching and the fit as the creator moves", detail2: "the item in motion, with the fabric flowing naturally as the creator turns",
    result: "the creator checking the fit in the mirror", reaction: "gives a satisfied nod to the camera",
    surface: "a neutral bed with natural window light",
    audio: "upbeat street-pop beat with a snappy snare; real foley of fabric swishing, a zipper, footsteps" },
  { id: "tech", rx: /fone|bluetooth|carregador|cabo|c[aâ]mera|caixa de som|mouse|teclado|smart|usb|power\s*bank|tablet/i, en: "consumer electronics",
    persona: "Brazilian young adult, casual tech-savvy look, natural expression, t-shirt and short hair",
    setting: "a real desk setup next to a window with daylight, a laptop and a notebook in the background",
    hook: "snaps the device into frame with one hand and taps it once",
    context: "sits at the desk and picks the device up to start using it",
    usage: "connects it and switches it on to start using it", usage2: "uses it in a real everyday gesture while moving around",
    detail: "the device in his hands, with its buttons and surface catching the light", detail2: "the device working during use, with an indicator or movement visible",
    result: "the device working smoothly in the creator's hands", reaction: "smiles, impressed, and nods at the camera",
    surface: "a clean desk with a soft daylight edge",
    audio: "modern upbeat electronic beat with a clean kick; real foley of a click, a connector plugging in, a soft tap on the desk" },
  { id: "home", rx: /panela|frigideira|fritadeira|liquidificador|cozinha|organizador|vela|difusor|lumin[aá]ria|escova|esponja|limpeza|toalha|len[cç]ol/i, en: "home and kitchen",
    persona: "Brazilian adult with a warm friendly look, casual home clothes, natural smile",
    setting: "a real lived-in kitchen with daylight and everyday items around",
    hook: "lifts the product toward the camera with a surprised look",
    context: "walks in facing a small everyday chore and takes the product in hand",
    usage: "starts using it for its real purpose", usage2: "continues the task with a second clear practical gesture",
    detail: "the product at work on the surface being handled", detail2: "the product's finish and movement in the creator's hands during use",
    result: "the finished, clearly improved result of the task", reaction: "smiles, relieved and satisfied, toward the camera",
    surface: "a clean kitchen counter by a window with natural light",
    audio: "cheerful upbeat acoustic-pop beat with claps; real foley of a drawer sliding, water running, an object set on a counter" }
];
const GENERIC = { id: "generic", en: "general consumer product",
  persona: "Brazilian adult in their late 20s, natural everyday look, warm genuine smile, casual coherent clothing",
  setting: "a real, bright, lived-in room with natural window light and everyday items in the background",
  hook: "snaps the product into the frame with one hand and shows it straight to the camera",
  context: "settles into the space and picks the product up to start using it",
  usage: "starts using the product exactly as intended", usage2: "continues with a second clear practical gesture of real use",
  detail: "the product in the creator's hands during use, with light on its surface", detail2: "the product in motion during use, with a shallow depth of field",
  result: "the visible result of using the product", reaction: "reacts naturally with a satisfied smile and a small nod toward the camera",
  surface: "a clean wooden table with soft natural daylight",
  audio: "energetic modern feel-good beat with a punchy kick; real foley of the product being handled, a light tap on a surface, fabric movement" };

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
  for (let i = 0; i < NICHES.length; i++) if (NICHES[i].rx.test(text)) return NICHES[i];
  return GENERIC;
}
function fallbackBrief(input) {
  const n = detectNiche(input.title, input.description, input.category);
  return { niche: n.en, productVisualAnchor: fallbackAnchor(input.title, input.description), creatorPersona: n.persona, realWorldSetting: n.setting, hookAction: n.hook, contextAction: n.context, usageAction: n.usage, usageAction2: n.usage2, detailShot: n.detail, detailShot2: n.detail2, resultOrBenefitVisual: n.result, reactionAction: n.reaction, heroClosingSurface: n.surface, audioAtmosphere: n.audio, source: "deterministic" };
}

/* ───────── Passo A — Gemini Flash multimodal (PNG + dados), prioridade quando há chave ───────── */
function parseLooseJson(raw) {
  const s = String(raw || "").replace(/```json|```/gi, "").trim(), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (_) { return null; }
}
const REQ = ["niche", "productVisualAnchor", "creatorPersona", "realWorldSetting", "hookAction", "usageAction", "resultOrBenefitVisual", "heroClosingSurface", "audioAtmosphere"];
const OPT = ["contextAction", "usageAction2", "detailShot", "detailShot2", "reactionAction"];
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
  const prompt = "Look at the attached product image (if present) together with the listing data. Return STRICTLY a valid JSON object (no markdown) with these string keys, all in English, concise, no prices, no brand names, no on-screen text. GRAMMAR MATTERS: keys marked VERB must be a verb phrase in 3rd-person present that continues the sentence 'the creator ...' (e.g. 'opens the lid and smells it'); keys marked NOUN must be a noun phrase without a leading 'close-up' (e.g. 'the stitching and the fabric texture'); keys marked PLACE must be a noun phrase with an article (e.g. 'a sunny kitchen with a wooden table'). " +
    "niche (detected category); productVisualAnchor (exact short physical description of the object IN THE IMAGE: color, shape, material, cap/details; NEVER invent brands, labels or text that you cannot see); creatorPersona (realistic Brazilian creator suited to the niche: age, style, natural expression, coherent clothes); realWorldSetting (PLACE: real lit environment, never a generic black studio); hookAction (VERB: immediate physical action in the first 1.5s holding/showing the product); contextAction (VERB: preparing/starting to use the product in the setting); usageAction (VERB: first concrete practical demonstration step); usageAction2 (VERB: a DIFFERENT second use step, never a repeat); detailShot (NOUN: close visual proof such as texture, finish, movement or function); detailShot2 (NOUN: another DIFFERENT close detail); resultOrBenefitVisual (NOUN: clear visible result or benefit); reactionAction (VERB: natural approval reaction); heroClosingSurface (PLACE: real coherent surface where the product ends as hero in the last 1.5-2s); audioAtmosphere (energetic soundtrack style + 3 real ambient foley sounds, no speech).\n" +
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
/* gramática garantida independentemente da origem do briefing (Gemini ou determinístico) */
function normalizeBrief(B) {
  const o = Object.assign({}, B);
  ["realWorldSetting", "heroClosingSurface"].forEach((k) => { o[k] = withArticle(o[k]); });
  ["hookAction", "contextAction", "usageAction", "usageAction2", "reactionAction"].forEach((k) => { o[k] = verbPhrase(o[k]); });
  ["detailShot", "detailShot2", "resultOrBenefitVisual"].forEach((k) => { o[k] = nounPhrase(o[k]); });
  o.productVisualAnchor = stripEnd(o.productVisualAnchor); o.creatorPersona = stripEnd(o.creatorPersona); o.audioAtmosphere = stripEnd(o.audioAtmosphere); return o;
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
  const extra = R.cuts - R.blocks, a = new Array(R.blocks).fill(0), ph = PHASES[R.blocks - 2], pref = [];
  ph.forEach((p, i) => { if (/demo|detail/.test(p)) pref.push(i + 1); }); ph.forEach((p, i) => { if (pref.indexOf(i + 1) < 0) pref.push(i + 1); });
  for (let i = 0; i < extra; i++) a[pref[i % pref.length]]++; return a;
}
/* cada foco tem frase principal própria e 3 sub-planos DISTINTOS (cortes extras nunca repetem a ação em outro ângulo) */
const SUBS = {
  context: ["a wide establishing shot of the whole room", "a tight shot of the hands reaching for the product", "a quick whip-pan from the room to the creator's face"],
  demo: ["a medium shot of the whole action", "a tight shot of the hands performing the key step", "a low-angle shot as the creator leans toward the camera"],
  detail: ["an extreme macro of the surface and the finish", "a macro of the part that does the work", "a slow rack focus from the product to the creator's smile"],
  demo2: ["a medium shot of the second step from the opposite side", "an overhead shot of the hands finishing the step", "a handheld follow shot as the creator moves"],
  detail2: ["a macro with a shallow depth of field", "a rack focus from the detail to the creator's face", "a quick push-in on the finished detail"],
  benefit: ["a clear shot of the visible result", "the product and the result together in the frame", "a quick whip-pan to the creator's pleased face"],
  reaction: ["a close shot of the creator's face reacting", "an over-the-shoulder shot as the creator looks at the product", "a quick punch-in on the creator's smile"]
};
function phaseText(p, B) {
  const main = { context: "Development in the real setting: the creator " + B.contextAction, demo: "Practical demonstration: the creator " + B.usageAction, detail: "Visual proof, with a close-up on " + B.detailShot, demo2: "Second distinct step of real use: the creator " + B.usageAction2, detail2: "Second visual proof, with a close-up on " + B.detailShot2, benefit: "Clear benefit shown on screen: " + B.resultOrBenefitVisual, reaction: "Authentic reaction: the creator " + B.reactionAction }[p];
  return { main: main, subs: SUBS[p] };
}
function assemble(B0, d) {
  const B = normalizeBrief(B0), R = RULER[d], b = timeline(d), alloc = allocateExtra(R), last = R.blocks - 1, phases = PHASES[R.blocks - 2], lines = [];
  const open = "Vertical 9:16 high-energy commercial UGC video, " + d + " seconds total, shot on smartphone camera with natural lighting and crisp contrast, matching the exact product from the reference image (" + B.productVisualAnchor + "). Fast-paced commercial editing with " + R.cuts + " dynamic cuts and energetic subtle camera punch-ins:";
  for (let i = 0; i < R.blocks; i++) {
    const t = "[" + T(b[i]) + "-" + T(b[i + 1]) + "]"; let body;
    if (i === 0) body = "Hook: a real Brazilian creator (" + B.creatorPersona + ") in " + B.realWorldSetting + ", who " + B.hookAction + "; handheld smartphone framing, the product large and sharp in frame from the first frame, with a fast punch-in on the action";
    else if (i === last) body = "Hero close: a clean, stable framing of the product, perfectly still on " + B.heroClosingSurface + " (or held steady in the creator's hand), sharp and centered in the upper-middle safe area with a soft contact shadow, with a very slow gentle push-in and clean empty space around it for the call-to-action";
    else {
      const x = phaseText(phases[i - 1], B), n = alloc[i];
      body = x.main + (n ? "; " + (n + 1) + " quick cuts in this block: cut 1 is " + x.subs[0] + ", cut 2 is " + x.subs[1] + (n >= 2 ? ", and cut 3 is " + x.subs[2] : "") : "; one continuous handheld shot");
    }
    lines.push(t + " " + body + ".");
  }
  const audio = "Audio: " + B.audioAtmosphere + ".";
  const rules = "STRICT RULES: Real human creator visible in scene, no spoken words, no lip-sync talking, no subtitles, no on-screen text, no prices, no watermarks, no extra logos, keep the product 100% visually consistent with the reference image.";
  return [open].concat(lines, [audio, rules, "Timeline lock: total runtime [0.0s-" + d + ".0s]"]).join("\n");
}

/* ───────── Passo C — validador nota 10 ───────── */
const STOP = new Set("the a an and or of to in on at with as is it its his her their from by for into while this that then".split(" "));
const words = (s) => new Set(norm(s).toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jaccard = (a, b) => { let i = 0; a.forEach((w) => { if (b.has(w)) i++; }); return i / (a.size + b.size - i || 1); };
const GRAMMAR_BAD = [[/\b(close-?up|macro)\b[^;.]{0,40}\bclose-?up\b/i, "expressão 'close-up' repetida"], [/\b(\w{3,})\s+\1\b/i, "palavra duplicada em sequência"], [/(?<!\b(?:it|them)\s)\b(on|of|in|with|and|to|the|a|an)\s*[;.]/i, "frase terminada em preposição/artigo"], [/\(\s*\)|\s,|,,|;;|\.\./, "pontuação quebrada"], [/\bthe creator the creator\b/i, "'the creator' duplicado"]];
function validateHiddenPrompt(prompt, durationSec) {
  const p = String(prompt || ""), d = Number(durationSec), fails = [];
  if (!/Vertical 9:16/.test(p)) fails.push("falta 'Vertical 9:16'");
  if (!/\b(creator|person|man|woman)\b/i.test(p)) fails.push("falta presença humana (creator/person/man/woman)");
  if (!/reference image/i.test(p)) fails.push("falta 'reference image'");
  if (!/no spoken words, no lip-sync talking, no subtitles, no on-screen text/.test(p)) fails.push("falta a trava completa 'no spoken words, no lip-sync talking, no subtitles, no on-screen text'");
  if (!p.endsWith(d + ".0s]")) fails.push("não termina exatamente em '" + d + ".0s]'");
  GRAMMAR_BAD.forEach((g) => { const m = p.match(g[0]); if (m) fails.push(g[1] + ": “" + m[0] + "”"); });
  const R = RULER[d];
  if (R) {
    const body = p.split("\n").filter((l) => /^\[\d/.test(l)); if (body.length !== R.blocks) fails.push("blocos de tempo = " + body.length + ", esperado " + R.blocks);
    if (!new RegExp("with " + R.cuts + " dynamic cuts").test(p)) fails.push("régua de cortes diferente de " + R.cuts);
    const texts = body.map((l) => l.replace(/^\[[^\]]+\]\s*/, "")), foci = texts.map((t) => t.split(/[:;]/)[0]);
    if (new Set(foci).size !== foci.length) fails.push("blocos com o mesmo foco repetido");
    /* variação REAL de conteúdo: o corpo do bloco (sem o rótulo inicial) não pode se parecer com o de outro bloco central */
    const core = texts.map((t) => words(t.replace(/^[^:]*:\s*/, "").split(/;\s*\d+ quick cuts|;\s*one continuous/)[0])), mid = [];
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
  if (!v.ok && brief.source !== "deterministic" && !/^deterministic/.test(brief.source)) { brief = fallbackBrief(input); prompt = assemble(brief, d); v = validateHiddenPrompt(prompt, d); } /* auto-correção: briefing do Gemini reprovado ⇒ determinístico */
  if (!v.ok) throw new Error("Prompt oculto reprovado na validação: " + v.fails.join("; "));
  return { prompt: prompt, meta: { durationSec: d, cuts: RULER[d].cuts, timeBlocks: RULER[d].blocks, briefSource: brief.source, niche: brief.niche, brief: brief }, validated: true };
}

module.exports = { buildHiddenVideoPrompt, validateHiddenPrompt, RULER, PHASES, NICHES, GENERIC, fallbackBrief, detectNiche, normalizeBrief };
