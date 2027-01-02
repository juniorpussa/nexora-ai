// Read-only queue bridge. Never accept an owner or private-object locator from a client.
import { readBoundedBody } from "./bounded-body.js";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUS = new Set(["queued","running","succeeded","failed"]);
const ERRORS = new Set(["input_invalid","render_failed","storage_failed","dispatch_expired","lease_expired"]);
const json = (body, status=200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"private, no-store",
    "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer" }
});
const fail = (code,status) => json({ok:false,code},status);
async function boundedJson(res) {
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readBoundedBody(res, 64*1024)));
}
function configuration(env) {
  const url = new URL(String(env.SUPABASE_URL || "").trim());
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      url.pathname !== "/" || !/^[a-z0-9]+\.supabase\.co$/.test(url.hostname)) throw new Error("invalid project URL");
  const anon = String(env.SUPABASE_ANON_KEY || "").trim();
  const service = String(env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!anon || !service || service === anon) throw new Error("invalid project keys");
  return {origin:url.origin,anon,service};
}
export function createNativeStatusHandler({fetcher=fetch}={}) {
  return async ({request,env}) => {
    // Absolutely no network/DB interactions until explicit activation.
    if (env.NATIVE_RENDER_STATUS_ENABLED !== "true") return fail("NOT_FOUND",404);
    if (request.method !== "GET") return fail("METHOD_NOT_ALLOWED",405);
    const auth = request.headers.get("authorization") || "";
    if (auth.length > 8192 || !/^Bearer [A-Za-z0-9_.-]+$/i.test(auth)) return fail("UNAUTHORIZED",401);
    const params = new URL(request.url).searchParams;
    if (Array.from(params.keys()).length !== 1 || !UUID.test(params.get("job") || "")) return fail("INVALID_JOB",400);
    const job = params.get("job").toLowerCase();
    try {
      const cfg = configuration(env);
      const identity = await fetcher(cfg.origin+"/auth/v1/user", {headers:{apikey:cfg.anon,Authorization:auth},
        redirect:"manual",signal:AbortSignal.timeout(8000)});
      if ([401,403].includes(identity.status)) return fail("UNAUTHORIZED",401);
      if (!identity.ok || identity.type === "opaqueredirect" || identity.redirected) return fail("UNAVAILABLE",503);
      const user = await boundedJson(identity);
      if (typeof user?.id !== "string" || !UUID.test(user.id)) return fail("UNAUTHORIZED",401);
      const owner = user.id.toLowerCase();
      const rpc = await fetcher(cfg.origin+"/rest/v1/rpc/nx_render_status", {method:"POST",
        headers:{apikey:cfg.service, Authorization:"Bearer "+cfg.service,"Content-Type":"application/json"},
        body:JSON.stringify({p_owner:owner,p_job:job}),redirect:"manual",signal:AbortSignal.timeout(8000)});
      if (!rpc.ok || rpc.type === "opaqueredirect" || rpc.redirected) return fail("UNAVAILABLE",503);
      const rows = await boundedJson(rpc);
      if (!Array.isArray(rows) || rows.length > 1) return fail("UNAVAILABLE",503);
      if (!rows.length) return fail("NOT_FOUND",404);
      const row = rows[0];
      if (!row || row.job_id !== job || !STATUS.has(row.job_status) ||
          typeof row.updated_at !== "string" || !Number.isFinite(Date.parse(row.updated_at))) return fail("UNAVAILABLE",503);
      if (row.job_status==="failed" && !ERRORS.has(row.error_code)) return fail("UNAVAILABLE",503);
      // Never return lease, object location, credential, raw errors, or signed URL.
      return json({ok:true,jobId:job,status:row.job_status,updatedAt:row.updated_at,
        ...(row.job_status==="failed"?{errorCode:row.error_code}:{})});
    } catch { return fail("UNAVAILABLE",503); }
  };
}
export const handleNativeStatus = createNativeStatusHandler();
