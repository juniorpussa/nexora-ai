// Server-only, read-only source discovery for the already charged economy run.
// No user-supplied media URL, no creation of a provider request, no credit write.
// Call only with ownerId from verified Supabase auth, never from the request body.
// The ledger must have RLS and effective client write access revoked in production.
import { readBoundedBody } from "./bounded-body.js";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA = /^[0-9a-f]{64}$/;
const MAX_JSON=128*1024;
const VALID_STEPS = {
  eco_video:{credits:3, endpoints:["minimax/h3-max-turbo","minimax/h3-max-turbo/image-to-video"]},
  eco_voice:{credits:1, endpoints:["fal-ai/elevenlabs","fal-ai/elevenlabs/tts/multilingual-v2","fal-ai/minimax","fal-ai/minimax/speech-02-hd"]}
};
const bad=()=>{throw new Error("NATIVE_SOURCE_UNAVAILABLE");};
function cleanUrl(value) {
  if(typeof value!=="string" || value.length>600 || !value.startsWith("https://") || /[\\\s#]/.test(value)) return bad();
  const u = new URL(value);
  if(u.username || u.password || u.port || u.hash || u.href!==value) return bad();
  return u;
}
function mediaUrl(value) {
  const u=cleanUrl(value);
  // Restrict to provider-managed media. Other CDN types require a separate review.
  if(u.hostname!=="fal.media" && !u.hostname.endsWith(".fal.media")) return bad();
  if(u.pathname==="/") return bad();
  return u.href;
}
function queuePath(value,step,status) {
  const u=cleanUrl(value);
  if(u.origin!=="https://queue.fal.run" || u.search) return bad();
  const m=/^\/([A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)+)\/requests\/([A-Za-z0-9_-]{1,128})(\/status)?$/.exec(u.pathname);
  if(!m || !!m[3]!==status || !VALID_STEPS[step].endpoints.includes(m[1])) return bad();
  return u.href;
}
async function getJSON(fetcher,url,headers) {
  const r=await fetcher(url,{method:"GET",headers,redirect:"manual",signal:AbortSignal.timeout(8000)});
  if(!r.ok || r.type==="opaqueredirect" || r.redirected) return bad();
  return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readBoundedBody(r,MAX_JSON)));
}
function resultMedia(body,step) {
  // Current model response shapes only; never use an arbitrary generic url.
  const value = step==="eco_video" ? body?.video?.url :
    (body?.audio_file?.url ?? body?.audio?.url);
  return mediaUrl(value);
}
export async function resolveNativeSources({env,ownerId,runId,fetcher=fetch}) {
  try{
    if(typeof ownerId!=="string"||!UUID.test(ownerId)||typeof runId!=="string"||!UUID.test(runId)) return bad();
    const project=new URL(String(env.SUPABASE_URL||""));
    const service=String(env.SUPABASE_SERVICE_ROLE_KEY||"").trim();
    const anon=String(env.SUPABASE_ANON_KEY||"").trim();
    if(project.protocol!=="https:"||!/^([a-z0-9]+)\.supabase\.co$/.test(project.hostname)||
      project.username||project.password||project.port||project.pathname!=="/"||project.search||project.hash||
      !service||service===anon) return bad();
    const owner=ownerId.toLowerCase(), run="eco:"+runId;
    const params=new URLSearchParams({user_id:"eq."+owner,client_run:"eq."+run,step:"in.(eco_video,eco_voice)",
      select:"user_id,client_run,step,state,charged,regen_token,status_url,response_url,video_url",limit:"3"});
    const rows=await getJSON(fetcher,project.origin+"/rest/v1/nx_v5_jobs?"+params,{apikey:service,Authorization:"Bearer "+service});
    if(!Array.isArray(rows)||rows.length!==2) return bad();
    // Validate both receipts before talking to FAL. No partial/inconsistent run.
    const ledger=new Map();
    for(const row of rows){
      const spec=Object.hasOwn(VALID_STEPS,row?.step)?VALID_STEPS[row.step]:null;
      if(!spec||ledger.has(row.step)||row.user_id!==owner||row.client_run!==run||
        !["submitted","done"].includes(row.state)||row.charged!==spec.credits||typeof row.regen_token!=="string"||!SHA.test(row.regen_token)) return bad();
      let direct=null, status=null, response=null;
      if(row.status_url){
        status=queuePath(row.status_url,row.step,true);
        response=status.slice(0,-7);
        if(row.response_url&&queuePath(row.response_url,row.step,false)!==response) return bad();
      } else {
        if(row.response_url) return bad();
        direct=mediaUrl(row.video_url);
      }
      ledger.set(row.step,{direct,status,response,receiptHash:row.regen_token});
    }
    const key=String(env.FAL_KEY||"").trim();
    const output={ownerId:owner,runId};
    for(const [step,name] of [["eco_video","video"],["eco_voice","voice"]]){
      const r=ledger.get(step);
      let url=r.direct;
      if(r.status){
        if(!key) return bad();
        const headers={Authorization:"Key "+key};
        const st=await getJSON(fetcher,r.status,headers);
        if(st?.status!=="COMPLETED") return bad();
        if(st.response_url&&queuePath(st.response_url,step,false)!==r.response) return bad();
        url=resultMedia(await getJSON(fetcher,r.response,headers),step);
      }
      output[name]={url,receiptHash:r.receiptHash};
    }
    return output;
  }catch{return bad();}
}
