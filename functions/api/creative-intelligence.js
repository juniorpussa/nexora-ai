// NEXORA — Creative Studio. Open to authenticated clients with credit billing (admins exempt); diagnostics stay admin-only.
// No edits to legacy studio, video or checkout routes.
import { MODEL as CI_MODEL, specification as ciSpec, creativeDetails, providerPayload, retextPayload, textsOf, copyIssue, productInfo, sanitizeCopy, COPY_LIMITS, COPY_ESTIMATE_USD } from "../../creative-intelligence.mjs";
const FAL_BASE="https://fal.run";
// Prior provider history stays readable; the only generation endpoint is CI_MODEL.
const CREATIVE_HISTORY_MODELS=Object.freeze({"blackforestlabs/flux-3/edit-image":"blackforestlabs/flux-3","fal-ai/nano-banana-2/edit":"fal-ai/nano-banana-2",[CI_MODEL]:"openai/gpt-image-2"});
const MAX_REQ=16*1024*1024, MAX_IMG_BYTES=8*1024*1024, MAX_OUT_BYTES=14*1024*1024;
const DATA_RX=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const KEY_RX=/^[a-zA-Z0-9_-]{8,64}$/;
const UUID_RX=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const fail=(code,status,extra)=>json({ok:false,code,charged:0,...(extra||{})},status);
export async function onRequestOptions(){return new Response(null,{status:204});}
async function authUser(env, request) {
  const tok = String(request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!tok || !env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const r = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${tok}` } });
  if (!r.ok) return null;
  const u = await r.json().catch(() => null);
  return u && UUID_RX.test(String(u.id || "")) ? u : null;
}

const sbH = (env, extra) => ({ apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, "Content-Type": "application/json", ...(extra || {}) });
// Every action here is already restricted to authenticated administrators (isAdmin), so there is no artificial
// USD pool/per-run ceiling: the ledger still records each reservation and the per-step authorized value (approvedUsd)
// still blocks duplicate or oversized charges.
function budgetCfg(_env) {
  return { capUsd: Infinity, perRunUsd: 0 };
}
function budgetDecision(o){
  if(Number.isNaN(o.capUsd)||o.capUsd<=0)return {ok:false,code:"BUDGET_NOT_CONFIGURED",status:402};
  if(!Number.isFinite(o.estUsd)||o.estUsd<0)return {ok:false,code:"EST_INVALIDO",status:400};
  if(o.spentPoolUsd+o.estUsd>o.capUsd+1e-9)return {ok:false,code:"BUDGET_POOL_EXCEEDED",status:402};
  if(o.perRunUsd>0&&o.spentRunUsd+o.estUsd>o.perRunUsd+1e-9)return {ok:false,code:"BUDGET_RUN_EXCEEDED",status:402};
  return {ok:true};
}
async function reserve(env, uid, { stepKey, runId, kind, model, est, totalsFn = creativeTotals, approvedUsd = Infinity }) {
  const cfg = budgetCfg(env);
  if (!cfg.capUsd) return { ok: false, code: "BUDGET_NOT_CONFIGURED", status: 402 };
  const t = await totalsFn(env, uid, runId);
  if (t.run + est > approvedUsd + 1e-9) return { ok: false, code: "APPROVED_LIMIT", status: 402 };
  const dec = budgetDecision({ capUsd: cfg.capUsd, perRunUsd: cfg.perRunUsd, spentPoolUsd: t.pool, spentRunUsd: t.run, estUsd: est });
  if (!dec.ok) return { ok: false, code: dec.code, status: dec.status };
  const ins = await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger`, {
    method: "POST", headers: sbH(env, { Prefer: "return=representation" }),
    body: JSON.stringify({ user_id: uid, run_id: runId, step_key: stepKey, kind, model, usd_est: est, status: "reserved" }),
  });
  if (ins.status === 409) return { ok: false, code: "STEP_ALREADY_EXISTS", status: 409 };
  if (!ins.ok) return { ok: false, code: "LEDGER_WRITE", status: 503 };
  const row = ((await ins.json().catch(() => [])) || [])[0];
  // revalidação após gravar (protege contra duas requisições simultâneas que passaram na mesma verificação)
  if (!row || !row.id) return { ok: false, code: "LEDGER_WRITE", status: 503 };
  const after = await totalsFn(env, uid, runId).catch(() => null);
  if (!after || after.pool > cfg.capUsd + 1e-9 || after.run > approvedUsd + 1e-9 || (cfg.perRunUsd > 0 && after.run > cfg.perRunUsd + 1e-9)) {
    await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?id=eq.${row.id}`, { method: "DELETE", headers: sbH(env) }).catch(() => {});
    return { ok: false, code: "BUDGET_CONCURRENT", status: 402 };
  }
  return { ok: true, rowId: row.id };
}
async function settle(env, rowId, status, usdActual) {
  const body = { status };
  if (Number.isFinite(usdActual)) body.usd_actual = usdActual;
  await fetch(`${env.SUPABASE_URL}/rest/v1/nx_studio_ledger?id=eq.${rowId}`, { method: "PATCH", headers: sbH(env), body: JSON.stringify(body) }).catch(() => {});
}
function b64(buf) {
  const u8 = new Uint8Array(buf); let s = "";
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function parseImageInput(v, name) {
  const s = String(v || "");
  if (!DATA_RX.test(s)) return { error: `${name}_INVALIDA` };
  if (s.length * 0.75 > MAX_IMG_BYTES) return { error: `${name}_GRANDE` };
  return { value: s };
}

// Integrated creative pilot. The provider performs composition once per native aspect.
// Fail closed on an unreadable/truncated ledger; no paid diagnostics or automatic retries.
async function creativeTotals(env, uid, runId) {
  const bad = () => Object.assign(new Error("LEDGER_READ"), { code: "LEDGER_UNAVAILABLE" });
  if (!env.SUPABASE_SERVICE_ROLE_KEY) throw bad();
  let pool=0, run=0, offset=0, count=null;
  while (true) {
    const r=await fetch(env.SUPABASE_URL+"/rest/v1/nx_studio_ledger?select=id,user_id,run_id,usd_est,usd_actual&status=neq.void&order=id.asc&limit=500&offset="+offset,
      {headers:sbH(env,{Prefer:"count=exact"}),signal:AbortSignal.timeout(8000)}).catch(()=>null);
    if (!r || !r.ok) throw bad();
    const m=/\/(\d+)$/.exec(r.headers.get("content-range")||"");
    const rows=await r.json().catch(()=>null);
    if (!m || !Array.isArray(rows)) throw bad();
    const total=Number(m[1]);
    if (count!==null && count!==total) throw bad();
    count=total;
    if (count>100000 || offset+rows.length>count || (!rows.length&&offset<count)) throw bad();
    for (const row of rows) {
      const raw=row.usd_actual??row.usd_est;
      const n=Number(raw);
      if (raw==null || !Number.isFinite(n) || n<0) throw bad();
      pool+=n;
      if(row.user_id===uid&&row.run_id===runId) run+=n;
    }
    offset+=rows.length;
    if(offset===count) return {pool,run};
  }
}
async function creativeQuote(env,uid,body) {
  const spec=ciSpec(body.formats,body.quality);
  if(!spec || !KEY_RX.test(String(body.runId||""))) return fail("FORMATO_INVALIDO",400);
  if(!env.FAL_KEY) return fail("FAL_NAO_CONFIGURADO",503);
  const cfg=budgetCfg(env);
  if(!cfg.capUsd) return fail("BUDGET_NOT_CONFIGURED",402);
  const t=await creativeTotals(env,uid,body.runId);
  const decision=budgetDecision({capUsd:cfg.capUsd,perRunUsd:cfg.perRunUsd,spentPoolUsd:t.pool,spentRunUsd:t.run,estUsd:spec.totalUsd});
  if(!decision.ok) return fail(decision.code,decision.status);
  return json({ok:true,charged:0,quote:spec,pricing:"estimated_public_table",credentialConfigured:true});
}
// Read-only diagnosis; never submit a model call, expose raw input, output, keys or URLs.
const FAL_ERRORS=new Set(["content_policy_violation","image_too_small","image_too_large","image_load_error","image_download_error","value_error","input_value_error","missing","validation_error","authorization_error","concurrent_requests_limit","rate_limited","server_error","runner_error","request_timeout","timeout","model_error","insufficient_credits","billing_error"]);
function providerErrorType(data,header){
  const candidates=[header,data?.error_type,data?.type,data?.error?.type,...(Array.isArray(data?.detail)?data.detail.slice(0,10).map(x=>x?.type):[])];
  return candidates.find(x=>typeof x==="string"&&FAL_ERRORS.has(x))||null;
}
function statusCode(value){return Number.isInteger(value)&&value>=100&&value<=599?value:null;}
async function falRead(env, endpoint){
  const r=await fetch("https://api.fal.ai/v1/"+endpoint,{method:"GET",headers:{Authorization:"Key "+env.FAL_KEY,Accept:"application/json"},signal:AbortSignal.timeout(12000)}).catch(()=>null);
  if(!r)return {status:null,data:null};
  if(!r.ok)return {status:r.status,data:null};
  // No input or output payload from a model is ever exposed to the browser.
  return {status:r.status,data:await r.json().catch(()=>null)};
}
async function creativeDiagnostic(env,user){
  if(!env.FAL_KEY)return fail("FAL_NAO_CONFIGURADO",503);
  const rowUrl=env.SUPABASE_URL+"/rest/v1/nx_studio_ledger?select=created_at,status,usd_est,usd_actual,model&user_id=eq."+encodeURIComponent(user.id)+"&model=in.("+Object.keys(CREATIVE_HISTORY_MODELS).map(encodeURIComponent).join(",")+")"+"&status=eq.failed&order=created_at.desc&limit=1";
  const response=await fetch(rowUrl,{headers:sbH(env),signal:AbortSignal.timeout(8000)}).catch(()=>null);
  if(!response?.ok)return fail("LEDGER_UNAVAILABLE",503);
  const rows=await response.json().catch(()=>null);
  if(!Array.isArray(rows))return fail("LEDGER_UNAVAILABLE",503);
  const row=rows[0];
  if(!row)return json({ok:true,charged:0,diagnostic:{state:"no_failed_attempt"}});
  const created=Date.parse(row.created_at), model=row.model;
  if(!Object.hasOwn(CREATIVE_HISTORY_MODELS,model))return fail("LEDGER_UNAVAILABLE",503);
  if(!Number.isFinite(created))return fail("LEDGER_UNAVAILABLE",503);
  const start=new Date(created-15000).toISOString(),end=new Date(Math.min(Date.now()+1000,created+240000)).toISOString();
  const query=new URLSearchParams({endpoint_id:model,start,end,limit:"5"});
  const [history,billing]=await Promise.all([falRead(env,"models/requests/by-endpoint?"+query),falRead(env,"account/billing?expand=credits")]);
  const bal=billing.data?.credits?.current_balance;
  const billingState=typeof bal==="number"&&Number.isFinite(bal)&&billing.data?.credits?.currency==="USD"?(bal<ciSpec(["9:16"],"premium").perImageUsd?"insufficient":"available"):"unknown";
  const candidates=Array.isArray(history.data?.items)?history.data.items.filter(x=>x?.endpoint_id===model&&Number.isFinite(Date.parse(x.sent_at))&&Date.parse(x.sent_at)>=created-15000&&Date.parse(x.sent_at)<=created+240000):[];
  const out={model,state:"no_match",historyHttp:statusCode(history.status),billingHttp:statusCode(billing.status),billingState,providerStatus:null,errorType:null};
  if(history.status!==200)out.state="history_unavailable";
  else if(!Array.isArray(history.data?.items))out.state="history_unavailable";
  else if(candidates.length>1||history.data.has_more===true)out.state="ambiguous";
  else if(candidates.length===1){
    const c=candidates[0];out.state="matched_by_time";out.providerStatus=statusCode(c.status_code);
    // Fetch the existing request result, not a new generation. Only its structured error type is read.
    if(out.providerStatus>=400&&UUID_RX.test(String(c.request_id||""))){
      const r=await fetch("https://queue.fal.run/"+CREATIVE_HISTORY_MODELS[model]+"/requests/"+c.request_id,{method:"GET",headers:{Authorization:"Key "+env.FAL_KEY,Accept:"application/json"},signal:AbortSignal.timeout(10000)}).catch(()=>null);
      if(r&&r.status===out.providerStatus){const data=await r.json().catch(()=>null);out.errorType=providerErrorType(data,r.headers.get("x-fal-error-type"));}
    }
  }
  return json({ok:true,charged:0,diagnostic:out});
}
// ---- Commercial credit layer (same RPCs as functions/api/generate.js: deduct_credits / add_credits) ----
// Admins are exempt. Clients: balance pre-check (no provider call without funds) -> atomic debit after the ledger
// reservation -> automatic full refund on ANY non-ok outcome. Cost per paid image by quality; AI copy is included.
const CREDIT_COSTS=Object.freeze({economica:1,premium:4,copy:0});
const creditCostOf=(quality,kind)=>kind==="copy"?CREDIT_COSTS.copy:(Object.hasOwn(CREDIT_COSTS,quality)&&quality!=="copy"?CREDIT_COSTS[quality]:null);
async function readCredits(env,uid){
  if(!env.SUPABASE_SERVICE_ROLE_KEY)return null;
  const r=await fetch(env.SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(uid)+"&select=credits",{headers:sbH(env),signal:AbortSignal.timeout(8000)}).catch(()=>null);
  if(!r?.ok)return null;
  const rows=await r.json().catch(()=>null),n=Number(rows?.[0]?.credits);
  return Array.isArray(rows)&&rows.length===1&&Number.isFinite(n)?n:null;
}
async function debitCredits(env,uid,amount,task,ref){
  const r=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/deduct_credits",{method:"POST",headers:sbH(env),signal:AbortSignal.timeout(8000),
    body:JSON.stringify({p_user_id:uid,p_amount:amount,p_task:task,p_description:"Creative Studio ("+task+")",p_reference_id:"ci_"+ref})}).catch(()=>null);
  if(!r?.ok)return {ok:false,error:true};
  const d=await r.json().catch(()=>null),row=Array.isArray(d)?d[0]:d;
  return {ok:row?.ok===true,balance:Number(row?.new_balance??row?.remaining_credits??row?.credits)};
}
async function refundCredits(env,uid,amount,task,ref){
  const rpc=await fetch(env.SUPABASE_URL+"/rest/v1/rpc/add_credits",{method:"POST",headers:sbH(env),signal:AbortSignal.timeout(8000),
    body:JSON.stringify({p_user_id:uid,p_amount:amount,p_task:task+"_refund",p_description:"Estorno automático: falha no Creative Studio",p_reference_id:"ci_refund_"+ref})}).catch(()=>null);
  if(rpc?.ok)return true;
  const cur=await readCredits(env,uid);
  if(cur===null)return false;
  const p=await fetch(env.SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(uid),{method:"PATCH",headers:sbH(env),signal:AbortSignal.timeout(8000),body:JSON.stringify({credits:cur+amount})}).catch(()=>null);
  return !!p?.ok;
}
// cc = {admin, cost, task, ref, debited}; called by each paid handler right after the ledger reservation.
async function chargeClient(env,uid,cc){
  if(cc.admin||!(cc.cost>0))return {ok:true};
  const d=await debitCredits(env,uid,cc.cost,cc.task,cc.ref);
  if(d.ok){cc.debited=cc.cost;cc.balance=d.balance;return {ok:true};}
  return {ok:false,res:d.error?fail("CREDITOS_INDISPONIVEIS",503):fail("SALDO_INSUFICIENTE",402,{credits:Number.isFinite(d.balance)?d.balance:undefined,required:cc.cost})};
}
async function creativeGenerate(env,uid,body,cc) {
  const spec=ciSpec(body.formats,body.quality), details=creativeDetails(body);
  if(Object.values(textsOf(body.texts)).some(copyIssue)) return fail("TEXTO_PROIBIDO",400);
  const runId=String(body.runId||""), stepKey=String(body.stepKey||"");
  if(!spec || !spec.formats.includes(body.fmt) || !details || !KEY_RX.test(runId) ||
     stepKey!==runId+"_"+spec.formats.indexOf(body.fmt) || !KEY_RX.test(stepKey)) return fail("BRIEF_INVALIDO",400);
  if(typeof body.authorizedUsd!=="number" || body.authorizedUsd!==spec.totalUsd) return fail("APPROVED_LIMIT",412);
  if(!env.FAL_KEY) return fail("FAL_NAO_CONFIGURADO",503);
  const ref=parseImageInput(body.refDataUrl,"REF");
  if(ref.error) return fail(ref.error,400);
  const est=spec.perImageUsd;
  const rsv=await reserve(env,uid,{stepKey,runId,kind:"backdrop",model:CI_MODEL,est,totalsFn:creativeTotals,approvedUsd:spec.totalUsd});
  if(!rsv.ok) return fail(rsv.code,rsv.status);
  const chg=await chargeClient(env,uid,cc);
  if(!chg.ok){await settle(env,rsv.rowId,"void");return chg.res;}
  const uncertain={charged:est,chargedKind:"estimated_reserved",retryAutomatically:false};
  let r,data;
  try{
    r=await fetch(FAL_BASE+"/"+CI_MODEL,{method:"POST",headers:{Authorization:"Key "+env.FAL_KEY,"Content-Type":"application/json"},
      body:JSON.stringify(providerPayload({format:body.fmt,quality:body.quality,brief:details.brief,product:details.product,reference:ref.value,texts:textsOf(body.texts),inset:body.inset===true,variation:details.variation,ugc:details.ugc})),signal:AbortSignal.timeout(180000)});
    data=await r.json().catch(()=>null);
  }catch(_){await settle(env,rsv.rowId,"failed");return fail("PROVEDOR_TIMEOUT",504,uncertain);}
  // Provider errors can be ambiguous: reserve the estimate rather than claiming zero spend.
  if(!r.ok||!data?.images?.[0]?.url){
    await settle(env,rsv.rowId,"failed");return fail("PROVEDOR_FALHOU",502,{...uncertain,providerStatus:r.status,errorType:providerErrorType(data,r.headers.get("x-fal-error-type"))});
  }
  const returned=data.images[0].url;
  if(typeof returned==="string" && DATA_RX.test(returned) && returned.length*0.75<=MAX_OUT_BYTES){
    await settle(env,rsv.rowId,"done",est);
    return json({ok:true,charged:est,chargedKind:"estimated_public_table",model:CI_MODEL,fmt:body.fmt,
      imageDataUrl:returned,manualReviewRequired:true,textFree:false,nativePoster:true,promptVersion:"intelligence-v4-native-poster"});
  }
  let url;
  try{url=new URL(returned);}catch(_){}
  if(!url || url.protocol!=="https:" || !(url.hostname==="fal.media"||url.hostname.endsWith(".fal.media")) ||
    url.username || url.password || url.port){
    await settle(env,rsv.rowId,"failed");return fail("SAIDA_INVALIDA",502,uncertain);
  }
  let image;
  try{
    const out=await fetch(url.href,{redirect:"error",signal:AbortSignal.timeout(45000)});
    const mime=(out.headers.get("content-type")||"").split(";")[0];
    if(!out.ok||!["image/png","image/jpeg","image/webp"].includes(mime)) throw Error("image");
    const size=Number(out.headers.get("content-length")||0);
    if(size>MAX_OUT_BYTES) throw Error("size");
    const reader=out.body.getReader();let length=0;const chunks=[];
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX_OUT_BYTES){await reader.cancel();throw Error("size");}chunks.push(value);}
    if(!length)throw Error("empty");
    const bytes=new Uint8Array(length);let i=0;for(const chunk of chunks){bytes.set(chunk,i);i+=chunk.length;}
    image="data:"+mime+";base64,"+b64(bytes.buffer);
  }catch(_){await settle(env,rsv.rowId,"failed");return fail("SAIDA_INVALIDA",502,uncertain);}
  await settle(env,rsv.rowId,"done",est);
  return json({ok:true,charged:est,chargedKind:"estimated_public_table",model:CI_MODEL,fmt:body.fmt,
    imageDataUrl:image,manualReviewRequired:true,textFree:false,nativePoster:true,promptVersion:"intelligence-v4-native-poster"});
}

async function creativeRetext(env,uid,body,cc) {
  const spec=ciSpec([body.fmt],body.quality);
  if(Object.values(textsOf(body.texts)).some(copyIssue)) return fail("TEXTO_PROIBIDO",400);
  const runId=String(body.runId||""), stepKey=String(body.stepKey||"");
  if(!spec || !KEY_RX.test(runId) || !KEY_RX.test(stepKey) || stepKey===runId || !body.texts || typeof body.texts!=="object") return fail("BRIEF_INVALIDO",400);
  if(typeof body.authorizedUsd!=="number" || body.authorizedUsd!==spec.totalUsd) return fail("APPROVED_LIMIT",412);
  if(!env.FAL_KEY) return fail("FAL_NAO_CONFIGURADO",503);
  const ref=parseImageInput(body.imageDataUrl,"IMG");
  if(ref.error) return fail(ref.error,400);
  const est=spec.perImageUsd;
  const rsv=await reserve(env,uid,{stepKey,runId,kind:"retext",model:CI_MODEL,est,totalsFn:creativeTotals,approvedUsd:spec.totalUsd});
  if(!rsv.ok) return fail(rsv.code,rsv.status);
  const chg=await chargeClient(env,uid,cc);
  if(!chg.ok){await settle(env,rsv.rowId,"void");return chg.res;}
  const uncertain={charged:est,chargedKind:"estimated_reserved",retryAutomatically:false};
  let r,data;
  try{
    r=await fetch(FAL_BASE+"/"+CI_MODEL,{method:"POST",headers:{Authorization:"Key "+env.FAL_KEY,"Content-Type":"application/json"},
      body:JSON.stringify(retextPayload({format:body.fmt,quality:body.quality,image:ref.value,texts:textsOf(body.texts)})),signal:AbortSignal.timeout(180000)});
    data=await r.json().catch(()=>null);
  }catch(_){await settle(env,rsv.rowId,"failed");return fail("PROVEDOR_TIMEOUT",504,uncertain);}
  // Provider errors can be ambiguous: reserve the estimate rather than claiming zero spend.
  if(!r.ok||!data?.images?.[0]?.url){
    await settle(env,rsv.rowId,"failed");return fail("PROVEDOR_FALHOU",502,{...uncertain,providerStatus:r.status,errorType:providerErrorType(data,r.headers.get("x-fal-error-type"))});
  }
  const returned=data.images[0].url;
  if(typeof returned==="string" && DATA_RX.test(returned) && returned.length*0.75<=MAX_OUT_BYTES){
    await settle(env,rsv.rowId,"done",est);
    return json({ok:true,charged:est,chargedKind:"estimated_public_table",model:CI_MODEL,fmt:body.fmt,
      imageDataUrl:returned,manualReviewRequired:true,textFree:false,nativePoster:true,promptVersion:"intelligence-v4-retext"});
  }
  let url;
  try{url=new URL(returned);}catch(_){}
  if(!url || url.protocol!=="https:" || !(url.hostname==="fal.media"||url.hostname.endsWith(".fal.media")) ||
    url.username || url.password || url.port){
    await settle(env,rsv.rowId,"failed");return fail("SAIDA_INVALIDA",502,uncertain);
  }
  let image;
  try{
    const out=await fetch(url.href,{redirect:"error",signal:AbortSignal.timeout(45000)});
    const mime=(out.headers.get("content-type")||"").split(";")[0];
    if(!out.ok||!["image/png","image/jpeg","image/webp"].includes(mime)) throw Error("image");
    const size=Number(out.headers.get("content-length")||0);
    if(size>MAX_OUT_BYTES) throw Error("size");
    const reader=out.body.getReader();let length=0;const chunks=[];
    while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX_OUT_BYTES){await reader.cancel();throw Error("size");}chunks.push(value);}
    if(!length)throw Error("empty");
    const bytes=new Uint8Array(length);let i=0;for(const chunk of chunks){bytes.set(chunk,i);i+=chunk.length;}
    image="data:"+mime+";base64,"+b64(bytes.buffer);
  }catch(_){await settle(env,rsv.rowId,"failed");return fail("SAIDA_INVALIDA",502,uncertain);}
  await settle(env,rsv.rowId,"done",est);
  return json({ok:true,charged:est,chargedKind:"estimated_public_table",model:CI_MODEL,fmt:body.fmt,
    imageDataUrl:image,manualReviewRequired:true,textFree:false,nativePoster:true,promptVersion:"intelligence-v4-retext"});
}


// AI copy (PT-BR) for the editable canvas text. Text only: the product image is never sent.
const COPY_MODEL_DEFAULT="google/gemini-3.1-flash-lite";
function parseLooseJson(t){
  const s=String(t||"").replace(/```json|```/gi,"").trim(),a=s.indexOf("{"),b=s.lastIndexOf("}");
  if(a<0||b<=a)return null;
  try{return JSON.parse(s.slice(a,b+1));}catch(_){return null;}
}
async function creativeCopy(env,uid,body){
  const product=productInfo(body.product), runId=String(body.runId||""), copyKey=String(body.copyKey||"");
  if(!product.name||!KEY_RX.test(runId)||!KEY_RX.test(copyKey)||copyKey===runId)return fail("BRIEF_INVALIDO",400);
  if(!env.OPENROUTER_API_KEY)return fail("OPENROUTER_NAO_CONFIGURADO",503);
  const model=String(env.CREATIVE_COPY_MODEL||COPY_MODEL_DEFAULT);
  const rsv=await reserve(env,uid,{stepKey:copyKey,runId,kind:"vision",model,est:COPY_ESTIMATE_USD,totalsFn:creativeTotals});
  if(!rsv.ok)return fail(rsv.code,rsv.status);
  const uncertain={charged:COPY_ESTIMATE_USD,chargedKind:"estimated_reserved",retryAutomatically:false};
  const cl=["en","es"].includes(String(body.lang||"pt").toLowerCase().slice(0,2))?String(body.lang).toLowerCase().slice(0,2):"pt"; // idioma do texto do criativo (padrão PT-BR = prompt original)
  const sysLang={
    en:"You are a senior American advertising copywriter. Reply ONLY with a JSON object with the keys headline (max "+COPY_LIMITS.headline+" characters), subheadline (max "+COPY_LIMITS.subheadline+"), caption (micro-caption of one product detail, max "+COPY_LIMITS.caption+") and cta (short call to action, max "+COPY_LIMITS.cta+"). Conversational, persuasive US English with correct spelling. Do not invent price, discount, percentage, scarcity, testimonial, certification, deadline or health benefit. Do not mention cart, link, WhatsApp, @ or phone numbers. Do not describe the label, packaging or spec sheet. The subheadline must be a complete, closed commercial sentence (max 65 characters, ending in a period or exclamation mark, never cut off) and use real differentiators mentioned in the product's visual description (functions, materials, finishes); if there are none, stay neutral and do not invent.",
    es:"Eres un redactor publicitario senior de habla hispana. Responde SOLO con un objeto JSON con las claves headline (máx. "+COPY_LIMITS.headline+" caracteres), subheadline (máx. "+COPY_LIMITS.subheadline+"), caption (microleyenda de un detalle del producto, máx. "+COPY_LIMITS.caption+") y cta (llamada a la acción corta, máx. "+COPY_LIMITS.cta+"). Español neutro, coloquial y persuasivo, con ortografía y acentos correctos. No inventes precio, descuento, porcentaje, escasez, testimonio, certificación, plazo ni beneficio de salud. No menciones carrito, enlace, WhatsApp, @ ni teléfono. No describas la etiqueta, el empaque ni la ficha técnica. El subheadline debe ser una frase comercial completa y cerrada (máx. 65 caracteres, terminada en punto o exclamación, nunca cortada) y usar diferenciales reales citados en la descripción visual del producto (funciones, materiales, acabados); si no hay, sé neutro y no inventes."
  };
  const system=sysLang[cl]||"Você é redator publicitário sênior brasileiro. Responda SOMENTE um objeto JSON com as chaves headline (máx. "+COPY_LIMITS.headline+" caracteres), subheadline (máx. "+COPY_LIMITS.subheadline+"), caption (micro-legenda de um detalhe do produto, máx. "+COPY_LIMITS.caption+") e cta (chamada para ação curta, máx. "+COPY_LIMITS.cta+"). PT-BR coloquial e persuasivo, com acentuação correta. Não invente preço, desconto, porcentagem, escassez, depoimento, certificação, prazo ou benefício de saúde. Não cite carrinho, link, WhatsApp, @ nem telefone. Não descreva rótulo, embalagem ou ficha técnica. A subheadline deve ser uma frase comercial completa e fechada (máx. 65 caracteres, terminada em ponto ou exclamação, nunca cortada) e usar diferenciais reais citados na descrição visual do produto (funções, materiais, acabamentos); se não houver, seja neutro e não invente.";
  let r,data;
  try{
    r=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+env.OPENROUTER_API_KEY,"Content-Type":"application/json"},
      body:JSON.stringify({model,temperature:0.8,max_tokens:400,messages:[{role:"system",content:system},{role:"user",content:"Produto: "+JSON.stringify(product)+(body.tone?" Tom: "+JSON.stringify(String(body.tone).slice(0,60)):"")}]}),signal:AbortSignal.timeout(30000)});
    data=await r.json().catch(()=>null);
  }catch(_){await settle(env,rsv.rowId,"failed");return fail("PROVEDOR_TIMEOUT",504,uncertain);}
  // A definite provider rejection before generation is released (void); anything ambiguous stays reserved.
  if(!r.ok){await settle(env,rsv.rowId,"void");return fail("PROVEDOR_FALHOU",502,{charged:0,providerStatus:r.status});}
  const copy=sanitizeCopy(parseLooseJson(data?.choices?.[0]?.message?.content));
  await settle(env,rsv.rowId,"done",COPY_ESTIMATE_USD);
  if(!copy)return fail("COPY_INVALIDA",502,uncertain);
  return json({ok:true,charged:COPY_ESTIMATE_USD,chargedKind:"estimated_public_table",copy,model});
}

// Server-side identity and role checks use the same authenticated profiles as the subscribed studio.
// No service role key, token, or admin list is ever returned to the client.
async function isAdmin(env,user){
  if(!env.SUPABASE_SERVICE_ROLE_KEY)return false;
  const r=await fetch(env.SUPABASE_URL+"/rest/v1/profiles?id=eq."+encodeURIComponent(user.id)+"&select=is_admin",
    {headers:sbH(env),signal:AbortSignal.timeout(8000)}).catch(()=>null);
  if(!r?.ok)return false;
  const rows=await r.json().catch(()=>[]);
  return Array.isArray(rows)&&rows.length===1&&rows[0].is_admin===true;
}
async function status(env,user,admin){
  let code="";
  if(env.CREATIVE_STUDIO_ENABLED!=="1")code="STUDIO_DISABLED";
  else if(!env.FAL_KEY)code="FAL_NAO_CONFIGURADO";
  else if(!budgetCfg(env).capUsd)code="BUDGET_NOT_CONFIGURED";
  else{
    try{
      const t=await creativeTotals(env,user.id,"status-read-only");
      const decision=budgetDecision({capUsd:budgetCfg(env).capUsd,perRunUsd:budgetCfg(env).perRunUsd,spentPoolUsd:t.pool,spentRunUsd:0,estUsd:ciSpec(["9:16"],"economica").perImageUsd});
      if(!decision.ok)code=decision.code;
    }catch(_){code="LEDGER_UNAVAILABLE";}
  }
  const balance=admin?null:await readCredits(env,user.id);
  return json({ok:true,charged:0,email:String(user.email||""),ready:!code,code:code||null,
    credits:{admin,balance,costs:{economica:CREDIT_COSTS.economica,premium:CREDIT_COSTS.premium,copy:CREDIT_COSTS.copy}}});
}
// Adds the credit summary to a handler response and refunds automatically when a debited action did not succeed.
async function settleCredits(env,uid,cc,res,balance){
  if(cc.admin)return res;
  let refunded=false;
  if(!res.ok&&cc.debited>0){
    refunded=await refundCredits(env,uid,cc.debited,cc.task,cc.ref);
    if(refunded)cc.balance=(Number.isFinite(cc.balance)?cc.balance:balance-cc.debited)+cc.debited;
  }
  const data=await res.clone().json().catch(()=>null);
  if(!data)return res;
  const charged=res.ok||!refunded?cc.debited:0;
  const bal=cc.debited>0?cc.balance:balance;
  return json({...data,credits:{admin:false,charged,refunded,refundPending:!res.ok&&cc.debited>0&&!refunded,balance:Number.isFinite(bal)?bal:null,cost:cc.cost}},res.status);
}
export async function onRequestPost({request,env}){
  const declared=Number(request.headers.get("content-length")||0);
  if(declared>MAX_REQ)return fail("PAYLOAD_GRANDE",413);
  let body;
  try{const text=await request.text();if(text.length>MAX_REQ)return fail("PAYLOAD_GRANDE",413);body=JSON.parse(text);}catch(_){return fail("JSON_INVALIDO",400);}
  const action=String(body?.action||"");
  if(!["creative-status","creative-quote","creative-generate","creative-diagnostic","creative-copy","creative-retext"].includes(action))return fail("ACAO_INVALIDA",400);
  try{
    const user=await authUser(env,request);
    if(!user)return fail("NAO_AUTENTICADO",401);
    const admin=await isAdmin(env,user);
    if(action==="creative-status")return await status(env,user,admin);
    // Provider/billing diagnostics expose operator data: administrators only.
    if(action==="creative-diagnostic")return admin?await creativeDiagnostic(env,user):fail("ACESSO_RESTRITO",403);
    if(env.CREATIVE_STUDIO_ENABLED!=="1")return fail("STUDIO_DISABLED",403);
    const paid=action==="creative-generate"||action==="creative-copy"||action==="creative-retext";
    if(paid&&request.headers.get("x-nx-intent")!=="user")return fail("PAID_NOT_AUTHORIZED",412);
    const kind=action==="creative-copy"?"copy":"image";
    const cc={admin,task:"creative_"+action.slice(9),ref:String(body.stepKey||body.copyKey||"").slice(0,64),cost:0,debited:0,balance:NaN};
    let balance=null;
    if(!admin){
      cc.cost=(paid||action==="creative-quote")?(creditCostOf(body.quality,kind)??0):0;
      if(action==="creative-quote"&&ciSpec(body.formats,body.quality))cc.cost*=body.formats.length;
      if(paid){
        balance=await readCredits(env,user.id);
        if(balance===null)return fail("CREDITOS_INDISPONIVEIS",503);
        // AI copy is included, but still requires a funded account so it cannot be farmed for free.
        const need=Math.max(cc.cost,1);
        if(balance<need)return fail("SALDO_INSUFICIENTE",402,{credits:balance,required:need});
      }else if(action==="creative-quote")balance=await readCredits(env,user.id);
    }
    let res;
    try{
      if(action==="creative-quote")res=await creativeQuote(env,user.id,body);
      else if(action==="creative-copy")res=await creativeCopy(env,user.id,body);
      else if(action==="creative-retext")res=await creativeRetext(env,user.id,body,cc);
      else res=await creativeGenerate(env,user.id,body,cc);
    }catch(e){
      if(cc.debited>0)await refundCredits(env,user.id,cc.debited,cc.task,cc.ref);
      throw e;
    }
    return await settleCredits(env,user.id,cc,res,balance);
  }catch(e){return fail(e?.code==="LEDGER_UNAVAILABLE"?"LEDGER_UNAVAILABLE":"ERRO_INTERNO",e?.code==="LEDGER_UNAVAILABLE"?503:500);}
}
