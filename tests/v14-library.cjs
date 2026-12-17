#!/usr/bin/env node
/* NEXORA.AI — MINHA BIBLIOTECA v2: handler REAL functions/api/library.js com Supabase + Storage + CDN remota SIMULADOS em memória.
 * Sem rede real, sem fornecedor de mídia, sem SQL em produção.
 *   node tests/v14-library.cjs */
const fs = require("fs"), path = require("path"), url = require("url");
const ROOT = path.resolve(__dirname, "..");
let pass = 0, fail = 0;
const ok = (n, c, i) => { if (c) { pass++; console.log("  ✔ " + n); } else { fail++; console.log("  ✘ " + n + (i !== undefined ? " — " + (typeof i === "string" ? i : JSON.stringify(i).slice(0, 300)) : "")); } };

const SB = "https://sb.test";
const BUCKET = "nx-library-private";
const USERS = { tokA: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", tokB: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb" };
const S = { rows: [], quota: [], objects: new Map(), remote: new Map(), remoteCalls: [], mediaCalls: 0, sbCalls: 0, storageMissing: false, failDelete: false, seq: 0 };

// PNG mínimo válido (assinatura + IHDR); colorType 6 = RGBA (alfa), 2 = RGB. Padding opcional para ocupar bytes.
function pngBytes(w, h, ct = 6, pad = 0) {
  const b = Buffer.alloc(33 + pad);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8); b.write("IHDR", 12, "ascii");
  b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); b[24] = 8; b[25] = ct;
  if (pad) b.fill(0x41, 33);
  return b;
}
const jpgBytes = (n = 64) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(n, 0x22)]);
const dURL = (buf, mime) => `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
const PNG = dURL(pngBytes(720, 1280, 6), "image/png");
const PNG_RGB = dURL(pngBytes(720, 1280, 2), "image/png");
const JPG = dURL(jpgBytes(), "image/jpeg");
const WEBP = dURL(Buffer.concat([Buffer.from("RIFF"), Buffer.from([0, 0, 0, 0]), Buffer.from("WEBP"), Buffer.alloc(8)]), "image/webp");

function filterRows(qs) {
  return S.rows.filter((r) => {
    for (const col of ["user_id", "id", "product_key"]) {
      const v = qs.get(col); if (v && v.startsWith("eq.") && String(r[col]) !== decodeURIComponent(v.slice(3))) return false;
    }
    const or = qs.get("or");
    if (or) { const q = /ilike\."\*(.*?)\*"/.exec(or); if (q && !(String(r.name).toLowerCase().includes(q[1].toLowerCase()))) return false; }
    return true;
  });
}

globalThis.fetch = async (u, opt = {}) => {
  u = String(u);
  const method = (opt.method || "GET").toUpperCase();
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
  if (u.startsWith(SB + "/auth/v1/user")) {
    const tok = String((opt.headers || {}).Authorization || "").replace("Bearer ", "");
    return USERS[tok] ? J({ id: USERS[tok] }) : J({ msg: "bad jwt" }, 401);
  }
  if (u.startsWith(SB + "/rest/v1/nx_library_quota")) {
    const uid = new URL(u).searchParams.get("user_id").replace("eq.", "");
    const q = S.quota.find((x) => x.user_id === uid);
    return J(q ? [{ max_bytes: q.max_bytes }] : []);
  }
  if (u.startsWith(SB + "/rest/v1/nx_product_library")) {
    S.sbCalls++;
    const qs = new URL(u).searchParams;
    if (method === "GET") return J(filterRows(qs).map((r) => ({ ...r })));
    if (method === "POST") {
      const b = JSON.parse(opt.body);
      if (S.rows.some((r) => r.user_id === b.user_id && r.product_key === b.product_key)) return J({ code: "23505" }, 409);
      S.rows.push({ created_at: new Date().toISOString(), ...b }); return new Response(null, { status: 201 });
    }
    if (method === "PATCH") { const b = JSON.parse(opt.body); filterRows(qs).forEach((r) => Object.assign(r, b)); return new Response(null, { status: 204 }); }
    if (method === "DELETE") { const hit = filterRows(qs); S.rows = S.rows.filter((r) => !hit.includes(r)); return J(hit); }
  }
  if (u.startsWith(SB + "/storage/v1/")) {
    const p = new URL(u).pathname.replace("/storage/v1/", "");
    if (S.storageMissing) return J({ message: "Bucket not found" }, 404);
    if (method === "POST" && p.startsWith("object/sign/")) {
      const key = decodeURIComponent(p.slice("object/sign/".length + BUCKET.length + 1));
      return S.objects.has(key) ? J({ signedURL: `/object/sign/${BUCKET}/${key}?token=t` }) : J({ message: "Object not found" }, 400);
    }
    if (method === "GET" && p.startsWith("object/info/")) {
      const key = decodeURIComponent(p.slice("object/info/".length + BUCKET.length + 1));
      return S.objects.has(key) ? J({ name: key }) : J({ message: "not found" }, 404);
    }
    if (method === "POST" && p.startsWith("object/" + BUCKET + "/")) {
      const key = decodeURIComponent(p.slice(("object/" + BUCKET + "/").length));
      S.objects.set(key, Buffer.from(opt.body)); return J({ Key: key }, 200);
    }
    if (method === "DELETE" && p === "object/" + BUCKET) {
      if (S.failDelete) return J({ message: "boom" }, 500);
      for (const k of JSON.parse(opt.body).prefixes) S.objects.delete(k);
      return J([]);
    }
  }
  if (/fal\.(run|ai|media)|queue\.fal|openrouter/.test(u)) { S.mediaCalls++; return J({ error: "bloqueado no teste" }, 500); }
  if (u.startsWith("https://")) { // CDN remota simulada: só registra a chamada e responde o que o teste preparou
    S.remoteCalls.push(u);
    const r = S.remote.get(u);
    if (!r) return new Response("nf", { status: 404 });
    if (r.location) return new Response(null, { status: r.status || 302, headers: { location: r.location } });
    return new Response(r.body, { status: 200, headers: { "content-type": r.mime || "image/png", ...(r.len ? { "content-length": String(r.len) } : {}) } });
  }
  return J({ error: "rota não simulada: " + u }, 500);
};

const reqOf = (token, body) => new Request("https://x.test/api/library", { method: "POST", headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) }, body: JSON.stringify(body) });
const baseEnv = () => ({ SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon-test", SUPABASE_SERVICE_ROLE_KEY: "service-test" });
const resetStore = () => { S.rows = []; S.quota = []; S.objects.clear(); S.remote.clear(); S.remoteCalls = []; S.storageMissing = false; S.failDelete = false; };
const userObjects = (uid) => [...S.objects.keys()].filter((k) => k.startsWith(uid + "/"));

(async () => {
  const src = path.join(ROOT, "functions", "api", "library.js");
  const tmp = path.join(ROOT, "functions", "api", "__nx_tmp_library.mjs");
  fs.writeFileSync(tmp, fs.readFileSync(src, "utf8"));
  process.on("exit", () => { try { fs.unlinkSync(tmp); } catch (_) {} });
  const L = await import(url.pathToFileURL(tmp).href);
  const call = async (token, body, env = baseEnv()) => { const r = await L.onRequestPost({ request: reqOf(token, body), env }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
  const save = (token, extra = {}, env) => call(token, { action: "save", name: "Creme X", link: "https://www.tiktok.com/view/product/1234567890123", data: { desc: "Creme" }, images: { transparent: PNG, clean: JPG, original: JPG, thumb: WEBP }, ...extra }, env);

  console.log("== Minha Biblioteca v2 (servidor, Storage/CDN simulados) ==");
  resetStore();
  ok("sem token → 401", (await call(null, { action: "list" })).s === 401);
  ok("ação desconhecida → 400", (await call("tokA", { action: "hack" })).s === 400);
  ok("sem Hero PNG → 400 LIB_NOT_READY", (await save("tokA", { images: { clean: JPG } })).j.code === "LIB_NOT_READY");
  ok("formato não suportado (data:image/gif) → 400 LIB_IMAGE", (await save("tokA", { images: { transparent: "data:image/gif;base64,R0lGOD" } })).j.code === "LIB_IMAGE");
  ok("tipo declarado ≠ conteúdo (JPEG declarado como PNG) → LIB_IMAGE", (await save("tokA", { images: { transparent: "data:image/png;base64," + jpgBytes().toString("base64") } })).j.code === "LIB_IMAGE");
  ok("PNG com dimensão acima de 4096 → LIB_IMAGE", (await save("tokA", { images: { transparent: dURL(pngBytes(5000, 10), "image/png") } })).j.code === "LIB_IMAGE");
  ok("imagem acima de 8 MB → LIB_IMAGE", (await save("tokA", { images: { transparent: "data:image/png;base64," + "A".repeat(11200000) } })).j.code === "LIB_IMAGE");
  ok("sem nome → 400", (await save("tokA", { name: " " })).j.code === "LIB_NAME");

  // ---- persistência: Storage privado + metadados (sem base64 no banco)
  const s1 = await save("tokA", { user_id: USERS.tokB, data: { desc: "x", evil: "y" } });
  ok("salvar: created, dono = token (user_id forjado ignorado)", s1.j.action === "created" && S.rows[0].user_id === USERS.tokA, s1.j);
  const row = S.rows[0];
  ok("plataforma e ID original gravados (tiktok:1234567890123)", row.platform === "tiktok" && row.external_id === "1234567890123" && row.product_key === "tiktok:1234567890123", row);
  ok("banco não contém data URL/base64 de imagem", !JSON.stringify(S.rows).includes("data:image"));
  ok("imagens gravadas no bucket privado sob <uid>/<id>/", userObjects(USERS.tokA).length === 4 && userObjects(USERS.tokA).every((k) => k.startsWith(`${USERS.tokA}/${row.id}/`)), userObjects(USERS.tokA));
  ok("bytes preservados (hero idêntico ao enviado)", S.objects.get(row.images.transparent.path).equals(pngBytes(720, 1280, 6)));
  ok("transparência detectada no PNG RGBA (alpha:true)", row.images.transparent.alpha === true && row.images.transparent.w === 720 && row.images.transparent.h === 1280);
  const s1b = await save("tokA", { images: { transparent: PNG_RGB } });
  ok("PNG RGB (sem alfa) é aceito e marcado alpha:false", s1b.j.action === "updated" && S.rows[0].images.transparent.alpha === false);

  // ---- identidade e duplicidade: por plataforma+ID, nunca por foto
  const dup = await save("tokA", { link: "https://www.tiktok.com/view/product/1234567890123?share=1" });
  ok("mesmo produto (mesmo ID) → atualiza, não duplica", dup.j.action === "updated" && S.rows.filter((r) => r.user_id === USERS.tokA).length === 1);
  const short = await save("tokA", { link: "https://vt.tiktok.com/ZZZ/", externalId: "1234567890123" });
  ok("link curto + ID canônico informado → mesmo produto (atualiza)", short.j.action === "updated" && S.rows.length === 1, short.j);
  const samePhoto = await save("tokA", { name: "Outro produto", link: "https://www.tiktok.com/view/product/9999999999999" });
  ok("MESMA FOTO com ID diferente → produto novo (nunca identifica pela foto)", samePhoto.j.action === "created" && S.rows.length === 2);
  const noId = await save("tokA", { name: "Sem link", link: "" });
  ok("sem link nem ID → chave manual:<uuid>, registro novo", noId.j.action === "created" && noId.j.platform === "manual" && S.rows[2].product_key.startsWith("manual:"));
  const reuseManual = await save("tokA", { id: S.rows[2].id, name: "Sem link editado", link: "" });
  ok("reenvio por id (produto carregado) atualiza o mesmo registro", reuseManual.j.action === "updated" && S.rows[2].name === "Sem link editado" && S.rows.length === 3);
  const sho = await save("tokA", { name: "Shopee", link: "https://shopee.com.br/Produto-i.111.222" });
  ok("Shopee: ID shopid.itemid", S.rows.some((r) => r.product_key === "shopee:111.222"));
  const ml = await save("tokA", { name: "ML", link: "https://www.mercadolivre.com.br/produto-MLB-1234567890" });
  ok("Mercado Livre: MLB + número", S.rows.some((r) => r.product_key === "mercadolivre:MLB1234567890"));

  // ---- substituição de imagem: objeto antigo removido, novo referenciado
  await save("tokA", { images: { transparent: PNG_RGB } }); const before = S.rows[0].images.transparent.path;
  await save("tokA", { images: { transparent: PNG } });
  ok("nova versão do Hero: caminho novo e objeto antigo removido", S.rows[0].images.transparent.path !== before && !S.objects.has(before));

  // ---- isolamento
  const idA = S.rows.find((r) => r.user_id === USERS.tokA && r.external_id === "1234567890123").id;
  const lB = await call("tokB", { action: "list" });
  ok("usuário B não vê itens de A na lista", lB.j.items.length === 0, lB.j);
  ok("get de item alheio → 404", (await call("tokB", { action: "get", id: idA })).s === 404);
  ok("delete de item alheio → 404 e nada removido", (await call("tokB", { action: "delete", id: idA })).s === 404 && S.rows.some((r) => r.id === idA));
  ok("repair de item alheio → 404", (await call("tokB", { action: "repair", id: idA })).s === 404);
  const sB = await save("tokB", { name: "Mesmo produto do B", link: "https://www.tiktok.com/view/product/1234567890123" });
  ok("usuário B salva o mesmo produto → registro próprio", sB.j.action === "created" && S.rows.filter((r) => r.external_id === "1234567890123").length === 2);

  // ---- get com URLs assinadas e disponibilidade
  const g = await call("tokA", { action: "get", id: idA });
  ok("get devolve URLs assinadas e disponibilidade por tipo", g.s === 200 && g.j.item.images.transparent.available === true && g.j.item.images.transparent.url.includes("/storage/v1/object/sign/"), g.j);
  ok("get não expõe o campo de caminho de Storage (só URL assinada temporária)", !JSON.stringify(g.j).includes('"path"'));
  const pth = S.rows.find((r) => r.id === idA).images.clean.path; S.objects.delete(pth);
  const g2 = await call("tokA", { action: "get", id: idA });
  ok("objeto removido do Storage → available:false (sem quebrar)", g2.j.item.images.clean.available === false && g2.j.item.images.transparent.available === true);
  const rep = await call("tokA", { action: "repair", id: idA });
  ok("repair sem origem remota → needsReprocess (nunca gera mídia)", rep.j.needsReprocess === true && rep.j.repaired === 0 && S.mediaCalls === 0, rep.j);

  // ---- lista: miniatura assinada e uso de cota
  const l = await call("tokA", { action: "list" });
  ok("list devolve miniatura assinada, bytes e cota", l.j.items.length >= 1 && l.j.items[0].thumb.includes("/object/sign/") && l.j.usedBytes > 0 && l.j.limitBytes === 300 * 1048576, { u: l.j.usedBytes, lim: l.j.limitBytes });
  const q = await call("tokA", { action: "list", q: "Shopee" });
  ok("busca restringe por nome", q.j.items.length === 1 && q.j.items[0].name === "Shopee", q.j);

  // ---- galeria remota: SSRF, redirecionamento, limites e formato
  const okUrl = "https://static.tiktokcdn.com/img/a.png";
  S.remote.set(okUrl, { body: pngBytes(800, 800, 2), mime: "image/png" });
  const badFmt = "https://p16.tiktokcdn.com/bad.jpg"; S.remote.set(badFmt, { body: Buffer.from("<html>no</html>"), mime: "text/html" });
  const big = "https://p16.tiktokcdn.com/big.png"; S.remote.set(big, { body: pngBytes(10, 10), mime: "image/png", len: 9 * 1048576 });
  const redirPriv = "https://p16.tiktokcdn.com/redir.png"; S.remote.set(redirPriv, { location: "https://169.254.169.254/latest" });
  const redirOk = "https://p17.tiktokcdn.com/redir.png"; S.remote.set(redirOk, { location: okUrl });
  const blocked = ["http://static.tiktokcdn.com/x.png", "https://169.254.169.254/x.png", "https://localhost/x.png", "https://evil.com/x.png", "https://tiktokcdn.com.evil.com/x.png", "https://user:pw@static.tiktokcdn.com/x.png", "https://static.tiktokcdn.com:8443/x.png", "https://10.0.0.5/x.png"];
  S.remoteCalls = [];
  const gal = await save("tokA", { remoteImages: [okUrl, badFmt, big, redirPriv, redirOk, ...blocked] });
  const hostCalls = S.remoteCalls.map((u) => new URL(u).hostname);
  ok("galeria: só URLs permitidas foram buscadas (nada bloqueado chegou ao fetch)", !hostCalls.some((h) => /169\.254|localhost|evil|10\.0\.0\.5/.test(h)) && S.remoteCalls.every((u) => u.startsWith("https://")) && !S.remoteCalls.some((u) => u.startsWith("http://static")), S.remoteCalls);
  ok("redirect para IP privado não é seguido", !S.remoteCalls.some((u) => u.includes("169.254")));
  ok("imagem válida (CDN, redirect permitido) salva na galeria", gal.j.galleryKept === 2 && gal.j.gallerySkipped >= 6, gal.j);
  const rowA = S.rows.find((r) => r.external_id === "1234567890123" && r.user_id === USERS.tokA);
  ok("galeria registrada como referência (sourceUrl + host), não como imagem visual", rowA.gallery.length === 2 && rowA.gallery.every((x) => x.sourceUrl && x.host && x.path));
  const keep = await save("tokA", { remoteImages: ["https://evil.com/y.png"] });
  ok("galeria nova toda inválida NÃO apaga a galeria anterior", keep.j.galleryKept === 2 && S.rows.find((r) => r.id === rowA.id).gallery.length === 2);

  // ---- recuperação pela origem remota
  const gp = rowA.gallery[0].path; S.objects.delete(gp);
  S.remoteCalls = [];
  const rp = await call("tokA", { action: "repair", id: rowA.id });
  ok("repair re-baixa só a foto da galeria perdida (origem remota)", rp.j.repaired === 1 && S.remoteCalls.length === 1 && S.objects.size > 0, rp.j);
  ok("repair restaura o objeto e atualiza a referência", S.rows.find((r) => r.id === rowA.id).gallery.every((x) => S.objects.has(x.path)));

  // ---- cota configurável
  resetStore(); // limpa e reconstrói um usuário com cota pequena
  const smallEnv = { ...baseEnv(), NX_LIBRARY_QUOTA_MB: "1" };
  const first = await save("tokA", { name: "Grande", link: "https://www.tiktok.com/view/product/1111111111111", images: { transparent: dURL(pngBytes(720, 1280, 6, 700000), "image/png") } }, smallEnv);
  ok("primeiro produto cabe na cota de 1 MB", first.s === 200, first.j);
  const objBefore = S.objects.size;
  const over = await save("tokA", { name: "Estoura", link: "https://www.tiktok.com/view/product/2222222222222", images: { transparent: dURL(pngBytes(720, 1280, 6, 700000), "image/png") } }, smallEnv);
  ok("segundo produto acima da cota → 413 LIB_QUOTA com uso e limite", over.s === 413 && over.j.code === "LIB_QUOTA" && over.j.limitBytes === 1048576 && over.j.usedBytes > 1048576, over.j);
  ok("cota recusada não envia nada ao Storage", S.objects.size === objBefore);
  S.quota.push({ user_id: USERS.tokA, max_bytes: 10 * 1048576 });
  const override = await save("tokA", { name: "Estoura", link: "https://www.tiktok.com/view/product/2222222222222", images: { transparent: dURL(pngBytes(720, 1280, 6, 700000), "image/png") } }, smallEnv);
  ok("override por usuário (nx_library_quota) libera o salvamento", override.s === 200, override.j);

  // ---- exclusão segura
  const idF = S.rows.find((r) => r.name === "Grande").id;
  S.failDelete = true;
  const fd = await call("tokA", { action: "delete", id: idF }, smallEnv);
  ok("falha ao apagar arquivos → 502 e o registro é mantido", fd.s === 502 && S.rows.some((r) => r.id === idF));
  S.failDelete = false;
  const dd = await call("tokA", { action: "delete", id: idF }, smallEnv);
  ok("exclusão remove arquivos e registro", dd.j.deleted === 1 && !S.rows.some((r) => r.id === idF) && userObjects(USERS.tokA).every((k) => !k.includes(`/${idF}/`)), dd.j);

  // ---- Storage ausente e tabela ausente
  resetStore();
  S.storageMissing = true;
  const sm = await save("tokA", {});
  ok("bucket privado ausente → 503 LIB_STORAGE_MISSING sem criar linha", sm.s === 503 && sm.j.code === "LIB_STORAGE_MISSING" && S.rows.length === 0, sm.j);
  S.storageMissing = false;
  ok("sem configuração do Supabase → 503 LIB_CONFIG", (await call("tokA", { action: "list" }, { ...baseEnv(), SUPABASE_SERVICE_ROLE_KEY: "" })).j.code === "LIB_CONFIG");
  ok("nenhuma chamada a fornecedor de mídia no fluxo inteiro", S.mediaCalls === 0, S.mediaCalls);

  console.log(`\n${pass} passaram · ${fail} falharam`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("ERRO FATAL:", e); process.exit(1); });
