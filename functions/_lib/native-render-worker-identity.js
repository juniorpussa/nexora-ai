// Server-only Google service-account identity verification. No service-account
// key, caller-controlled key lookup, tokeninfo or decoded-claims trust.
import { readBoundedBody } from "./bounded-body.js";

export const WORKER_AUDIENCE = "https://nexoramotion.com/api/native-render-worker";
const ISSUER = "https://accounts.google.com";
const JWKS = "https://www.googleapis.com/oauth2/v3/certs";
const MAX_TOKEN = 8192;
const MAX_KEYS_BYTES = 64 * 1024;
const decoder = new TextDecoder("utf-8", { fatal: true });
const encoder = new TextEncoder();

function base64url(s) {
  if (!s || !/^[A-Za-z0-9_-]+$/.test(s) || s.length % 4 === 1) throw new Error("invalid encoding");
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), ch => ch.charCodeAt(0));
  if (btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"") !== s) throw new Error("noncanonical encoding");
  return bytes;
}
function object(s) {
  const value = JSON.parse(decoder.decode(base64url(s)));
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid object");
  return value;
}

// Cache only the trusted issuer's public keys, bounded by the response max-age.
// Unknown kids fail closed until cache expiry; never allow attacker-driven refresh.
export function createWorkerIdentityVerifier({ fetcher = fetch, clock = () => Date.now(), subtle = crypto.subtle } = {}) {
  let cache = null, pending = null;
  async function keys() {
    if (cache && cache.until > clock()) return cache.keys;
    if (!pending) pending = (async () => {
      const r = await fetcher(JWKS, { redirect: "manual", signal: AbortSignal.timeout(5000) });
      if (!r.ok || r.type === "opaqueredirect" || r.redirected) throw new Error("issuer unavailable");
      const data = JSON.parse(decoder.decode(await readBoundedBody(r, MAX_KEYS_BYTES)));
      if (!Array.isArray(data?.keys) || data.keys.length > 32) throw new Error("invalid keys");
      const age = Number(/(?:^|[, ])max-age=(\d+)/i.exec(r.headers.get("cache-control") || "")?.[1] || 0);
      const used = Number(r.headers.get("age") || 0);
      const maxAge = Number.isFinite(used) && used >= 0 ? Math.max(0, Math.min(300, age - used)) : 0;
      const noStore = /(?:^|[, ])(?:no-store|no-cache)(?:$|[, ])/i.test(r.headers.get("cache-control") || "");
      cache = { keys: data.keys, until: clock() + (noStore ? 0 : maxAge * 1000) };
      return cache.keys;
    })().finally(() => { pending = null; });
    return pending;
  }
  return async (request, env) => {
    try {
      // Config must identify a dedicated worker service account by its immutable ID.
      const subject = env.NATIVE_RENDER_WORKER_SUBJECT;
      if (typeof subject !== "string" || !/^\d{10,30}$/.test(subject)) return false;
      const auth = request.headers.get("authorization") || "";
      if (auth.length > MAX_TOKEN + 7 || !/^Bearer [A-Za-z0-9_.-]+$/i.test(auth)) return false;
      const token = auth.slice(7), parts = token.split(".");
      if (parts.length !== 3) return false;
      const [h, p, s] = parts, header = object(h), claims = object(p);
      if (header.alg !== "RS256" || typeof header.kid !== "string" ||
          !/^[A-Za-z0-9_-]{1,128}$/.test(header.kid) ||
          (header.typ !== undefined && header.typ !== "JWT") ||
          ["crit","jku","jwk","x5u","x5c","b64"].some(k => Object.hasOwn(header,k))) return false;
      const now = Math.floor(clock() / 1000);
      if (claims.iss !== ISSUER || claims.aud !== WORKER_AUDIENCE || claims.sub !== subject ||
          (claims.azp !== undefined && claims.azp !== subject) ||
          !Number.isSafeInteger(claims.iat) || !Number.isSafeInteger(claims.exp) ||
          claims.iat > now + 30 || claims.exp <= now || claims.exp <= claims.iat ||
          claims.exp - claims.iat > 3600 ||
          (claims.nbf !== undefined && (!Number.isSafeInteger(claims.nbf) || claims.nbf > now))) return false;
      const signature = base64url(s);
      const matches = (await keys()).filter(k => k?.kid === header.kid && k.kty === "RSA" &&
        k.use === "sig" && k.alg === "RS256" && typeof k.n === "string" && typeof k.e === "string");
      if (matches.length !== 1) return false;
      const key = await subtle.importKey("jwk", matches[0], { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      if (key.algorithm.modulusLength < 2048) return false;
      return await subtle.verify("RSASSA-PKCS1-v1_5", key, signature, encoder.encode(h + "." + p));
    } catch { return false; }
  };
}

export const verifyNativeWorker = createWorkerIdentityVerifier();
