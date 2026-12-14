/* NEXORA — HIDDEN PROMPT ENGINE (somente backend; NUNCA expor ao frontend/usuário).
 * Constrói o prompt visual cinematográfico 9:16 (UGC comercial) a partir do PNG limpo do produto + dados do anúncio.
 *   Passo A: briefing estruturado (Gemini Flash multimodal se GEMINI_API_KEY existir; senão fallback determinístico inteligente)
 *   Passo B: montagem determinística no molde blindado universal (10/15/20/30 s, régua fixa de cortes)
 *   Passo C: validador nota 10 (auto-correção; erro descritivo se não for possível)
 * CommonJS (compatível com Node/Cloudflare via bundler); também expõe window.NX_HIDDEN_PROMPT se carregado em navegador (NÃO fazer — uso só no servidor).
 * Este módulo NÃO gera vídeo, NÃO é ligado à rota de produção e NÃO faz chamada alguma por padrão: o Gemini só é chamado com `allowNetwork: true` E chave presente. */
"use strict";

/* régua fixa: duração → { cortes, blocos de tempo } */
const RULER = { 10: { cuts: 7, blocks: 6 }, 15: { cuts: 10, blocks: 7 }, 20: { cuts: 14, blocks: 8 }, 30: { cuts: 18, blocks: 9 } };

const ANCHOR_RX = /\b(logo|marca d.?água|watermark)\b/i;

/* ───────── Passo A — fallback determinístico por nicho ───────── */
const NICHES = [
  { id: "supplement", rx: /creatina|whey|suplement|prote[ií]na|bcaa|pr[ée]-?treino|col[aá]geno|vitamina|termog[eê]nico|hipercal/i, en: "sports supplement",
    persona: "Brazilian man in his late 20s, athletic build, short dark hair, relaxed natural smile, fitted gym t-shirt and cap",
    setting: "bright real home kitchen counter next to a window with daylight, a shaker and a glass of water within reach",
    hook: "abruptly pulls the product into frame with one hand and shakes it once toward the camera",
    usage: "opens the lid, scoops a measured portion into a shaker bottle, adds water and shakes it hard",
    result: "drinks with a satisfied exhale, then flexes lightly and grins at the camera",
    surface: "light wooden kitchen counter with soft daylight from a window",
    audio: "energetic modern gym-pop beat with punchy bass; real foley of a lid twisting open, powder scooped into a shaker, ice and water splashing" },
  { id: "watch", rx: /rel[oó]gio|watch|smartwatch|pulseira|cronograf/i, en: "men's sport wristwatch",
    persona: "Brazilian man in his early 30s, trimmed beard, confident casual look, fitted dark polo or rolled-sleeve shirt",
    setting: "real sunlit city street terrace or cafe table outdoors with natural light",
    hook: "snaps his wrist up into the camera so the watch face flashes in the light",
    usage: "fastens the strap on his wrist, turns the wrist to check the time, presses a side button, adjusts the crown",
    result: "glances at the watch with a confident nod and raises the wrist to the camera",
    surface: "dark wooden table with soft natural side light",
    audio: "confident upbeat electronic groove with crisp percussion; real foley of a strap buckle clicking, a button press, a wrist brushing a sleeve" },
  { id: "fragrance", rx: /body\s*splash|perfume|col[oô]nia|fragr[aâ]ncia|spray corporal|desodorante|hidratante|creme|[oó]leo|shampoo|condicionador|sabonete|skincare|s[ée]rum/i, en: "personal care / fragrance",
    persona: "Brazilian woman in her mid 20s, natural makeup, loose wavy hair, warm genuine smile, light summer outfit",
    setting: "bright real bedroom vanity or bathroom shelf with soft natural window light and a plant in the background",
    hook: "lifts the bottle into the camera with a quick playful flick and a surprised smile",
    usage: "removes the cap, sprays it lightly in the air and on her wrist, then smells it with eyes closed",
    result: "opens her eyes with a delighted reaction and smiles at the camera",
    surface: "white marble vanity tray beside a small flower, soft window light",
    audio: "bright feel-good pop beat with light claps; real foley of a cap popping off, a fine spray mist, fabric rustling" },
  { id: "apparel", rx: /camiseta|cal[çc]a|jeans|vestido|blusa|jaqueta|bermuda|moletom|t[eê]nis|bota|sand[aá]lia|bolsa|mochila|biqu[ií]ni/i, en: "apparel / fashion",
    persona: "Brazilian young adult with a natural everyday look, easy smile, styled hair, wearing a simple coherent outfit",
    setting: "real bedroom with a mirror and daylight or a sunny street corner",
    hook: "whips the item toward the camera and holds it up with an excited look",
    usage: "puts it on or handles it, adjusts the fit, turns to show it from the side and walks a few steps",
    result: "checks the fit in the mirror and gives a satisfied nod to the camera",
    surface: "unmade neutral bed or wooden chair with natural window light",
    audio: "upbeat street-pop beat with a snappy snare; real foley of fabric swishing, a zipper, footsteps" },
  { id: "tech", rx: /fone|bluetooth|carregador|cabo|c[aâ]mera|caixa de som|mouse|teclado|smart|usb|led|power\s*bank|tablet/i, en: "consumer electronics",
    persona: "Brazilian young adult, casual tech-savvy look, natural expression, t-shirt and short hair",
    setting: "real desk setup next to a window with daylight, laptop and notebook in the background",
    hook: "snaps the device into frame with one hand and taps it once",
    usage: "plugs in, turns it on, uses it in a real everyday gesture while moving around",
    result: "reacts with an impressed smile as it works",
    surface: "clean desk with a soft daylight edge",
    audio: "modern upbeat electronic beat with a clean kick; real foley of a click, a plug connecting, a soft tap on the desk" },
  { id: "home", rx: /panela|frigideira|fritadeira|liquidificador|cozinha|organizador|vela|difusor|lumin[aá]ria|escova|esponja|limpeza|toalha|len[cç]ol/i, en: "home and kitchen",
    persona: "Brazilian adult with a warm friendly look, casual home clothes, natural smile",
    setting: "real lived-in kitchen or living room with daylight and everyday items around",
    hook: "lifts the product into the camera with a surprised look",
    usage: "uses it for its real purpose in the room, one clear practical gesture after another",
    result: "looks at the result with a relieved satisfied smile",
    surface: "clean kitchen counter or table by a window with natural light",
    audio: "cheerful upbeat acoustic-pop beat with claps; real foley of a drawer sliding, water running, an object set on a counter" }
];
const GENERIC = { id: "generic", en: "general consumer product",
  persona: "Brazilian adult in their late 20s, natural everyday look, warm genuine smile, casual coherent clothing",
  setting: "real, bright, lived-in room with natural window light and everyday items in the background",
  hook: "snaps the product into the frame with one hand and shows it straight to the camera",
  usage: "uses the product exactly as intended in one clear practical everyday gesture",
  result: "reacts naturally with a satisfied smile and a small nod toward the camera",
  surface: "clean wooden table with soft natural daylight",
  audio: "energetic modern feel-good beat with a punchy kick; real foley of the product being handled, a light tap on a surface, fabric movement" };

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();
const clip = (s, n) => { s = norm(s); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") : s; };

/* âncora visual do objeto SEM marcas: cor/forma/material do título (nunca inventa marca nem texto) */
function fallbackAnchor(title, description, nicheId) {
  const t = norm(title + " " + description).toLowerCase();
  const colors = [["vermelh", "red"], ["azul", "blue"], ["preto", "black"], ["branc", "white"], ["verde", "green"], ["rosa", "pink"], ["dourad", "gold"], ["prateado", "silver"], ["transparente", "transparent"], ["amarel", "yellow"], ["roxo", "purple"], ["laranja", "orange"], ["cinza", "gray"], ["marrom", "brown"]].filter((c) => t.indexOf(c[0]) >= 0).map((c) => c[1]);
  const shapes = { supplement: "round plastic tub with a screw-on lid and a front label", watch: "wristwatch with a tonneau-shaped case, a dial and a strap", fragrance: "bottle with a cap and a spray nozzle", apparel: "single garment item", tech: "single electronic device", home: "single household item", generic: "single product unit" }[nicheId] || "single product unit";
  const mat = /a[çc]o|inox/.test(t) ? " with a steel finish" : /vidro|transparente/.test(t) ? " with a clear glass-like body" : /pl[aá]stic|pote|tub/.test(t) ? " with a plastic body" : "";
  return clip((colors.length ? colors.slice(0, 2).join(" and ") + " " + shapes : (/^[aeiou]/.test(shapes) ? "an " : "a ") + shapes) + mat + ", exact shape and proportions as in the reference image", 220);
}

function detectNiche(title, description, category) {
  const text = norm([title, category, description].join(" "));
  for (let i = 0; i < NICHES.length; i++) if (NICHES[i].rx.test(text)) return NICHES[i];
  return GENERIC;
}

function fallbackBrief(input) {
  const n = detectNiche(input.title, input.description, input.category);
  return { niche: n.en, productVisualAnchor: fallbackAnchor(input.title, input.description, n.id), creatorPersona: n.persona, realWorldSetting: n.setting, hookAction: n.hook, usageAction: n.usage, resultOrBenefitVisual: n.result, heroClosingSurface: n.surface, audioAtmosphere: n.audio, source: "deterministic" };
}

/* ───────── Passo A — Gemini Flash (opcional; só com allowNetwork + GEMINI_API_KEY) ───────── */
function parseLooseJson(raw) {
  let s = String(raw || "").replace(/```json|```/gi, "").trim(); const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (_) { return null; }
}
const BRIEF_KEYS = ["niche", "productVisualAnchor", "creatorPersona", "realWorldSetting", "hookAction", "usageAction", "resultOrBenefitVisual", "heroClosingSurface", "audioAtmosphere"];
async function geminiBrief(input, env) {
  const key = (env && env.GEMINI_API_KEY) || (typeof process !== "undefined" && process.env && process.env.GEMINI_API_KEY);
  if (!key || typeof fetch !== "function") return null;
  const prompt = "Return STRICTLY a valid JSON object (no markdown) with exactly these string keys: niche (detected category, in English), productVisualAnchor (exact short physical description of the object in the image: color, shape, material, cap/details; NEVER invent brands or text), creatorPersona (realistic Brazilian creator suited to the niche: age, style, natural expression, coherent clothes), realWorldSetting (real lit environment, never a generic black studio), hookAction (immediate physical action in the first 1.5s with the creator holding/showing the product), usageAction (real practical use/demonstration in daily life), resultOrBenefitVisual (visual reaction or clear result/use), heroClosingSurface (real coherent surface where the product ends as hero in the last 1.5-2s), audioAtmosphere (energetic soundtrack style + 3 real ambient foley sounds, no speech). Everything in English, concise, no prices, no brand names, no on-screen text.\nProduct title: " + norm(input.title) + "\nDescription: " + clip(input.description, 600) + "\nCategory: " + norm(input.category);
  const parts = [{ text: prompt }]; const b64 = input.heroPngBase64 && String(input.heroPngBase64).replace(/^data:image\/\w+;base64,/, "");
  if (b64) parts.push({ inline_data: { mime_type: "image/png", data: b64 } });
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: JSON.stringify({ contents: [{ parts }], generationConfig: { temperature: 0.7, responseMimeType: "application/json" } }) });
  if (!r.ok) return null; const j = await r.json().catch(() => null);
  const txt = j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts && j.candidates[0].content.parts.map((p) => p.text || "").join("");
  const o = parseLooseJson(txt); if (!o) return null;
  for (let i = 0; i < BRIEF_KEYS.length; i++) if (typeof o[BRIEF_KEYS[i]] !== "string" || !o[BRIEF_KEYS[i]].trim()) return null;
  const out = { source: "gemini" }; BRIEF_KEYS.forEach((k) => { out[k] = clip(o[k], 260); });
  if (ANCHOR_RX.test(out.productVisualAnchor)) return null; return out;
}

/* ───────── Passo B — montagem determinística ───────── */
function timeline(d) {
  const R = RULER[d], hero = d === 10 ? 1.5 : 2.0, hook = 1.5, mid = d - hook - hero, n = R.blocks - 2, b = [0, hook];
  for (let i = 1; i <= n; i++) b.push(i === n ? d - hero : Math.round((hook + (mid * i) / n) * 2) / 2);
  b.push(d); return b;
}
const T = (x) => Number(x).toFixed(1) + "s";
const DETAILS = ["close-up of the product details while the creator turns it in hand", "macro handheld pass over the product texture and edge, shallow depth of field", "side angle as the creator tilts the product toward the window light", "over-the-shoulder view of the creator's hands working with the product", "low angle push-in as the product is lifted into frame", "quick whip-pan from the creator's face down to the product in hand"];
function allocateExtra(R) { /* quantos cortes extra cada bloco central recebe (soma = cuts - blocks) */ const extra = R.cuts - R.blocks, mids = R.blocks - 2, a = new Array(R.blocks).fill(0); for (let i = 0; i < extra; i++) a[1 + (i % mids)]++; return a; }

function assemble(brief, d) {
  const R = RULER[d], b = timeline(d), alloc = allocateExtra(R), last = R.blocks - 1, lines = [];
  const open = "Vertical 9:16 high-energy commercial UGC video, " + d + " seconds total, shot on smartphone camera with natural lighting and crisp contrast, matching the exact product from the reference image (" + brief.productVisualAnchor + "). Fast-paced commercial editing with " + R.cuts + " dynamic cuts and energetic subtle camera punch-ins:";
  for (let i = 0; i < R.blocks; i++) {
    const t = "[" + T(b[i]) + "-" + T(b[i + 1]) + "]"; let body;
    if (i === 0) body = "Real Brazilian creator (" + brief.creatorPersona + ") in " + brief.realWorldSetting + " " + brief.hookAction + "; handheld smartphone framing, the product large and sharp in frame from the first frame, fast punch-in on the action";
    else if (i === last) body = "Clean stable hero close: the product rests upright and perfectly still on " + brief.heroClosingSurface + ", sharp, centered in the upper-middle safe area with a soft contact shadow, the creator's hand just leaving frame, very slow gentle push-in, clean empty space around it for the call-to-action";
    else {
      const k = i - 1, phase = k % 3 === 0 ? "The creator " + brief.usageAction : k % 3 === 1 ? "The creator continues, " + brief.usageAction + ", from a new angle" : "Authentic reaction of the creator: " + brief.resultOrBenefitVisual;
      body = phase + "; " + DETAILS[k % DETAILS.length] + (alloc[i] ? "; " + alloc[i] + " extra quick cut" + (alloc[i] > 1 ? "s" : "") + " inside this block from different angles, same continuous action" : "");
    }
    lines.push(t + " " + body + ".");
  }
  const audio = "Audio: " + brief.audioAtmosphere.replace(/[.\s]+$/, "") + ".";
  const rules = "STRICT RULES: Real human creator visible in scene, no spoken words, no lip-sync talking, no subtitles, no on-screen text, no prices, no watermarks, no extra logos, keep the product 100% visually consistent with the reference image.";
  /* o prompt TERMINA exatamente no carimbo final da régua (travado em {d}.0s]) */
  return [open].concat(lines, [audio, rules, "Timeline lock: total runtime [0.0s-" + d + ".0s]"]).join("\n");
}

/* ───────── Passo C — validador nota 10 ───────── */
function validateHiddenPrompt(prompt, durationSec) {
  const p = String(prompt || ""), d = Number(durationSec), fails = [];
  if (!/Vertical 9:16/.test(p)) fails.push("falta 'Vertical 9:16'");
  if (!/\b(creator|person|man|woman)\b/i.test(p)) fails.push("falta presença humana (creator/person/man/woman)");
  if (!/reference image/i.test(p)) fails.push("falta 'reference image'");
  if (!/no spoken words, no lip-sync talking, no subtitles, no on-screen text/.test(p)) fails.push("falta a trava completa 'no spoken words, no lip-sync talking, no subtitles, no on-screen text'");
  if (!p.endsWith(d + ".0s]")) fails.push("não termina exatamente em '" + d + ".0s]'");
  const R = RULER[d]; if (R) { const n = (p.match(/^\[\d+(?:\.\d)s-\d+(?:\.\d)s\]/gm) || []).length; if (n !== R.blocks) fails.push("blocos de tempo = " + n + ", esperado " + R.blocks); if (!new RegExp("with " + R.cuts + " dynamic cuts").test(p)) fails.push("régua de cortes diferente de " + R.cuts); }
  return { ok: fails.length === 0, fails: fails };
}

/* ───────── API ───────── */
async function buildHiddenVideoPrompt(input, opts) {
  input = input || {}; opts = opts || {};
  const d = Number(input.durationSec); if (!RULER[d]) throw new Error("durationSec inválido (" + input.durationSec + "): use 10, 15, 20 ou 30");
  if (!norm(input.title)) throw new Error("title é obrigatório");
  let brief = null;
  if (opts.allowNetwork === true) { try { brief = await geminiBrief(input, opts.env); } catch (_) { brief = null; } }
  if (!brief) brief = fallbackBrief(input);
  let prompt = assemble(brief, d), v = validateHiddenPrompt(prompt, d);
  if (!v.ok) { /* auto-correção: briefing determinístico (sempre válido) */ brief = fallbackBrief(input); prompt = assemble(brief, d); v = validateHiddenPrompt(prompt, d); }
  if (!v.ok) throw new Error("Prompt oculto reprovado na validação: " + v.fails.join("; "));
  return { prompt: prompt, meta: { durationSec: d, cuts: RULER[d].cuts, timeBlocks: RULER[d].blocks, briefSource: brief.source, niche: brief.niche, brief: brief }, validated: true };
}

module.exports = { buildHiddenVideoPrompt, validateHiddenPrompt, RULER, fallbackBrief, detectNiche };
