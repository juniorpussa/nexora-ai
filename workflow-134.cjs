"use strict";
const C=require("./commercial-134.js"),G=require("./gates-134.cjs"),{need}=G;
const reply=(body,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
async function store(request,env){
 const auth=request.headers.get("authorization");
 need(auth?.startsWith("Bearer ")&&env.SUPABASE_URL&&env.SUPABASE_ANON_KEY,"AUTH_REQUIRED");
 const user=await fetch(env.SUPABASE_URL+"/auth/v1/user",{headers:{Authorization:auth,apikey:env.SUPABASE_ANON_KEY}});
 need(user.ok,"AUTH_REQUIRED");const {id}=await user.json();need(id&&env.SUPABASE_SERVICE_ROLE_KEY,"STORE_REQUIRED");
 const key=env.SUPABASE_SERVICE_ROLE_KEY,url=env.SUPABASE_URL+"/rest/v1/nx_commercial_134";
 async function db(method,query,data){
  const response=await fetch(url+query,{method,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",Prefer:"return=representation"},body:data&&JSON.stringify(data)});
  need(response.ok,"STORE_NOT_READY");return (await response.json())[0];
 }
 const filter="?owner_id=eq."+encodeURIComponent(id);
 let row=await db("GET",filter);
 return {get row(){return row},async save(workflow,spend){
  const next={revision:crypto.randomUUID(),workflow};
  if(row && workflow.stage==="ready" && row.workflow.hash!==workflow.hash){
   next.copy_allowance=0;next.voice_allowance=0;
  }
  let q=filter+"&revision=eq."+row?.revision;
  if(spend){
   need(row?.[spend]>0,"COST_NOT_AUTHORIZED");
   q+="&"+spend+"=eq."+row[spend];next[spend]=row[spend]-1;
  }
  row=row?await db("PATCH",q,next):await db("POST","",{...next,owner_id:id});
  need(row,"STALE_CONTEXT");
 }};
}
async function transition(db,b,call){
 const s=db.row?.workflow, p=s?.context;
 if(b.action==="prepare"){
  const fresh=await G.prepare(b.input);
  if(s?.hash===fresh.hash)return s;
  if(s?.context?.id===fresh.context.id)need(fresh.context.revision>s.context.revision,"STALE_CONTEXT");
  await db.save(fresh);return fresh;
 }
 need(p&&s.hash===b.hash&&s.hash===await C.hash(p),"CONTEXT_REQUIRED");
 need(!p.offerUntil||Date.parse(p.offerUntil)>Date.now(),"OFFER_EXPIRED");
 if(b.action==="write"){
  need(["ready","review","failed"].includes(s.stage)&&s.attempt<2,"ATTEMPT_LIMIT");
  need(b.consent===true,"COST_NOT_AUTHORIZED");
  const busy={...s,stage:"writing",attempt:s.attempt+1};
  await db.save(busy,"copy_allowance");
  try{
   const rows=await G.round(p,s.rows||[],call);
   const next={...busy,stage:"review",rows,model:G.model};await db.save(next);return next;
  }catch(e){if(db.row)await db.save({...busy,stage:"failed"});throw e}
 }
 if(b.action==="approve"){
  const row=s.rows?.[b.index];
  need(s.stage==="review"&&b.confirm===true&&row?.eligible&&row.script===b.script,"SCRIPT_REJECTED");
  const next={...s,stage:"approved",script:row.script,voice:G.voiceConfig(p)};
  await db.save(next);return next;
 }
 if(b.action==="reserveVoice"){
  need(s.stage==="approved"&&b.text===s.script&&b.consent===true,"SCRIPT_NOT_APPROVED");
  const next={...s,stage:"voice-requested"};await db.save(next,"voice_allowance");return next;
 }
 if(b.action==="reviewVoice"){
  need(["approved","voice-requested","voice-approved"].includes(s.stage)&&b.confirm===true,"SCRIPT_NOT_APPROVED");
  const words=G.speech(p,s.script,b.voice);
  const next={...s,stage:"voice-approved",words,voiceHash:b.voice.sha256,voiceReview:b.voice.review};
  await db.save(next);return next;
 }
 if(b.action==="captions"){
  const sub=G.captions(s,b.scenes);
  const assHash=await C.hash(sub.ass);
  return {stage:"audit-pending",ass:sub.ass,manifest:{version:"13.4",assHash,voiceReview:s.voiceReview,contextHash:s.hash,approvedHash:p.base,voiceHash:s.voiceHash,
    scriptApproved:true,voiceApproved:true,mixApproved:b.mixApproved===true,platform:p.platform,destination:p.destination,
    cta:p.cta,script:s.script,words:s.words,scenes:b.scenes,seconds:p.seconds,duration:p.duration}};
 }
 throw Error("UNKNOWN_STAGE");
}
async function handle({request,env}){
 try{
  const raw=await request.text();need(raw.length<160000,"PAYLOAD_LIMIT");
  const b=JSON.parse(raw);need(b.action!=="reserveVoice","USE_VOICE_ROUTE");
  if(b.action==="write")need(env.OPENROUTER_API_KEY,"MODEL_UNAVAILABLE");
  const db=await store(request,env);
  const state=await transition(db,b,m=>G.generate(env,m));
  console.info("[NEXORA 13.4]",state.stage,state.hash?.slice(0,10),state.attempt);
  return reply({ok:true,...state});
 }catch(e){return reply({error:/^[A-Z_]+( [a-z,]+)?$/.test(e.message)?e.message:"REVIEW_REQUIRED"},409)}
}
async function guard({request,env,next}){
 const path=new URL(request.url).pathname.replace(/\/+$/,"");
 if(request.method!=="POST"||!["/api/generate","/api/hidden-narration"].includes(path))return next();
 if(path==="/api/hidden-narration")return reply({error:"USE_COMMERCIAL_134"},409);
 let b;try{b=await request.clone().json()}catch{return reply({error:"BAD_JSON"},400)}
 const action=String(b?.action||b?.mode||b?.task||"").trim().toLowerCase();
 if(["generate_script","gerar_roteiro","script","narration_script"].includes(action))return reply({error:"USE_COMMERCIAL_134"},409);
 if(!["submit_tts","tts","voice"].includes(action))return next();
 try{
  need(request.headers.get("x-nx-intent")==="user"&&b.hash&&b.consent===true,"COST_NOT_AUTHORIZED");
  const db=await store(request,env);
  const s=await transition(db,{action:"reserveVoice",hash:b.hash,text:b.text,consent:true});
  const headers=new Headers(request.headers);headers.delete("content-length");
  return next(new Request(request.url,{method:"POST",headers,body:JSON.stringify({action:"submit_tts",text:s.script,...s.voice})}));
 }catch{return reply({error:"VOICE_NOT_AUTHORIZED"},409)}
}
module.exports={guard,handle,transition,store};
