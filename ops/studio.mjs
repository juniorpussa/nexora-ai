import "../worker/platform.js"
// One authorization per verified staging owner. No user-selected endpoint or supplier input.
import '../nexora-sales.js'
import '../nexora-shots.js'
import {prices} from './prices.mjs'
const base='https://sslzzblmyiggkyavuxrm.supabase.co'
const host='https://v101-preview.nexora-v101-staging.pages.dev'
const image='fal-ai/nano-banana-pro/edit', video='fal-ai/kling-video/v3/pro/image-to-video', voice='fal-ai/elevenlabs/tts/multilingual-v2'
const run='studio-v11-single'
const fail=message=>{throw new Error(message)}
function slots(length){
 if(!Number.isInteger(length)||length<6||length>8)fail("Etapa fora do orçamento.")
 const indices=Array.from({length},(_,i)=>i)
 return ['voice',...indices.map(i=>'frame'+i),...indices.map(i=>'clip'+i)]
}
export function budget(text,rates,length){
 const tasks=slots(length)
 const rows=tasks.map(slot=>{
  const [id,unit,count]=slot==='voice'?[voice,'1000 characters',Math.ceil(new TextEncoder().encode(text).length/1000)]
   :slot.startsWith('clip')?[video,'seconds',5]:[image,'images',1]
  const rate=rates.find(x=>x.id===id&&x.unit===unit)?.price
  if(!Number.isFinite(rate)||rate<=0)fail('Tarifa sem limite verificável.')
  return {slot,id,micro:Math.ceil(rate*1e6)*count}
 })
 return {rows,cents:Math.ceil(rows.reduce((n,x)=>n+x.micro,0)/10000)}
}
const allowed=u=>typeof u==='string'&&/^https:\/\/[a-z0-9-]+\.fal\.media\//i.test(u)
function payload(plan,slot,src){
 if(slot==='voice')return {text:plan.text,...plan.tts}
 const scene=plan.shots[Number(slot.match(/\d+$/)[0])].brief
 const aspect=({feed:'4:5',square:'1:1',wide:'16:9'})[plan.direction?.channel?.shape]||'9:16'
 const prompt=aspect+' cinematic Brazilian commercial. '+scene+' Keep the lower quarter clear. No captions, interface, new lettering or graphics.'
 if(slot.startsWith('clip'))return {prompt,start_image_url:src,duration:'5',generate_audio:false,negative_prompt:'frozen frame, morphing, altered text, duplicate limbs, static people, watermark, subtitles'}
 return {prompt,image_urls:[src],num_images:1,limit_generations:true,output_format:'png',resolution:'1K',aspect_ratio:aspect}
}
export async function studio({env,request},director){
 const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private,no-store'}})
 if(env.SUPABASE_URL!==base||new URL(request.url).origin!==host||request.headers.get('Origin')!==host||request.method!=='POST'||!env.FAL_KEY)return reply({error:'Preview exclusivo.'},403)
 const auth=request.headers.get('Authorization')
 if(!/^Bearer [^ ]+$/.test(auth))return reply({error:'Entre novamente.'},401)
 const get=(url,opts)=>fetch(url,{redirect:'manual',signal:AbortSignal.timeout(20000),...opts})
 try{
  const a=await get(base+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:auth}})
  const user=a.ok?await a.json():null
  if(!user?.email_confirmed_at||!user.id||user.is_anonymous)return reply({error:'Conta não confirmada.'},403)
  const k=env.SUPABASE_SERVICE_ROLE_KEY
  const headers={apikey:k,...(k.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+k}),'Content-Type':'application/json'}
  const db=base+'/rest/v1/nx_submissions'
  const read=async step=>{
   const r=await get(db+'?user_id=eq.'+user.id+'&run=eq.'+run+'&salt=eq.0&step=eq.'+step+'&select=result',{headers})
   if(!r.ok)fail('Registro de despesas indisponível.')
   return (await r.json())[0]
  }
  const write=async(step,result)=>{
   const r=await get(db,{headers,method:'POST',body:JSON.stringify({user_id:user.id,run,step,salt:0,result})})
   if(!r.ok)fail(r.status===409?'Operação já registrada. Use Retomar.':'Reserva indisponível.')
  }
  let owner=(await read('owner'))?.result
  if(!owner && env.NX_PREVIEW_OWNER_DIGEST && user.email && user.identities?.some(x=>x.provider==='email')){
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.email.trim().toLowerCase()))),v=>v.toString(16).padStart(2,'0')).join('')
   if(digest===env.NX_PREVIEW_OWNER_DIGEST){
    await write('owner',{email:user.email,enabled:true,heartbeat:0})
    owner=(await read('owner'))?.result
   }
  }
  if(!owner||owner.email!==user.email||owner.enabled!==true)return reply({error:'Geração restrita à conta autorizada.'},403)
  if(Number(request.headers.get('Content-Length'))>5600000)return reply({error:'Foto muito grande.'},413)
  const body=await request.json()
  const plan=(await read('authorized'))?.result
  const online=Date.now()-Number(owner.heartbeat)<60000
  if(body.op==='access')return reply({online,active:!!plan,starting:owner.heartbeat===0})
  if(!plan){
   if(!online)fail('Worker temporário indisponível.')
   const {title,description,productId,photo}=body
   if(!['quote','confirm'].includes(body.op)||!/^\d{8,24}$/.test(productId)||typeof title!=='string'||!title.trim()||title.length>220||typeof description!=='string'||description.length>1800||typeof photo!=='string'||photo.length>5400000||!/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(photo))fail('Dados do anúncio incompletos.')
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',Uint8Array.from(atob(photo.split(',')[1]),c=>c.charCodeAt(0)))),v=>v.toString(16).padStart(2,'0')).join('')
   if(hash==='f63624fb21f356265abef2ddd5b1e646d7c325511784b7ddaa6b3c5fe88547ac')fail('Foto com tampa cortada. Selecione uma foto integral do mesmo produto.')
   const channel=NXPlatform.resolve(body.campaign||{})
   const script=NX12.sell(director,{title,description},{seed:productId,platform:channel.id,goal:channel.goal,
    destination:channel.destination,confirmed:true,records:owner.approvedRecords})
   const binding=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([productId,title,description,hash,channel,script.text,script.tts,script.plan])))),v=>v.toString(16).padStart(2,'0')).join('')
   const text=script.text
   NX12.validate(script,text)
   const shots=NXShots.storyboard(director,script)
   const q=budget(text,(await prices(env.FAL_KEY)).rates||[],shots.length)
   if(body.op==='quote')return reply({text,hash,binding,channel,paused:env.NX_PAID_APPROVED!=='reviewed-v124',strategy:script.plan.sales.name,cents:q.cents,rows:q.rows,shots:shots.length,voice:script.tts.voice,speed:script.tts.speed})
   if(env.NX_PAID_APPROVED!=='reviewed-v124')fail('Nova geração suspensa para revisão.')
   if(body.binding!==binding||body.consent!==true||body.hash!==hash||body.text!==text||body.cents!==q.cents||!Number.isSafeInteger(body.limit)||body.limit<q.cents||body.limit>10000)fail('Confirme o orçamento atualizado e o limite.')
   await write('authorized',{...q,version:12,hash,text,limit:body.limit,productId,title,photo,shots,tts:script.tts,theme:script.theme,direction:script.plan,at:Date.now()})
   return reply({active:true})
  }
  if(plan.version!==12)fail('Autorização anterior preservada. Não reutilize em um orçamento novo.')
  const {slot,op}=body
  const hero=plan.shots.length-1
  const sampleCents=Math.ceil(plan.rows.filter(r=>['frame'+hero,'clip'+hero].includes(r.slot)).reduce((n,r)=>n+r.micro,0)/10000)
  const saved=async s=>(await read('done-'+s))?.result
  const audio=(await read('approved-audio'))?.result
  const sample=(await read('approved-sample'))?.result
  if(op==='approveAudio'||op==='approveSample'){
   const first=op==='approveAudio'
   if(!online||env.NX_PAID_APPROVED!=='reviewed-v124'||body.hash!==plan.hash||body.consent!==true||body.cents!==(first?sampleCents:plan.cents)||!(await saved('voice'))?.times)fail('Confirme a aprovação e o limite.')
   if(first?![0,1].includes(body.choice):(!audio||!(await saved('clip'+hero))?.url))fail('Falta aprovação da amostra.')
   const prior=first?audio:sample
   if(prior&&first&&body.choice!==prior.choice)fail('Confirme a trilha aprovada.')
   if(!prior)await write(first?'approved-audio':'approved-sample',{at:Date.now(),hash:plan.hash,cents:body.cents,choice:body.choice})
   return reply({approved:true})
  }
  if(op==='resume')return reply({version:12,hash:plan.hash,sampleCents,photo:plan.photo,shots:plan.shots,tts:plan.tts,text:plan.text,title:plan.title,theme:plan.theme,direction:plan.direction,limit:plan.limit,cents:plan.cents,productId:plan.productId})
  if(!slots(plan.shots.length).includes(slot))fail('Etapa inválida.')
  const done=await saved(slot)
  if(done){
   if(op==='media'&&allowed(done.url)){
    const r=await get(done.url)
    if(!r.ok)fail('Arquivo temporário expirado.')
    return new Response(r.body,{headers:{'Content-Type':'application/octet-stream','Cache-Control':'private,no-store','X-Content-Type-Options':'nosniff'}})
   }
   return reply({ready:true,times:done.times})
  }
  const rec=await read('job-'+slot)
  const row=plan.rows.find(r=>r.slot===slot)
  const fal={Authorization:'Key '+env.FAL_KEY,'Content-Type':'application/json'}
  const queue='https://queue.fal.run/'
  if(rec){
   const endpoint=queue+row.id.split('/').slice(0,2).join('/')+'/requests/'+rec.result.id
   const status=await get(endpoint+'/status',{headers:fal})
   if(!status.ok)fail('Consulte a fila novamente sem reenviar.')
   if((await status.json()).status!=='COMPLETED')return reply({waiting:true})
   const r=await get(endpoint,{headers:fal})
   if(!r.ok)fail('Fornecedor não concluiu a etapa. Reenvio bloqueado.')
   const data=await r.json(),url=(data.audio||data.video||data.images?.[0])?.url
   if(!allowed(url))fail('Mídia indisponível.')
   const times=data.timestamps||data.alignment||null
   await write('done-'+slot,{url,times,units:r.headers.get('x-fal-billable-units')})
   return reply({ready:true,times})
  }
  if(env.NX_PAID_APPROVED!=='reviewed-v124'||op!=='step'||!online||Date.now()-plan.at>3600000)fail('Nova etapa bloqueada. Verifique o worker e a autorização de 1 hora.')
  if(slot!=='voice'&&(!audio||audio.hash!==plan.hash||(!['frame'+hero,'clip'+hero].includes(slot)&&sample?.hash!==plan.hash)))fail('Falta aprovação de áudio ou amostra.')
  if(await read('lock-'+slot))fail('Envio anterior sem recibo. Reenvio bloqueado para evitar duplicidade.')
  const dependency=slot==='voice'?null:slot.startsWith('frame')?'voice':'frame'+slot.slice(4)
  const parent=dependency?await saved(dependency):null
  if(dependency&&!parent?.url||slot.startsWith('frame')&&!parent?.times)fail('Falta validar a etapa anterior ou os tempos da voz.')
  const fresh=budget(plan.text,(await prices(env.FAL_KEY)).rates||[],plan.shots.length)
  if(fresh.rows.find(r=>r.slot===slot).micro>row.micro||plan.rows.reduce((n,r)=>n+r.micro,0)>plan.limit*10000)fail('Tarifa ou limite alterado. Envio bloqueado.')
  const input=payload(plan,slot,slot.startsWith('frame')?plan.photo:parent?.url)
  await write('lock-'+slot,{micro:row.micro,at:Date.now()})
  const r=await get(queue+row.id,{method:'POST',headers:fal,body:JSON.stringify(input)})
  const id=r.ok?(await r.json()).request_id:null
  if(!id||!/^[-a-z0-9]+$/i.test(id))fail('Envio sem confirmação. Reenvio bloqueado.')
  // Retain exact submitted direction without persisting media URLs or credentials.
  await write('job-'+slot,{id,model:row.id,at:Date.now(),input:slot==='voice'?input:{...input,image_urls:undefined,start_image_url:undefined},dependency})
  return reply({waiting:true})
 }catch(e){
  const safe=/^(Autorização anterior|Nome comercial|Registro|Operação|Reserva|Worker|Dados|Foto|Roteiro|Tarifa|Confirme|Etapa|Arquivo|Consulte|Fornecedor|Mídia|Nova etapa|Envio|Falta)/.test(e.message)
  return reply({error:safe?e.message:'Operação interrompida. Confira a conta e retome sem nova cobrança.'},409)
 }
}
