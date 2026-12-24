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
