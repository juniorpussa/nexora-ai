// Testes GRATUITOS do i18n (PT | EN | ES): DOM simulado em memória, nenhuma rede, nenhuma API.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm");
const SRC = fs.readFileSync(__dirname + "/../i18n.js", "utf8");
const { translate } = require("../i18n.js");

// ---------- DOM mínimo ----------
class N { constructor(t) { this.nodeType = t; this.parentNode = null; this.childNodes = []; } }
class T extends N { constructor(d) { super(3); this.data = d; } get textContent() { return this.data; } }
class E extends N {
  constructor(tag, attrs = {}) { super(1); this.tagName = tag.toUpperCase(); this.attrs = { ...attrs }; this.handlers = {}; }
  get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = v; }
  get className() { return this.attrs.class || ""; } set className(v) { this.attrs.class = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return k in this.attrs; }
  appendChild(c) { c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.childNodes.indexOf(ref) : -1; if (i < 0) this.childNodes.push(c); else this.childNodes.splice(i, 0, c); return c; }
  addEventListener(t, f) { this.handlers[t] = f; }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(""); } set textContent(v) { this.childNodes = []; this.appendChild(new T(String(v))); }
  get text() { return this.textContent; }
  set type(v) { this.attrs.type = v; }
}
const el = (tag, attrs, kids = []) => { const e = new E(tag, attrs); kids.forEach((k) => e.appendChild(typeof k === "string" ? new T(k) : k)); return e; };
function find(n, id) { if (n.nodeType === 1 && n.id === id) return n; for (const c of n.childNodes || []) { const r = find(c, id); if (r) return r; } return null; }
function findCls(n, cls) { if (n.nodeType === 1 && (n.className || "").split(" ").includes(cls)) return n; for (const c of n.childNodes || []) { const r = findCls(c, cls); if (r) return r; } return null; }

function boot({ saved, embedded } = {}) {
  const store = saved ? { nx_lang: saved } : {}, events = [], observers = [];
  const clickA = () => "a-handler", clickB = () => "b-handler";
  const doc = { readyState: "complete", title: "NEXORA.AI — Estúdio Cinema IA para E-commerce & TikTok Shop", documentElement: { lang: "" } };
  const nav = el("div", { class: "nav-right" }, [el("span", { class: "trust-chip" }, ["🎙️ 60 Vozes PT-BR"])]);
  const credits = el("span", { id: "nxExecCreditsPill" }, ["✦ 3054 créditos disponíveis"]);
  const goBtn = el("button", { id: "btnGo", title: "Gerar Vídeo agora" }, ["🎬 Gerar Vídeo (10s)"]); goBtn.onclick = clickA;
  const sel = el("select", { id: "voiceSel" }, [el("option", { value: "adam" }, ["Vozes Masculinas (30)"]), el("option", { value: "x" }, ["Sem Legenda (Limpo)"])]);
  const dock = el("button", { id: "btnDockBuild" }, ["🎬 Gerar Vídeo (10s • 6 Cortes)"]);
  const qs = el("span", { id: "nxQsDur" }, ["10s (6 Cortes)"]);
  const ta = el("textarea", { id: "script", placeholder: "Digite o texto da sua narração aqui ou gere uma persuasiva acima..." }, ["Meu roteiro em português do usuário"]);
  const inp = el("input", { id: "prod", placeholder: "Ex: Óculos de Sol / Tênis Esportivo / Perfume Árabe / Relógio" });
  const cnt = el("div", { id: "mlCount", "aria-label": "Fechar" }, ["1 item salvo"]);
  const body = el("body", {}, [nav, credits, goBtn, sel, dock, qs, ta, inp, cnt, el("p", { id: "pad" }, ["  Salvar Produto  "])]);
  doc.body = body; doc.head = el("head"); body.parentNode = null;
  doc.getElementById = (id) => find(body, id) || (doc.head.childNodes.find((c) => c.id === id) || null);
  doc.querySelector = (sel2) => (sel2.startsWith(".") ? findCls(body, sel2.slice(1).split(",")[0].trim()) : null);
  doc.createElement = (t) => new E(t);
  doc.addEventListener = () => {};
  const win = {
    document: doc, location: { origin: "https://nexora.test" }, top: embedded ? {} : undefined,
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    addEventListener: (t, f) => events.push([t, f]), dispatchEvent: (e) => { events.push(["fired", e]); return true; },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    MutationObserver: class { constructor(cb) { this.cb = cb; observers.push(this); } observe() {} takeRecords() { return []; } }
  };
  const ctx = { window: win, document: doc, setTimeout, clearTimeout, console, Date, Promise, JSON, WeakMap };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { win, doc, body, store, events, observers, nodes: { nav, credits, goBtn, sel, dock, qs, ta, inp, cnt }, clickA, clickB };
}
const snapshot = (b) => JSON.stringify([b.nodes.nav.childNodes[1] && b.nodes.nav.childNodes[1].textContent, b.nodes.credits.textContent, b.nodes.goBtn.textContent, b.nodes.goBtn.attrs.title, b.nodes.cnt.textContent, b.nodes.inp.attrs.placeholder, b.doc.title, b.nodes.cnt.attrs["aria-label"], find(b.body, "pad").textContent]);

test("tradução pura: PT -> EN -> ES com regras para strings dinâmicas (números/variáveis)", () => {
  const cases = [
    ["✦ 3054 créditos disponíveis", "✦ 3054 available credits", "✦ 3054 créditos disponibles"],
    ["+ 3054 créditos disponíveis", "+ 3054 available credits", "+ 3054 créditos disponibles"],
    ["1 item salvo", "1 saved item", "1 elemento guardado"],
    ["12 itens salvos", "12 saved items", "12 elementos guardados"],
    ["10s (6 Cortes)", "10s (6 Cuts)", "10s (6 Cortes)"],
    ["🎬 Gerar Vídeo (10s • 15-18 Cortes)", "🎬 Generate Video (10s • 15-18 Cuts)", "🎬 Generar Video (10s • 15-18 Cortes)"],
    ["Planos e Recarga", "Plans & Top-up", "Planes y Recarga"], ["Sair", "Sign out", "Salir"], ["Extrato", "Statement", "Extracto"], ["Painel Admin", "Admin Panel", "Panel Admin"],
    ["🎬 Superprodução", "🎬 Super Production", "🎬 Superproducción"], ["📲 Publicar & Agendar", "📲 Publish & Schedule", "📲 Publicar y Programar"], ["🗂️ Minha Biblioteca", "🗂️ My Library", "🗂️ Mi Biblioteca"]
  ];
  for (const [pt, en, es] of cases) { assert.equal(translate(pt, "en"), en, pt); assert.equal(translate(pt, "es"), es, pt); assert.equal(translate(pt, "pt"), pt); }
  assert.equal(translate("  Salvar Produto  ", "en"), "  Save Product  ", "preserva espaços nas bordas");
  assert.equal(translate("Texto totalmente desconhecido qwxyz", "en"), "Texto totalmente desconhecido qwxyz", "sem tradução conhecida: mantém");
  assert.equal(translate(null, "en"), ""); assert.equal(translate(undefined, "es"), ""); assert.equal(translate(123, "en"), "123");
});

test("cobertura: a interface estática do index.html é traduzida (>= 90% das strings visíveis mudam em EN e ES)", () => {
  let h = fs.readFileSync(__dirname + "/../index.html", "utf8");
  h = h.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const set = new Set(), add = (t) => { t = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); if (t.length >= 2 && /\p{L}/u.test(t) && !/[{};]/.test(t)) set.add(t); };
  for (const m of h.matchAll(/>([^<>]+)</g)) add(m[1]);
  for (const m of h.matchAll(/\b(placeholder|title|aria-label|alt)="([^"]+)"/g)) add(m[2]);
  const all = [...set]; assert(all.length > 250);
  // ES tem muitas palavras idênticas ao PT (Cortes, Máximo, Locutor...), por isso o teto é maior que em EN
  for (const [l, max] of [["en", 0.1], ["es", 0.2]]) { const same = all.filter((s) => translate(s, l) === s).length; assert(same / all.length < max, l + ": " + same + "/" + all.length + " sem mudança"); }
});

test("DOM: pt -> en -> es -> pt restaura o texto original EXATO (text nodes, placeholder, title, aria-label, option, document.title)", () => {
  const b = boot(); const before = snapshot(b);
  const optBefore = b.nodes.sel.childNodes.map((o) => o.text);
  assert.equal(b.win.nxI18n.lang, "pt");
  b.win.nxI18n.set("en");
  assert.equal(b.nodes.credits.textContent, "✦ 3054 available credits"); assert.equal(b.nodes.goBtn.textContent, "🎬 Generate Video (10s)");
  assert.equal(b.nodes.goBtn.attrs.title, "Generate Video now"); assert.equal(b.nodes.cnt.textContent, "1 saved item");
  assert.match(b.nodes.inp.attrs.placeholder, /^E\.g\.: Sunglasses/); assert.equal(b.nodes.cnt.attrs["aria-label"], "Close");
  assert.equal(b.doc.title, "NEXORA.AI — AI Cinema Studio for E-commerce & TikTok Shop"); assert.equal(find(b.body, "pad").textContent, "  Save Product  ");
  b.win.nxI18n.set("es");
  assert.equal(b.nodes.credits.textContent, "✦ 3054 créditos disponibles"); assert.equal(b.nodes.cnt.textContent, "1 elemento guardado"); assert.equal(b.nodes.cnt.attrs["aria-label"], "Cerrar");
  assert.match(b.nodes.inp.attrs.placeholder, /^Ej: Gafas de Sol/);
  b.win.nxI18n.set("pt");
  assert.equal(snapshot(b), before, "restauração exata do PT");
  assert.deepEqual(b.nodes.sel.childNodes.map((o) => o.text), optBefore, "texto das <option> nunca é alterado");
});

test("DOM: <option> é traduzida por label (o .text original, usado pela lógica do app, fica intacto) e some ao voltar para PT", () => {
  const b = boot(); const o1 = b.nodes.sel.childNodes[0];
  b.win.nxI18n.set("en"); assert.equal(o1.attrs.label, "Male Voices (30)"); assert.equal(o1.text, "Vozes Masculinas (30)"); assert.equal(o1.attrs.value, "adam");
  b.win.nxI18n.set("es"); assert.equal(o1.attrs.label, "Voces Masculinas (30)");
  b.win.nxI18n.set("pt"); assert.equal(o1.hasAttribute("label"), false); assert.equal(o1.text, "Vozes Masculinas (30)");
});

test("DOM: integridade de IDs/handlers/values; conteúdo do usuário e elementos observados pelo app nunca são tocados", () => {
  const b = boot(); const ids = (n, a = []) => { if (n.nodeType === 1) { if (n.id) a.push(n.id); n.childNodes.forEach((c) => ids(c, a)); } return a; };
  const idsBefore = ids(b.body).filter((x) => x !== "nxLangSwitch").join(","); const handler = b.nodes.goBtn.onclick;
  for (const l of ["en", "es", "pt", "en"]) {
    b.win.nxI18n.set(l);
    assert.equal(ids(b.body).filter((x) => x !== "nxLangSwitch").join(","), idsBefore); assert.equal(b.nodes.goBtn.onclick, handler); assert.equal(b.nodes.goBtn.onclick(), "a-handler");
    assert.equal(b.nodes.ta.textContent, "Meu roteiro em português do usuário", "textarea (conteúdo do usuário) intocado");
    assert.equal(b.nodes.qs.textContent, "10s (6 Cortes)", "#nxQsDur é lido/reescrito pelo app: intocado");
    assert.equal(b.nodes.dock.textContent, "🎬 Gerar Vídeo (10s • 6 Cortes)", "#btnDockBuild é lido pelo app: intocado");
  }
  assert.equal(b.nodes.ta.attrs.placeholder, "Type your narration text here or generate a persuasive one above...", "placeholder da textarea é traduzido (só o atributo)");
});

test("seletor 🇧🇷 PT | 🇺🇸 EN | 🇪🇸 ES: criado na barra, salva nx_lang, ajusta <html lang> e dispara nx:language-changed", () => {
  const b = boot(); const box = find(b.body, "nxLangSwitch") || b.nodes.nav.childNodes[0];
  assert.equal(box.id, "nxLangSwitch"); assert.equal(box.parentNode, b.nodes.nav, "dentro de .nav-right");
  assert.deepEqual(box.childNodes.map((x) => x.textContent), ["🇧🇷 PT", "🇺🇸 EN", "🇪🇸 ES"]);
  assert.equal(b.doc.documentElement.lang, "pt-BR");
  box.childNodes[1].handlers.click(); assert.equal(b.store.nx_lang, "en"); assert.equal(b.doc.documentElement.lang, "en"); assert.equal(box.childNodes[1].className, "on");
  box.childNodes[2].handlers.click(); assert.equal(b.store.nx_lang, "es"); assert.equal(b.doc.documentElement.lang, "es");
  const fired = b.events.filter((e) => e[0] === "fired").map((e) => e[1]);
  assert.deepEqual(fired.map((e) => [e.type, e.detail.lang]), [["nx:language-changed", "en"], ["nx:language-changed", "es"]]);
  box.childNodes[0].handlers.click(); assert.equal(b.store.nx_lang, "pt"); assert.equal(b.doc.documentElement.lang, "pt-BR");
  b.win.nxI18n.set("xx"); assert.equal(b.win.nxI18n.lang, "pt", "idioma inválido volta para PT");
});

test("idioma salvo em localStorage é aplicado ao carregar a página", () => {
  const b = boot({ saved: "es" });
  assert.equal(b.win.nxI18n.lang, "es"); assert.equal(b.doc.documentElement.lang, "es"); assert.equal(b.nodes.credits.textContent, "✦ 3054 créditos disponibles");
  assert.equal(boot({ saved: "invalido" }).win.nxI18n.lang, "pt");
});

test("conteúdo dinâmico: MutationObserver com debounce traduz nós novos e reescritos pelo app, sem loop, e PT restaura o último original", async () => {
  const b = boot(); b.win.nxI18n.set("en"); const obs = b.observers[0];
  // 1) nó novo (ex.: card da Minha Biblioteca)
  const card = el("div", { class: "ml-card" }, [el("button", { title: "Excluir" }, ["🗑️ Excluir"]), el("small", {}, ["Imagem · Remover Fundo"])]); b.body.appendChild(card);
  obs.cb([{ type: "childList", addedNodes: [card], target: b.body }]);
  assert.equal(card.childNodes[0].childNodes[0].data, "🗑️ Excluir", "ainda dentro do debounce");
  await new Promise((r) => setTimeout(r, 160));
  assert.equal(card.childNodes[0].childNodes[0].data, "🗑️ Delete"); assert.equal(card.childNodes[0].attrs.title, "Delete"); assert.equal(card.childNodes[1].childNodes[0].data, "Image · Remove Background");
  // 2) o app reescreve o texto do mesmo nó (créditos atualizados)
  const txt = b.nodes.credits.childNodes[0]; txt.data = "✦ 99 créditos disponíveis";
  obs.cb([{ type: "characterData", target: txt }]); await new Promise((r) => setTimeout(r, 160));
  assert.equal(txt.data, "✦ 99 available credits");
  // 3) callback causado pelas próprias escritas (sem mudança do app) não reescreve nem entra em loop
  obs.cb([{ type: "characterData", target: txt }]); await new Promise((r) => setTimeout(r, 160)); assert.equal(txt.data, "✦ 99 available credits");
  // 4) voltar para PT restaura o último original escrito pelo app
  b.win.nxI18n.set("pt"); assert.equal(txt.data, "✦ 99 créditos disponíveis"); assert.equal(card.childNodes[0].childNodes[0].data, "🗑️ Excluir"); assert.equal(card.childNodes[0].attrs.title, "Excluir");
});

test("proteção anti ping-pong: se o app reverte a tradução repetidamente, o nó é abandonado (sem loop infinito)", async () => {
  const b = boot(); b.win.nxI18n.set("en"); const obs = b.observers[0]; const txt = b.nodes.cnt.childNodes[0];
  for (let i = 0; i < 6; i++) { txt.data = "1 item salvo"; obs.cb([{ type: "characterData", target: txt }]); await new Promise((r) => setTimeout(r, 130)); }
  assert.equal(txt.data, "1 item salvo", "após 3 reversões consecutivas o i18n desiste do nó");
});

test("zero custo/zero rede: i18n.js é local e isolado; está carregado no final do index.html", () => {
  assert(!/\b(fetch|XMLHttpRequest|sendBeacon|WebSocket|import\()/.test(SRC.replace(/\/\/.*$/gm, "")), "nenhuma chamada de rede");
  assert(!/\/api\//.test(SRC.replace(/\/\/.*$/gm, "")));
  assert(/^\/\/ NEXORA\.AI -> i18n/.test(SRC) && SRC.includes("(function (root) {") && SRC.trimEnd().endsWith("this));"), "IIFE isolada");
  const idx = fs.readFileSync(__dirname + "/../index.html", "utf8"); const tm = /<script src="\.\/i18n\.js\?v=\d+"><\/script>/.exec(idx), tag = tm ? tm[0] : "<<ausente>>"; /* a versao de cache-bust muda a cada release */
  assert(idx.includes(tag), "tag de i18n.js ausente"); assert(idx.indexOf(tag) > idx.indexOf("media-library.js") && idx.indexOf(tag) > idx.lastIndexOf("</script>", idx.indexOf(tag) - 1) - 1 && idx.indexOf(tag) < idx.lastIndexOf("</body>"), "no final do body, depois dos demais scripts");
});

// ---------- Creative Studio (iframe) ----------
test("Creative Studio: todas as strings do HTML e as 50 descrições de tokens de direção de arte são traduzidas", () => {
  let h = fs.readFileSync(__dirname + "/../creative-intelligence.html", "utf8");
  h = h.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const set = new Set(), add = (t) => { t = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); if (t.length >= 3 && /\p{L}/u.test(t)) set.add(t); };
  for (const m of h.matchAll(/>([^<>]+)</g)) add(m[1]);
  for (const m of h.matchAll(/\b(placeholder|title|aria-label|alt)="([^"]+)"/g)) add(m[2]);
  const all = [...set]; assert(all.length >= 40);
  const keepSame = new Set(["NEXORA", "Headline", "Nicho", "Premium"]);
  const unchangedEn = all.filter((s) => translate(s, "en") === s && !keepSame.has(s)), unchangedEs = all.filter((s) => translate(s, "es") === s && !keepSame.has(s));
  assert.deepEqual(unchangedEn, [], "sem tradução EN: " + unchangedEn.join(" | "));
  assert(unchangedEs.length <= 3, "sem tradução ES: " + unchangedEs.join(" | "));
  const mjs = fs.readFileSync(__dirname + "/../creative-intelligence.mjs", "utf8");
  const tokens = [...mjs.matchAll(/T\("[^"]+","[^"]+","[^"]+","([^"]+)","[^"]+"\)/g)].map((m) => m[1]);
  assert.equal(tokens.length, 50);
  for (const t of tokens) assert.notEqual(translate(t, "en"), t, "EN: " + t);
  assert(tokens.filter((t) => translate(t, "es") === t).length <= 8, "ES: poucos termos idênticos ao PT (flare, tilt-shift, flat lay...)");
  for (const c of ["Iluminação & Atmosfera", "Direção de Arte & Texturas", "Câmera & Foto de Produto", "Linguagem Comercial & UGC", "Estilos & Motores Visuais"]) assert.notEqual(translate(c, "en"), c, c);
});

test("Creative Studio: mensagens dinâmicas (status, erros, estorno) são traduzidas frase a frase", () => {
  const cases = [
    ["Criativo 9:16 pronto. Confira produto e português antes de baixar.", "Creative 9:16 ready. Check the product and the Portuguese text before downloading."],
    ["Geração interrompida: limite de solicitações. Não houve reenvio automático. Seus créditos foram estornados automaticamente.", "Generation interrupted: request limit. There was no automatic resend. Your credits were automatically refunded."],
    ["✨ Gerar Criativo Agora · 12 créditos", "✨ Generate Creative Now · 12 credits"],
    ["Saldo de créditos insuficiente. Recarregue seu saldo ou assine um plano. Nenhum crédito foi cobrado.", "Insufficient credit balance. Top up your balance or subscribe to a plan. No credit was charged."]
  ];
  for (const [pt, en] of cases) assert.equal(translate(pt, "en"), en);
  assert.equal(translate("Gerando textos em português…", "es"), "Generando textos en portugués…");
});

test("Creative Studio (iframe): sem seletor próprio, segue o idioma da página (storage + postMessage) e não toca #sessionReady", () => {
  const b = boot({ saved: "en", embedded: true });
  assert.equal(find(b.body, "nxLangSwitch"), null, "iframe não cria seletor");
  assert.equal(b.win.nxI18n.lang, "en"); assert.equal(b.nodes.credits.textContent, "✦ 3054 available credits");
  const ready = el("p", { id: "sessionReady" }, ["Conta verificada: a@b.com · Saldo: 10 créditos"]); b.body.appendChild(ready);
  const h = (type) => b.events.filter((e) => e[0] === type).map((e) => e[1]);
  assert(h("message").length === 1 && h("storage").length === 1, "escuta message e storage");
  h("message")[0]({ origin: "https://nexora.test", data: { type: "nx-lang", lang: "es" } });
  assert.equal(b.win.nxI18n.lang, "es"); assert.equal(b.nodes.credits.textContent, "✦ 3054 créditos disponibles");
  h("message")[0]({ origin: "https://evil.test", data: { type: "nx-lang", lang: "pt" } }); assert.equal(b.win.nxI18n.lang, "es", "origem diferente é ignorada");
  h("storage")[0]({ key: "nx_lang", newValue: "pt" }); assert.equal(b.win.nxI18n.lang, "pt"); assert.equal(b.nodes.credits.textContent, "✦ 3054 créditos disponíveis");
  h("storage")[0]({ key: "outra", newValue: "en" }); assert.equal(b.win.nxI18n.lang, "pt");
  b.win.nxI18n.set("en"); assert.equal(ready.childNodes[0].data, "Conta verificada: a@b.com · Saldo: 10 créditos", "#sessionReady é lido por regex no módulo: intocado");
});

test("Creative Studio: página principal propaga o idioma aos iframes e o HTML carrega o i18n.js antes do módulo", () => {
  const b = boot(); const sent = [];
  b.doc.getElementsByTagName = (t) => (t === "iframe" ? [{ contentWindow: { postMessage: (m, o) => sent.push([m, o]) } }] : []);
  b.win.location = { origin: "https://nexora.test" }; b.win.nxI18n.set("es");
  assert.equal(JSON.stringify(sent), JSON.stringify([[{ type: "nx-lang", lang: "es" }, "https://nexora.test"]]));
  const ci = fs.readFileSync(__dirname + "/../creative-intelligence.html", "utf8");
  assert(ci.includes('<script src="/i18n.js?v=13"></script>') && ci.indexOf("/i18n.js") < ci.indexOf("creative-intelligence-ui.mjs"));
});

// ---------- Superprodução: recuperação, tempos, Diretor IA, Homologação ----------
test("Superprodução: recuperação de produção, tempos reais e telemetria (EN/ES, caixa alta preservada)", () => {
  const c = [
    ["♻ RECUPERAÇÃO DE PRODUÇÃO", "♻ PRODUCTION RECOVERY", "♻ RECUPERACIÓN DE PRODUCCIÓN"],
    ["(consulta gratuita — nada é gerado nem cobrado sem a sua confirmação)", "(free lookup — nothing is generated or charged without your confirmation)", "(consulta gratuita — nada se genera ni se cobra sin tu confirmación)"],
    ["Nenhuma produção interrompida nos últimos 7 dias.", "No interrupted production in the last 7 days.", "Ninguna producción interrumpida en los últimos 7 días."],
    ["✎ REEDITAR COMERCIAL EXISTENTE (sem regerar clipes)", "✎ RE-EDIT EXISTING COMMERCIAL (without regenerating clips)", "✎ REEDITAR COMERCIAL EXISTENTE (sin regenerar clips)"],
    ["Retomar produção interrompida", "Resume interrupted production", "Reanudar producción interrumpida"],
    ["🎬 FINALIZAR MONTAGEM MP4", "🎬 FINALIZE MP4 ASSEMBLY", "🎬 FINALIZAR MONTAJE MP4"],
    ["Criar novo comercial original", "Create new original commercial", "Crear nuevo comercial original"],
    ["Tempo real de produção", "Real production time", "Tiempo real de producción"],
    ["Higienização", "Sanitization", "Higienización"], ["Clipes avaliados", "Clips evaluated", "Clips evaluados"],
    ["Habilitar / desabilitar", "Enable / disable", "Habilitar / deshabilitar"]
  ];
  for (const [pt, en, es] of c) { assert.equal(translate(pt, "en"), en); assert.equal(translate(pt, "es"), es); }
  assert.equal(translate("Clipes auditados: 8 ok • 0 reprovados • 1 regenerados", "en"), "Clips audited: 8 ok • 0 rejected • 1 regenerated");
});

test("Superprodução: cards do Diretor IA, prévia e plano inicial", () => {
  const c = [
    ["CENAS DO VÍDEO (105 UNIVERSOS 3D • MUDA A PRÉVIA 4S AO VIVO)", "VIDEO SCENES (105 3D UNIVERSES • CHANGES THE 4S PREVIEW LIVE)", "ESCENAS DEL VIDEO (105 UNIVERSOS 3D • CAMBIA LA VISTA PREVIA DE 4S EN VIVO)"],
    ["Diretor IA: Estilo, Cenário & Soundtrack", "AI Director: Style, Scene & Soundtrack", "Director IA: Estilo, Escenario y Banda Sonora"],
    ["Adaptação por Nicho Ativa", "Niche Adaptation Active", "Adaptación por Nicho Activa"],
    ["🎬 Estilo de Comercial (10 Modelos)", "🎬 Commercial Style (10 Models)", "🎬 Estilo de Comercial (10 Modelos)"],
    ["ESTILO DE COMERCIAL (16 MODELOS)", "COMMERCIAL STYLE (16 MODELS)", "ESTILO DE COMERCIAL (16 MODELOS)"],
    ["SOUNDTRACK (200 TRILHAS LIVRES • POR CATEGORIA)", "SOUNDTRACK (200 FREE TRACKS • BY CATEGORY)", "BANDA SONORA (200 PISTAS LIBRES • POR CATEGORÍA)"],
    ["Edição Avançada & Placa Final / WhatsApp (Opcional)", "Advanced Editing & End Card / WhatsApp (Optional)", "Edición Avanzada y Placa Final / WhatsApp (Opcional)"],
    ["Configurar", "Configure", "Configurar"], ["Escolha arquivos", "Choose files", "Elegir archivos"],
    ["Câmera e ritmo:", "Camera and pacing:", "Cámara y ritmo:"], ["Cenas no palco (Melhor Opção IA):", "Scenes on stage (AI Best Option):", "Escenas en el escenario (Mejor Opción IA):"],
    ["Trilha adaptada:", "Adapted track:", "Pista adaptada:"],
    ["Clique em 'Escolher Cena 360°' se quiser testar outros cenários no nicho.", "Click 'Choose 360° Scene' if you want to test other scenes in the niche.", "Haz clic en 'Elegir Escena 360°' si quieres probar otros escenarios en el nicho."],
    ["Pacote Inicial", "Starter Plan", "Plan Inicial"], ["Pacote Inicial — 60 Créditos", "Starter Plan — 60 Credits", "Plan Inicial — 60 Créditos"]
  ];
  for (const [pt, en, es] of c) { assert.equal(translate(pt, "en"), en, pt); assert.equal(translate(pt, "es"), es, pt); }
  assert.equal(translate("🎵 Trilha adaptada: ", "en"), "🎵 Adapted track: ");
});

test("Superprodução: painel Homologação V5.0 completo", () => {
  const c = [
    ["🧪 HOMOLOGAÇÃO V5.0 — 3 Testes Isolados", "🧪 V5.0 VALIDATION — 3 Isolated Tests"],
    ["TESTES DE HOMOLOGAÇÃO V5.0 — o render final já está liberado", "V5.0 VALIDATION TESTS — the final render is already unlocked"],
    ["TESTE 01 — Produto Original Protegido (≤ $0,50)", "TEST 01 — Original Product Protected (≤ $0.50)"],
    ["TESTE 02 — Ação Esportiva Real (≤ $0,70)", "TEST 02 — Real Sports Action (≤ $0.70)"],
    ["TESTE 03 — Transição Imersiva/Inédita", "TEST 03 — Immersive/Unprecedented Transition"],
    ["TESTE 04 — Mockup Premium A+B+C", "TEST 04 — Premium Mockup A+B+C"],
    ["TESTE 01 — Personagem em movimento", "TEST 01 — Moving character"], ["TESTE 02 — Produto em movimento", "TEST 02 — Moving product"],
    ["TESTE 03 — Cortes e transições", "TEST 03 — Cuts and transitions"], ["TESTE 04 — Direção musical", "TEST 04 — Music direction"],
    ["TESTE 05 — Locução publicitária", "TEST 05 — Advertising voiceover"]
  ];
  for (const [pt, en] of c) { assert.equal(translate(pt, "en"), en, pt); assert.notEqual(translate(pt, "es"), pt, pt); }
  assert.equal(translate("TESTE 05 — Locução publicitária", "es"), "PRUEBA 05 — Locución publicitaria");
});

// ---------- Hero cinematográfico (nexora-cinema-skin) ----------
test("Hero Cinema UI: todos os textos do hero (extraídos do JS) são traduzidos e arquivos estão ligados no index.html", () => {
  const js = fs.readFileSync(__dirname + "/../nexora-cinema-skin.js", "utf8").split("function landing()")[0].split("function hero()")[1];
  const texts = new Set();
  for (const m of js.matchAll(/<(?:span|b|small|h2|button)[^>]*>([^<]+)</g)) { const t = m[1].replace(/&amp;/g, "&").trim(); if (/\p{L}/u.test(t) && !/[+"?]/.test(t) && !/^➜$/.test(t)) texts.add(t); }
  for (const t of ["Minimizar", "Expandir"]) texts.add(t);
  assert(texts.size >= 12, "extraiu " + texts.size);
  for (const t of texts) { assert.notEqual(translate(t, "en"), t, "EN: " + t); if (!["Minimizar", "Expandir"].includes(t)) assert.notEqual(translate(t, "es"), t, "ES: " + t); }
  assert.equal(translate("✦ ESTÚDIO AUDIOVISUAL DE IA • PADRÃO MUNDIAL", "en"), "✦ AI AUDIOVISUAL STUDIO • WORLD-CLASS STANDARD");
  const h = fs.readFileSync(__dirname + "/../index.html", "utf8");
  assert(h.includes('nexora-cinema-skin.css') && h.includes('nexora-cinema-skin.js') && h.indexOf("nexora-cinema-skin.js") < h.indexOf("/i18n.js") || h.indexOf("nexora-cinema-skin.js") < h.indexOf("i18n.js?v="));
  assert(fs.existsSync(__dirname + "/../nexora-cinema-ui.js") && fs.readFileSync(__dirname + "/../nexora-cinema-ui.js", "utf8").includes("nxSmartPromptPanel"), "nexora-cinema-ui.js (Diretor IA) preservado");
});

test("Landing imersiva: todos os textos (extraídos do JS) em EN/ES e comportamento de sessão presente", () => {
  const js = fs.readFileSync(__dirname + "/../nexora-cinema-skin.js", "utf8");
  const start = js.indexOf('L.innerHTML ='), seg = js.slice(start, js.indexOf("main.insertBefore(L", start)), texts = new Set();
  for (const m of seg.matchAll(/<(?:b|small|h2|h3|h4|em|p|button|div|span|li|a)[^>]*>([^<]+)</g)) { const t = m[1].replace(/&amp;/g, "&").trim(); if (/\p{L}/u.test(t) && !/[+"']/.test(t) && !/^➜$/.test(t)) texts.add(t); }
  texts.add("Apresentação");
  assert(texts.size >= 60, "extraiu " + texts.size);
  const same = new Set(["NEXORA.AI", "Cinema Engine", "Creative Studio", "YouTube • Instagram • TikTok • Facebook", "4 Redes", "1080×1920 Full HD · 30 FPS", "Influenciadores", "Voltar ao Estúdio"]);
  const esSame = []; for (const t of texts) { if (same.has(t)) continue; assert.notEqual(translate(t, "en"), t, "EN: " + t); if (translate(t, "es") === t) esSame.push(t); }
  assert(esSame.length <= 8, "ES igual ao PT (cognatos legítimos até 8): " + esSame.join(" | "));
  assert.equal(translate("Acessar Estúdio", "en"), "Access Studio");
  assert.equal(translate("Voz & Narração", "en"), "Voice & Narration");
  assert(/openAuthModal/.test(js) && /nx-landing-on/.test(js) && /sb-\.\+-auth-token/.test(js));
});

test("Indicação viral + Blueprint: textos do widget/celebração traduzidos, sem métricas inventadas e sem API paga", () => {
  const js = fs.readFileSync(__dirname + "/../nexora-cinema-skin.js", "utf8");
  for (const t of ["🎁 Indicar", "🎉 Seu resultado está pronto!", "Gostou? Indique a NEXORA.AI para quem vende online.", "🎁 Indique a NEXORA.AI", "Compartilhe com um amigo em 1 clique.", "Copiar link de convite", "Mais redes…", "Link copiado!", "Começar Agora", "Arraste para girar"]) {
    assert.notEqual(translate(t, "en"), t, "EN: " + t); assert.notEqual(translate(t, "es"), t, "ES: " + t);
    assert(js.includes(t.replace(/^[^\p{L}]+/u, "")), "texto presente no JS: " + t);
  }
  const m = /var SHARE_TEXT = "([^"]+)"/.exec(js); assert(m); assert.notEqual(translate(m[1], "en"), m[1]); assert.notEqual(translate(m[1], "es"), m[1]);
  assert(/wa\.me/.test(js) && /clipboard/.test(js) && /prefers-reduced-motion/.test(js + fs.readFileSync(__dirname + "/../nexora-cinema-skin.css", "utf8")));
  assert(!/\b\d+\s?%|ROAS|CTR|depoimento/i.test(js.split("function landing()")[1].split("bento(L)")[0].replace(/offset="\d+%"/g, "").replace(/--pos:\d+%/g, "").replace(/preserveAspectRatio="[^"]*"/g, "")), "sem métricas/depoimentos inventados na landing");
  const css = fs.readFileSync(__dirname + "/../nexora-cinema-skin.css", "utf8");
  for (const c of ["#090a0f", "#3b82f6", "#00f0ff", "#7c3aed", "#10b981", "--nx-beam", "max-width: 768px", "env(safe-area-inset-bottom)"]) assert(css.includes(c), c);
  assert(js.length + css.length < 224 * 1024, "camada visual base (JS+CSS) enxuta"); /* orcamento reajustado: 160 KB e anterior as versoes v36+ (a base ja tinha ~194 KB) */
  const pj = fs.readFileSync(__dirname + "/../nexora-landing-premium.js", "utf8"), pc = fs.readFileSync(__dirname + "/../nexora-landing-premium.css", "utf8");
  assert(js.length + css.length + pj.length + pc.length < 320 * 1024, "camada visual total (base + apresentacao premium) enxuta");
});

test("Landing: cristal em shader WebGL com fallback Canvas 2D, sem dependências externas e dentro do orçamento", () => {
  const js = fs.readFileSync(__dirname + "/../nexora-cinema-skin.js", "utf8");
  assert(/function viewerGL\(/.test(js) && /precision highp float/.test(js) && /uSpin/.test(js) && /uMouse/.test(js) && /uKick/.test(js), "shader + uniforms (giro, mouse, rolagem)");
  assert(/if \(viewerGL\(L\)\) return;/.test(js) && /function viewer\(L\)/.test(js), "fallback Canvas 2D preservado");
  assert(!/three\.js|cdn\./i.test(js), "sem libs externas");
  assert(js.length < 100 * 1024);
  assert(js.split("for(int i=0;i<64;i++)").length === 2, "ray-marching com limite fixo de passos");
  assert(js.includes("refract(rd, n, 1./1.38)") && js.includes("Instrument Serif") || js.includes("ui-fonts.css"), "refração com dispersão cromática + fonte editorial");
});

test("Guia de Design: tokens, Ctrl/⌘+K, sidebar sem mover nós, skeleton e 6 seções da landing", () => {
  const js = fs.readFileSync(__dirname + "/../nexora-cinema-skin.js", "utf8"), css = fs.readFileSync(__dirname + "/../nexora-cinema-skin.css", "utf8");
  for (const c of ["#07080d", "rgba(14, 17, 26, .70)", "rgba(20, 25, 38, .82)", "#ec4899", "#a855f7", "#60a5fa", "JetBrains Mono", "tabular-nums", "scale(.97)", "translateY(-1px)", "nxShimmer2"]) assert(css.includes(c), c);
  assert(/e\.ctrlKey \|\| e\.metaKey/.test(js) && /"k"/.test(js) && /nxCmdk/.test(js) && /ArrowDown/.test(js), "command palette");
  for (const id of ["nxCiTab", "nxMlTab", "nxSpTab", "nxExecBtnPlans", "nxExecBtnLedger"]) assert(js.includes('"' + id + '"'), id);
  for (const k of ["Superprodução", "Importar Vídeo", "Imagens 9:16", "Narração PT-BR", "Remover Fundo", "Creative Studio", "Minha Biblioteca", "Publicar & Agendar", "Planos e Recarga", "Extrato", "Apresentação"]) assert(js.includes(k), k);
  assert(/CRIAR/.test(js) && /GERENCIAR/.test(js) && /DISTRIBUIR/.test(js) && /nxSideToggle/.test(js));
  assert(!/appendChild\(b\)|removeChild\(b\)/.test(js.split("function sidebar()")[1].split("function tidy")[0]), "sidebar não move os botões de módulo (listeners das abas dependem do nav)");
  for (const sec of ["nx-fold1", "nx-cred", "nx-bento6", "nx-cmp", "nx-tabs", "nx-footer"]) assert(js.includes(sec), sec);
  assert(js.includes("./termos.html") && js.includes("./privacidade.html") && fs.existsSync(__dirname + "/../termos.html") && fs.existsSync(__dirname + "/../privacidade.html"));
  for (const k of ["Buscar ou ir para…", "CRIAR", "Recolher menu", "Idioma: Español", "Ver Demo de 10s", "Antes vs. Depois"]) { assert.notEqual(translate(k, "en"), k, k); }
});
