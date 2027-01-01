// Private Cloud Run job; only one job ID per invocation.
// Auth via Google metadata identity, no DB key, no paid provider, no retries.
'use strict';
const fs=require('node:fs');
const fsp=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {Readable,Transform}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const {verifyInputs}=require('./native-render-input-integrity.cjs');
const {prepareForRender}=require('./native-render-asr.cjs');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SHA=/^[0-9a-f]{64}$/;
const AUDIENCE='https://nexoramotion.com/api/native-render-worker';
const METADATA='http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience='+encodeURIComponent(AUDIENCE);
const MAX_INPUT=100*1024*1024,MAX_RESULT=24*1024*1024;
const fail=()=>{throw Error('NATIVE_WORKER_STOPPED');};
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
async function body(r,max){
  if(!r.body) return fail();
  const chunks=[];let size=0;
  for await(const b of Readable.fromWeb(r.body)){size+=b.length;if(size>max)return fail();chunks.push(b);}
  return Buffer.concat(chunks);
}
async function parse(r){return JSON.parse((await body(r,8192)).toString('utf8'));}
async function safeFetch(fetcher,url,opts,ms){
  const r=await fetcher(url,{...opts,redirect:'manual',signal:AbortSignal.timeout(ms)});
  if(!r.ok||r.redirected||r.type==='opaqueredirect')return fail();
  return r;
}
async function download(fetcher,headers,name,dir,timeout){
  const r=await safeFetch(fetcher,AUDIENCE+'?action=input',{method:'GET',headers:{...headers,'x-nx-render-file':name}},timeout);
  const max=name==='manifest.json'?65536:MAX_INPUT;
  const n=Number(r.headers.get('content-length'));
  if(!Number.isSafeInteger(n)||n<1||n>max||!r.body)return fail();
  let size=0;
  await pipeline(Readable.fromWeb(r.body),new Transform({transform(chunk,enc,cb){
    size+=chunk.length;if(size>n||size>max)return cb(Error('input size'));cb(null,chunk);
  }}),fs.createWriteStream(path.join(dir,name),{flags:'wx',mode:0o600}));
  if(size!==n)return fail();
}
async function worker({jobId,whooshPath,whooshHash,fetcher=fetch,clock=()=>Date.now(),render,transcribe,spellingLock,tmpdir=os.tmpdir()}){
  if(!UUID.test(jobId||'')||!SHA.test(whooshHash||'')||typeof render!=='function')return fail();
  // Approved effect is baked into immutable image; verify identity before claim.
  const st=fs.lstatSync(whooshPath);
  if(!st.isFile()||st.isSymbolicLink()||st.size<1||st.size>2*1024*1024||hash(fs.readFileSync(whooshPath))!==whooshHash)return fail();
  const meta=await safeFetch(fetcher,METADATA,{method:'GET',headers:{'Metadata-Flavor':'Google'}},10000);
  const token=(await body(meta,8192)).toString('utf8').trim();
  if(!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return fail();
  const auth={authorization:'Bearer '+token};
  const claim=await parse(await safeFetch(fetcher,AUDIENCE+'?action=claim',{method:'POST',headers:{...auth,'content-type':'application/json'},body:JSON.stringify({jobId})},30000));
  const now=clock();
  if(claim?.ok!==true||claim.jobId!==jobId||!SHA.test(claim.inputSha256||'')||
    typeof claim.lease!=='string'||claim.lease.length>1800||
    !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(claim.lease)||
    !Number.isSafeInteger(claim.expiresAt)||claim.expiresAt<=now||claim.expiresAt>now+600000)return fail();
  const headers={...auth,'x-nx-render-lease':claim.lease};
  const remaining=()=>{const ms=claim.expiresAt-clock()-5000;if(ms<1000)return fail();return Math.min(90000,ms);};
  let root,phase='input_invalid',sent=false;
  try{
    root=await fsp.mkdtemp(path.join(tmpdir,'nexora-native-'));
    await fsp.chmod(root,0o700);
    const dir=path.join(root,'input'),out=path.join(root,'result.mp4');
    await fsp.mkdir(dir,{mode:0o700});
    await download(fetcher,headers,'manifest.json',dir,remaining());
    const manifest=JSON.parse(await fsp.readFile(path.join(dir,'manifest.json'),'utf8'));
    if(!manifest||![1,2].includes(manifest.version)||!['pt','en','es'].includes(manifest.language)||!['none','standard','premium'].includes(manifest.music)||manifest.style!=='viral_yellow')return fail();
    for(const file of ['base.mp4','voice.audio',...(manifest.music==='none'?[]:['music.audio'])])
      await download(fetcher,headers,file,dir,remaining());
    const sealed=verifyInputs(dir,claim.inputSha256); // exact bytes, declared revision, no unverified media
    // Reserve sufficient wall-clock for existing native renderer and upload;
    // Cloud Run task timeout must also be shorter than the database lease.
    if(manifest.version===2){
      // Actual ASR shares the private render task; no second service or API.
      if(claim.expiresAt-clock()<395000)return fail();
      const v1=prepareForRender(dir,manifest,{transcribe,spellingLock});
      // Recheck every stored input after ASR before replacing only the local manifest.
      verifyInputs(dir,sealed.sha256);
      await fsp.writeFile(path.join(dir,'manifest.json'),JSON.stringify(v1),{mode:0o600});
    }
    if(claim.expiresAt-clock()<300000)return fail();
    phase='render_failed';
    const report=render(dir,out,{whooshPath});
    const stat=fs.lstatSync(out);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size<1||stat.size>MAX_RESULT||
      report?.width!==1080||report?.height!==1920||report?.frames!==300||report?.fps!==30||
      report?.bytes!==stat.size||!Number.isFinite(report.duration)||Math.abs(report.duration-10)>.035)return fail();
    const bytes=await fsp.readFile(out);
    phase='storage_failed';
    const timeout=remaining();
    sent=true; // after attempting upload, never fail or retry automatically (ambiguous result).
    const result=await parse(await safeFetch(fetcher,AUDIENCE+'?action=result',{method:'PUT',headers:{...headers,'content-type':'video/mp4','x-nx-render-sha256':hash(bytes)},body:bytes},timeout));
    if(result?.ok!==true)return fail();
    return {ok:true,bytes:bytes.length,width:report.width,height:report.height,frames:report.frames};
  }catch{
    if(!sent&&clock()<claim.expiresAt-5000){
      try{await safeFetch(fetcher,AUDIENCE+'?action=fail',{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify({code:phase})},Math.min(10000,remaining()));}catch{}
    }
    return fail();
  }finally{if(root)await fsp.rm(root,{recursive:true,force:true});}
}
module.exports={worker};
if(require.main===module){
  const {renderJob}=require('./server-render-10s.cjs');
  const {lockKnownCtaSpelling}=require('../nexora-import-10s.js');
  // The build pins the existing authorized effect by its actual SHA-256.
  worker({jobId:process.env.NATIVE_RENDER_JOB_ID,whooshPath:path.join(__dirname,'../assets/whoosh-capcut-1213.wav'),
    whooshHash:process.env.NATIVE_RENDER_WHOOSH_SHA256,render:renderJob,spellingLock:lockKnownCtaSpelling})
    .then(r=>console.log('NEXORA_NATIVE_WORKER_OK',JSON.stringify(r)))
    .catch(()=>{console.error('NEXORA_NATIVE_WORKER_STOPPED; reconcile before any retry');process.exitCode=1;});
}
