// Download only a completed, owner-scoped result. No public or signed URLs.
// Route remains disabled until full production integration is verified.
import {readBoundedBody} from "./bounded-body.js";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA=/^[0-9a-f]{64}$/;
const MAX=24*1024*1024;
const HEADERS={"cache-control":"private,no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const err=(code,status)=>new Response(JSON.stringify({ok:false,code}),{status,headers:{...HEADERS,"content-type":"application/json"}});
async function json(r){return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readBoundedBody(r,65536)));}
const valid=r=>r.ok&&!r.redirected&&r.type!=="opaqueredirect";
export function createNativeDownloadHandler({fetcher=fetch}={}){
 return async({request,env})=>{
  if(env.NATIVE_RENDER_DOWNLOAD_ENABLED!=="true")return err("NOT_FOUND",404);
  if(request.method!=="GET")return err("METHOD_NOT_ALLOWED",405);
  const auth=request.headers.get("authorization")||"";
  if(auth.length>8192||!/^Bearer [A-Za-z0-9_.-]+$/i.test(auth))return err("UNAUTHORIZED",401);
  const q=new URL(request.url).searchParams,job=q.get("job")?.toLowerCase();
  if([...q.keys()].length!==1||!UUID.test(job||""))return err("INVALID_JOB",400);
  try{
   const u=new URL(String(env.SUPABASE_URL||"").trim()),anon=String(env.SUPABASE_ANON_KEY||"").trim(),service=String(env.SUPABASE_SERVICE_ROLE_KEY||"").trim();
   if(u.protocol!=="https:"||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||u.username||u.password||u.port||u.search||u.hash||u.pathname!=="/"||!anon||!service||anon===service)return err("UNAVAILABLE",503);
   const origin=u.origin;
   const get=(suffix,opts)=>fetcher(origin+suffix,{...opts,redirect:"manual",signal:AbortSignal.timeout(25000)});
   const identity=await get("/auth/v1/user",{method:"GET",headers:{apikey:anon,authorization:auth}});
   if([401,403].includes(identity.status))return err("UNAUTHORIZED",401);
   if(!valid(identity))return err("UNAVAILABLE",503);
   const owner=(await json(identity))?.id;
   if(typeof owner!=="string"||!UUID.test(owner))return err("UNAUTHORIZED",401);
   const credentials={apikey:service,authorization:"Bearer "+service};
   const reply=await get("/rest/v1/rpc/nx_render_status",{method:"POST",headers:{...credentials,"content-type":"application/json"},body:JSON.stringify({p_owner:owner,p_job:job})});
   if(!valid(reply))return err("UNAVAILABLE",503);
   const rows=await json(reply);
   if(!Array.isArray(rows)||rows.length>1)return err("UNAVAILABLE",503);
   if(!rows.length)return err("NOT_FOUND",404);
   const row=rows[0];
   if(row?.job_id!==job)return err("UNAVAILABLE",503);
   if(row.job_status!=="succeeded")return err("NOT_READY",409);
   const pre=owner+"/native-render/"+job+"/",object=row.result_object;
   if(typeof object!=="string"||!object.startsWith(pre)||!object.endsWith(".mp4")||
     !UUID.test(object.slice(pre.length,-4))||typeof row.result_sha256!=="string"||!SHA.test(row.result_sha256)||
     !Number.isSafeInteger(row.result_bytes)||row.result_bytes<1||row.result_bytes>MAX)return err("UNAVAILABLE",503);
   const r=await get("/storage/v1/object/authenticated/nexora-private-media/"+object,{method:"GET",headers:{...credentials,"cache-control":"no-cache"}});
   if(!valid(r))return err("UNAVAILABLE",503);
   const bytes=await readBoundedBody(r,Math.min(MAX,row.result_bytes));
   const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
   if(bytes.byteLength!==row.result_bytes||sha!==row.result_sha256)return err("UNAVAILABLE",503);
   return new Response(bytes,{headers:{...HEADERS,"content-type":"video/mp4","content-length":String(bytes.byteLength),
     "content-disposition":'attachment; filename="NEXORA-'+job+'.mp4"'}});
  }catch{return err("UNAVAILABLE",503);}
 };
}
export const handleNativeDownload=createNativeDownloadHandler();
