// Private coordinator helper only: no HTTP route or public caller-provided target.
// A durable one-time reservation precedes the only Cloud Run POST. No retry.
import {readBoundedBody} from './bounded-body.js';
const PROJECT='nexora-motion', NUMBER='887485203077', REGION='us-central1';
const AUDIENCE=`//iam.googleapis.com/projects/${NUMBER}/locations/global/workloadIdentityPools/nexora-render-prod/providers/nexora-cloudflare`;
const ISSUER='https://nexoramotion.com/native-render-dispatch';
const SUBJECT='nexora-cloudflare-production-dispatch-v1';
const KID='nexora-dispatch-2027-01-v1';
const SCOPE='https://www.googleapis.com/auth/cloud-platform';
const ACCESS='urn:ietf:params:oauth:token-type:access_token';
const STS='https://sts.googleapis.com/v1/token';
const IAM=`https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/nexora-render-dispatcher@${PROJECT}.iam.gserviceaccount.com:generateAccessToken`;
const RUN=`https://run.googleapis.com/v2/projects/${PROJECT}/locations/${REGION}/jobs/nexora-native-render:run`;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$(?![\s\S])/;
const OP=/^projects\/(?:nexora-motion|887485203077)\/locations\/us-central1\/operations\/[A-Za-z0-9_-]{1,200}$(?![\s\S])/;
const ENC=new TextEncoder(), DEC=new TextDecoder('utf-8',{fatal:true});
const fail=()=>{throw Error('NATIVE_DISPATCH_UNAVAILABLE');};
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const json64=o=>b64url(ENC.encode(JSON.stringify(o)));
const token=s=>typeof s==='string'&&s.length>=1&&s.length<=12288&&!/[^A-Za-z0-9._~+\/=-]/.test(s);
async function assertion(env,now){
 const der=env.NATIVE_RENDER_DISPATCH_PRIVATE_KEY;
 if(typeof der!=='string'||der.length>8192||!/^[A-Za-z0-9+/]+={0,2}$(?![\s\S])/.test(der))return fail();
 const key=await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(der),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 if(![2048,3072].includes(key.algorithm.modulusLength))return fail();
 const iat=Math.floor(now()/1000);
 const message=json64({alg:'RS256',typ:'JWT',kid:KID})+'.'+json64({iss:ISSUER,sub:SUBJECT,aud:'https:'+AUDIENCE,iat,exp:iat+300,jti:crypto.randomUUID()});
 return message+'.'+b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,ENC.encode(message)));
}
async function post(fetcher,url,body,bearer,extra={}){
 const headers={'content-type':'application/json',accept:'application/json',...extra};
 if(bearer)headers.authorization='Bearer '+bearer;
 const r=await fetcher(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(15000)});
 if(!r.ok||r.redirected||r.type==='opaqueredirect'){
  if(r.body)void r.body.cancel().catch(()=>{});
  return fail();
 }
 return JSON.parse(DEC.decode(await readBoundedBody(r,65536)));
}
async function access(env,fetcher,now){
 const s=await post(fetcher,STS,{audience:AUDIENCE,grantType:'urn:ietf:params:oauth:grant-type:token-exchange',requestedTokenType:ACCESS,scope:SCOPE,subjectTokenType:'urn:ietf:params:oauth:token-type:jwt',subjectToken:await assertion(env,now)});
 if(!s||s.token_type!=='Bearer'||s.issued_token_type!==ACCESS||!token(s.access_token)||!Number.isFinite(s.expires_in)||s.expires_in<30)return fail();
 const c=await post(fetcher,IAM,{scope:[SCOPE],lifetime:'300s'},s.access_token);
 const remaining=Date.parse(c?.expireTime)-now();
 if(!token(c?.accessToken)||!Number.isFinite(remaining)||remaining<30000||remaining>330000)return fail();
 return c.accessToken;
}
function rpcConfig(env){
 const u=new URL(String(env.SUPABASE_URL||'').trim()),key=String(env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 if(u.origin!=='https://yrpadvybfhqwgdtcsxas.supabase.co'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||!token(key)||key===env.SUPABASE_ANON_KEY)return fail();
 return {origin:u.origin,key};
}
// ownerId comes from validated server authorization and staged from the trusted
// stageNativeRenderV2 return; neither object is accepted from a browser.
export async function dispatchNewNativeRender({env,ownerId,staged,fetcher=fetch,now=Date.now}){
 if(env?.NATIVE_RENDER_DISPATCH_ENABLED!=='true')return {status:'disabled'};
 if(typeof ownerId!=='string'||!UUID.test(ownerId))return {status:'rejected'};
 if(staged?.created!==true||staged.status!=='queued'||(typeof staged.jobId!=='string'||!UUID.test(staged.jobId)))return {status:'not_new'};
 const jobId=staged.jobId;
 let cfg,credential;
 try{cfg=rpcConfig(env);credential=await access(env,fetcher,now);}catch{return {status:'not_started',jobId};}
 const rpc=(name,body)=>post(fetcher,cfg.origin+'/rest/v1/rpc/'+name,body,cfg.key,{apikey:cfg.key});
 const args={p_owner:ownerId,p_job:jobId};
 try{
  // A lost reservation acknowledgement is ambiguous: never launch on it.
  if(await rpc('nx_render_reserve_dispatch',args)!==true)return {status:'not_reserved',jobId};
 }catch{return {status:'reservation_unknown',jobId};}
 let op;
 try{
  // Exactly one request, no task count, command, timeout or other override.
  op=await post(fetcher,RUN,{overrides:{containerOverrides:[{name:'worker',env:[{name:'NATIVE_RENDER_JOB_ID',value:jobId}]}]}},credential);
  if(!op||(typeof op.name!=='string'||!OP.test(op.name))||op.error)return {status:'dispatch_unknown',jobId};
 }catch{return {status:'dispatch_unknown',jobId};}
 try{
  if(await rpc('nx_render_record_dispatch',{...args,p_operation:op.name})!==true)return {status:'ack_unrecorded',jobId};
 }catch{return {status:'ack_unrecorded',jobId};}
 return {status:'accepted',jobId};
}
