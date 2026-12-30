// NEXORA — módulo isolado "Publicar & Agendar": OAuth 2.0 + publicação/agendamento em YouTube, Instagram, Facebook e TikTok.
// Nenhuma dependência dos motores de vídeo / Creative Studio / checkout. Tokens ficam só no servidor (service role).
import { getOwnedLibraryItem, libraryRef, parseLibraryRef, PRIVATE_BUCKET, projectStorageInput, signItems, socialPath, signSocial } from "../_lib/library-storage.js";
import { downloadMedia, isPublicHttps } from "../_lib/media-download.js";
import { readBoundedBody } from "../_lib/bounded-body.js";
const PLATFORMS = ["youtube", "instagram", "facebook", "tiktok"];
const BASE_DEFAULT = "https://nexora-ai-czd.pages.dev";
const KEYS = {
  youtube: ["YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET"],
  instagram: ["META_APP_ID", "META_APP_SECRET"],
  facebook: ["META_APP_ID", "META_APP_SECRET"],
  tiktok: ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET"],
};
const GRAPH = "https://graph.facebook.com/v21.0";
const SCOPES = {
  youtube: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly",
  meta: "pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish",
  tiktok: "user.info.basic,video.publish,video.upload",
};
const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATE_TTL_MS = 10 * 60 * 1000, CLAIM_TTL_MS = 15 * 60 * 1000, IG_POLL_MS = 3000;
const enc = new TextEncoder();

const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...h } });
const fail = (code, status, extra) => json({ ok: false, code, ...(extra || {}) }, status);
const fe = (code, message, detail) => Object.assign(new Error(message || code), { code, detail: detail ? String(detail).slice(0, 300) : "" });
const redact = (t) => String(t || "").replace(/(access_token|refresh_token|client_secret|apikey|Bearer)["'=:\s]+[A-Za-z0-9._~+\/-]{8,}/gi, "$1=***").replace(/\s+/g, " ").trim();
const group = (p) => (p === "instagram" || p === "facebook" ? "meta" : p);
const configured = (env, p) => KEYS[p].every((k) => String(env[k] || "").trim());
const baseUrl = (env) => String(env.SOCIAL_BASE_URL || BASE_DEFAULT).replace(/\/+$/, "");
// TikTok proíbe query params na Redirect URI: usa /api/tiktok-callback, que redireciona (302) para o callback principal.
const redirectUri = (env, p) => p === "tiktok" ? `${baseUrl(env)}/api/tiktok-callback` : `${baseUrl(env)}/api/social?action=oauth-callback&platform=${group(p)}`;
const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });
const sbUrl = (env, path) => `${env.SUPABASE_URL}/rest/v1/${path}`;

// ---------- state assinado (anti-CSRF) ----------
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
async function hmacKey(env) {
  const secret = String(env.SOCIAL_STATE_SECRET || env.SUPABASE_SERVICE_ROLE_KEY || "");
  if (!secret) throw fe("SEGREDO_NAO_CONFIGURADO");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function signState(env, payload) {
  const body = b64u(enc.encode(JSON.stringify(payload)));
  return body + "." + b64u(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body)));
}
async function verifyState(env, state) {
  const [body, sig] = String(state || "").split(".");
  if (!body || !sig) return null;
  let ok = false;
  try { ok = await crypto.subtle.verify("HMAC", await hmacKey(env), unb64u(sig), enc.encode(body)); } catch (_) { return null; }
  if (!ok) return null;
  try {
    const p = JSON.parse(new TextDecoder().decode(unb64u(body)));
    return p && UUID_RX.test(p.u) && PLATFORMS.includes(p.p) && typeof p.n === "string" && Number(p.e) > Date.now() ? p : null;
  } catch (_) { return null; }
}
function safeEqual(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const cookieOf = (request, name) => (request.headers.get("cookie") || "").split(/;\s*/).map((c) => c.split("=")).find((c) => c[0] === name)?.[1] || "";

// ---------- usuário ----------
async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } }).catch(() => null);
  if (!r?.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

// ---------- OAuth ----------
function oauthUrl(env, platform, state) {
  const g = group(platform), ru = redirectUri(env, platform);
  if (g === "youtube") {
    return "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: (env.YOUTUBE_CLIENT_ID||"").trim(), redirect_uri: ru, response_type: "code", scope: SCOPES.youtube, access_type: "offline", prompt: "consent select_account", include_granted_scopes: "true", state });
  }
  if (g === "meta") { const cfg = (env.META_CONFIG_ID||"").trim(); const p = { client_id: (env.META_APP_ID||"").trim(), redirect_uri: ru, response_type: "code", state }; if (cfg) { p.config_id = cfg; p.override_default_response_type = "true"; } else { p.scope = SCOPES.meta; } return (() => { const u = new URL("https://facebook.com"); u.pathname = "/v21.0/dialog/oauth"; return u.toString() + "?"; })() + new URLSearchParams(p); }
  return "https://www.tiktok.com/v2/auth/authorize/?" + new URLSearchParams({ client_key: (env.TIKTOK_CLIENT_KEY||"").trim(), redirect_uri: ru, response_type: "code", scope: SCOPES.tiktok, state });
}
const expiresIn = (s) => (Number(s) > 0 ? new Date(Date.now() + Number(s) * 1000).toISOString() : null);
async function postForm(url, params) {
  let netErr = "";
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(params), signal: AbortSignal.timeout(15000) }).catch((e) => { netErr = e?.message || "rede"; return null; });
  const d = await r?.json().catch(() => null);
  if (!r?.ok || !d) {
    // Corpo real do erro do provedor (ex.: Google: invalid_grant / redirect_uri_mismatch / invalid_client) — sem mascarar.
    const why = d ? [d.error, d.error_description || (typeof d.error === "object" ? d.error?.message : "")].filter(Boolean).join(": ") : netErr;
    throw fe("TROCA_DE_TOKEN_FALHOU", "", redact(`HTTP ${r?.status || "sem resposta"} ${why}`));
  }
  return d;
}
// Como getJson, mas devolve também o erro real do provedor (Meta: error.message/code) para diagnóstico.
async function getJsonE(url, headers) {
  let err = "";
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(15000) }).catch((e) => { err = "rede: " + (e?.message || ""); return null; });
  if (!r) return { d: null, err };
  const d = await r.json().catch(() => null);
  if (!r.ok || !d || d.error) { const m = d?.error; return { d: null, err: "HTTP " + r.status + (m ? " " + [m.code, m.type, m.message].filter(Boolean).join(" ") : "") }; }
  return { d, err: "" };
}
async function getJson(url, headers) {
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(15000) }).catch(() => null);
  return r?.ok ? await r.json().catch(() => null) : null;
}
// Only a real, unique YouTube channel returned for this OAuth token may be bound.
const YOUTUBE_PLACEHOLDER = "youtube-account";
const validYouTubeChannelId = id => typeof id === "string" && /^UC[A-Za-z0-9_-]{22}$/.test(id);
async function youtubeChannelLookup(token) {
  try {
    const r = await fetch("https://youtube.googleapis.com/youtube/v3/channels?part=id%2Csnippet&mine=true", {headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000),redirect:"manual"});
    if (r.status===401) return {status:"unauthorized"};
    if (r.status===403) return {status:"permission_needed"};
    if (!r.ok) return {status:"unavailable",diagnostic:"YOUTUBE_HTTP_"+r.status};
    const d=await r.json().catch(()=>null);
    if (!d || typeof d!=="object") return {status:"unavailable",diagnostic:"YOUTUBE_JSON_INVALIDO"};
    if (d.error) return {status:"unavailable",diagnostic:"YOUTUBE_API_ERRO"};
    if (!Array.isArray(d.items)) {
      if(d.kind==="youtube#channelListResponse"&&d.pageInfo?.totalResults===0)return {status:"missing",diagnostic:"YOUTUBE_CANAL_NAO_ENCONTRADO"};
      return {status:"unavailable",diagnostic:"YOUTUBE_FORMATO_INESPERADO"};
    }
    if (d.nextPageToken || d.items.length>1) return {status:"ambiguous",diagnostic:"YOUTUBE_MULTIPLOS_CANAIS"};
    const c=d.items[0];
    if (!c || !validYouTubeChannelId(c.id) || typeof c.snippet?.title!=="string" || !c.snippet.title.trim()) return {status:"missing",diagnostic:"YOUTUBE_CANAL_NAO_ENCONTRADO"};
    return {status:"identified",candidate:{id:c.id,title:c.snippet.title.trim().slice(0,120),handle:typeof c.snippet.customUrl==="string"?c.snippet.customUrl.slice(0,120):""}};
  } catch(e) {return {status:"unavailable",diagnostic:["TimeoutError","AbortError"].includes(e?.name)?"YOUTUBE_TIMEOUT":"YOUTUBE_REDE"};}
}
// Troca o code pelos tokens oficiais; devolve as linhas de social_connections (sem user_id).
async function exchangeCode(env, platform, code) {
  const ru = redirectUri(env, platform), g = group(platform);
  if (g === "youtube") {
    const t = await postForm("https://oauth2.googleapis.com/token", { code, client_id: (env.YOUTUBE_CLIENT_ID||"").trim(), client_secret: (env.YOUTUBE_CLIENT_SECRET||"").trim(), redirect_uri: ru, grant_type: "authorization_code" });
    if (!t.access_token) throw fe("TROCA_DE_TOKEN_FALHOU");
    const lookup = await youtubeChannelLookup(t.access_token);
    if (lookup.status !== "identified") throw fe("YOUTUBE_IDENTIDADE_NAO_CONFIRMADA", "", lookup.diagnostic || "YOUTUBE_"+lookup.status.toUpperCase());
    const c = lookup.candidate;
    return [{ platform:"youtube", account_name:c.title, account_id:c.id, access_token:t.access_token, refresh_token:t.refresh_token||null, expires_at:expiresIn(t.expires_in) }];
  }
  if (g === "meta") {
    const q = (o) => GRAPH + "/oauth/access_token?" + new URLSearchParams(o);
    const appId = (env.META_APP_ID||"").trim(), appSecret = (env.META_APP_SECRET||"").trim();
    const t1 = await getJsonE(q({ client_id: appId, client_secret: appSecret, redirect_uri: ru, code }));
    if (!t1.d?.access_token) throw fe("TROCA_DE_TOKEN_FALHOU", "", redact("Meta " + t1.err));
    // Login for Business (config_id) pode recusar fb_exchange_token: nesse caso segue com o token curto, sem abortar.
    const t2 = await getJsonE(q({ grant_type: "fb_exchange_token", client_id: appId, client_secret: appSecret, fb_exchange_token: t1.d.access_token }));
    const user = t2.d?.access_token || t1.d.access_token;
    const notes = [], byId = new Map(), add = (p) => { if (p?.id && !byId.has(String(p.id))) byId.set(String(p.id), p); };
    const F = "id,name,access_token,instagram_business_account{id,username}";
    const acc = await getJsonE(GRAPH + "/me/accounts?" + new URLSearchParams({ fields: F, access_token: user }));
    (Array.isArray(acc.d?.data) ? acc.d.data : []).forEach(add); notes.push("me/accounts=" + (acc.d ? (acc.d.data || []).length : acc.err));
    if (!byId.size) {
      // debug_token -> granular_scopes -> target_ids: funciona com Facebook Login for Business mesmo com me/accounts vazio.
      const dbg = await getJsonE(GRAPH + "/debug_token?" + new URLSearchParams({ input_token: user, access_token: appId + "|" + appSecret }));
      const ids = new Set();
      for (const gs of (dbg.d?.data?.granular_scopes || [])) for (const id of (gs?.target_ids || [])) ids.add(String(id));
      notes.push("debug_token=" + (dbg.d ? ids.size + " ids" : dbg.err));
      for (const id of [...ids].slice(0, 25)) {
        const pg = await getJsonE(GRAPH + "/" + encodeURIComponent(id) + "?" + new URLSearchParams({ fields: F, access_token: user }));
        if (pg.d) add(pg.d); else notes.push("page " + id + ": " + pg.err);
      }
    }
    if (!byId.size) {
      const biz = await getJsonE(GRAPH + "/me/businesses?" + new URLSearchParams({ fields: "owned_pages{" + F + "},client_pages{" + F + "}", access_token: user }));
      for (const b of (biz.d?.data || [])) for (const k of ["owned_pages", "client_pages"]) for (const op of (b?.[k]?.data || [])) add(op);
      notes.push("me/businesses=" + (biz.d ? (biz.d.data || []).length : biz.err));
    }
    const list = [...byId.values()];
    if (!list.length) throw fe("PAGINA_NAO_ENCONTRADA", "", redact(notes.join(" | ")));
    const page = list.find((p) => p.instagram_business_account?.id) || list[0];
    const rows = [{ platform: "facebook", account_name: String(page.name || "").slice(0, 120), account_id: String(page.id), access_token: page.access_token || user, refresh_token: null, expires_at: null }];
    const ig = page.instagram_business_account;
    if (ig?.id) rows.push({ platform: "instagram", account_name: String(ig.username || page.name || "").slice(0, 120), account_id: String(ig.id), access_token: page.access_token || user, refresh_token: null, expires_at: null });
    return rows;
  }
  const t = await postForm("https://open.tiktokapis.com/v2/oauth/token/", { client_key: (env.TIKTOK_CLIENT_KEY||"").trim(), client_secret: (env.TIKTOK_CLIENT_SECRET||"").trim(), code, grant_type: "authorization_code", redirect_uri: ru });
  if (!t.access_token) throw fe("TROCA_DE_TOKEN_FALHOU");
  const info = await getJson("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name", { Authorization: "Bearer " + t.access_token });
  return [{ platform: "tiktok", account_name: String(info?.data?.user?.display_name || "TikTok").slice(0, 120), account_id: String(t.open_id || info?.data?.user?.open_id || ""), access_token: t.access_token, refresh_token: t.refresh_token || null, expires_at: expiresIn(t.expires_in) }];
}
async function saveConnections(env, uid, rows) {
  const body = rows.map((r) => ({ ...r, user_id: uid, status: "connected", updated_at: new Date().toISOString() }));
  let netErr = "";
  const r = await fetch(sbUrl(env, "social_connections?on_conflict=user_id,platform"), { method: "POST", headers: sbH(env, { Prefer: "resolution=merge-duplicates,return=representation" }), body: JSON.stringify(body) }).catch((e) => { netErr = e?.message || "rede"; return null; });
  if (!r?.ok) {
    const txt = r ? await r.text().catch(() => "") : netErr;
    throw fe("SALVAR_CONEXAO_FALHOU", "", redact(`Supabase HTTP ${r?.status || "sem resposta"} ${txt}`));
  }
}
async function oauthCallback(env, request) {
  const url = new URL(request.url); let platform = url.searchParams.get("platform") || "";
  const back = (q, detail) => new Response(null, { status: 302, headers: { Location: "/?" + q + (detail ? "&social_detail=" + encodeURIComponent(detail) : ""), "Cache-Control": "no-store", "Set-Cookie": "nx_social_n=; Path=/api/social; Max-Age=0; HttpOnly; Secure; SameSite=Lax" } });
  if (url.searchParams.get("error")) return back("social_error=ACESSO_NEGADO", redact([url.searchParams.get("error"), url.searchParams.get("error_reason"), url.searchParams.get("error_description")].filter(Boolean).join(": ")));
  const st = await verifyState(env, url.searchParams.get("state"));
  // state precisa estar assinado, não expirado, ser da mesma rede e casar com o cookie do navegador que iniciou o fluxo.
  // Meta usa um único redirect_uri (platform=meta) para Instagram e Facebook; o state guarda a rede escolhida.
  if (!st || group(st.p) !== group(platform) || !safeEqual(cookieOf(request, "nx_social_n"), st.n)) return back("social_error=STATE_INVALIDO");
  const code = url.searchParams.get("code");
  platform = st.p;
  if (!code || !configured(env, platform)) return back("social_error=" + (code ? "CHAVE_NAO_CONFIGURADA" : "CODE_AUSENTE"));
  try {
    const rows = await exchangeCode(env, platform, code);
    if (!rows.some((r) => r.platform === platform)) throw fe(platform === "instagram" ? "INSTAGRAM_PROFISSIONAL_NAO_ENCONTRADO" : "CONTA_NAO_ENCONTRADA");
    await saveConnections(env, st.u, rows);
    return back("social_connected=" + platform);
  } catch (e) { return back("social_error=" + encodeURIComponent(e?.code || "ERRO_INTERNO"), e?.detail || ""); }
}

// ---------- tokens / publicação ----------
async function loadConn(env, uid, platform) {
  const r = await fetch(sbUrl(env, `social_connections?user_id=eq.${uid}&platform=eq.${platform}&select=*&limit=1`), { headers: sbH(env) }).catch(() => null);
  const rows = r?.ok ? await r.json().catch(() => null) : null;
  return Array.isArray(rows) && rows[0]?.status === "connected" ? rows[0] : null;
}
// Reserve the row before refreshing. TikTok rotates the refresh token, so concurrent
// publish/renew requests must never use the same stored refresh token twice.
const RENEW_LEASE_MS = 45000;
function needsRenewal(conn) { return !!conn.expires_at && Date.parse(conn.expires_at) - 60000 <= Date.now(); }
async function refreshStoredToken(env, conn, force=false) {
  if (!force && !needsRenewal(conn)) return conn;
  const g=group(conn.platform);
  if (!conn.refresh_token || g === "meta") throw fe("TOKEN_EXPIRADO", "Conexão expirada. Reconecte a conta.");
  if (!conn.id || !conn.user_id || !conn.updated_at) throw fe("RENOVACAO_INDISPONIVEL");
  if (Date.now() - Date.parse(conn.updated_at) < RENEW_LEASE_MS) throw fe("RENOVACAO_EM_CURSO");
  const filter=`social_connections?id=eq.${encodeURIComponent(conn.id)}&user_id=eq.${encodeURIComponent(conn.user_id)}&platform=eq.${encodeURIComponent(conn.platform)}&status=eq.connected`;
  const lease=new Date().toISOString();
  const reserve=await fetch(sbUrl(env,filter+`&updated_at=eq.${encodeURIComponent(conn.updated_at)}&select=id,updated_at`),{method:"PATCH",headers:sbH(env,{Prefer:"return=representation"}),body:JSON.stringify({updated_at:lease}),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  const rows=reserve?.ok?await reserve.json().catch(()=>null):null;
  if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==conn.id||Date.parse(rows[0].updated_at)!==Date.parse(lease)) throw fe("RENOVACAO_EM_CURSO");
  const body=g==="youtube"?{client_id:(env.YOUTUBE_CLIENT_ID||"").trim(),client_secret:(env.YOUTUBE_CLIENT_SECRET||"").trim(),refresh_token:conn.refresh_token,grant_type:"refresh_token"}:{client_key:(env.TIKTOK_CLIENT_KEY||"").trim(),client_secret:(env.TIKTOK_CLIENT_SECRET||"").trim(),refresh_token:conn.refresh_token,grant_type:"refresh_token"};
  if(!body.client_secret||!(body.client_id||body.client_key))throw fe("RENOVACAO_CHAVES_AUSENTES");
  let netDiagnostic="RENOVACAO_REDE";
  const r=await fetch(g==="youtube"?"https://oauth2.googleapis.com/token":"https://open.tiktokapis.com/v2/oauth/token/",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams(body),signal:AbortSignal.timeout(15000),redirect:"manual"}).catch(e=>{if(["TimeoutError","AbortError"].includes(e?.name))netDiagnostic="RENOVACAO_TIMEOUT";return null;});
  if(!r)throw fe(netDiagnostic);
  const t=await r?.json().catch(()=>null),err=String(t?.error?.code||t?.error||"").toLowerCase();
  if(r?.status===401||["invalid_grant","invalid_refresh_token","refresh_token_expired","access_token_invalid"].includes(err)) throw fe("TOKEN_EXPIRADO","A rede precisa de nova autorização.");
  if(!r?.ok||!t?.access_token||!Number.isFinite(Number(t.expires_in))||Number(t.expires_in)<=0||t.error) throw fe("RENOVACAO_HTTP_"+r.status);
  if(g==="tiktok"&&(!t.refresh_token||!t.open_id||String(t.open_id)!==String(conn.account_id)))throw fe("IDENTIDADE_NAO_CONFIRMADA");
  const patch={access_token:t.access_token,refresh_token:t.refresh_token||conn.refresh_token,expires_at:expiresIn(t.expires_in),updated_at:new Date().toISOString()};
  // Retry only the durable database write, never the rotating provider request.
  for(let i=0;i<2;i++){
    const saved=await fetch(sbUrl(env,filter+`&updated_at=eq.${encodeURIComponent(lease)}&select=id,expires_at`),{method:"PATCH",headers:sbH(env,{Prefer:"return=representation"}),body:JSON.stringify(patch),signal:AbortSignal.timeout(8000)}).catch(()=>null);
    const out=saved?.ok?await saved.json().catch(()=>null):null;
    if(Array.isArray(out)&&out.length===1&&out[0].id===conn.id&&Date.parse(out[0].expires_at)===Date.parse(patch.expires_at))return {...conn,...patch};
    // The first write may already have succeeded even if its response was lost.
    const current=await loadConn(env,conn.user_id,conn.platform);
    if(current?.access_token===patch.access_token&&current.refresh_token===patch.refresh_token)return current;
    if(current&&Date.parse(current.updated_at)!==Date.parse(lease))break;
  }
  throw fe("RENOVACAO_NAO_PERSISTIDA","Não foi possível confirmar o registro da renovação. Não repita automaticamente.");
}
async function freshToken(env,conn){return (await refreshStoredToken(env,conn)).access_token;}
// Normaliza hashtags vindas como Array, JSON-string de array, string comum ("#a #b", "a, b") ou nulo — nunca lança.
function toHashtagArray(v) {
  if (Array.isArray(v)) return v;
  if (typeof v !== "string") return [];
  const t = v.trim();
  if (!t) return [];
  if (t[0] === "[" || t[0] === '"') { try { const j = JSON.parse(t); if (Array.isArray(j)) return j; if (typeof j === "string") return toHashtagArray(j); } catch (_) {} }
  if (t[0] === "{" && t.endsWith("}")) return t.slice(1, -1).split(",").map((x) => x.replace(/^"|"$/g, "")); // formato text[] do Postgres
  return t.split(/[\s,;]+/).filter(Boolean);
}
// Palavras-chave SEO: Array, JSON-string, ou string separada por vírgula/;/quebra de linha ({a,b} do Postgres também). Nunca lança.
function toKeywordArray(v) {
  let a = [];
  if (Array.isArray(v)) a = v;
  else if (typeof v === "string") {
    const t = v.trim();
    if (t[0] === "[") { try { const j = JSON.parse(t); if (Array.isArray(j)) a = j; } catch (_) {} }
    if (!a.length) a = (t[0] === "{" && t.endsWith("}") ? t.slice(1, -1) : t).split(/[,;\n]+/).map((x) => x.replace(/^"|"$/g, ""));
  }
  const out = [];
  for (const raw of a) {
    const k = String(raw || "").trim().replace(/^#+/, "").replace(/\s+/g, " ");
    if (k.length >= 2 && k.length <= 40 && /^[\p{L}\p{N}][\p{L}\p{N} _-]*$/u.test(k) && !out.some((x) => x.toLowerCase() === k.toLowerCase())) out.push(k);
  }
  const fit = []; let total = 0; // YouTube limita ~500 caracteres somados nas tags
  for (const k of out.slice(0, 25)) { if (total + k.length + 1 > 450) break; fit.push(k); total += k.length + 1; }
  return fit;
}
const fullText = (post) => [post.caption, toHashtagArray(post.hashtags).join(" ")].filter(Boolean).join("\n\n").slice(0, 2200);
async function gfetch(url, init) {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(25000) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  const bad = d?.error && String(d.error.code || "").toLowerCase() !== "ok"; // TikTok responde sucesso com error.code === "ok"
  if (!r?.ok || bad) throw fe("REDE_RECUSOU", "A rede recusou a publicação" + (d?.error?.message || d?.error?.code ? ": " + [d.error.code && "[" + d.error.code + "]", d.error.message && String(d.error.message).slice(0, 200)].filter(Boolean).join(" ") : r ? " (HTTP " + r.status + ")" : "."));
  return d;
}
async function pubYoutube(env, conn, post) {
  if (!conn.account_id || conn.account_id === YOUTUBE_PLACEHOLDER) throw fe("YOUTUBE_IDENTIDADE_NAO_CONFIRMADA", "Confirme a identidade do canal do YouTube antes de publicar.");
  const token = await freshToken(env, conn);
  const { bytes, mime } = await downloadMedia(post);
  const text = fullText(post), kw = toKeywordArray(post.keywords);
  const base = String(post.title || "").replace(/#\S+/g, "").replace(/\s+/g, " ").trim() || text.split("\n")[0].replace(/#\S+/g, "").trim() || "NEXORA";
  const title = (base.length + 8 <= 100 ? base + " #Shorts" : base.slice(0, 100)).trim();
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
    method: "POST", signal: AbortSignal.timeout(25000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": mime, "X-Upload-Content-Length": String(bytes.byteLength) },
    body: JSON.stringify({ snippet: { title, description: text, ...(kw.length ? { tags: kw } : {}) }, status: { privacyStatus: "public", selfDeclaredMadeForKids: false } }),
  }).catch(() => null);
  const loc = init?.ok ? init.headers.get("location") : null;
  if (!loc) throw fe("REDE_RECUSOU", "O YouTube recusou iniciar o envio" + (init ? " (HTTP " + init.status + ")" : "."));
  await savePostCheckpoint(env, post, "nx-attempt:"+post.id);
  const up = await gfetch(loc, { method: "PUT", headers: { "Content-Type": mime }, body: bytes });
  return String(up.id || "");
}
// Reuse a durable Instagram container across scheduler attempts. An acknowledged checkpoint is required
// before calling media_publish; after an uncertain response we only reconcile, never repost blindly.
const igCheckpoint = (post) => /^ig-(container|publishing):([A-Za-z0-9_-]+)$/.exec(String(post.external_post_id || ""));
async function savePostCheckpoint(env, post, marker) {
  const result = await fetch(sbUrl(env, `scheduled_posts?id=eq.${encodeURIComponent(post.id)}&user_id=eq.${encodeURIComponent(post.user_id)}&status=eq.pending${marker.startsWith("nx-attempt:")?"&external_post_id=is.null":""}&select=id,external_post_id`), {
    method: "PATCH", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ external_post_id: marker }), signal: AbortSignal.timeout(10000)
  }).catch(() => null);
  const rows = result?.ok ? await result.json().catch(() => null) : null;
  if (!Array.isArray(rows) || rows.length !== 1 || rows[0].id !== post.id || rows[0].external_post_id !== marker) throw fe("CHECKPOINT_INDISPONIVEL", "Não foi possível registrar a etapa de publicação. Nenhuma nova publicação foi confirmada.");
  post.external_post_id = marker;
}
const igProcessing = (marker, message) => ({ status: "pending", external_post_id: marker, error_message: message });
async function pubInstagram(env, conn, post) {
  const isVideo = post.media_type === "video", tok = conn.access_token;
  let checkpoint = igCheckpoint(post), id = checkpoint?.[2];
  if (!id) {
    const media = await gfetch(`${GRAPH}/${conn.account_id}/media`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...(isVideo ? { media_type: "REELS", video_url: post.media_url } : { image_url: post.media_url }), caption: fullText(post), access_token: tok }) });
    id = String(media?.id || "");
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw fe("REDE_RECUSOU", "O Instagram não retornou um identificador de mídia válido.");
    await savePostCheckpoint(env, post, "ig-container:" + id);
    checkpoint = igCheckpoint(post);
  }
  const sent = checkpoint[1] === "publishing", marker = checkpoint[0];
  // Keep short request wall time; pending containers are recovered by the existing scheduler lease.
  // A previous uncertain publish is always checked first and is never submitted a second time automatically.
  let st = "", detail = "";
  if (isVideo || sent) {
    for (let i = 0; i < (sent ? 1 : 5) && st !== "FINISHED"; i++) {
      if (i) await new Promise((r) => setTimeout(r, Number(env.IG_POLL_MS) >= 0 && env.IG_POLL_MS !== "" && env.IG_POLL_MS != null ? Number(env.IG_POLL_MS) : IG_POLL_MS));
      const { d, err } = await getJsonE(`${GRAPH}/${encodeURIComponent(id)}?` + new URLSearchParams({ fields: "status_code,status", access_token: tok }));
      if (!d) { detail = err; break; }
      st = String(d.status_code || "").toUpperCase(); detail = d.status || "";
      if (st === "PUBLISHED") return { status: "published", external_post_id: null, error_message: "Publicação confirmada pelo status do Instagram (sem novo envio)." };
      if (st === "ERROR" || st === "EXPIRED") throw fe("REDE_RECUSOU", "O Instagram não conseguiu processar o vídeo (" + st + (detail ? ": " + String(detail).slice(0, 200) : "") + ").");
    }
    if (sent && st === "FINISHED") return { status: "failed", external_post_id: marker, error_message: "Envio anterior sem confirmação do Instagram. Confira a conta antes de reenviar; não houve tentativa duplicada automática." };
    if (st !== "FINISHED") return igProcessing(marker, "O Instagram ainda está processando a mídia. A fila consultará o mesmo container, sem criar publicação duplicada.");
  }
  const publishing = "ig-publishing:" + id;
  await savePostCheckpoint(env, post, publishing);
  try {
    const pub = await gfetch(`${GRAPH}/${conn.account_id}/media_publish`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ creation_id: id, access_token: tok }) });
    const publishedId = String(pub?.id || "");
    if (publishedId) return publishedId;
  } catch (_) { /* Response may have been lost after Meta accepted it; reconcile before trying anything else. */ }
  return igProcessing(publishing, "O Instagram recebeu uma tentativa de publicação sem confirmação. A fila consultará o status; não reenviará automaticamente.");
}
async function pubFacebook(env, conn, post) {
  const isVideo = post.media_type === "video";
  if (!isVideo) {
    await savePostCheckpoint(env, post, "nx-attempt:"+post.id);
    const d = await gfetch(`${GRAPH}/${conn.account_id}/photos`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ url: post.media_url, caption: fullText(post), access_token: conn.access_token }) });
    return String(d.id || d.post_id || "");
  }
  // Vídeo: o crawler da Meta falhava ao buscar file_url ("Unable to fetch video file from URL"); enviamos o binário direto (multipart `source`).
  const { bytes, mime } = await downloadMedia(post);
  const form = new FormData();
  form.append("access_token", conn.access_token); form.append("description", fullText(post));
  if (post.title) form.append("title", String(post.title).slice(0, 100));
  form.append("source", new Blob([bytes], { type: mime }), "nexora.mp4");
  await savePostCheckpoint(env, post, "nx-attempt:"+post.id);
  const r = await fetch(`https://graph-video.facebook.com/v21.0/${conn.account_id}/videos`, { method: "POST", body: form, signal: AbortSignal.timeout(120000) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok || d?.error || !(d?.id || d?.post_id)) throw fe("REDE_RECUSOU", "O Facebook não confirmou a publicação" + (d?.error?.message ? ": " + String(d.error.message).slice(0, 160) : r ? " (HTTP " + r.status + "). Confira a página antes de tentar novamente." : ". Confira a página antes de tentar novamente."));
  return String(d.id || d.post_id);
}
const TT_PRIVACY = ["PUBLIC_TO_EVERYONE", "MUTUAL_FOLLOW_FRIENDS", "FOLLOWER_OF_CREATOR", "SELF_ONLY"];
const TT_BASE = "https://open.tiktokapis.com/v2/post/publish/";
const ttAudited = env => String(env.TIKTOK_DIRECT_POST_AUDITED || "").toLowerCase() === "true";
const ttError = (code, message) => fe(code, message);
async function ttRequest(token, path, body) {
  const r = await fetch(TT_BASE + path, {
    method:"POST", headers:{Authorization:"Bearer "+token,"Content-Type":"application/json; charset=UTF-8"},
    body:JSON.stringify(body), redirect:"manual", signal:AbortSignal.timeout(20000)
  }).catch(()=>null);
  const d = await r?.json().catch(()=>null), code = String(d?.error?.code || "");
  if(!r?.ok || code !== "ok" || !d?.data) {
    const safe = /^[a-z0-9_]{1,80}$/.test(code) ? code : "";
    const descriptions = {
      unaudited_client_can_only_post_to_private_accounts:"Integração ainda não auditada: o TikTok exige conta privada durante o teste.",
      privacy_level_option_mismatch:"A privacidade selecionada não está mais disponível. Confirme novamente.",
      spam_risk_too_many_posts:"Limite de publicações atingido. Tente mais tarde.",
      spam_risk_user_banned_from_posting:"O TikTok não permite publicar nesta conta neste momento.",
      reached_active_user_cap:"Limite de criadores ativos atingido. Tente mais tarde.",
      scope_not_authorized:"Permissão de publicação não autorizada. Reconecte a conta.",
      access_token_invalid:"Autorização expirada. Renove a conexão.",
      url_ownership_unverified:"Verifique o domínio ou prefixo da mídia no TikTok for Developers antes de publicar."
    };
    const e = ttError("TIKTOK_REDE", descriptions[safe] || "TikTok não confirmou a solicitação"+(safe?" ("+safe+")":r?" (HTTP "+r.status+")":"")+".");
    // A known provider rejection is terminal; network / malformed responses are uncertain.
    e.uncertain = !r || r.status>=500 || !safe || safe==="ok";
    throw e;
  }
  return d.data;
}
async function ttCreator(env, conn, token) {
  const c=await ttRequest(token,"creator_info/query/",{});
  const privacy = Array.isArray(c.privacy_level_options) ? [...new Set(c.privacy_level_options.filter(x=>TT_PRIVACY.includes(x)))] : [];
  const duration=Number(c.max_video_post_duration_sec);
  if(!conn.account_id || !c.creator_nickname || !c.creator_username || !privacy.length || !Number.isFinite(duration) || duration<=0 ||
     !["comment_disabled","duet_disabled","stitch_disabled"].every(k=>typeof c[k]==="boolean"))
    throw ttError("TIKTOK_CRIADOR_INDISPONIVEL","O TikTok não confirmou os dados da conta. Não é possível publicar.");
  return {accountId:String(conn.account_id),nickname:String(c.creator_nickname).slice(0,120),username:String(c.creator_username).slice(0,100),
    privacy, maxDuration:duration, commentDisabled:c.comment_disabled, duetDisabled:c.duet_disabled, stitchDisabled:c.stitch_disabled,
    audited:ttAudited(env)};
}
function normalizeTiktokOptions(raw) {
  if(!raw || typeof raw!=="object" || raw.consent!==true || typeof raw.accountId!=="string" || !raw.accountId || raw.accountId.length>256 ||
    !["direct","draft"].includes(raw.mode)) throw ttError("TIKTOK_CONFIRMACAO","Escolha o modo de publicação e dê o consentimento para enviar ao TikTok.");
  const duration=Number(raw.duration);
  if(!Number.isFinite(duration)||duration<=0)throw ttError("TIKTOK_DURACAO","Aguarde a leitura da duração do vídeo.");
  if(raw.mode==="draft")return {mode:"draft",accountId:raw.accountId,consent:true,duration};
  if(!TT_PRIVACY.includes(raw.privacy))throw ttError("TIKTOK_PRIVACIDADE","Escolha a privacidade do vídeo no TikTok.");
  if(typeof raw.title!=="string"||raw.title.length>2200)throw ttError("TIKTOK_TITULO","A legenda do TikTok deve ter até 2200 caracteres.");
  if(!["allowComment","allowDuet","allowStitch","commercial","ownBrand","branded","aigc"].every(k=>typeof raw[k]==="boolean"))
    throw ttError("TIKTOK_CONFIRMACAO","Revise as opções do TikTok.");
  if(raw.commercial!== (raw.ownBrand||raw.branded) || (raw.branded&&raw.privacy==="SELF_ONLY"))
    throw ttError("TIKTOK_COMERCIAL","Indique o tipo de promoção. Parceria paga não pode ser privada.");
  return {mode:"direct",accountId:raw.accountId,consent:true,duration,title:raw.title,privacy:raw.privacy,
    allowComment:raw.allowComment,allowDuet:raw.allowDuet,allowStitch:raw.allowStitch,commercial:raw.commercial,
    ownBrand:raw.ownBrand,branded:raw.branded,aigc:raw.aigc};
}
function validateTiktokCreator(o,c) {
  if(o.accountId!==c.accountId)throw ttError("TIKTOK_CONTA_ALTERADA","A conta TikTok mudou. Confirme novamente a conta de destino.");
  if(o.duration>c.maxDuration)throw ttError("TIKTOK_DURACAO","A duração excede o limite da conta TikTok.");
  if(o.mode==="draft")return;
  if(!c.privacy.includes(o.privacy))throw ttError("TIKTOK_PRIVACIDADE","A privacidade escolhida não está mais disponível. Confirme novamente.");
  if(!c.audited && (o.privacy!=="SELF_ONLY" || c.privacy.includes("PUBLIC_TO_EVERYONE")))
    throw ttError("TIKTOK_AUDITORIA_PENDENTE","Antes da auditoria, o Direct Post aceita somente 'Só eu', com conta privada no momento do teste.");
  if((o.allowComment&&c.commentDisabled)||(o.allowDuet&&c.duetDisabled)||(o.allowStitch&&c.stitchDisabled))
    throw ttError("TIKTOK_INTERACOES","As opções de interação da conta mudaram. Revise a publicação.");
}
async function actTiktokCreator(env,user) {
  const conn=await loadConn(env,user.id,"tiktok");
  if(!conn)return fail("TIKTOK_NAO_CONECTADO",409,{message:"Motivo: conecte a conta TikTok antes de configurar o envio."});
  try{return json({ok:true,creator:await ttCreator(env,conn,await freshToken(env,conn))});}
  catch(e){return fail(e.code||"TIKTOK_CRIADOR_INDISPONIVEL",409,{message:"Motivo: "+redact(e.message).slice(0,240)});}
}
const ttId = post => /^(?:tt-post:)?(v_(?:pub|inbox)_[A-Za-z0-9~._-]{1,64})$/.exec(String(post.external_post_id||""))?.[1] || "";
const ttMarker = post => ttId(post) || String(post.external_post_id||"").startsWith("tt-init:");
const ttPending = (marker,message) => ({status:"pending",external_post_id:marker,error_message:message});
async function ttStatus(token,post) {
  const id=ttId(post), marker="tt-post:"+id;
  if(!id)return {status:"failed",external_post_id:post.external_post_id,error_message:"Envio anterior sem recibo do TikTok. Confira a conta antes de reenviar; não houve reenvio automático."};
  let d;
  try{d=await ttRequest(token,"status/fetch/",{publish_id:id});}
  catch(e){return ttPending(marker,"Consulta ao TikTok indisponível. Nenhum novo envio foi realizado.");}
  if(d.status==="PUBLISH_COMPLETE"){
    const pub=Array.isArray(d.publicaly_available_post_id)&&d.publicaly_available_post_id.length>0;
    return {status:"published",external_post_id:marker,error_message:pub?"Publicação pública confirmada pelo TikTok.":"Publicado no TikTok; visibilidade pública ainda não confirmada."};
  }
  if(d.status==="FAILED"){
    const reason=String(d.fail_reason||"");
    return {status:"failed",external_post_id:marker,error_message:"TikTok confirmou falha"+(/^[a-z0-9_]{1,100}$/i.test(reason)?": "+reason:"")+". Confira antes de reenviar."};
  }
  return ttPending(marker,d.status==="SEND_TO_USER_INBOX"?"Rascunho enviado à caixa de entrada do TikTok; finalize no aplicativo.":"Aguardando processamento e confirmação do TikTok.");
}
// Capacidade curta e específica do post, sem URL do Storage ou credenciais no cliente.
async function ttMediaTicket(env,post) {
  const body=b64u(enc.encode(JSON.stringify({u:post.user_id,id:post.id,e:Date.now()+110*60000})));
  const sig=b64u(await crypto.subtle.sign("HMAC",await hmacKey(env),enc.encode("tt-media-v1:"+body)));
  return baseUrl(env)+"/api/tiktok-media/"+body+"."+sig;
}
export async function serveTiktokMedia({request,env,params}) {
  const deny=()=>new Response(null,{status:404,headers:{"Cache-Control":"no-store"}});
  const ticket=String(params?.ticket||"");
  if(!["GET","HEAD"].includes(request.method)||!/^[-_A-Za-z0-9]{1,500}\.[-_A-Za-z0-9]{43}$/.test(ticket))return deny();
  try{
    const [b,s]=ticket.split(".");
    if(!await crypto.subtle.verify("HMAC",await hmacKey(env),unb64u(s),enc.encode("tt-media-v1:"+b)))return deny();
    const p=JSON.parse(new TextDecoder().decode(unb64u(b)));
    if(!UUID_RX.test(p.u)||!UUID_RX.test(p.id)||!Number.isFinite(p.e)||p.e<=Date.now())return deny();
    const q=await fetch(sbUrl(env,"scheduled_posts?id=eq."+p.id+"&user_id=eq."+p.u+"&platform=eq.tiktok&media_type=eq.video&select=id,user_id,media_url,status,external_post_id&limit=1"),{headers:sbH(env),signal:AbortSignal.timeout(10000)});
    const rows=q.ok?await q.json():null,post=Array.isArray(rows)?rows[0]:null;
    if(!post||post.id!==p.id||post.user_id!==p.u||!["pending","published"].includes(post.status)||!ttMarker(post))return deny();
    let url=null;
    const lib=parseLibraryRef(post.media_url);
    if(lib){const item=await getOwnedLibraryItem(env,p.u,lib);if(item?.media_type==="video")url=(await signItems(env,p.u,[item],600))[0]?.file_url;}
    else if(socialPath(p.u,post.media_url,"video"))url=await signSocial(env,p.u,post.media_url,"video",600);
    if(!url)return deny();
    const range=request.headers.get("range"), headers={};
    if(range){if(!/^bytes=\d*-\d*$/.test(range))return new Response(null,{status:416});headers.Range=range;}
    const r=await fetch(url,{method:request.method,headers,redirect:"manual",signal:AbortSignal.timeout(120000)});
    if(![200,206,416].includes(r.status))return deny();
    const out=new Headers({"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"});
    for(const name of ["content-type","content-length","content-range","accept-ranges"])if(r.headers.has(name))out.set(name,r.headers.get(name));
    if(!/^(video\/(mp4|quicktime|webm)|application\/octet-stream)(;|$)/i.test(out.get("content-type")||""))return deny();
    if(/^application\/octet-stream/i.test(out.get("content-type")))out.set("Content-Type",/\.mov$/.test(post.media_url)?"video/quicktime":/\.webm$/.test(post.media_url)?"video/webm":"video/mp4");
    return new Response(request.method==="HEAD"?null:r.body,{status:r.status,headers:out});
  }catch(_){return deny();}
}
async function pubTiktok(env,conn,post) {
  const marker=ttMarker(post);
  if(marker && !ttId(post))return ttStatus(null,post);
  let token;
  try{token=await freshToken(env,conn);}
  catch(e){if(marker)return ttPending(post.external_post_id,"Renove a autorização do TikTok para consultar o envio existente.");throw e;}
  if(marker){
    if(post.tiktok_options?.accountId && post.tiktok_options.accountId!==conn.account_id)return ttPending(post.external_post_id,"Reconecte a conta original para consultar este envio.");
    return ttStatus(token,post);
  }
  const o=normalizeTiktokOptions(post.tiktok_options);
  const creator=await ttCreator(env,conn,token);
  validateTiktokCreator(o,creator);
  if(!parseLibraryRef(post.media_url)&&!socialPath(post.user_id,post.media_url,"video"))
    throw ttError("TIKTOK_MIDIA_PRIVADA","Para o TikTok, selecione um arquivo local ou vídeo da Minha Biblioteca.");
  // Persist before initialization, since PULL_FROM_URL starts the download immediately.
  await savePostCheckpoint(env,post,"tt-init:"+post.id);
  const video_url=await ttMediaTicket(env,post);
  const source_info={source:"PULL_FROM_URL",video_url};
  const post_info=o.mode==="direct"?{title:o.title,privacy_level:o.privacy,disable_comment:!o.allowComment,disable_duet:!o.allowDuet,disable_stitch:!o.allowStitch,
    brand_organic_toggle:o.ownBrand,brand_content_toggle:o.branded,is_aigc:o.aigc}:null;
  let d;
  try{d=await ttRequest(token,o.mode==="direct"?"video/init/":"inbox/video/init/",{source_info,...(post_info?{post_info}:{})});}
  catch(e){return {status:"failed",external_post_id:post.external_post_id,error_message:e.uncertain?"Solicitação sem recibo do TikTok. Confira a conta antes de repetir; não haverá reenvio automático.":e.message};}
  const id=String(d.publish_id||"");
  if(!ttId({external_post_id:id}))return {status:"failed",external_post_id:post.external_post_id,error_message:"TikTok não devolveu identificador de envio válido. Confira a conta antes de repetir."};
  const next="tt-post:"+id;
  try{await savePostCheckpoint(env,post,next);}
  catch(_){return ttPending(next,"TikTok aceitou o envio, mas o registro precisa ser confirmado. Não reenviar.");}
  return ttStatus(token,post);
}
const genericAttempt = post => /^(?:nx-attempt:)/.test(String(post.external_post_id || ""));
const noResend = post => ({status:"failed",external_post_id:post.external_post_id,error_message:"Envio sem confirmação final. Confira a publicação na rede antes de qualquer novo envio; não haverá reenvio automático."});
const MANUAL = "Pacote pronto: baixe a mídia, copie a legenda com hashtags e publique manualmente na rede.";
// Resultado: {status, external_post_id?, error_message?}. Nunca lança.
async function dispatchPost(env, post) {
  if (genericAttempt(post)) return noResend(post);
  const manual = (why) => ({ status: "ready_manual", error_message: why + " " + MANUAL });
  if (!configured(env, post.platform)) return post.platform==="tiktok" && ttMarker(post) ? ttPending(post.external_post_id,"Configure a chave do TikTok para consultar o envio existente.") : manual("A chave de API desta rede ainda não está configurada no servidor.");
  if (post.media_type === "image" && (post.platform === "youtube" || post.platform === "tiktok")) return manual("Esta rede aceita apenas vídeo nesta versão.");
  const libraryId = parseLibraryRef(post.media_url);
  if (post.platform === "tiktok" || (post.platform === "instagram" && igCheckpoint(post))) { /* Provider handles an existing media reference or receipt. */ }
  else if (libraryId) {
    try {
      const item = await getOwnedLibraryItem(env, post.user_id, libraryId);
      if (!item || item.media_type !== post.media_type) return {status:"failed",error_message:"Mídia da biblioteca indisponível."};
      const [signed] = await signItems(env, post.user_id, [item], 3600);
      if (!signed.file_url) return {status:"failed",error_message:"Não foi possível liberar a mídia privada."};
      post = {...post, media_url:signed.file_url};
    } catch (_) { return {status:"failed",error_message:"Não foi possível liberar a mídia privada."}; }
  } else if (String(post.media_url||"").startsWith("nx-social:")) {
    try {
      const signed=await signSocial(env,post.user_id,post.media_url,post.media_type);
      if(!signed) return {status:"failed",error_message:"Mídia privada indisponível."};
      post={...post,media_url:signed};
    } catch (_) {return {status:"failed",error_message:"Não foi possível liberar a mídia privada."};}
  } else if (!isPublicHttps(post.media_url)) return manual("A mídia é local (não possui URL pública https).");
  const conn = await loadConn(env, post.user_id, post.platform);
  if (!conn) return post.platform==="tiktok" && ttMarker(post) ? ttPending(post.external_post_id,"Reconecte a conta original para consultar o envio existente.") : manual("A conta desta rede não está conectada.");
  try {
    const fn = { youtube: pubYoutube, instagram: pubInstagram, facebook: pubFacebook, tiktok: pubTiktok }[post.platform];
    const id = await fn(env, conn, post);
    if (id && typeof id === "object") return id;
    if (!id && genericAttempt(post)) return noResend(post);
    if (!id) return { status: "failed", error_message: "A rede não devolveu uma confirmação válida. Confira a conta antes de reenviar." };
    return { status: "published", external_post_id: id, error_message: null };
  } catch (e) { if(genericAttempt(post))return noResend(post); return { status: "failed", ...(post.platform==="tiktok" && ttMarker(post)?{external_post_id:post.external_post_id}:{}), error_message: redact(e?.message || "Falha ao publicar.").replace(/([?&]token=)[^&\s"']+/gi,"$1***").slice(0, 300) }; }
}
async function finishPost(env, id, uid, res) {
  const body={ status: res.status, external_post_id: res.external_post_id ?? null, error_message: res.error_message ?? null };
  const r=await fetch(sbUrl(env, `scheduled_posts?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(uid)}&status=eq.pending&select=id,status,external_post_id`), {method:"PATCH",headers:sbH(env,{Prefer:"return=representation"}),body:JSON.stringify(body),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  const rows=r?.ok?await r.json().catch(()=>null):null;
  return Array.isArray(rows)&&rows.length===1&&rows[0].id===id&&rows[0].status===body.status&&(rows[0].external_post_id??null)===body.external_post_id;
}

// ---------- ações ----------
async function actTiktokStatus(env,user,body) {
  if(!UUID_RX.test(String(body.postId||"")))return fail("ID_INVALIDO",400);
  const q=await fetch(sbUrl(env,"scheduled_posts?id=eq."+body.postId+"&user_id=eq."+user.id+"&platform=eq.tiktok&select=*&limit=1"),{headers:sbH(env),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  const rows=q?.ok?await q.json().catch(()=>null):null,post=Array.isArray(rows)?rows[0]:null;
  if(!post||post.id!==body.postId||post.user_id!==user.id||post.platform!=="tiktok"||!ttId(post))return fail("TIKTOK_SEM_RECIBO",409,{message:"Motivo: não há recibo de envio para consultar."});
  const conn=await loadConn(env,user.id,"tiktok");
  if(!conn||post.tiktok_options?.accountId&&post.tiktok_options.accountId!==conn.account_id)return fail("TIKTOK_CONTA_ALTERADA",409,{message:"Motivo: reconecte a conta original."});
  let res;
  try{res=await ttStatus(await freshToken(env,conn),post);}
  catch(e){return fail("TIKTOK_CONSULTA_INDISPONIVEL",409,{message:"Motivo: renove a autorização do TikTok."});}
  // Failed status queries are not evidence that a previously confirmed post reverted.
  if(res.status==="pending"&&res.error_message.startsWith("Consulta"))return fail("TIKTOK_CONSULTA_INDISPONIVEL",503,{message:"Motivo: "+res.error_message});
  const r=await fetch(sbUrl(env,"scheduled_posts?id=eq."+post.id+"&user_id=eq."+user.id+"&external_post_id=eq."+encodeURIComponent(post.external_post_id)+"&status=eq."+post.status+"&select=id,status,external_post_id,error_message"),{method:"PATCH",headers:sbH(env,{Prefer:"return=representation"}),body:JSON.stringify(res),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  const saved=r?.ok?await r.json().catch(()=>null):null;
  if(!Array.isArray(saved)||saved.length!==1||saved[0].id!==post.id||saved[0].status!==res.status)return fail("TIKTOK_CONSULTA_INDISPONIVEL",409,{message:"Motivo: fila alterada durante consulta; atualize sem reenviar."});
  return json({ok:true,result:saved[0]});
}
// Historic receipts: only look up a stored, authenticated user's successful submission.
// Never publish, renew tokens, change the queue, or imply that a missing/private post failed.
async function actProviderReceipt(env,user,body) {
  if(!UUID_RX.test(String(body.postId||"")))return fail("ID_INVALIDO",400);
  const q=await fetch(sbUrl(env,"scheduled_posts?id=eq."+body.postId+"&user_id=eq."+user.id+"&select=id,user_id,platform,media_type,status,external_post_id&limit=1"),{headers:sbH(env),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  if(!q?.ok)return fail("CONSULTA_INDISPONIVEL",503);
  const rows=await q.json().catch(()=>null),post=Array.isArray(rows)&&rows.length===1?rows[0]:null;
  if(!post||post.id!==body.postId||post.user_id!==user.id||post.status!=="published"||!["youtube","instagram","facebook"].includes(post.platform))return fail("SEM_RECIBO",404);
  const id=String(post.external_post_id||""), platform=post.platform;
  if(!(platform==="youtube"?/^[A-Za-z0-9_-]{11}$/.test(id):/^\d{1,30}(?:_\d{1,30})?$/.test(id)))return fail("SEM_RECIBO",404);
  const result=(status)=>json({ok:true,postId:post.id,platform,status,checkedAt:new Date().toISOString()});
  const conn=await loadConn(env,user.id,platform);
  if(!conn||conn.user_id!==user.id||conn.platform!==platform||!conn.access_token||!conn.account_id||needsRenewal(conn))return result("reauth_needed");
  if(platform==="youtube"&&conn.account_id===YOUTUBE_PLACEHOLDER)return result("identity_unknown");
  try {
    const u=platform==="youtube"
      ? new URL("https://youtube.googleapis.com/youtube/v3/videos")
      : new URL(GRAPH+"/"+encodeURIComponent(id));
    if(platform==="youtube"){u.searchParams.set("id",id);u.searchParams.set("part","snippet,status");u.searchParams.set("fields","items(id,snippet/channelId,status(uploadStatus,privacyStatus))");}
    else {
      u.searchParams.set("fields",platform==="instagram"?"id,owner":"id,from,created_time");
      if(String(env.META_APP_SECRET||"").trim())u.searchParams.set("appsecret_proof",await metaProof(String(env.META_APP_SECRET).trim(),conn.access_token));
    }
    const r=await fetch(u.toString(),{method:"GET",headers:{Authorization:"Bearer "+conn.access_token},signal:AbortSignal.timeout(15000),redirect:"manual"});
    const d=await r.json().catch(()=>null);
    const code=String(d?.error?.code||"");
    if(r.status===401||code==="190")return result("reauth_needed");
    if(r.status===403||["10","200"].includes(code))return result("permission_needed");
    if(!r.ok||!d||d.error)return result("unavailable");
    if(platform==="youtube"){
      const item=Array.isArray(d.items)?d.items.find(x=>x?.id===id):null;
      if(!item)return result("not_confirmed");
      if(item.snippet?.channelId!==conn.account_id)return result("identity_unknown");
      const upload=item.status?.uploadStatus,privacy=item.status?.privacyStatus;
      if(["deleted","failed","rejected"].includes(upload))return result("provider_failed");
      if(upload==="uploaded")return result("processing");
      if(upload!=="processed")return result("found");
      return result(privacy==="public"?"public_confirmed":["private","unlisted"].includes(privacy)?"nonpublic":"found");
    }
    if(String(d.id||"")!==id)return result("not_confirmed");
    const owner=platform==="instagram"?d.owner?.id:d.from?.id;
    if(String(owner||"")!==String(conn.account_id))return result("identity_unknown");
    // A successful lookup verifies that the object exists under the current identity.
    // Meta's object read alone does not establish public audience or feed visibility.
    return result("found");
  }catch(_){return result("unavailable");}
}
async function actStatus(env, user) {
  const [c, q] = await Promise.all([
    fetch(sbUrl(env, `social_connections?user_id=eq.${user.id}&select=platform,account_name,status,expires_at`), { headers: sbH(env) }).catch(() => null),
    fetch(sbUrl(env, `scheduled_posts?user_id=eq.${user.id}&select=id,platform,media_type,caption,hashtags,scheduled_for,status,claimed_at,external_post_id,error_message,created_at&order=created_at.desc,id.desc&limit=200`), { headers: sbH(env) }).catch(() => null),
  ]);
  const connections = c?.ok ? await c.json().catch(() => []) : [], queue = q?.ok ? await q.json().catch(() => []) : [];
  return json({ ok: true, configured: Object.fromEntries(PLATFORMS.map((p) => [p, configured(env, p)])), connections, queue, cronConfigured: !!env.CRON_SECRET });
}
// No tokens or provider free-text messages cross the API boundary.
async function metaProof(secret,token){
  const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode(token))),x=>x.toString(16).padStart(2,"0")).join("");
}
async function checkProvider(env,conn,platform){
  const result=(status,diagnostic)=>({platform,status,...(diagnostic?{diagnostic}:{})});
  if(!conn?.access_token)return result("not_connected");
  const refreshable=!!conn.refresh_token&&group(platform)!=="meta";
  if(needsRenewal(conn))return result(refreshable?"refresh_needed":"reauth_needed");
  if(platform==="youtube"&&conn.account_id===YOUTUBE_PLACEHOLDER){
    const lookup=await youtubeChannelLookup(conn.access_token);
    if(lookup.status==="unauthorized")return result(refreshable?"refresh_needed":"reauth_needed");
    if(lookup.status==="permission_needed")return result("permission_needed");
    if(lookup.status==="unavailable")return result("unavailable",lookup.diagnostic);
    if(lookup.status==="identified")return {...result("identity_unknown","YOUTUBE_CONFIRMAR_CANAL"),candidate:lookup.candidate};
    return result("identity_unknown",lookup.diagnostic);
  }
  if(!conn.account_id)return result("identity_unknown");
  let url;
  if(platform==="youtube")url="https://youtube.googleapis.com/youtube/v3/channels?part=id&mine=true";
  else if(platform==="tiktok")url="https://open.tiktokapis.com/v2/user/info/?fields=open_id";
  else url=`${GRAPH}/${encodeURIComponent(conn.account_id)}?fields=id`;
  const isMeta=group(platform)==="meta";
  try{
    if(isMeta&&String(env.META_APP_SECRET||"").trim())url+="&appsecret_proof="+await metaProof(String(env.META_APP_SECRET).trim(),conn.access_token);
    // Never forward the Authorization header to a redirected, unrelated host.
    const r=await fetch(url,{headers:{Authorization:"Bearer "+conn.access_token},signal:AbortSignal.timeout(15000),redirect:"manual"});
    if(r.status>=300&&r.status<400)return result("unavailable","HTTP "+r.status+" REDIRECT");
    const d=await r.json().catch(()=>null),code=String(d?.error?.code||"").toLowerCase();
    if(r.status===401||code==="190"||code==="access_token_invalid")return result(refreshable?"refresh_needed":"reauth_needed");
    if(r.status===403||code==="scope_not_authorized"||code==="10"||code==="200")return result("permission_needed");
    if(!r.ok||!d||(d.error&&code!=="ok")){const safe=/^[a-z0-9_]{1,40}$/.test(code)?code:"";return result("unavailable","HTTP "+r.status+(safe?" / "+safe:""));}
    const ids=platform==="youtube"?(Array.isArray(d.items)?d.items.map(x=>x.id):[]):platform==="tiktok"?[d.data?.user?.open_id]:[d.id];
    return result(ids.some(id=>id!=null&&String(id)===String(conn.account_id))?"verified":"identity_unknown");
  }catch(e){return result("unavailable",["TimeoutError","AbortError"].includes(e?.name)?"TIMEOUT":"NETWORK");}
}
// Read-only identity check. No publication, token rotation or database mutation.
async function actVerifyConnections(env,user){
  const response=await fetch(sbUrl(env,`social_connections?user_id=eq.${user.id}&select=platform,account_id,status,access_token,expires_at,refresh_token&limit=4`),{headers:sbH(env),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  if(!response?.ok)return fail("VERIFICACAO_INDISPONIVEL",503);
  const rows=await response.json().catch(()=>null);if(!Array.isArray(rows))return fail("VERIFICACAO_INDISPONIVEL",503);
  const checks=await Promise.all(PLATFORMS.map(p=>checkProvider(env,rows.find(r=>r.platform===p&&r.status==="connected"),p)));
  return json({ok:true,checks,checkedAt:new Date().toISOString()});
}
// Recover only the legacy placeholder, never replace a real channel or rotate a token.
// The user confirms a specific ID shown by the read-only verification. Read it again
// from Google, then CAS the authenticated user's exact row/version.
async function actRepairYouTubeIdentity(env,user,body){
  if(!validYouTubeChannelId(body.channelId))return fail("CANAL_INVALIDO",400);
  const conn=await loadConn(env,user.id,"youtube");
  if(!conn||conn.user_id!==user.id||conn.account_id!==YOUTUBE_PLACEHOLDER||conn.platform!=="youtube"||!conn.id||!conn.updated_at)return fail("YOUTUBE_RECUPERACAO_INDISPONIVEL",409);
  if(!conn.access_token||needsRenewal(conn))return fail("TOKEN_EXPIRADO",409);
  const lookup=await youtubeChannelLookup(conn.access_token);
  if(lookup.status!=="identified"||lookup.candidate.id!==body.channelId)return fail("YOUTUBE_IDENTIDADE_NAO_CONFIRMADA",409);
  const c=lookup.candidate;
  const filters=new URLSearchParams({id:"eq."+conn.id,user_id:"eq."+user.id,platform:"eq.youtube",status:"eq.connected",account_id:"eq."+YOUTUBE_PLACEHOLDER,updated_at:"eq."+conn.updated_at,select:"id,account_id,account_name"});
  const patch={account_id:c.id,account_name:c.title,updated_at:new Date().toISOString()};
  const r=await fetch(sbUrl(env,"social_connections?"+filters),{method:"PATCH",headers:sbH(env,{Prefer:"return=representation"}),body:JSON.stringify(patch),signal:AbortSignal.timeout(10000)}).catch(()=>null);
  const rows=r?.ok?await r.json().catch(()=>null):null;
  if(!Array.isArray(rows)||rows.length!==1||rows[0].id!==conn.id||rows[0].account_id!==c.id)return fail("YOUTUBE_RECUPERACAO_NAO_CONFIRMADA",409);
  return json({ok:true,checks:[{platform:"youtube",status:"verified"}],channel:c});
}
// Explicit, authenticated refresh. Existing connection rows are retained on failure.
async function actRenewConnections(env,user,body){
  const platforms=body.platforms;
  if(!Array.isArray(platforms)||platforms.length<1||platforms.length>2||new Set(platforms).size!==platforms.length||platforms.some(p=>p!=="youtube"&&p!=="tiktok"))return fail("REDE_INVALIDA",400);
  const checks=await Promise.all(platforms.map(async p=>{
    const conn=await loadConn(env,user.id,p);if(!conn)return {platform:p,status:"not_connected"};
    const before=await checkProvider(env,conn,p);
    if(before.status!=="refresh_needed")return before;
    try{const next=await refreshStoredToken(env,conn,true);return await checkProvider(env,next,p);}
    catch(e){return {platform:p,status:e?.code==="TOKEN_EXPIRADO"?"reauth_needed":e?.code==="IDENTIDADE_NAO_CONFIRMADA"?"identity_unknown":"unavailable",diagnostic:/^RENOVACAO_(?:EM_CURSO|NAO_PERSISTIDA|INDISPONIVEL|CHAVES_AUSENTES|REDE|TIMEOUT|HTTP_[1-5][0-9]{2})$/.test(e?.code||"")?e.code:""};}
  }));
  return json({ok:true,checks,checkedAt:new Date().toISOString()});
}
// Cancela somente agendamentos próprios, pendentes e ainda não reivindicados.
async function actCancel(env, user, body) {
  const id = body.postId;
  if (typeof id !== "string" || !UUID_RX.test(id)) return fail("ID_INVALIDO", 400);
  const r = await fetch(sbUrl(env, `scheduled_posts?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(user.id)}&status=eq.pending&claimed_at=is.null&select=id,status`), {
    method: "PATCH", headers: sbH(env, { Prefer: "return=representation" }),
    body: JSON.stringify({ status: "cancelled" })
  }).catch(() => null);
  if (!r?.ok) return fail("CANCELAMENTO_INDISPONIVEL", 503);
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return fail("CANCELAMENTO_INDISPONIVEL", 503);
  if (!rows.length) return fail("AGENDAMENTO_NAO_CANCELAVEL", 409);
  if (rows.length !== 1 || rows[0].id !== id || rows[0].status !== "cancelled") return fail("CANCELAMENTO_INDISPONIVEL", 503);
  return json({ ok: true, postId: id, status: "cancelled" });
}
async function actOauthStart(env, user, body) {
  const platform = String(body.platform || "");
  if (!PLATFORMS.includes(platform)) return fail("REDE_INVALIDA", 400);
  if (!configured(env, platform)) return fail("CHAVE_NAO_CONFIGURADA", 503, { keys: KEYS[platform] });
  const nonce = b64u(crypto.getRandomValues(new Uint8Array(18)));
  const state = await signState(env, { u: user.id, p: platform, n: nonce, e: Date.now() + STATE_TTL_MS });
  return json({ ok: true, url: oauthUrl(env, platform, state) }, 200, { "Set-Cookie": `nx_social_n=${nonce}; Path=/api/social; Max-Age=600; HttpOnly; Secure; SameSite=Lax` });
}
async function actDisconnect(env, user, body) {
  const platform = String(body.platform || "");
  if (!PLATFORMS.includes(platform)) return fail("REDE_INVALIDA", 400);
  const conn = await loadConn(env, user.id, platform);
  if (conn) { // revogação best-effort (Google/TikTok); as demais redes são revogadas removendo o app na conta
    if (platform === "youtube") await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: conn.refresh_token || conn.access_token }) }).catch(() => {});
    if (platform === "tiktok") await postForm("https://open.tiktokapis.com/v2/oauth/revoke/", { client_key: (env.TIKTOK_CLIENT_KEY||"").trim(), client_secret: (env.TIKTOK_CLIENT_SECRET||"").trim(), token: conn.access_token }).catch(() => {});
  }
  const r = await fetch(sbUrl(env, `social_connections?user_id=eq.${user.id}&platform=eq.${platform}`), { method: "DELETE", headers: sbH(env) }).catch(() => null);
  return r?.ok ? json({ ok: true }) : fail("DESCONECTAR_FALHOU", 502);
}
const SPAM_TAGS = new Set(["fyp", "viral", "foryou", "foryoupage", "fy", "parati", "xyzbca"]); // anti-ban TikTok Shop: sem hashtags de spam
function cleanHashtags(v) {
  const out = [];
  for (const raw of toHashtagArray(v)) {
    const t = String(raw || "").trim().replace(/^#+/, "");
    if (/^[\p{L}\p{N}_]{1,60}$/u.test(t) && !SPAM_TAGS.has(t.toLowerCase()) && !out.includes("#" + t)) out.push("#" + t);
  }
  return out.slice(0, 30);
}
// ---------- upload de mídia local -> Supabase Storage privado ----------
const MEDIA_MAX = 50 * 1024 * 1024;
const MEDIA_TYPES = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm", "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
async function actUpload(env, user, request) {
  const ct = String(request.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const ext = MEDIA_TYPES[ct];
  if (!ext) return fail("TIPO_DE_ARQUIVO_INVALIDO", 415, { message: "Envie MP4/MOV/WEBM ou PNG/JPG/WEBP." });
  let buf;
  try { buf = await readBoundedBody(request, MEDIA_MAX); }
  catch (e) {
    if (e?.code === "BODY_TOO_LARGE") return fail("ARQUIVO_GRANDE", 413, { message: "Arquivo acima de 50 MB." });
    return fail("UPLOAD_FALHOU", 400, { message: "Envio do arquivo interrompido." });
  }
  if (!buf.byteLength) return fail("ARQUIVO_VAZIO", 400);
  const path = `social/${user.id}/${crypto.randomUUID()}.${ext}`;
  const r = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${PRIVATE_BUCKET}/${path}`, { method: "POST", headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": ct, "x-upsert": "false" }, body: buf }).catch(() => null);
  if (!r?.ok) return fail("UPLOAD_FALHOU", 502, { message: "Não foi possível salvar a mídia privada." });
  return json({ok:true,ref:"nx-social:"+path,bytes:buf.byteLength});
}
// IDs estáveis por usuário/rede/mídia/horário: o PK impede corridas entre lotes.
async function scheduleId(parts) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(JSON.stringify(parts))));
  b[6] = (b[6] & 15) | 128; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b.slice(0, 16), x => x.toString(16).padStart(2, "0")).join("");
  return [h.slice(0,8), h.slice(8,12), h.slice(12,16), h.slice(16,20), h.slice(20)].join("-");
}
const MAX_SCHEDULE_SLOTS = 30;
async function saveScheduleBatch(env, user, common, platforms, times, tiktokOptions) {
  // Verifica também registros anteriores ao novo sistema, inclusive cancelados.
  const isoTimes = times.map(t => new Date(t).toISOString());
  const query = new URLSearchParams({
    user_id: "eq." + user.id, platform: "in.(" + platforms.join(",") + ")",
    scheduled_for: "in.(" + isoTimes.join(",") + ")", select: "id,platform,media_url,scheduled_for,status", limit: "1000"
  });
  const existing = await fetch(sbUrl(env, "scheduled_posts?" + query), { headers: sbH(env) }).catch(() => null);
  const history = existing?.ok ? await existing.json().catch(() => null) : null;
  if (!Array.isArray(history) || history.length >= 1000) return fail("LOTE_INDISPONIVEL", 503);
  const rows = [];
  for (const when of isoTimes) for (const platform of platforms) {
    const same = history.filter(p => p.platform === platform && p.media_url === common.media_url && Date.parse(p.scheduled_for) === Date.parse(when));
    if (same.some(p => p.status !== "cancelled")) return fail("AGENDAMENTO_DUPLICADO", 409);
    // Se o usuário cancelou uma publicação, pode agendar novamente o mesmo horário.
    const cancelled = same.map(p => p.id).sort();
    const id = await scheduleId([user.id, platform, common.media_url, when, cancelled]);
    rows.push({ ...common, ...(platform==="tiktok"?{tiktok_options:tiktokOptions}:{}), id, platform, scheduled_for: when, status: "pending", claimed_at: null });
  }
  // Não despacha nem envia para redes neste endpoint. Uma única transação de inserção.
  if (times.some(t => t < Date.now() + 60000)) return fail("AGENDAMENTO_NO_PASSADO", 400);
  const ins = await fetch(sbUrl(env, "scheduled_posts?select=id,platform,scheduled_for,status"), {
    method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify(rows)
  }).catch(() => null);
  if (ins?.status === 409) return fail("AGENDAMENTO_DUPLICADO", 409);
  if (!ins?.ok) return fail("LOTE_INDISPONIVEL", 503);
  const saved = await ins.json().catch(() => null);
  const byId = new Map(Array.isArray(saved) ? saved.map(p => [p.id, p]) : []);
  if (byId.size !== rows.length || rows.some(p => {
    const q = byId.get(p.id);
    return !q || q.platform !== p.platform || Date.parse(q.scheduled_for) !== Date.parse(p.scheduled_for) || q.status !== "pending";
  })) return fail("LOTE_NAO_CONFIRMADO", 503);
  return json({ ok: true, scheduled: true, results: rows.map(p => ({ platform: p.platform, status: "pending", postId: p.id, scheduledFor: p.scheduled_for })) });
}
async function actPublish(env, user, body) {
  const batch = body.action === "schedule-batch";
  let times = [];
  if (batch) {
    const slots = body.scheduledForList;
    if (body.scheduledFor != null || !Array.isArray(slots) || !slots.length || slots.length > MAX_SCHEDULE_SLOTS) return fail("HORARIOS_INVALIDOS", 400);
    const now = Date.now();
    for (const v of slots) {
      if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)) return fail("DATA_INVALIDA", 400);
      const t = Date.parse(v);
      if (!Number.isFinite(t) || new Date(t).toISOString() !== v) return fail("DATA_INVALIDA", 400);
      if (t < now + 60000) return fail("AGENDAMENTO_NO_PASSADO", 400);
      if (t > now + 366 * 86400000) return fail("AGENDAMENTO_DISTANTE", 400);
      times.push(t);
    }
    if (new Set(times).size !== times.length) return fail("AGENDAMENTO_DUPLICADO", 409);
    times.sort((a,b)=>a-b);
  }

  const platforms = [...new Set(Array.isArray(body.platforms) ? body.platforms.map(String) : [])];
  if (!platforms.length || platforms.length > 4 || platforms.some((p) => !PLATFORMS.includes(p))) return fail("REDE_INVALIDA", 400);
  const mediaType = body.mediaType === "image" ? "image" : body.mediaType === "video" ? "video" : "";
  if (!mediaType) return fail("TIPO_DE_MIDIA_INVALIDO", 400);
  let mediaUrl = isPublicHttps(body.mediaUrl) ? String(body.mediaUrl).slice(0, 2000) : null;
  if (body.libraryId != null && body.socialRef != null) return fail("MIDIA_AMBIGUA",400);
  if (body.libraryId != null) {
    if (!UUID_RX.test(String(body.libraryId))) return fail("ID_INVALIDO", 400);
    let item;
    try { item=await getOwnedLibraryItem(env,user.id,String(body.libraryId)); }
    catch (_) { return fail("BIBLIOTECA_INDISPONIVEL",503); }
    if (!item || item.media_type!==mediaType) return fail("MIDIA_NAO_ENCONTRADA",404);
    mediaUrl=libraryRef(item.id);
  } else if (body.socialRef != null) {
    if(!socialPath(user.id,body.socialRef,mediaType)) return fail("MIDIA_NAO_ENCONTRADA",404);
    mediaUrl=body.socialRef;
  } else if (projectStorageInput(env,body.mediaUrl)) {
    return fail("SELECIONE_NA_BIBLIOTECA",400,{message:"Motivo: selecione a mídia pela Minha Biblioteca ou envie um arquivo local."});
  }
  // Descrição Otimizada (aceita "caption" legado), Título SEO e Palavras-chave SEO.
  const caption = String(body.description ?? body.caption ?? "").trim().slice(0, 2200);
  const title = String(body.title || "").replace(/\s+/g, " ").trim().slice(0, 100);
  const keywords = toKeywordArray(body.keywords);
  if (!caption) return fail("LEGENDA_OBRIGATORIA", 400);
  const hashtags = cleanHashtags(body.hashtags);
  const sf = body.scheduledFor;
  const immediate = !batch && (sf == null || sf === "" || sf === "now");
  let when = null;
  if (!immediate) {
    when = batch ? times[0] : Date.parse(String(sf));
    if (!Number.isFinite(when)) return fail("DATA_INVALIDA", 400);
    if (when < Date.now() + 60000) return fail("AGENDAMENTO_NO_PASSADO", 400);
    if (when > Date.now() + 366 * 86400000) return fail("AGENDAMENTO_DISTANTE", 400);
    // Agendar exige referência de mídia privada ou URL externa acessível ao servidor.
    if (!mediaUrl) return fail("MIDIA_PRECISA_DE_URL_PUBLICA", 400, { message: "Para agendar, selecione uma mídia ou informe uma URL externa https." });
  }
  if(body.socialRef!=null) {
    try {if(!await signSocial(env,user.id,mediaUrl,mediaType,60)) return fail("MIDIA_NAO_ENCONTRADA",404);}
    catch (_) {return fail("MIDIA_INDISPONIVEL",503);}
  }
  let tiktokOptions=null;
  if(platforms.includes("tiktok")){
    if(mediaType!=="video")return fail("TIPO_DE_MIDIA_INVALIDO",400);
    if(!parseLibraryRef(mediaUrl)&&!socialPath(user.id,mediaUrl,"video"))return fail("TIKTOK_MIDIA_PRIVADA",400,{message:"Motivo: para enviar ao TikTok, escolha um arquivo local ou vídeo da Minha Biblioteca."});
    try{
      tiktokOptions=normalizeTiktokOptions(body.tiktokOptions);
      const conn=await loadConn(env,user.id,"tiktok");
      if(!conn)throw ttError("TIKTOK_NAO_CONECTADO","Conecte a conta TikTok.");
      // Recheck before queuing and again at the actual dispatch time.
      validateTiktokCreator(tiktokOptions,await ttCreator(env,conn,await freshToken(env,conn)));
    }catch(e){return fail(e.code||"TIKTOK_CONFIRMACAO",409,{message:"Motivo: "+redact(e.message).slice(0,240)});}
  }
  if (batch) {
    if (mediaType === "image" && platforms.some(p => p === "youtube" || p === "tiktok")) return fail("TIPO_DE_MIDIA_INVALIDO", 400);
    return saveScheduleBatch(env, user, { user_id: user.id, media_type: mediaType, media_url: mediaUrl, caption, title: title || null, keywords, hashtags }, platforms, times, tiktokOptions);
  }
  const results = [];
  for (const platform of platforms) {
    const row = { user_id: user.id, platform, ...(platform==="tiktok"?{tiktok_options:tiktokOptions}:{}), media_type: mediaType, media_url: mediaUrl, caption, title: title || null, keywords, hashtags, scheduled_for: immediate ? new Date().toISOString() : new Date(when).toISOString(), status: "pending", claimed_at: immediate ? new Date().toISOString() : null };
    let ins = await fetch(sbUrl(env, "scheduled_posts"), { method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify(row) }).catch((e) => ({ ok: false, status: 0, _err: e }));
    let degraded = false;
    if (ins && !ins.ok && !ins._err) {
      // Banco sem as colunas title/keywords (migration ainda não aplicada): regrava sem elas, sem perder a publicação imediata.
      const raw = await ins.clone().text().catch(() => "");
      if (/PGRST204|42703|\b(title|keywords)\b/.test(raw)) {
        const { title: _t, keywords: _k, ...legacy } = row;
        const again = await fetch(sbUrl(env, "scheduled_posts"), { method: "POST", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify(legacy) }).catch((e) => ({ ok: false, status: 0, _err: e }));
        if (again?.ok) { ins = again; degraded = true; }
      }
    }
    const insBody = ins?.ok ? await ins.json().catch(() => []) : null;
    let saved = Array.isArray(insBody) ? insBody[0] : null;
    if (!saved?.id) {
      // Nunca mascarar: expõe o motivo real devolvido pelo Supabase (código PostgREST/Postgres, mensagem, hint), sem segredos.
      let detail = "";
      if (ins?._err) detail = "Falha de rede ao falar com o Supabase: " + (ins._err.message || ins._err);
      else if (ins && !ins.ok) { const raw = await ins.text().catch(() => ""); let j = null; try { j = JSON.parse(raw); } catch (_) {} detail = `HTTP ${ins.status}` + (j ? ` ${j.code || ""} ${j.message || ""} ${j.details || ""} ${j.hint || ""}` : " " + raw); }
      else detail = "O Supabase respondeu OK, mas sem a linha criada.";
      detail = redact(detail).slice(0, 400);
      console.error("[social] insert scheduled_posts falhou:", detail);
      results.push({ platform, status: "failed", message: "Não foi possível salvar o post. Motivo: " + detail }); continue;
    }
    saved = { ...saved, title: title || null, keywords }; // garante SEO completo no despacho imediato mesmo sem as colunas
    const warn = degraded ? "Título/palavras-chave não foram salvos no banco: aplique o SQL supabase/migrations/social_publisher.sql." : null;
    if (!immediate) { results.push({ platform, status: "pending", postId: saved.id, scheduledFor: row.scheduled_for, ...(warn ? { message: warn } : {}) }); continue; }
    const res = await dispatchPost(env, saved);
    if(!await finishPost(env,saved.id,user.id,res)){results.push({platform,status:"pending",postId:saved.id,message:"Resultado ainda não confirmado no banco. Confira a fila e a rede; não reenviar."});continue;}
    results.push({ platform, status: res.status, postId: saved.id, externalPostId: res.external_post_id || null, message: res.error_message || warn });
  }
  return json({ ok: true, scheduled: !immediate, results });
}
// Processa posts vencidos (opcionalmente só de um usuário). Reivindicação atômica evita publicação em duplicidade.
async function runDue(env, userId) {
  const now = new Date().toISOString(), stale = new Date(Date.now() - CLAIM_TTL_MS).toISOString();
  const own = userId ? `&user_id=eq.${encodeURIComponent(userId)}` : "";
  const r = await fetch(sbUrl(env, `scheduled_posts?status=eq.pending&scheduled_for=lte.${encodeURIComponent(now)}${own}&or=(claimed_at.is.null,claimed_at.lt.${encodeURIComponent(stale)})&select=id&order=scheduled_for.asc&limit=20`), { headers: sbH(env) }).catch(() => null);
  const due = r?.ok ? await r.json().catch(() => null) : null;
  if(!Array.isArray(due))return {ok:false,code:"FILA_INDISPONIVEL"};
  let published = 0, failed = 0, manual = 0, skipped = 0, processing = 0, unconfirmed = 0;
  for (const { id } of Array.isArray(due) ? due : []) {
    const c = await fetch(sbUrl(env, `scheduled_posts?id=eq.${id}&status=eq.pending${own}&or=(claimed_at.is.null,claimed_at.lt.${encodeURIComponent(stale)})`), { method: "PATCH", headers: sbH(env, { Prefer: "return=representation" }), body: JSON.stringify({ claimed_at: new Date().toISOString() }) }).catch(() => null);
    const post = c?.ok ? (await c.json().catch(() => []))?.[0] : null;
    if (!post) { skipped++; continue; }
    const res = await dispatchPost(env, post);
    if(!await finishPost(env,post.id,post.user_id,res)){unconfirmed++;continue;}
    if (res.status === "published") published++; else if (res.status === "failed") failed++; else if (res.status === "pending") processing++; else manual++;
  }
  return { ok: unconfirmed===0, ...(unconfirmed?{code:"RESULTADO_NAO_CONFIRMADO"}:{}), processed: published + failed + manual + processing, published, failed, readyManual: manual, processing, skipped, unconfirmed };
}
// Cron externo (cron-job.org etc.): GET/POST /api/social?action=run-scheduled (alias: cron-dispatch) com CRON_SECRET em
// x-cron-secret, Authorization: Bearer ou ?secret= . Sem CRON_SECRET configurado o endpoint fica desligado (503); comparação em tempo constante.
async function actCron(env, request) {
  const secret = String(env.CRON_SECRET || "");
  if (!secret) return fail("CRON_NAO_CONFIGURADO", 503);
  const given = String(request.headers.get("x-cron-secret") || request.headers.get("authorization") || new URL(request.url).searchParams.get("secret") || "").replace(/^Bearer\s+/i, "");
  if (!safeEqual(given, secret)) return fail("NAO_AUTORIZADO", 401);
  const result=await runDue(env,null);return json(result,result.ok?200:503);
}

export async function onRequestOptions() { return new Response(null, { status: 204 }); }
async function handle({ request, env }) {
  const url = new URL(request.url);
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return fail("SERVIDOR_NAO_CONFIGURADO", 503);
  if (request.method === "GET") {
    const a = url.searchParams.get("action");
    if (a === "oauth-callback") return oauthCallback(env, request);
    if (a === "cron-dispatch" || a === "run-scheduled") return actCron(env, request);
    return fail("ACAO_INVALIDA", 400);
  }
  if (request.method !== "POST") return fail("METODO_INVALIDO", 405);
  if (url.searchParams.get("action") === "upload-media") {
    try {
      const user = await authUser(env, request);
      if (!user) return fail("NAO_AUTENTICADO", 401);
      return await actUpload(env, user, request);
    } catch (_) { return fail("ERRO_INTERNO", 500); }
  }
  let body;
  try {
    const bytes = await readBoundedBody(request, 64 * 1024);
    body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (e) {
    return e?.code === "BODY_TOO_LARGE" ? fail("PAYLOAD_GRANDE", 413) : fail("JSON_INVALIDO", 400);
  }
  const action = String(body?.action || "");
  if (action === "cron-dispatch" || action === "run-scheduled") return actCron(env, request);
  if (!["status", "verify-connections", "renew-connections", "repair-youtube-identity", "tiktok-creator", "tiktok-post-status", "provider-post-receipt", "oauth-start", "disconnect", "publish-or-schedule", "schedule-batch", "cancel-scheduled", "run-due"].includes(action)) return fail("ACAO_INVALIDA", 400);
  try {
    const user = await authUser(env, request);
    if (!user) return fail("NAO_AUTENTICADO", 401);
    if (action === "run-due") {const result=await runDue(env,user.id);return json(result,result.ok?200:503);} // só os vencidos do próprio usuário autenticado
    if (action === "status") return await actStatus(env, user);
    if (action === "tiktok-creator") return await actTiktokCreator(env,user);
    if (action === "tiktok-post-status") return await actTiktokStatus(env,user,body);
    if (action === "provider-post-receipt") return await actProviderReceipt(env,user,body);
    if (action === "verify-connections") return await actVerifyConnections(env, user);
    if (action === "renew-connections") return await actRenewConnections(env,user,body);
    if (action === "repair-youtube-identity") return await actRepairYouTubeIdentity(env,user,body);
    if (action === "oauth-start") return await actOauthStart(env, user, body);
    if (action === "disconnect") return await actDisconnect(env, user, body);
    if (action === "cancel-scheduled") return await actCancel(env, user, body);
    return await actPublish(env, user, body);
  } catch (e) { return fail(e?.code === "SEGREDO_NAO_CONFIGURADO" ? "SEGREDO_NAO_CONFIGURADO" : "ERRO_INTERNO", 500); }
}
export const onRequestGet = handle, onRequestPost = handle;
