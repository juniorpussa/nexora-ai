// Internal data plane for one dedicated Google Cloud Run job identity.
// Disabled until the complete coordinator and real deployment gates pass.
// No permanent Google keys, Supabase service key stays at Cloudflare.
import {readBoundedBody} from "./bounded-body.js";
import {verifyNativeWorker} from "./native-render-worker-identity.js";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA=/^[0-9a-f]{64}$/;
const B64=/^[A-Za-z0-9_-]+$/;
const FILES=new Set(["manifest.json","base.mp4","voice.audio","music.audio"]);
const FAILURES=new Set(["input_invalid","render_failed","storage_failed"]);
const MAX_RESULT=24*1024*1024; // bound memory in the edge bridge, smaller than DB ceiling
const MAX_INPUT=100*1024*1024;
const ENC=new TextEncoder(),DEC=new TextDecoder("utf-8",{fatal:true});
const json=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{
  "content-type":"application/json; charset=utf-8","cache-control":"private, no-store",
  "x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});
const err=(code,status)=>json({ok:false,code},status);
const bad=()=>{throw Error("invalid");};
const keys=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k.slice().sort().join(",");
const base64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
function unbase64(s){
  if(typeof s!=="string"||!B64.test(s)||s.length%4===1||s.length>2048) return bad();
  const a=Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  if(base64(a)!==s) return bad();return a;
}
function cfg(env){
  const u=new URL(String(env.SUPABASE_URL||"").trim());
  const service=String(env.SUPABASE_SERVICE_ROLE_KEY||"").trim();
  const secret=String(env.NATIVE_RENDER_LEASE_SECRET||"");
  if(u.protocol!=="https:"||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||
     u.username||u.password||u.port||u.search||u.hash||u.pathname!=="/"||
     !service||service===env.SUPABASE_ANON_KEY||secret===service||
     !/^[a-f0-9]{64}$/.test(secret)) return bad();
  return {origin:u.origin,service,secret};
}
async function key(secret){
  return crypto.subtle.importKey("raw",Uint8Array.from(secret.match(/../g),s=>parseInt(s,16)),
    {name:"HMAC",hash:"SHA-256"},false,["sign","verify"]);
}
async function issue(c,lease){
  const data=base64(ENC.encode(JSON.stringify(lease)));
  const sig=await crypto.subtle.sign("HMAC",await key(c.secret),ENC.encode(data));
  return data+"."+base64(sig);
}
async function parse(c,token,now){
  if(typeof token!=="string"||token.length>1800) return bad();
  const split=token.split(".");
  if(split.length!==2) return bad();
  const [data,sig]=split;
  if(!await crypto.subtle.verify("HMAC",await key(c.secret),unbase64(sig),ENC.encode(data))) return bad();
  const p=JSON.parse(DEC.decode(unbase64(data)));
  if(!keys(p,["job","owner","digest","lease","exp"])||
    !UUID.test(p.job)||!UUID.test(p.owner)||!UUID.test(p.lease)||!SHA.test(p.digest)||
    !Number.isSafeInteger(p.exp)||p.exp<=now||p.exp>now+600000) return bad();
  return p;
}
function credentials(c){return {apikey:c.service,authorization:"Bearer "+c.service};}
async function upstream(fetcher,url,opts){
  const r=await fetcher(url,{...opts,redirect:"manual",signal:AbortSignal.timeout(25000)});
  if(!r.ok||r.redirected||r.type==="opaqueredirect") return bad();
  return r;
}
async function rpc(fetcher,c,name,body){
  const r=await upstream(fetcher,c.origin+"/rest/v1/rpc/"+name,{method:"POST",
    headers:{...credentials(c),"content-type":"application/json"},body:JSON.stringify(body)});
  return JSON.parse(DEC.decode(await readBoundedBody(r,65536)));
}
const storage=(c,object,read=false)=>c.origin+"/storage/v1/object/"+(read?"authenticated/":"")+"nexora-private-media/"+object;
async function active(fetcher,c,p){
  const rows=await rpc(fetcher,c,"nx_render_status",{p_owner:p.owner,p_job:p.job});
  return Array.isArray(rows)&&rows.length===1&&rows[0]?.job_id===p.job&&rows[0]?.job_status==="running";
}
async function hash(bytes){
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
}
function validContainer(bytes){
  // Worker must already have performed full ffprobe/decoder audit.
  // Edge verifies basic MP4 box structure and exact bytes before publication.
  if(bytes.byteLength<32||bytes.byteLength>MAX_RESULT) return false;
  const d=new DataView(bytes);let offset=0,boxes=0,ftyp=false,moov=false,mdat=false;
  while(offset<d.byteLength){
    if(++boxes>128||d.byteLength-offset<8) return false;
    const n=d.getUint32(offset),t=String.fromCharCode(...new Uint8Array(bytes,offset+4,4));
    if(n<8||n>d.byteLength-offset||!/^[a-zA-Z0-9 ]{4}$/.test(t)) return false;
    if(boxes===1&&t!=="ftyp") return false;
    if(t==="ftyp"){if(ftyp||n<16)return false;ftyp=true;}
    if(t==="moov"){if(moov||n<16)return false;moov=true;}
    if(t==="mdat"){if(mdat||n<16||!moov)return false;mdat=true;}
    offset+=n;
  }
  return ftyp&&moov&&mdat;
}
export function createNativeWorkerHandler({fetcher=fetch,authenticate=verifyNativeWorker,clock=()=>Date.now()}={}){
  return async({env,request})=>{
    if(env.NATIVE_RENDER_WORKER_ENABLED!=="true")return err("NOT_FOUND",404);
    if(!await authenticate(request,env))return err("UNAUTHORIZED",401);
    try{
      const c=cfg(env),params=new URL(request.url).searchParams,action=params.get("action");
      if([...params.keys()].length!==1)return err("INVALID_ACTION",400);
      if(action==="claim"){
        if(request.method!=="POST")return err("METHOD_NOT_ALLOWED",405);
        const body=JSON.parse(DEC.decode(await readBoundedBody(request,4096)));
        if(!keys(body,["jobId"])||typeof body.jobId!=="string"||!UUID.test(body.jobId))return err("INVALID_JOB",400);
        const rows=await rpc(fetcher,c,"nx_render_claim",{p_job:body.jobId});
        if(!Array.isArray(rows)||rows.length>1)return err("UNAVAILABLE",503);
        if(!rows.length)return err("NOT_CLAIMABLE",409);
        const r=rows[0],dbExpiry=Date.parse(r.lease_until),now=clock(),exp=Math.min(dbExpiry,now+600000);
        if(r.job_id!==body.jobId||!UUID.test(r.owner_id)||!UUID.test(r.lease_token)||!SHA.test(r.input_sha256)||
           !Number.isSafeInteger(dbExpiry)||dbExpiry<=now||dbExpiry>now+605000)return err("UNAVAILABLE",503);
        const p={job:r.job_id,owner:r.owner_id,digest:r.input_sha256,lease:r.lease_token,exp};
        return json({ok:true,jobId:p.job,inputSha256:p.digest,expiresAt:p.exp,lease:await issue(c,p)});
      }
      if(!["input","result","fail"].includes(action))return err("INVALID_ACTION",400);
      let p;try{p=await parse(c,request.headers.get("x-nx-render-lease"),clock());}catch{return err("INVALID_LEASE",403);}
      if(action==="input"){
        if(request.method!=="GET")return err("METHOD_NOT_ALLOWED",405);
        const file=request.headers.get("x-nx-render-file");
        if(!FILES.has(file))return err("INVALID_INPUT",400);
        if(!await active(fetcher,c,p))return err("NOT_RUNNING",409);
        const r=await upstream(fetcher,storage(c,p.owner+"/native-input/"+p.digest+"/"+file,true),
          {method:"GET",headers:credentials(c)});
        const limit=file==="manifest.json"?65536:MAX_INPUT;
        const declared=Number(r.headers.get("content-length"));
        if(!Number.isSafeInteger(declared)||declared<1||declared>limit||!r.body){if(r.body)void r.body.cancel().catch(()=>{});return err("INVALID_INPUT",409);}
        let bytes=0;
        const stream=r.body.pipeThrough(new TransformStream({transform(chunk,controller){
          bytes+=chunk.byteLength;if(bytes>declared||bytes>limit)throw Error("input size");
          controller.enqueue(chunk);
        },flush(){if(bytes!==declared)throw Error("input truncated");}}));
        return new Response(stream,{headers:{"content-type":"application/octet-stream","content-length":String(declared),"cache-control":"private,no-store","x-content-type-options":"nosniff"}});
      }
      if(action==="fail"){
        if(request.method!=="POST")return err("METHOD_NOT_ALLOWED",405);
        const body=JSON.parse(DEC.decode(await readBoundedBody(request,4096)));
        if(!keys(body,["code"])||!FAILURES.has(body.code))return err("INVALID_ERROR",400);
        const ok=await rpc(fetcher,c,"nx_render_fail",{p_job:p.job,p_lease:p.lease,p_error:body.code});
        return ok===true?json({ok:true}):err("NOT_RUNNING",409);
      }
      if(request.method!=="PUT")return err("METHOD_NOT_ALLOWED",405);
      const expected=request.headers.get("x-nx-render-sha256");
      if(!SHA.test(expected||"")||request.headers.get("content-type")!=="video/mp4")return err("INVALID_OUTPUT",400);
      if(!await active(fetcher,c,p))return err("NOT_RUNNING",409);
      const bytes=await readBoundedBody(request,MAX_RESULT);
      const size=bytes.byteLength;
      if(!validContainer(bytes)||await hash(bytes)!==expected)return err("INVALID_OUTPUT",400);
      if(clock()>=p.exp)return err("INVALID_LEASE",403);
      const object=p.owner+"/native-render/"+p.job+"/"+p.lease+".mp4";
      await upstream(fetcher,storage(c,object),{method:"POST",headers:{...credentials(c),
        "content-type":"video/mp4","x-upsert":"false","cache-control":"no-store"},body:bytes});
      // Confirm the persisted bytes, not only HTTP upload success. Never replace
      // an existing object or retry automatically after an ambiguous write.
      const persisted=await upstream(fetcher,storage(c,object,true),{method:"GET",headers:credentials(c)});
      const actual=await readBoundedBody(persisted,MAX_RESULT);
      if(actual.byteLength!==size||await hash(actual)!==expected||clock()>=p.exp)return err("OUTPUT_NOT_VERIFIED",409);
      const ok=await rpc(fetcher,c,"nx_render_complete",{p_job:p.job,p_lease:p.lease,p_result_sha256:expected,p_result_bytes:size});
      return ok===true?json({ok:true}):err("NOT_RUNNING",409);
    }catch(e){return err(e?.code==="BODY_TOO_LARGE"?"BODY_TOO_LARGE":"UNAVAILABLE",e?.code==="BODY_TOO_LARGE"?413:503);}
  };
}
export const handleNativeWorker=createNativeWorkerHandler();
