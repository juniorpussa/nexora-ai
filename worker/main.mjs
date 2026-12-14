import {identity} from './identity.mjs'
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {setTimeout as sleep} from 'node:timers/promises'
import {render} from './render.mjs'
const {SUPABASE_URL:url,SUPABASE_SERVICE_ROLE_KEY_FILE:keyFile}=process.env
const key=keyFile ? (await readFile(keyFile,'utf8')).trim() : process.env.SUPABASE_SERVICE_ROLE_KEY
const heartbeat=process.env.NX_HEARTBEAT
function safeError(e){
  return /^Storage\/REST [0-9]{3}$/.test(e.message) ? e.message : 'Falha no processamento ou na conexão'
}
if(!key || key.startsWith('sb_publishable_') || !url?.startsWith('https://')) throw Error('Configure Supabase')
async function call(path,method='GET',body,type='application/json',limit=52428800){
  const response=await fetch(url+path,{method,body,signal:AbortSignal.timeout(45000),
    headers:{...(method==='PATCH'&&path.includes('&select=')?{Prefer:'return=representation'}:{}),apikey:key,...(key.startsWith('sb_')?{}:{Authorization:'Bearer '+key}),'Content-Type':type},redirect:'error'})
  if(!response.ok || Number(response.headers.get('content-length'))>limit) throw Error('Storage/REST '+response.status)
  const chunks=[]
  let bytes=0
  for await(const chunk of response.body ?? []){
    bytes+=chunk.byteLength
    if(bytes>limit) throw Error('Arquivo grande')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks,bytes)
}
async function processJob(job){
  const dir=await mkdtemp(tmpdir()+'/nexora-')
  const start=Date.now()
  const bucket='/storage/v1/object/nx-private/'+job.user_id+'/'
  const root=bucket+'input/'+job.id+'/'
  const attempt=job.attempts
  let state='done'
  try{
    const plan=JSON.parse(await call(root+'plan.json','GET',undefined,'application/json',65536))
    if(!Array.isArray(plan.scenes)||plan.scenes.length>60) throw Error('Plano')
    const files=new Set(['mix.raw'])

    for(const {clip} of plan.scenes){
      if(!Number.isInteger(clip)||clip<0||clip>=60) throw Error('Clipe')
      files.add(clip+'.mp4')
    }
    let bytes=0
    for(const file of files){
      const data=await call(root+file)
      if((bytes+=data.length)>500000000 || Date.now()-start>180000) throw Error('Limite da produção')
      await writeFile(dir+'/'+file,data)
    }
    await render(dir,plan)
    if(plan.broadcast===12){
     const path='/rest/v1/nx_submissions?run=eq.studio-v11-single&user_id=eq.'+job.user_id+'&salt=eq.0&step=eq.'
     const get=async step=>JSON.parse(await call(path+step+'&select=result'))[0]?.result
     const approved=await get('authorized')
     if(!approved?.hash||(await get('approved-sample'))?.hash!==approved.hash)throw Error('Amostra não aprovada')
     const audit=await identity(dir,plan,Buffer.from(approved.photo.split(',')[1],'base64'),approved.title)
     if(!audit.ok)throw Error('Identidade do SKU não confirmada')
    }
    await call(bucket+'output/'+job.id+'-'+attempt+'.mp4','POST',await readFile(dir+'/out.mp4'),'video/mp4')
  }catch(e){
    state=attempt>=3?'failed':'queued'
    console.error(job.id,attempt,safeError(e))
  }finally{await rm(dir,{recursive:true,force:true})}
  const elapsed_ms=Date.now()-start
  await call('/rest/v1/nx_renders?id=eq.'+job.id+'&attempts=eq.'+attempt+'&state=eq.running','PATCH',
    JSON.stringify({state,elapsed_ms,finished_at:state==='queued'?null:new Date().toISOString()}))
  console.log(job.id,state,elapsed_ms)
}
// Optional staging mode. Owner grants are provisioned out of band, never by the client.
const studio=process.env.NX_STUDIO==='1'
if(studio&&url!=='https://sslzzblmyiggkyavuxrm.supabase.co')throw Error('Preview obrigatório')
async function claimStudio(){
  const grants='/rest/v1/nx_submissions?run=eq.studio-v11-single&step=eq.owner&salt=eq.0'
  const users=JSON.parse(await call(grants+'&select=user_id,result'))
  if(users.length!==1||users[0].result?.enabled!==true)return []
  const {user_id:id,result}=users[0]
  if(Date.now()-(result.heartbeat||0)>15000){
    await call(grants+'&user_id=eq.'+id+'&result->>enabled=eq.true','PATCH',JSON.stringify({result:{...result,heartbeat:Date.now()}}))
  }
  const queue='/rest/v1/nx_renders?user_id=eq.'+id
  const expired='state.eq.running,lease_until.lt.'+new Date().toISOString()
  const [job]=JSON.parse(await call(queue+'&or=(state.eq.queued,and('+expired+'))&order=created_at.asc&limit=1'))
  if(!job)return []
  const where=queue+'&id=eq.'+job.id+'&state=eq.'+job.state+'&attempts=eq.'+job.attempts
  if(job.attempts>=3){
    await call(where,'PATCH',JSON.stringify({state:'failed',finished_at:new Date().toISOString()}))
    return []
  }
  return JSON.parse(await call(where+'&select=*','PATCH',JSON.stringify({state:'running',attempts:job.attempts+1,lease_until:new Date(Date.now()+900000).toISOString()})))
}
let busy=0
async function loop(){
  for(;;){
    try{
      const [job]=studio?await claimStudio():JSON.parse(await call('/rest/v1/rpc/nx_claim_render','POST','{}'))
      if(job) busy++
      if(heartbeat) await writeFile(heartbeat,busy?'busy':'idle',{mode:0o600}).catch(()=>console.error('Falha no monitor'))
      if(job){try{await processJob(job)}finally{busy--}continue}
    }catch(e){console.error(safeError(e))}
    await sleep(5000)
  }
}
await Promise.all(Array.from({length:Math.max(1,Math.min(3,Number(process.env.CONCURRENCY)||1))},loop))
