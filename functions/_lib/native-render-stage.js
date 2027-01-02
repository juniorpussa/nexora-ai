// Internal staging bridge only. No HTTP route, owner from validated authentication,
// no browser-provided URLs, timings, music or manifest. A trusted ASR adapter
// must transcribe the exact downloaded voice. No dispatch or provider POST.
import {resolveNativeSources} from './native-render-sources.js';
import {readBoundedBody} from './bounded-body.js';
const MODEL='systran-whisper-small-536b0662742c02347bc0e980a01041f333bce120-cpu-int8-v1';
const REVISION='077347d7f78f4385e8807ddfae1f77991fd2359a';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA=/^[0-9a-f]{64}$/;
const ENC=new TextEncoder(),DEC=new TextDecoder('utf-8',{fatal:true});
const MAX_VIDEO=24*1024*1024,MAX_VOICE=2*1024*1024,MAX_MUSIC=8*1024*1024;
const fail=()=>{throw Error('NATIVE_STAGE_UNAVAILABLE');};
const validText=s=>typeof s==='string'&&s.length>0&&s.length<=500&&/^[\p{L}\p{M}\p{N} .,!?:;¿¡'’“”\-–—%]+$/u.test(s);
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const keys=(o,v)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===v.slice().sort().join(',');
async function sha(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');}
function config(env){
 const u=new URL(String(env.SUPABASE_URL||'').trim()),service=String(env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
 if(u.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(u.hostname)||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!service||service===env.SUPABASE_ANON_KEY) return fail();
 return {origin:u.origin,headers:{apikey:service,authorization:'Bearer '+service}};
}
async function fetchSafe(fetcher,url,opts){
 const r=await fetcher(url,{...opts,redirect:'manual',signal:AbortSignal.timeout(25000)});
 if(r.redirected||r.type==='opaqueredirect'||(r.status>=300&&r.status<400))return fail();
 return r;
}
async function binary(r,max){
 if(!r.ok)return fail();
 const n=r.headers.get('content-length');
 const b=await readBoundedBody(r,max);
 if(!b.byteLength||(n!==null&&(!/^\d+$/.test(n)||Number(n)!==b.byteLength)))return fail();
 return b;
}
async function media(fetcher,url,max,isVideo){
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||
   (u.hostname!=='fal.media'&&!u.hostname.endsWith('.fal.media')))return fail();
 // Provider CDN download never receives FAL or Supabase credentials.
 const r=await fetchSafe(fetcher,u.href,{method:'GET',headers:{accept:isVideo?'video/mp4':'audio/*'}});
 const mime=(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
 if(!(mime==='application/octet-stream'||(isVideo?mime==='video/mp4':mime.startsWith('audio/'))))return fail();
 return binary(r,max);
}
function manifestFrom({script,language,music,proof,voiceHash}){
 if(!keys(proof,['voiceSha256','language','chunks','duration'])||proof.voiceSha256!==voiceHash||proof.language!==language||
    !Number.isFinite(proof.duration)||proof.duration<=0||proof.duration>10||!Array.isArray(proof.chunks)||proof.chunks.length<2||proof.chunks.length>100)return fail();
 const words=script.trim().split(/\s+/),chunks=[];let prev=0;
 if(words.length!==proof.chunks.length)return fail();
 for(const [i,c] of proof.chunks.entries()){
  if(!keys(c,['text','timestamp'])||!validText(c.text)||/\s/.test(c.text.trim())||!normalize(c.text)||normalize(c.text)!==normalize(words[i])||
    !Array.isArray(c.timestamp)||c.timestamp.length!==2||!c.timestamp.every(Number.isFinite))return fail();
  const [start,end]=c.timestamp;
  if(start<prev||end<=start||end>proof.duration)return fail();
  chunks.push({text:words[i],timestamp:[start,end]});prev=end;
 }
 return {version:1,language,script,chunks,music,style:'viral_yellow'};
}
const object=(c,owner,digest,name,read)=>c.origin+'/storage/v1/object/'+(read?'authenticated/':'')+'nexora-private-media/'+owner+'/native-input/'+digest+'/'+name;
async function exactFile(fetcher,c,owner,digest,file){
 const read=object(c,owner,digest,file.name,true);
 let r=await fetchSafe(fetcher,read,{method:'GET',headers:c.headers});
 // Only create on an unambiguous absence. Do not overwrite or retry an
 // ambiguous upload. Existing objects may be reused only if byte-identical.
 if(r.status===404){
  if(r.body){
   const raw=DEC.decode(await readBoundedBody(r,8192));
   if(raw){const msg=JSON.parse(raw);if(!msg||typeof msg!=='object'||!['NoSuchKey','Not Found','not_found','not found'].includes(msg.code||msg.error))return fail();}
  }
  const written=await fetchSafe(fetcher,object(c,owner,digest,file.name,false),{method:'POST',
    headers:{...c.headers,'x-upsert':'false','content-type':file.mime,'cache-control':'no-store'},body:file.data});
  if(!written.ok)return fail();
  if(written.body)await written.body.cancel();
  r=await fetchSafe(fetcher,read,{method:'GET',headers:c.headers});
 }
 const actual=await binary(r,file.bytes);
 if(actual.byteLength!==file.bytes||await sha(actual)!==file.sha256)return fail();
}
async function record(name,data,mime){return {name,bytes:data.byteLength,sha256:await sha(data),data,mime};}
// The caller must be a trusted server coordinator. transcribe and approvedMusic
// are injected INTERNAL dependencies; do not expose them or proof via HTTP.
// Explicit music='none' is for intentionally silent background only; production
// music requires a separately authorized original/licensed pinned asset.
async function stage({env,ownerId,runId,script,language,music,transcribe,approvedMusic,fetcher=fetch},version){
 try{
  if(!UUID.test(ownerId)||!UUID.test(runId)||!validText(script)||script.trim()!==script||
      !['pt','en','es'].includes(language)||!['none','standard','premium'].includes(music)||(version===1&&typeof transcribe!=='function')||
      (music!=='none'&&typeof approvedMusic!=='function'))return fail();
  const words=script.replace(/[—–]/g,' ').split(/\s+/).filter(normalize);
  if(words.length<2||words.length>100)return fail();
  const c=config(env);
  const sources=await resolveNativeSources({env,ownerId,runId,fetcher});
  if(sources.ownerId!==ownerId||sources.runId!==runId||!SHA.test(sources.video.receiptHash)||!SHA.test(sources.voice.receiptHash))return fail();
  const voice=await media(fetcher,sources.voice.url,MAX_VOICE,false),voiceHash=await sha(voice);
  // The ASR implementation must operate on the provided copy, offline or
  // through the private worker. It must not use the supplied script to invent timing.
  const manifest=version===1?manifestFrom({script,language,music,proof:await transcribe({voiceBytes:voice.slice(0),language,voiceSha256:voiceHash}),voiceHash}):
    {version:2,language,script,music,style:'viral_yellow',asr:MODEL};
  const base=await media(fetcher,sources.video.url,MAX_VIDEO,true);
  const files=[await record('manifest.json',ENC.encode(JSON.stringify(manifest)),'application/json'),await record('base.mp4',base,'video/mp4'),
    await record('voice.audio',voice,'application/octet-stream')];
  if(music!=='none'){
   const m=await approvedMusic(music);
   if(!keys(m,['bytes','sha256'])||!(m.bytes instanceof ArrayBuffer)||!m.bytes.byteLength||m.bytes.byteLength>MAX_MUSIC||!SHA.test(m.sha256))return fail();
   const copy=m.bytes.slice(0);if(await sha(copy)!==m.sha256)return fail();
   files.push(await record('music.audio',copy,'application/octet-stream'));
  }
  // Exactly the same ordering and schema as the Node worker's sealInputs.
  const identity={schema:'nexora-native-input-v'+version,revision:REVISION,files:files.map(({name,bytes,sha256})=>({name,bytes,sha256}))};
  const digest=await sha(ENC.encode(JSON.stringify(identity)));
  for(const f of files)await exactFile(fetcher,c,ownerId,digest,f);
  // No enqueue until all objects have been created/read back and verified.
  const res=await fetchSafe(fetcher,c.origin+'/rest/v1/rpc/nx_render_enqueue',{method:'POST',headers:{...c.headers,'content-type':'application/json'},
    body:JSON.stringify({p_owner:ownerId,p_input_sha256:digest})});
  if(!res.ok)return fail();
  const rows=JSON.parse(DEC.decode(await readBoundedBody(res,8192)));
  if(!Array.isArray(rows)||rows.length!==1)return fail();
  const r=rows[0];
  if(r?.job_status==='owner_busy'&&r.job_id===null&&r.created===false)return {status:'owner_busy'};
  if(!UUID.test(r?.job_id)||!['queued','running','succeeded','failed'].includes(r.job_status)||typeof r.created!=='boolean'||(r.created&&r.job_status!=='queued'))return fail();
  // No client-facing object locators, hashes or URLs.
  return {jobId:r.job_id,status:r.job_status,created:r.created};
 }catch{return fail();}
}

export const stageNativeRender=args=>stage(args,1);
// No timing accepted from the caller. Exact bytes sealed and later transcribed
// in the same private Cloud Run task; this bridge does not dispatch.
export const stageNativeRenderV2=args=>stage(args,2);
