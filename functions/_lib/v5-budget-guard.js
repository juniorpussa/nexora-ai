// Staging feature: explicit enablement only. Prices must be server-authorized upper estimates.
export const strictV5Budget = env => String(env?.V5_BUDGET_GUARD_STRICT || "") === "1";
const cents = value => {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const raw=String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return null;
  const n=Math.round(Number(raw)*100);
  return Number.isSafeInteger(n) && n>=0 && n<=2147483647 ? n : null;
};
export function strictBudgetConfig(env, now=Date.now()) {
  const pool=cents(env?.V5_USD_BUDGET), run=cents(env?.V5_USD_PER_RUN);
  if (pool===null || run===null) return null;
  try {
    const q=JSON.parse(env?.V5_BUDGET_RATES_JSON || "");
    const deadline=Date.parse(q.validUntil);
    if (q.confirmed!==true || !Number.isFinite(deadline) || !Number.isFinite(now) || deadline<=now || !q.stepUsd || typeof q.stepUsd!=="object") return null;
    return {pool,run,stepUsd:q.stepUsd};
  } catch (_) { return null; }
}
export function strictStepCost(cfg, base, body) {
  const key=base==="mockup" && body?.engine==="flux2" ? "mockup:flux2" : base;
  if (!cfg || !Object.prototype.hasOwnProperty.call(cfg.stepUsd,key)) return null;
  const n=cents(cfg.stepUsd[key]);
  // All current V5 steps call a remote provider; zero is not a verified free path.
  return n!==null && n>0 && n<=9999 ? n : null;
}
export function strictRunId(tk) {
  const s=String(tk?.id||"").replace(/[^a-f0-9]/gi,"").slice(0,8).toLowerCase();
  return /^[a-f0-9]{8}$/.test(s) ? s : null;
}
async function rpcV5(env, name, body, transport=fetch) {
  if (!env?.SUPABASE_URL || !env?.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const r=await transport(env.SUPABASE_URL+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"Content-Type":"application/json"},signal:AbortSignal.timeout(5000),body:JSON.stringify(body)});
    return r.ok ? await r.json() : null;
  } catch (_) { return null; }
}
const validAmount = n => Number.isSafeInteger(n) && n>=0;
export async function strictV5Snapshot(env,user,tk,transport=fetch) {
  const cfg=strictBudgetConfig(env), run8=strictRunId(tk);
  if(!cfg||!run8) return null;
  const r=await rpcV5(env,"nx_v5_budget_snapshot",{p_user:user.id,p_run:run8},transport);
  if(!r || r.unparsed!==0 || !validAmount(r.pool_cents) || !validAmount(r.run_cents)) return null;
  return {cfg:{pool:cfg.pool/100,run:cfg.run/100},spentPool:r.pool_cents/100,spentRun:r.run_cents/100};
}
export async function strictV5Reserve(env,user,tk,base,body,releaseRow,transport=fetch) {
  const cfg=strictBudgetConfig(env), run8=strictRunId(tk), cost=strictStepCost(cfg,base,body);
  const baseResult={enabled:true,strict:true,ok:false,why:"persist",cfg:{pool:(cfg?.pool??0)/100,run:(cfg?.run??0)/100}};
  if(!cfg||!run8||cost===null) return {...baseResult,why:"config"};
  const key="u"+crypto.randomUUID().replace(/-/g,"").slice(0,10)+"|"+base+"|"+run8+"|"+cost;
  if(key.length>40) return baseResult;
  const r=await rpcV5(env,"nx_v5_budget_reserve",{p_user:user.id,p_run:run8,p_key:key,p_cost:cost,p_pool:cfg.pool,p_run_cap:cfg.run},transport);
  if (!r || !validAmount(r.pool_cents) || !validAmount(r.run_cents)) return baseResult;
  const spent={spentPool:r.pool_cents/100,spentRun:r.run_cents/100,cost:cost/100};
  if(r.ok!==true) return {...baseResult,...spent,why:r.why==="budget"?"budget":"persist"};
  if(r.pool_cents>cfg.pool||r.run_cents>cfg.run) return {...baseResult,...spent};
  return {...baseResult,...spent,ok:true,key,release:()=>releaseRow(key)};
}

// Single-use narration allowance. Reuses the server-only atomic ledger; never releases
// the claim after a debit/provider attempt (uncertain replies require reconciliation).
export function ttsPilotConfig(env, now=Date.now()) {
  const cfg=strictBudgetConfig(env,now);
  const run=String(env?.NEXORA_TTS_PILOT_GRANT||"");
  const hash=String(env?.NEXORA_TTS_PILOT_TEXT_SHA256||"");
  const quote=strictStepCost(cfg,"tts_pilot",{});
  if(env?.NEXORA_RELEASE_MODE!=="pilot-v5" || !strictV5Budget(env) ||
     env?.NEXORA_TTS_PILOT_APPROVED!=="1" || !env?.NEXORA_PILOT_USER_ID ||
     !/^[a-f0-9]{8}$/.test(run) || !/^[a-f0-9]{64}$/.test(hash) ||
     !cfg || quote===null || quote>3 || cfg.pool<3 || cfg.run<3) return null;
  return {run,hash,pool:cfg.pool,cost:3};
}
const ttsPilotFields = body => !(
     Number(body?.engineIndex)!==0 || body?.voiceId!=="m01_roger_viral" ||
     body?.gender!=="male" || Number(body?.speed)!==1.14 ||
     body?.economicTts===true || body?.customVoiceId ||
     String(body?.ttsMode||"").toLowerCase()==="economic" ||
     String(body?.lang||body?.nx_lang_ui||"pt").toLowerCase().slice(0,2)!=="pt" ||
     typeof body?.text!=="string" || body.text.length>300 || !body.text.trim());
function ttsPilotHost(request,env){
  const u=new URL(request.url);
  return u.protocol==="https:"&&u.host===String(env.NEXORA_PILOT_HOST||"").trim().toLowerCase();
}
async function ttsPilotTextMatches(c,text){
  if(!text||new TextEncoder().encode(text).length>300)return false;
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(text))),x=>x.toString(16).padStart(2,"0")).join("");
  return hash===c.hash;
}
export function ttsPilotRequest(request, env, body) {
  const c=ttsPilotConfig(env);
  if(!c||!ttsPilotHost(request,env)||request.headers.get("x-nx-intent")!=="user"||!ttsPilotFields(body))return null;
  return c;
}
// Read-only preview. Never reserves, deducts, returns credentials, or contacts the model.
// The actual atomic claim remains mandatory, even when this preflight passes.
export async function ttsPilotReadiness(env,request,user,body,text,transport=fetch){
  const c=ttsPilotConfig(env);
  if(!c||!ttsPilotHost(request,env)||user?.id!==env.NEXORA_PILOT_USER_ID)return {ready:false,reason:"config"};
  if(!ttsPilotFields(body)||!await ttsPilotTextMatches(c,text))return {ready:false,reason:"text"};
  const snap=await rpcV5(env,"nx_v5_budget_snapshot",{p_user:user.id,p_run:c.run},transport);
  if(!snap||snap.unparsed!==0||!validAmount(snap.pool_cents)||!validAmount(snap.run_cents))return {ready:false,reason:"ledger"};
  // Owner-only read-only diagnostics: distinguish a consumed grant from the global ceiling.
  // The atomic reservation and authorization rules below are unchanged.
  const budget={poolLimitCents:c.pool,poolReservedCents:snap.pool_cents,grantReservedCents:snap.run_cents,requiredCents:c.cost};
  if(snap.run_cents!==0)return {ready:false,reason:"grant_used",budget};
  if(snap.pool_cents>c.pool-c.cost)return {ready:false,reason:"pool",budget};
  return {ready:true,reason:"ready"};
}
export async function claimTtsPilot(env, request, user, body, text, transport=fetch) {
  const c=ttsPilotRequest(request,env,body);
  if(!c||user?.id!==env.NEXORA_PILOT_USER_ID||!await ttsPilotTextMatches(c,text))return false;
  const key="u"+c.run+"|tts_pilot|"+c.run+"|3";
  const r=await rpcV5(env,"nx_v5_budget_reserve",{p_user:user.id,p_run:c.run,p_key:key,p_cost:3,p_pool:c.pool,p_run_cap:3},transport);
  return Boolean(r?.ok===true && validAmount(r.pool_cents) && r.pool_cents<=c.pool && r.run_cents===3);
}
