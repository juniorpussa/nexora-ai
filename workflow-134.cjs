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
async function transition(db,b){
 need(b.action==="prepare","USE_V14_OPUS");
 const s=db.row?.workflow;
 if(b.action==="prepare"){
  const fresh=await G.prepare(b.input);
  if(s?.hash===fresh.hash)return s;
  if(s?.context?.id===fresh.context.id)need(fresh.context.revision>s.context.revision,"STALE_CONTEXT");
  await db.save(fresh);return fresh;
 }
}
async function handle({request,env}){
 try{
  const raw=await request.text();need(raw.length<160000,"PAYLOAD_LIMIT");
  const b=JSON.parse(raw);need(b.action==="prepare","USE_V14_OPUS");
  const db=await store(request,env);
  const state=await transition(db,b);
  console.info("[NEXORA 13.4]",state.stage,state.hash?.slice(0,10),state.attempt);
  return reply({ok:true,...state});
 }catch(e){return reply({error:/^[A-Z_]+( [a-z,]+)?$/.test(e.message)?e.message:"REVIEW_REQUIRED"},409)}
}
async function guard({request,env,next}){
 const path=new URL(request.url).pathname.replace(/\/+$/,"");
 if(request.method!=="POST"||!["/api/generate","/api/hidden-narration"].includes(path))return next();
 if(path==="/api/hidden-narration")return reply({error:"USE_V14_OPUS"},409);
 let b;try{b=await request.clone().json()}catch{return reply({error:"BAD_JSON"},400)}
 const action=String(b?.action||b?.mode||b?.task||"").trim().toLowerCase();
 if(["generate_script","gerar_roteiro","script","narration_script"].includes(action))return reply({error:"USE_V14_OPUS"},409);
 if(!["submit_tts","tts","voice"].includes(action))return next();
 return reply({error:"USE_V14_OPUS"},409);
}
module.exports={guard,handle,transition,store};
