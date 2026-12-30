// Testes GRATUITOS do módulo "Publicar & Agendar": nenhuma chamada de rede real (fetch totalmente simulado).
const test = require("node:test"), assert = require("node:assert/strict");
const U1 = "11111111-1111-1111-1111-111111111111", U2 = "22222222-2222-2222-2222-222222222222";
const USERS = { t1: U1, t2: U2 };
const ENV = { SUPABASE_URL: "https://db.example", SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "service-secret", CRON_SECRET: "cron-secret",
  YOUTUBE_CLIENT_ID: "yt-id", YOUTUBE_CLIENT_SECRET: "yt-sec", META_APP_ID: "meta-id", META_APP_SECRET: "meta-sec", TIKTOK_CLIENT_KEY: "tt-key", TIKTOK_CLIENT_SECRET: "tt-sec" };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", ...h } });
let tables, hits, nextId;
const reset = () => { tables = { social_connections: [], scheduled_posts: [] }; hits = []; nextId = 1; };
function matches(row, params) {
  for (const [k, v] of params) {
    if (["select", "order", "limit", "on_conflict"].includes(k)) continue;
    if (k === "or") { const stale = /claimed_at\.lt\.([^,)]+)/.exec(v)?.[1]; if (!(row.claimed_at == null || (stale && row.claimed_at < stale))) return false; continue; }
    if(v==="is.null"){if(row[k]!=null)return false;continue;}
    if (v.startsWith("eq.")) { if (String(row[k]) !== v.slice(3)) return false; } else if (v.startsWith("lte.")) { if (!(row[k] <= v.slice(4))) return false; }
  }
  return true;
}
const realFetch = global.fetch;
test.before(() => { global.fetch = async (url, o = {}) => {
  const u = new URL(url), m = o.method || "GET";
  if (u.pathname === "/auth/v1/user") { const id = USERS[String(o.headers.Authorization).replace("Bearer ", "")]; return id ? json({ id, email: id + "@x.test" }) : json({}, 401); }
  const t = /^\/rest\/v1\/(social_connections|scheduled_posts)$/.exec(u.pathname);
  if (u.hostname === "db.example" && t) {
    const rows = tables[t[1]];
    if (m === "GET") { const cols = (u.searchParams.get("select") || "*").split(","); return json(rows.filter((r) => matches(r, u.searchParams)).map((r) => (cols[0] === "*" ? { ...r } : Object.fromEntries(cols.map((c) => [c, r[c]]))))); }
    if (m === "POST") {
      const items = [].concat(JSON.parse(o.body)), out = [];
      for (const it of items) {
        if (t[1] === "social_connections") { const i = rows.findIndex((r) => r.user_id === it.user_id && r.platform === it.platform); if (i >= 0) { Object.assign(rows[i], it); out.push(rows[i]); continue; } }
        const row = { id: "00000000-0000-0000-0000-" + String(nextId++).padStart(12, "0"), claimed_at: null, ...it }; rows.push(row); out.push(row);
      }
      return json(out, 201);
    }
    if (m === "PATCH") { const hit = rows.filter((r) => matches(r, u.searchParams)); hit.forEach((r) => Object.assign(r, JSON.parse(o.body))); return json(hit.map((r) => ({ ...r }))); }
    if (m === "DELETE") { tables[t[1]] = rows.filter((r) => !matches(r, u.searchParams)); return json({}); }
  }
  if(u.pathname==="/storage/v1/object/sign/nexora-private-media"){
    return json(JSON.parse(o.body).paths.map(path=>({path,signedURL:"/object/sign/nexora-private-media/"+path+"?token=test"})));
  }
  hits.push(u.hostname + u.pathname);
  if (u.hostname === "www.googleapis.com" && u.pathname === "/upload/youtube/v3/videos") { globalThis.__ytInit = JSON.parse(o.body); return new Response("{}", { status: 200, headers: { location: "https://upload.youtube.example/u/1" } }); }
  if (u.hostname === "upload.youtube.example") return json({ id: "YTV1" });
  if (u.hostname === "cdn.example.com" || u.pathname.startsWith("/storage/v1/object/sign/nexora-private-media/social/")) return new Response(new Uint8Array([1, 2, 3, 4, 5]), { status: 200, headers: { "Content-Type": "video/mp4" } });
  if (u.hostname === "graph-video.facebook.com" && u.pathname.endsWith("/PAGE1/videos")) { globalThis.__fbForm = o.body; return json({ id: "FBVID1" }); }
  if (u.hostname === "open.tiktokapis.com" && u.pathname === "/v2/post/publish/creator_info/query/") { globalThis.__ttCI = true; return json({ data: globalThis.__ttCreator || { creator_nickname:"TikTok Teste",creator_username:"tt",max_video_post_duration_sec:300,privacy_level_options: ["SELF_ONLY"], comment_disabled: false, duet_disabled: false, stitch_disabled: true }, error: { code: "ok" } }); }
  if (u.hostname === "open.tiktokapis.com" && u.pathname === "/v2/post/publish/video/init/" && globalThis.__ttFail) return json({ error: { code: "spam_risk", message: "Please review our integration guidelines" } }, 400);
  if (u.hostname === "open.tiktokapis.com" && u.pathname === "/v2/post/publish/video/init/") { globalThis.__ttInit = JSON.parse(o.body); return json({ data: { publish_id: "v_pub_test~v2.123" }, error: { code: "ok" } }); }
  if (u.hostname === "open.tiktokapis.com" && u.pathname.endsWith("/status/fetch/")) return json({data:{status:"PUBLISH_COMPLETE"},error:{code:"ok"}});
  if (u.hostname === "oauth2.googleapis.com" && u.pathname === "/token") return json({ access_token: "yt-access", refresh_token: "yt-refresh", expires_in: 3600 });
  if (u.hostname === "oauth2.googleapis.com") return json({});
  if (u.hostname === "youtube.googleapis.com" && u.pathname === "/youtube/v3/channels") return json({ items: [{ id: "UCabcdefghijklmnopqrstuv", snippet: { title: "Canal Teste" } }] });
  if (u.hostname === "graph.facebook.com") {
    if (globalThis.__biz) { // Facebook Login for Business: fb_exchange_token recusado, me/accounts vazio, Páginas só via debug_token
      if (u.pathname.endsWith("/oauth/access_token") && u.searchParams.get("grant_type") === "fb_exchange_token") return json({ error: { code: 100, message: "recusado" } }, 400);
      if (u.pathname.endsWith("/me/accounts")) return json({ data: [] });
      if (u.pathname.endsWith("/debug_token")) { hits.push("debug:" + u.searchParams.get("access_token")); return json({ data: { granular_scopes: [{ scope: "pages_show_list", target_ids: ["PAGE1"] }] } }); }
      if (u.pathname.endsWith("/PAGE1")) return json({ id: "PAGE1", name: "Minha Página", access_token: "page-token", instagram_business_account: { id: "IG1", username: "meuinsta" } });
    }
    if (u.pathname.endsWith("/oauth/access_token")) return json({ access_token: "meta-user-token" });
    if (u.pathname.endsWith("/me/accounts")) return json({ data: [{ id: "PAGE1", name: "Minha Página", access_token: "page-token", instagram_business_account: { id: "IG1", username: "meuinsta" } }] });
    if (u.pathname.endsWith("/IG1/media")) return json({ id: "CREATION1" });
    if (u.pathname.endsWith("/CREATION1")) { globalThis.__igPolls = (globalThis.__igPolls || 0) + 1; globalThis.__igFields = u.searchParams.get("fields"); return globalThis.__igErr ? json({ status_code: "ERROR", status: "Erro 2207026: formato inválido" }) : json({ status_code: globalThis.__igPolls < (globalThis.__igNeed || 1) ? "IN_PROGRESS" : "FINISHED" }); }
    if (u.pathname.endsWith("/IG1/media_publish")) return json({ id: "IGPOST1" });
  }
  throw Error("Requisição inesperada (nenhuma rede real é permitida): " + url);
}; });
test.after(() => { global.fetch = realFetch; });
test.beforeEach(reset);

async function call(body, { token = "t1", env = {}, cookie = "" } = {}) {
  const { onRequestPost } = await import("../functions/api/social.js");
  const headers = { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}), ...(cookie ? { cookie } : {}) };
  const r = await onRequestPost({ request: new Request("https://nexora-ai-czd.pages.dev/api/social", { method: "POST", headers, body: JSON.stringify(body) }), env: { ...ENV, ...env } });
  return { status: r.status, data: await r.json(), cookie: r.headers.get("set-cookie") || "" };
}
async function get(qs, { cookie = "", headers = {}, env = {} } = {}) {
  const { onRequestGet } = await import("../functions/api/social.js");
  const r = await onRequestGet({ request: new Request("https://nexora-ai-czd.pages.dev/api/social?" + qs, { headers: { ...(cookie ? { cookie } : {}), ...headers } }), env: { ...ENV, ...env } });
  return { status: r.status, location: r.headers.get("location") || "", data: r.status === 302 ? null : await r.json() };
}
async function start(platform, token = "t1") {
  const r = await call({ action: "oauth-start", platform }, { token });
  assert.equal(r.status, 200);
  const url = new URL(r.data.url);
  return { url, state: url.searchParams.get("state"), cookie: r.cookie.split(";")[0] };
}

test("URLs OAuth oficiais: escopos, redirect_uri e state por rede", async () => {
  const yt = (await start("youtube")).url;
  assert.equal(yt.origin + yt.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(yt.searchParams.get("scope"), "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly");
  assert.equal(yt.searchParams.get("redirect_uri"), "https://nexora-ai-czd.pages.dev/api/social?action=oauth-callback&platform=youtube");
  assert.equal(yt.searchParams.get("client_id"), "yt-id"); assert.equal(yt.searchParams.get("access_type"), "offline");
  for (const p of ["instagram", "facebook"]) {
    const m = (await start(p)).url;
    assert.equal(m.hostname, "facebook.com");
    assert.equal(m.searchParams.get("scope"), "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish");
    assert.equal(m.searchParams.get("redirect_uri"), "https://nexora-ai-czd.pages.dev/api/social?action=oauth-callback&platform=meta");
    assert.equal(m.searchParams.get("client_id"), "meta-id");
  }
  const tt = (await start("tiktok")).url;
  assert.equal(tt.hostname, "www.tiktok.com"); assert.equal(tt.searchParams.get("client_key"), "tt-key");
  assert.equal(tt.searchParams.get("scope"), "user.info.basic,video.publish,video.upload");
  assert(!tt.href.includes("secret") && !tt.href.includes("tt-sec"), "segredo nunca vai na URL");
  assert.match((await call({ action: "oauth-start", platform: "youtube" })).cookie, /HttpOnly.*Secure|Secure.*HttpOnly/);
});

test("oauth-start exige login, rede válida e chave configurada", async () => {
  assert.equal((await call({ action: "oauth-start", platform: "youtube" }, { token: "" })).status, 401);
  assert.equal((await call({ action: "oauth-start", platform: "orkut" })).status, 400);
  const r = await call({ action: "oauth-start", platform: "tiktok" }, { env: { TIKTOK_CLIENT_KEY: "" } });
  assert.equal(r.status, 503); assert.equal(r.data.code, "CHAVE_NAO_CONFIGURADA");
});

test("callback válido troca o code, salva tokens do usuário do state e redireciona", async () => {
  const s = await start("youtube");
  const r = await get(`action=oauth-callback&platform=youtube&code=abc&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  assert.equal(r.status, 302); assert.equal(r.location, "/?social_connected=youtube");
  assert.equal(tables.social_connections.length, 1);
  const c = tables.social_connections[0];
  assert.equal(c.user_id, U1); assert.equal(c.account_name, "Canal Teste"); assert.equal(c.access_token, "yt-access"); assert.equal(c.refresh_token, "yt-refresh");
});

test("anti-CSRF: state adulterado, expirado, de outra rede ou sem cookie é rejeitado sem trocar code", async () => {
  const s = await start("youtube"), q = (st, p = "youtube") => `action=oauth-callback&platform=${p}&code=abc&state=${encodeURIComponent(st)}`;
  const [body, sig] = s.state.split(".");
  const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), u: U2 })).toString("base64url") + "." + sig;
  const expired = await (async () => { // assina um state já vencido com o mesmo segredo
    const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(ENV.SUPABASE_SERVICE_ROLE_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const b = Buffer.from(JSON.stringify({ u: U1, p: "youtube", n: s.cookie.split("=")[1], e: Date.now() - 1000 })).toString("base64url");
    return b + "." + Buffer.from(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(b))).toString("base64url");
  })();
  const bad = [
    [q(forged), s.cookie], [q(s.state + "x"), s.cookie], [q(expired), s.cookie], [q(s.state, "tiktok"), s.cookie],
    [q(s.state), ""], [q(s.state), "nx_social_n=outro-nonce"], ["action=oauth-callback&platform=youtube&code=abc", s.cookie],
  ];
  for (const [qs, cookie] of bad) { const r = await get(qs, { cookie }); assert.equal(r.location, "/?social_error=STATE_INVALIDO", qs.slice(0, 80)); }
  assert.equal(tables.social_connections.length, 0); assert.equal(hits.length, 0, "nenhum code foi trocado");
});

test("Meta: um login conecta Página (Facebook) e Instagram Profissional", async () => {
  const s = await start("instagram", "t2");
  const r = await get(`action=oauth-callback&platform=instagram&code=abc&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  assert.equal(r.location, "/?social_connected=instagram");
  assert.deepEqual(tables.social_connections.map((c) => c.platform + ":" + c.account_id + ":" + c.user_id).sort(), ["facebook:PAGE1:" + U2, "instagram:IG1:" + U2]);
});

test("Meta Login for Business: sem fb_exchange_token e com me/accounts vazio, acha a Página via debug_token/target_ids", async () => {
  globalThis.__biz = true;
  try {
    const s = await start("facebook", "t2");
    const r = await get(`action=oauth-callback&platform=meta&code=abc&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
    assert.equal(r.location, "/?social_connected=facebook");
    assert.ok(hits.includes("debug:meta-id|meta-sec"));
  } finally { globalThis.__biz = false; }
});

test("isolamento por usuário: status, desconexão e fila nunca cruzam contas e não expõem tokens", async () => {
  for (const [t, p] of [["t1", "youtube"], ["t2", "instagram"]]) { const s = await start(p, t); await get(`action=oauth-callback&platform=${p}&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie }); }
  await call({ action: "publish-or-schedule", platforms: ["facebook"], mediaType: "video", mediaUrl: "https://cdn.example.com/a.mp4", caption: "do u2", scheduledFor: new Date(Date.now() + 3600e3).toISOString() }, { token: "t2" });
  const s1 = await call({ action: "status" }, { token: "t1" });
  assert.deepEqual(s1.data.connections.map((c) => c.platform), ["youtube"]); assert.equal(s1.data.queue.length, 0);
  assert(!JSON.stringify(s1.data).includes("yt-access") && !JSON.stringify(s1.data).includes("refresh"));
  assert.deepEqual(s1.data.configured, { youtube: true, instagram: true, facebook: true, tiktok: true });
  const s2 = await call({ action: "status" }, { token: "t2" }); assert.equal(s2.data.queue.length, 1);
  await call({ action: "disconnect", platform: "instagram" }, { token: "t1" }); // t1 não tem Instagram: não pode apagar o de t2
  assert(tables.social_connections.some((c) => c.user_id === U2 && c.platform === "instagram"));
  await call({ action: "disconnect", platform: "youtube" }, { token: "t1" });
  assert(!tables.social_connections.some((c) => c.user_id === U1)); assert(tables.social_connections.some((c) => c.user_id === U2));
  assert.equal((await call({ action: "status" }, { token: "" })).status, 401);
});

test("status informa chaves ausentes no servidor sem expor valores", async () => {
  const r = await call({ action: "status" }, { env: { TIKTOK_CLIENT_KEY: "", META_APP_SECRET: "" } });
  assert.deepEqual(r.data.configured, { youtube: true, instagram: false, facebook: false, tiktok: false });
  assert(!JSON.stringify(r.data).includes("yt-sec"));
});

test("hashtags como string (JSON, espaços/vírgulas, array Postgres) são normalizadas e nunca quebram .join", async () => {
  const base = { action: "publish-or-schedule", platforms: ["youtube"], mediaType: "video", mediaUrl: "https://cdn.example.com/v.mp4", caption: "Legenda", scheduledFor: new Date(Date.now() + 7200e3).toISOString() };
  for (const h of ['["achadinhos","#moda"]', "#achadinhos #moda", "achadinhos, moda", "{achadinhos,moda}"]) {
    const n = tables.scheduled_posts.length;
    const r = await call({ ...base, hashtags: h });
    assert.equal(r.status, 200, h); assert.equal(r.data.results[0].status, "pending", h);
    assert.deepEqual(tables.scheduled_posts[n].hashtags, ["#achadinhos", "#moda"], h);
  }
  assert.deepEqual((await call({ ...base, hashtags: null })).status, 200);
  // Linha já salva com hashtags em string (legado) também publica sem erro.
  tables.scheduled_posts.push({ id: "00000000-0000-0000-0000-" + String(nextId++).padStart(12, "0"), user_id: U1, platform: "facebook", media_type: "video", media_url: "https://cdn.example.com/v.mp4", caption: "Legado", hashtags: '["#a","#b"]', scheduled_for: new Date(Date.now() - 60e3).toISOString(), status: "pending", claimed_at: null });
  const cr = await get("action=cron-dispatch", { headers: { "x-cron-secret": "cron-secret" } });
  assert.equal(cr.status, 200);
});

test("agendamento futuro grava pending; passado, sem URL pública ou sem legenda é recusado", async () => {
  const base = { action: "publish-or-schedule", platforms: ["youtube", "instagram"], mediaType: "video", mediaUrl: "https://cdn.example.com/v.mp4", caption: "Legenda", hashtags: ["achadinhos", "#moda", "bad tag!"] };
  const ok = await call({ ...base, scheduledFor: new Date(Date.now() + 7200e3).toISOString() });
  assert.equal(ok.status, 200); assert.deepEqual(ok.data.results.map((r) => r.status), ["pending", "pending"]);
  assert.equal(tables.scheduled_posts.length, 2); assert(tables.scheduled_posts.every((p) => p.user_id === U1 && p.status === "pending" && p.claimed_at == null));
  assert.deepEqual(tables.scheduled_posts[0].hashtags, ["#achadinhos", "#moda"]);
  assert.equal((await call({ ...base, scheduledFor: new Date(Date.now() - 1000).toISOString() })).data.code, "AGENDAMENTO_NO_PASSADO");
  assert.equal((await call({ ...base, scheduledFor: "lixo" })).data.code, "DATA_INVALIDA");
  assert.equal((await call({ ...base, mediaUrl: "blob:http://x/1", scheduledFor: new Date(Date.now() + 7200e3).toISOString() })).data.code, "MIDIA_PRECISA_DE_URL_PUBLICA");
  assert.equal((await call({ ...base, mediaUrl: "https://localhost/x.mp4", scheduledFor: new Date(Date.now() + 7200e3).toISOString() })).data.code, "MIDIA_PRECISA_DE_URL_PUBLICA");
  assert.equal((await call({ ...base, caption: " " })).data.code, "LEGENDA_OBRIGATORIA");
  assert.equal(tables.scheduled_posts.length, 2);
});

test("publicação imediata: sem chave → ready_manual; sem conexão → ready_manual; conectada → publica via API oficial", async () => {
  const body = { action: "publish-or-schedule", platforms: ["facebook"], mediaType: "video", mediaUrl: "https://cdn.example.com/v.mp4", caption: "Oi" };
  const noKey = await call(body, { env: { META_APP_ID: "" } });
  assert.equal(noKey.data.results[0].status, "ready_manual"); assert.match(noKey.data.results[0].message, /chave de API/i);
  const noConn = await call(body); assert.equal(noConn.data.results[0].status, "ready_manual"); assert.match(noConn.data.results[0].message, /não está conectada/);
  const local = await call({ ...body, mediaUrl: "" }); assert.equal(local.data.results[0].status, "ready_manual");
  assert.equal(hits.length, 0, "nenhuma rede foi chamada");
  const s = await start("instagram"); await get(`action=oauth-callback&platform=instagram&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  const pub = await call({ ...body, platforms: ["instagram", "facebook"] });
  assert.deepEqual(pub.data.results.map((r) => r.status + ":" + r.externalPostId), ["published:IGPOST1", "published:FBVID1"]);
  assert(tables.scheduled_posts.slice(-2).every((p) => p.status === "published"));
  const img = await call({ ...body, platforms: ["youtube"], mediaType: "image" }); assert.equal(img.data.results[0].status, "ready_manual");
});

test("Instagram: aguarda o container até FINISHED (status_code,status) antes de media_publish; ERROR mostra o motivo real", async () => {
  const s = await start("instagram"); await get(`action=oauth-callback&platform=instagram&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  const body = { action: "publish-or-schedule", platforms: ["instagram"], mediaType: "video", mediaUrl: "https://cdn.example.com/v.mp4", caption: "Oi" };
  globalThis.__igPolls = 0; globalThis.__igNeed = 3;
  const ok = await call(body, { env: { IG_POLL_MS: "0" } });
  assert.equal(ok.data.results[0].status, "published"); assert.equal(globalThis.__igPolls, 3); assert.equal(globalThis.__igFields, "status_code,status");
  assert(hits.lastIndexOf("graph.facebook.com/v21.0/IG1/media_publish") > hits.indexOf("graph.facebook.com/v21.0/CREATION1"));
  globalThis.__igErr = true;
  const bad = await call(body, { env: { IG_POLL_MS: "0" } });
  assert.equal(bad.data.results[0].status, "failed"); assert.match(bad.data.results[0].message, /ERROR.*2207026/);
  globalThis.__igErr = false; globalThis.__igNeed = 1;
});

const privateRef = "nx-social:social/" + U1 + "/cccccccc-3333-4333-8333-cccccccccccc.mp4";
const ttOptions = title => ({mode:"direct",accountId:"o1",consent:true,duration:10,title,privacy:"SELF_ONLY",allowComment:true,allowDuet:true,allowStitch:false,commercial:false,ownBrand:false,branded:false,aigc:false});
test("Facebook envia binário e TikTok usa referência privada, consentimento explícito, PULL_FROM_URL e consulta do recibo", async () => {
  const s = await start("facebook"); await get(`action=oauth-callback&platform=facebook&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  tables.social_connections.push({id:"tt1",user_id:U1,platform:"tiktok",account_name:"tt",account_id:"o1",access_token:"tt-access",refresh_token:"tt-r",expires_at:new Date(Date.now()+3600e3).toISOString(),status:"connected"});
  const body={action:"publish-or-schedule",platforms:["facebook","tiktok"],mediaType:"video",socialRef:privateRef,caption:"Oi",tiktokOptions:ttOptions("Oi")};
  const r=await call(body);
  assert.deepEqual(r.data.results.map(x=>x.status),["published","published"],JSON.stringify(r.data));
  assert(globalThis.__fbForm instanceof FormData && globalThis.__fbForm.get("source").size===5 && !globalThis.__fbForm.has("file_url"));
  assert(globalThis.__ttCI);
  assert.equal(globalThis.__ttInit.post_info.title,"Oi");assert.equal(globalThis.__ttInit.post_info.privacy_level,"SELF_ONLY");
  assert.equal(globalThis.__ttInit.post_info.disable_stitch,true);
  assert.equal(globalThis.__ttInit.source_info.source,"PULL_FROM_URL");assert.match(globalThis.__ttInit.source_info.video_url,/^https:\/\/nexora-ai-czd\.pages\.dev\/api\/tiktok-media\//);
  assert(!globalThis.__ttInit.source_info.video_url.includes("token=test"));
  const noConsent=await call({...body,platforms:["tiktok"],tiktokOptions:{...ttOptions("Oi"),consent:false}});
  assert.equal(noConsent.status,409);
  const noRef=await call({...body,platforms:["tiktok"],socialRef:undefined,mediaUrl:"https://cdn.example.com/a.mp4"});
  assert.equal(noRef.status,400);assert.equal(noRef.data.code,"TIKTOK_MIDIA_PRIVADA");
  globalThis.__ttFail=true;
  try{const bad=await call({...body,platforms:["tiktok"]});assert.equal(bad.data.results[0].status,"failed");assert.match(bad.data.results[0].message,/TikTok/);}
  finally{globalThis.__ttFail=false;}
});

test("cron-dispatch: protegido por CRON_SECRET, processa só vencidos e não publica em duplicidade", async () => {
  assert.equal((await get("action=cron-dispatch")).status, 401);
  assert.equal((await get("action=cron-dispatch", { headers: { "x-cron-secret": "errado" } })).status, 401);
  assert.equal((await get("action=cron-dispatch", { headers: { "x-cron-secret": "x" }, env: { CRON_SECRET: "" } })).status, 503);
  const s = await start("instagram"); await get(`action=oauth-callback&platform=instagram&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  const mk = (over) => tables.scheduled_posts.push({ id: "00000000-0000-0000-0000-" + String(nextId++).padStart(12, "0"), user_id: U1, platform: "facebook", media_type: "video", media_url: "https://cdn.example.com/v.mp4", caption: "Agendado", hashtags: [], scheduled_for: new Date(Date.now() - 60e3).toISOString(), status: "pending", claimed_at: null, ...over });
  mk({}); mk({ scheduled_for: new Date(Date.now() + 3600e3).toISOString() });
  const [a, b] = await Promise.all([get("action=cron-dispatch", { headers: { "x-cron-secret": "cron-secret" } }), get("action=cron-dispatch", { headers: { authorization: "Bearer cron-secret" } })]);
  assert.equal(a.data.published + b.data.published, 1, "somente um worker publica");
  assert.equal(hits.filter((h) => h.endsWith("/PAGE1/videos")).length, 1);
  assert.deepEqual(tables.scheduled_posts.map((p) => p.status), ["published", "pending"]);
});

test("upload-media: autentica, valida tipo/tamanho e devolve referência privada do bucket", async () => {
  const { onRequestPost } = await import("../functions/api/social.js");
  let stored = null;
  const prev = global.fetch;
  global.fetch = async (url, o = {}) => {
    const u = new URL(url);
    if (u.pathname.startsWith("/storage/v1/object/nexora-private-media/social/")) { stored = { path: u.pathname, auth: o.headers.Authorization, ct: o.headers["Content-Type"], len: o.body.byteLength }; return json({ Key: "ok" }); }
    return prev(url, o);
  };
  try {
    const up = (headers, body = new Uint8Array([1, 2, 3, 4])) => onRequestPost({ request: new Request("https://nexora-ai-czd.pages.dev/api/social?action=upload-media", { method: "POST", headers, body }), env: { ...ENV } }).then(async (r) => ({ status: r.status, data: await r.json() }));
    assert.equal((await up({ "content-type": "video/mp4" })).status, 401);
    assert.equal((await up({ authorization: "Bearer t1", "content-type": "application/x-msdownload" })).status, 415);
    assert.equal((await up({ authorization: "Bearer t1", "content-type": "video/mp4", "content-length": String(60 * 1024 * 1024) })).status, 413);
    const ok = await up({ authorization: "Bearer t1", "content-type": "video/mp4", "x-file-name": encodeURIComponent("../Meu Vídeo!.mp4") });
    assert.equal(ok.status, 200);
    assert.match(ok.data.ref,/^nx-social:social\/11111111-1111-1111-1111-111111111111\/[a-f0-9-]+\.mp4$/);
    assert.equal(ok.data.url,undefined);
    assert.equal(stored.auth, "Bearer service-secret"); assert.equal(stored.len, 4);
    assert.ok(!stored.path.includes(".."));
    // a URL devolvida é aceita por publish-or-schedule (agendamento sem URL manual)
    const sch = await call({ action: "publish-or-schedule", platforms: ["facebook"], socialRef: ok.data.ref, mediaType: "video", caption: "x", scheduledFor: new Date(Date.now() + 3600e3).toISOString() });
    assert.equal(sch.data.results[0].status, "pending");
    assert.equal(tables.scheduled_posts[0].media_url, ok.data.ref);
  } finally { global.fetch = prev; }
});

test("front-end: mídia local é enviada automaticamente antes de publicar (sem URL manual)", () => {
  const src = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "social-publisher.js"), "utf8");
  assert.match(src, /upload-media/); assert.match(src, /Enviando mídia para nuvem de publicação\.\.\./);
  assert.ok(src.indexOf("uploadLocal(m)") < src.indexOf('return api(Object.assign(payload,'));
  require("node:vm").Script && new (require("node:vm").Script)(src);
});

test("run-scheduled (cron externo, ?secret=) e run-due (usuário autenticado, só os próprios vencidos)", async () => {
  assert.equal((await get("action=run-scheduled")).status, 401);
  assert.equal((await get("action=run-scheduled&secret=errado")).status, 401);
  const s = await start("facebook"); await get(`action=oauth-callback&platform=facebook&code=c&state=${encodeURIComponent(s.state)}`, { cookie: s.cookie });
  const mk = (uid) => tables.scheduled_posts.push({ id: "00000000-0000-0000-0000-" + String(nextId++).padStart(12, "0"), user_id: uid, platform: "facebook", media_type: "video", media_url: "https://cdn.example.com/v.mp4", caption: "Ag", hashtags: [], scheduled_for: new Date(Date.now() - 60e3).toISOString(), status: "pending", claimed_at: null });
  mk(U1); mk(U2);
  assert.equal((await call({ action: "run-due" }, { token: "" })).status, 401);
  const due = await call({ action: "run-due" });
  assert.equal(due.status, 200); assert.equal(due.data.processed, 1);
  assert.deepEqual(tables.scheduled_posts.map((p) => p.user_id + ":" + p.status), [U1 + ":published", U2 + ":pending"]);
  const cron = await get("action=run-scheduled&secret=cron-secret");
  assert.equal(cron.status, 200); assert.equal(cron.data.processed, 1);
});

test("SEO completo: título/descrição/palavras-chave/hashtags chegam corretamente a YouTube, TikTok, Facebook e Instagram", async () => {
  const sy = await start("youtube"); await get(`action=oauth-callback&platform=youtube&code=c&state=${encodeURIComponent(sy.state)}`, { cookie: sy.cookie });
  const sf = await start("facebook"); await get(`action=oauth-callback&platform=facebook&code=c&state=${encodeURIComponent(sf.state)}`, { cookie: sf.cookie });
  tables.social_connections.push({ id: "tt1", user_id: U1, platform: "tiktok", account_name: "tt", account_id: "o1", access_token: "tt-access", refresh_token: "tt-r", expires_at: new Date(Date.now() + 3600e3).toISOString(), status: "connected" });
  const body = { action: "publish-or-schedule", platforms: ["youtube", "tiktok", "facebook", "instagram"], mediaType: "video", socialRef:privateRef,tiktokOptions:ttOptions("Mochila Urbana: veja em detalhes #mochilaurbana #mochilas #achadinhos"),
    title: "Mochila Urbana: veja em detalhes", description: "Olha esse achado 👀\nPraticidade no dia a dia.", keywords: "mochila urbana, mochila resistente, achadinhos", hashtags: "#mochilaurbana #mochilas #achadinhos #fyp" };
  const r = await call(body, { env: { IG_POLL_MS: "0" } });
  assert.deepEqual(r.data.results.map((x) => x.status), ["published", "published", "published", "published"], JSON.stringify(r.data.results));
  const row = tables.scheduled_posts[0];
  assert.equal(row.title, "Mochila Urbana: veja em detalhes"); assert.equal(row.caption, "Olha esse achado 👀\nPraticidade no dia a dia.");
  assert.deepEqual(row.keywords, ["mochila urbana", "mochila resistente", "achadinhos"]);
  assert.deepEqual(row.hashtags, ["#mochilaurbana", "#mochilas", "#achadinhos"], "#fyp (spam) é descartada");
  const yt = globalThis.__ytInit.snippet;
  assert.equal(yt.title, "Mochila Urbana: veja em detalhes #Shorts"); assert.deepEqual(yt.tags, ["mochila urbana", "mochila resistente", "achadinhos"]);
  assert(yt.description.endsWith("Praticidade no dia a dia.\n\n#mochilaurbana #mochilas #achadinhos"), yt.description);
  assert.equal(globalThis.__ttInit.post_info.title, "Mochila Urbana: veja em detalhes #mochilaurbana #mochilas #achadinhos"); assert(globalThis.__ttInit.post_info.title.length <= 2200);
  assert.equal(globalThis.__fbForm.get("title"), "Mochila Urbana: veja em detalhes"); assert(globalThis.__fbForm.get("description").includes("Praticidade no dia a dia.\n\n#mochilaurbana"));
  // legado: sem título/keywords e só "caption" continua funcionando
  const old = await call({ ...body, platforms: ["facebook"], title: undefined, keywords: undefined, description: undefined, caption: "Legenda antiga" });
  assert.equal(old.data.results[0].status, "published"); assert.equal(tables.scheduled_posts[tables.scheduled_posts.length - 1].caption, "Legenda antiga");
  // O TikTok recebe a legenda exata que o usuário aprovou, sem reescrita silenciosa.
  const longTitle="T".repeat(150)+" #achadinhos";
  const longT=await call({...body,platforms:["tiktok"],tiktokOptions:ttOptions(longTitle)});
  assert.equal(longT.data.results[0].status,"published");assert.equal(globalThis.__ttInit.post_info.title,longTitle);
});

test("SEO completo: sem as colunas title/keywords no banco, a publicação imediata segue e avisa para aplicar o SQL", async () => {
  const sf = await start("facebook"); await get(`action=oauth-callback&platform=facebook&code=c&state=${encodeURIComponent(sf.state)}`, { cookie: sf.cookie });
  const prev = global.fetch;
  global.fetch = async (url, o = {}) => {
    if (new URL(url).pathname === "/rest/v1/scheduled_posts" && o.method === "POST" && /"title"/.test(o.body)) return json({ code: "PGRST204", message: "Could not find the 'title' column of 'scheduled_posts' in the schema cache" }, 400);
    return prev(url, o);
  };
  try {
    const r = await call({ action: "publish-or-schedule", platforms: ["facebook"], mediaType: "video", mediaUrl: "https://cdn.example.com/v.mp4", title: "Titulo", description: "Desc", keywords: "a1, b2" });
    assert.equal(r.data.results[0].status, "published"); assert.equal(tables.scheduled_posts.length, 1); assert.equal("title" in tables.scheduled_posts[0], false);
    assert.equal(globalThis.__fbForm.get("title"), "Titulo");
  } finally { global.fetch = prev; }
});

test("front-end: ícones SVG das 4 redes, campos SEO separados e geração automática sem custo", () => {
  const src = require("node:fs").readFileSync(__dirname + "/../social-publisher.js", "utf8");
  for (const id of ["spTitle", "spCaption", "spKeywords", "spTags", "spSeo"]) assert(src.includes('id="' + id + '"'), id);
  for (const t of ["Regerar SEO Completo", "Título SEO", "Descrição Otimizada", "Palavras-chave SEO", "Hashtags Otimizadas"]) assert(src.includes(t), t);
  for (const c of ["#FF0000", "#1877F2", "#25F4EE", "#FE2C55", "nxSpIg"]) assert(src.includes(c), c);
  assert(!/icon: "(▶️|📸|👍|🎵)"/.test(src));
  assert(src.includes("m.owner=owner; state.media = m; renderMedia(); genSeo(false);") && src.includes("if(!owner||(m.owner&&m.owner!==owner))"), "dispara SEO automático ao carregar mídia");
  assert(src.includes('title:val("spTitle"),description:caption') && !/api\/(generate|checkout)/.test(src), "sem chamadas pagas");
});
