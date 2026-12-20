// Testes GRATUITOS da "Minha Biblioteca": nenhuma chamada de rede real (fetch totalmente simulado, sem IA/APIs pagas).
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs");
const U1 = "11111111-1111-1111-1111-111111111111", U2 = "22222222-2222-2222-2222-222222222222";
const USERS = { t1: U1, t2: U2 };
const ENV = { SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service-secret" };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...h } });
let rows, storage, nextId, failInsert;
const reset = () => { rows = []; storage = new Map(); nextId = 1; failInsert = false; };
const realFetch = global.fetch;
function filt(u) {
  const p = u.searchParams;
  return rows.filter((r) => {
    for (const [k, v] of p) {
      if (["select", "order", "limit", "offset"].includes(k)) continue;
      if (k === "or") { const q = decodeURIComponent(/title\.ilike\.\*(.*?)\*,/.exec(v)?.[1] || "").toLowerCase(); if (q && !((r.title || "") + " " + (r.source_module || "")).toLowerCase().includes(q)) return false; continue; }
      if (v.startsWith("eq.") && String(r[k]) !== v.slice(3)) return false;
    }
    return true;
  });
}
test.before(() => { global.fetch = async (url, o = {}) => {
  const u = new URL(url), m = o.method || "GET";
  if (u.pathname === "/auth/v1/user") { const id = USERS[String(o.headers.Authorization).replace("Bearer ", "")]; return id ? json({ id }) : json({}, 401); }
  if (u.hostname === "db.example" && u.pathname === "/rest/v1/user_media_library") {
    if (m === "GET") {
      let out = filt(u).sort((a, b) => b.created_at.localeCompare(a.created_at));
      const total = out.length, off = Number(u.searchParams.get("offset") || 0), lim = Number(u.searchParams.get("limit") || 1000);
      out = out.slice(off, off + lim);
      const cols = (u.searchParams.get("select") || "*").split(",");
      return json(out.map((r) => (cols[0] === "*" ? { ...r } : Object.fromEntries(cols.map((c) => [c, r[c]])))), 200, { "content-range": `${off}-${off + out.length - 1}/${total}` });
    }
    if (m === "POST") {
      if (failInsert) return json({ code: "42501", message: "permission denied for table user_media_library" }, 403);
      const it = JSON.parse(o.body);
      if (rows.some((r) => r.user_id === it.user_id && r.file_url === it.file_url)) return json({ code: "23505", message: "duplicate key" }, 409);
      const row = { id: "00000000-0000-0000-0000-" + String(nextId++).padStart(12, "0"), created_at: new Date(Date.now() + nextId).toISOString(), ...it }; rows.push(row); return json([row], 201);
    }
    if (m === "DELETE") { const hit = filt(u); rows = rows.filter((r) => !hit.includes(r)); return new Response(null, { status: 204 }); }
  }
  const st = /^\/storage\/v1\/object\/nexora-social-media\/(.+)$/.exec(u.pathname);
  if (u.hostname === "db.example" && st) {
    if (m === "POST") { storage.set(st[1], o.body.byteLength); return json({ Key: st[1] }); }
    if (m === "DELETE") { storage.delete(st[1]); return json({}); }
  }
  throw Error("Requisição inesperada (nenhuma rede real é permitida): " + url);
}; });
test.after(() => { global.fetch = realFetch; });
test.beforeEach(reset);

async function api(method, qs = "", { token = "t1", body, headers = {} } = {}) {
  const mod = await import("../functions/api/media-library.js");
  const fn = { GET: mod.onRequestGet, POST: mod.onRequestPost, DELETE: mod.onRequestDelete }[method];
  const h = { ...(token ? { authorization: "Bearer " + token } : {}), ...headers };
  const r = await fn({ request: new Request("https://nexora-ai-czd.pages.dev/api/media-library" + (qs ? "?" + qs : ""), { method, headers: h, body }), env: { ...ENV } });
  return { status: r.status, data: await r.json() };
}
const png = (n = 8) => new Uint8Array(n).fill(7);
const up = (bytes, type, extra = {}, token = "t1") => api("POST", "", { token, body: bytes, headers: { "content-type": type, "x-source-module": encodeURIComponent("Remover Fundo"), "x-title": encodeURIComponent("Tênis Azul"), "x-width": "800", "x-height": "600", ...extra } });

test("exige login e valida tipo de arquivo/URL", async () => {
  assert.equal((await api("GET", "", { token: "" })).status, 401);
  assert.equal((await api("GET", "", { token: "invalido" })).status, 401);
  assert.equal((await up(png(), "application/pdf")).data.code, "TIPO_DE_ARQUIVO_INVALIDO");
  assert.equal((await up(new Uint8Array(0), "image/png")).data.code, "ARQUIVO_VAZIO");
  const bad = await api("POST", "", { body: JSON.stringify({ fileUrl: "http://x.com/a.png", mediaType: "image" }), headers: { "content-type": "application/json" } });
  assert.equal(bad.data.code, "URL_PUBLICA_INVALIDA");
  assert.equal((await api("GET", "type=zzz")).data.code, "TIPO_INVALIDO");
});

test("salva imagem PNG e vídeo MP4 no Storage + tabela, sem duplicar o mesmo arquivo", async () => {
  const a = await up(png(8), "image/png");
  assert.equal(a.status, 200); assert.equal(a.data.duplicate, false);
  const it = a.data.item;
  assert.equal(it.user_id, U1); assert.equal(it.media_type, "image"); assert.equal(it.source_module, "Remover Fundo"); assert.equal(it.title, "Tênis Azul");
  assert.equal(it.width, 800); assert.equal(it.height, 600); assert.equal(it.mime_type, "image/png");
  assert.match(it.storage_path, new RegExp("^library/" + U1 + "/[0-9a-f]{64}\\.png$"));
  assert.equal(it.file_url, "https://db.example/storage/v1/object/public/nexora-social-media/" + it.storage_path);
  assert(storage.has(it.storage_path));
  const again = await up(png(8), "image/png");
  assert.equal(again.data.duplicate, true); assert.equal(again.data.item.id, it.id); assert.equal(rows.length, 1); assert.equal(storage.size, 1);
  const v = await up(png(20), "video/mp4", { "x-source-module": encodeURIComponent("Superprodução") });
  assert.equal(v.data.item.media_type, "video"); assert.match(v.data.item.storage_path, /\.mp4$/); assert.equal(rows.length, 2);
  // outro usuário com o mesmo conteúdo tem a sua própria cópia (isolamento)
  const other = await up(png(8), "image/png", {}, "t2"); assert.equal(other.data.duplicate, false); assert.equal(rows.length, 3);
});

test("registra URL pública externa (fallback) e evita duplicata pela mesma file_url", async () => {
  const body = JSON.stringify({ fileUrl: "https://cdn.example.com/v.mp4", mediaType: "video", sourceModule: "Superprodução", title: "Meu vídeo", width: 1080, height: 1920 });
  const a = await api("POST", "", { body, headers: { "content-type": "application/json" } });
  assert.equal(a.status, 200); assert.equal(a.data.duplicate, false); assert.equal(a.data.item.storage_path, null);
  const b = await api("POST", "", { body, headers: { "content-type": "application/json" } });
  assert.equal(b.data.duplicate, true); assert.equal(b.data.item.id, a.data.item.id); assert.equal(rows.length, 1);
});

test("lista só as mídias do usuário, da mais recente para a mais antiga, com filtro video/image, busca e paginação", async () => {
  await up(png(1), "image/png", { "x-title": encodeURIComponent("Primeira") });
  await up(png(2), "video/mp4", { "x-title": encodeURIComponent("Segundo vídeo"), "x-source-module": encodeURIComponent("Superprodução") });
  await up(png(3), "image/webp", { "x-title": encodeURIComponent("Terceira") });
  await up(png(4), "image/png", { "x-title": encodeURIComponent("Do outro usuário") }, "t2");
  const all = await api("GET", "type=all");
  assert.equal(all.data.total, 3); assert.deepEqual(all.data.items.map((i) => i.title), ["Terceira", "Segundo vídeo", "Primeira"]);
  assert(all.data.items.every((i) => i.user_id === undefined), "user_id não é exposto");
  assert.deepEqual((await api("GET", "type=video")).data.items.map((i) => i.title), ["Segundo vídeo"]);
  assert.deepEqual((await api("GET", "type=image")).data.items.map((i) => i.title), ["Terceira", "Primeira"]);
  assert.deepEqual((await api("GET", "type=all&q=segundo")).data.items.map((i) => i.title), ["Segundo vídeo"]);
  const page = await api("GET", "type=all&limit=2&offset=2"); assert.equal(page.data.items.length, 1); assert.equal(page.data.total, 3);
});

test("exclui item + arquivo do Storage; não apaga de outro usuário; id inválido é recusado", async () => {
  const a = (await up(png(5), "image/png")).data.item, o = (await up(png(6), "image/png", {}, "t2")).data.item;
  assert.equal((await api("DELETE", "id=nao-e-uuid")).data.code, "ID_INVALIDO");
  const cross = await api("DELETE", "id=" + o.id); assert.equal(cross.status, 404); assert.equal(rows.length, 2); assert(storage.has(o.storage_path));
  const del = await api("DELETE", "id=" + a.id);
  assert.equal(del.status, 200); assert.equal(del.data.storageDeleted, true); assert.equal(rows.length, 1); assert.equal(storage.has(a.storage_path), false); assert(storage.has(o.storage_path));
  assert.equal((await api("DELETE", "id=" + a.id)).status, 404);
  // item por URL externa: remove só a linha (sem storage_path)
  const e = (await api("POST", "", { body: JSON.stringify({ fileUrl: "https://cdn.example.com/x.png", mediaType: "image" }), headers: { "content-type": "application/json" } })).data.item;
  const d2 = await api("DELETE", "id=" + e.id); assert.equal(d2.data.storageDeleted, false); assert.equal(rows.length, 1);
});

test("erros reais do Supabase aparecem no retorno (nunca mascarados)", async () => {
  failInsert = true;
  const r = await up(png(9), "image/png");
  assert.equal(r.status, 502); assert.equal(r.data.code, "SALVAR_FALHOU"); assert.match(r.data.message, /42501.*permission denied/);
});

test("front-end e migration: aba na barra, filtros, busca, 3 ações, captura passiva e SQL exato", () => {
  const fe = fs.readFileSync(__dirname + "/../media-library.js", "utf8"), idx = fs.readFileSync(__dirname + "/../index.html", "utf8"), sql = fs.readFileSync(__dirname + "/../supabase/migrations/media_library.sql", "utf8");
  assert(/media-library\.js/.test(idx) && idx.indexOf("social-publisher.js") < idx.indexOf("media-library.js"), "script carregado depois de Publicar & Agendar");
  for (const t of ["🗂️ Minha Biblioteca", "Todos", "🎬 Vídeos", "🖼️ Imagens PNG", "🔎 Buscar", "itens salvos", "🎬 Usar no Vídeo", "📲 Publicar / Agendar", "⬇️ Baixar", "🗑️ Excluir", "Remover Fundo", "Superprodução", "Creative Studio", "ml-checker"]) assert(fe.includes(t), t);
  assert(fe.includes("__nxHookSkip") && fe.includes("window.__nxSocialPublisher"), "reuso sem gatilho pago e envio ao Publicar & Agendar");
  assert(!/\/api\/(generate|checkout|hidden-)/.test(fe), "nenhuma chamada a motores/pagamentos");
  for (const t of ["create table if not exists public.user_media_library", "media_type text not null check (media_type in ('video', 'image'))".replace(/ text /, "  text ").replace(/\s+/g, " "), "user_media_library_user_created", "(user_id, created_at desc)", "enable row level security", "grant all on table public.user_media_library to service_role, authenticated"]) assert(sql.replace(/\s+/g, " ").includes(t), t);
});

// ---- front-end (executado em VM com DOM/fetch simulados; sem rede, sem IA paga) ----
function loadFront(domById, domAll, apiHandler) {
  const vm = require("node:vm"), calls = [];
  const win = { __nxHeroPngDataUrl: undefined };
  const store = { "sb-x-auth-token": JSON.stringify({ access_token: "t1" }) };
  const ctx = {
    window: win, console: { warn() {}, log() {} }, Blob, URL, Image: function () {}, setTimeout, clearTimeout, setInterval: () => 0, encodeURIComponent, decodeURIComponent, Promise, Date, JSON,
    localStorage: Object.defineProperties({ ...store }, { getItem: { value: (k) => store[k] ?? null }, setItem: { value: (k, v) => { store[k] = String(v); } }, removeItem: { value: () => {} } }),
    MutationObserver: function () { this.observe = () => {}; },
    indexedDB: { open() { const r = {}; setTimeout(() => r.onerror && r.onerror(), 0); return r; } },
    document: { readyState: "loading", hidden: false, addEventListener() {}, getElementById: (id) => domById[id] || null, querySelectorAll: (sel) => domAll[sel] || [], createElement() { return {}; }, body: {} },
    fetch: async (url, o = {}) => {
      if (String(url).startsWith("/api/media-library")) { calls.push({ url, method: o.method, headers: o.headers, body: o.body }); return apiHandler(url, o); }
      if (/^data:/.test(url)) { const b = Buffer.from(url.split(",")[1], "base64"); return new Response(new Blob([b], { type: url.slice(5, url.indexOf(";")) })); }
      return new Response(new Blob([Buffer.alloc(5)], { type: "video/mp4" }));
    }
  };
  ctx.window.fetch = ctx.fetch; ctx.window.document = ctx.document; ctx.window.localStorage = ctx.localStorage; ctx.window.indexedDB = ctx.indexedDB; ctx.window.MutationObserver = ctx.MutationObserver;
  Object.keys(ctx).forEach((k) => { if (!(k in win)) win[k] = ctx[k]; });
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + "/../media-library.js", "utf8"), ctx);
  return { api: ctx.window.__nxMlInternals, calls, win };
}
const el = (src, extra = {}) => ({ getAttribute: (k) => (k === "src" ? src : null), style: { display: "block" }, classList: { contains: (c) => (extra.cls || []).includes(c) }, naturalWidth: 720, naturalHeight: 1280, ...extra });
const PNG_B64 = "data:image/png;base64," + Buffer.from([137, 80, 78, 71, 1, 2, 3]).toString("base64");

test("captura: reconhece os seletores reais (PNG sem fundo, Hero Frontal, 9:16, produto transparente, vídeo final) e envia ao /api/media-library", async () => {
  const dom = { nxAngle1Thumb: el(PNG_B64), nxAngle2Thumb: el(PNG_B64 + "AA", { style: { display: "none" } }), thumbPreview: el(PNG_B64 + "BB", { cls: ["checker-bg"] }), outPlayer: Object.assign(el("blob:https://x/abc"), { videoWidth: 1080, videoHeight: 1920 }), inlineProductName: { value: "Tênis" } };
  const all = { "img.preview-png": [el(PNG_B64 + "CC")], "img.preview-916": [el("https://cdn.example.com/i.jpg")] };
  const { api } = loadFront(dom, all, async () => json({ ok: true, item: {} }));
  const c = api.candidates();
  assert.deepEqual(Array.from(c.map((x) => x.source + "|" + x.title + "|" + x.kind)), [
    "Remover Fundo|Tênis (sem fundo)|image", "Superprodução|Tênis (imagem 9:16)|image", "Superprodução|Tênis (Hero Frontal)|image", "Remover Fundo|Tênis (sem fundo)|image", "Superprodução|Tênis|video"]);
  assert(!c.some((x) => x.title.includes("2º ângulo")), "elemento oculto é ignorado");
});

test("captura: envia o PNG com cabeçalhos corretos; erro do servidor (RLS/Storage/tabela) aparece no estado/banner, nunca silencioso", async () => {
  const dom = { thumbPreview: el(PNG_B64, { cls: ["checker-bg"] }), inlineProductName: { value: "Mochila" } };
  const ok = loadFront(dom, {}, async () => json({ ok: true, duplicate: false, item: {} }));
  ok.api.enqueue(ok.api.candidates()[0]); await ok.api.whenIdle();
  assert.equal(ok.calls.length, 1); assert.equal(ok.calls[0].method, "POST"); assert.equal(ok.calls[0].headers["Content-Type"], "image/png");
  assert.equal(decodeURIComponent(ok.calls[0].headers["x-source-module"]), "Remover Fundo"); assert.equal(decodeURIComponent(ok.calls[0].headers["x-title"]), "Mochila (sem fundo)");
  assert.equal(ok.calls[0].headers["Authorization"], "Bearer t1");
  assert.equal((ok.api.state.errors || []).length, 0);
  // servidor devolve erro real do Supabase
  const bad = loadFront(dom, {}, async () => json({ ok: false, code: "SALVAR_FALHOU", message: "Não foi possível salvar na biblioteca. Motivo: HTTP 404 42P01 relation \"public.user_media_library\" does not exist" }, 502));
  bad.api.enqueue(bad.api.candidates()[0]); await bad.api.whenIdle();
  assert.equal(bad.api.state.errors.length, 1); assert.match(bad.api.state.errors[0], /Mochila \(sem fundo\).*42P01.*does not exist/);
  // mesma mídia com falha não é reenviada em loop (backoff de 60s)
  bad.api.enqueue(bad.api.candidates()[0]); await bad.api.whenIdle(); assert.equal(bad.calls.length, 1);
});

test("botão '+ Salvar mídia atual': força a captura do que está na tela, informa resultado e avisa quando não há nada", async () => {
  const toasts = [];
  const mkEl = (id) => ({ id, disabled: false, textContent: "", className: "", hidden: false, appendChild() {} });
  const dom = { thumbPreview: el(PNG_B64, { cls: ["checker-bg"] }), mlSaveNow: mkEl("mlSaveNow"), mlMsg: mkEl("mlMsg"), mlGrid: mkEl("mlGrid"), mlCount: mkEl("mlCount") };
  const f = loadFront(dom, {}, async (url) => (String(url).includes("limit=") ? json({ ok: true, items: [], total: 0 }) : json({ ok: true, duplicate: false, item: {} })));
  await f.api.saveCurrent(); await new Promise((r) => setTimeout(r, 20));
  assert.equal(f.calls.filter((c) => c.method === "POST").length, 1); assert.match(dom.mlMsg.textContent, /1 salva\(s\), 0 já/); assert.equal(dom.mlSaveNow.disabled, false);
  const empty = loadFront({ mlSaveNow: mkEl("mlSaveNow"), mlMsg: mkEl("mlMsg") }, {}, async () => json({ ok: true }));
  await empty.api.saveCurrent(); await new Promise((r) => setTimeout(r, 20));
  assert.match(empty.win.document.getElementById("mlMsg").textContent, /Nenhuma imagem ou vídeo gerado/);
});

test("front-end: observa fetch de geração sem alterar a promessa, tem botão manual e banner de erro", () => {
  const fe = fs.readFileSync(__dirname + "/../media-library.js", "utf8");
  for (const t of ["img.preview-png", "img.preview-916", "nxAngle1Thumb", "nxAngle2Thumb", "thumbPreview", "outPlayer", "__nxHeroPngDataUrl", "+ Salvar mídia atual", "mlBanner", "Falha ao salvar automaticamente", "window.fetch = wrapped", "/api\\/(generate|hidden-video"]) assert(fe.includes(t), t);
  assert(fe.includes("return p;"), "devolve a promessa original intacta");
});
