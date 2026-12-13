// One authorization per verified staging owner. No user-selected endpoint or supplier input.
import {prices} from './prices.mjs'
const base='https://sslzzblmyiggkyavuxrm.supabase.co'
const host='https://v101-preview.nexora-v101-staging.pages.dev'
const image='fal-ai/nano-banana-pro/edit', video='fal-ai/kling-video/v3/pro/image-to-video', voice='fal-ai/elevenlabs/tts/multilingual-v2'
const CTA='CLIQUE NA SACOLINHA AQUI EMBAIXO!'
const run='studio-v11-single'
const fail=message=>{throw new Error(message)}
const shots=[
 'Dramatic low-angle product reveal, sharp frontal packshot. Fast lateral light sweep.',
 'Medium front product view. Slow parallax track left across the studio.',
 'Wide tracking shot of an adult starting to move.',
 'Optical macro on the actual material, sliding highlights, preserve the original print.',
 'Side tracking medium shot of a different adult moving quickly.',
 'Product at eye level, environmental reflections, dolly out through foreground.',
 'Close handheld tracking shot, third adult, decisive natural body movement.',
 'Macro detail of the front face, rack focus and lateral dolly right.',
 'Luxury final hero shot, Sony A7 IV 85mm F1.4, elegant dolly in, controlled reflections, sculpted light, shallow depth of field.'
]
const action=i=>[2,4,6].includes(i)
const tasks=['voice','clean',...shots.map((_,i)=>'frame'+i),...shots.map((_,i)=>'clip'+i)]
export function budget(text,rates){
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
 if(slot==='voice')return {text:plan.text,voice:'Brian',language_code:'pt',timestamps:true,stability:.29,style:.62,similarity_boost:.8,speed:1.12}
 const i=Number(slot.at(-1))
 const scene=slot==='clean'?'Isolate only the exact intact product from the reference against clean white. No human, hand or props. Do not reconstruct anything hidden.':
  shots[i]+' '+plan.style+' '+(action(i)?plan.actions[i/2-1]+' Continuous full-body live movement with correct anatomy. No packaging.':'Keep the single original product in focus, untouched, label facing camera. No people. No spin. Preserve every original letter, color, shape and proportion.')
 const prompt='Vertical 9:16 cinematic Brazilian TV commercial. '+scene+' Keep the lower quarter clear. No captions, interface, new lettering or graphics.'
 if(slot.startsWith('clip'))return {prompt,start_image_url:src,duration:'5',generate_audio:false,negative_prompt:'frozen frame, morphing, altered text, duplicate limbs, static people, watermark, subtitles'}
 return {prompt,image_urls:[src],num_images:1,output_format:'png',resolution:'1K',aspect_ratio:slot==='clean'?'1:1':'9:16'}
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
   const script=director.scriptFor({title,description},15,{platform:'tiktok',tiktokShop:true,seed:productId})
   const text=script.text
   if(!text.endsWith(CTA)||text.split(CTA).length!==2||director.claimIssues(text).length||/confira a oferta|toque no produto|saiba mais/i.test(text))fail('Roteiro reprovado.')
   const q=budget(text,(await prices(env.FAL_KEY)).rates||[])
   if(body.op==='quote')return reply({text,hash,cents:q.cents,rows:q.rows})
   if(body.consent!==true||body.hash!==hash||body.text!==text||body.cents!==q.cents||!Number.isSafeInteger(body.limit)||body.limit<q.cents||body.limit>10000)fail('Confirme o orçamento atualizado e o limite.')
   const domain=director.DOMAINS[script.dominio]||director.DOMAINS.generic
   const actions=script.dominio==='supplement'?['Sprinter accelerating on a track.','Athlete lifting weights in the gym.','Boxer striking a heavy bag.']:domain.acts.slice(0,3)
   await write('authorized',{...q,hash,text,limit:body.limit,productId,title,photo,actions,style:domain.style,theme:director.themeOf(script.dominio),at:Date.now()})
   return reply({active:true})
  }
  const {slot,op}=body
  if(op==='resume')return reply({text:plan.text,title:plan.title,theme:plan.theme,limit:plan.limit,cents:plan.cents,productId:plan.productId})
  if(!tasks.includes(slot))fail('Etapa inválida.')
  const saved=async s=>(await read('done-'+s))?.result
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
   await write('done-'+slot,{url,times})
   return reply({ready:true,times})
  }
  if(op!=='step'||!online||Date.now()-plan.at>3600000)fail('Nova etapa bloqueada. Verifique o worker e a autorização de 1 hora.')
  if(await read('lock-'+slot))fail('Envio anterior sem recibo. Reenvio bloqueado para evitar duplicidade.')
  const dependency=slot==='voice'?null:slot==='clean'?'voice':slot.startsWith('frame')?'clean':'frame'+slot.at(-1)
  const parent=dependency?await saved(dependency):null
  if(dependency&&!parent?.url||slot==='clean'&&!parent?.times)fail('Falta validar a etapa anterior ou os tempos da voz.')
  const fresh=budget(plan.text,(await prices(env.FAL_KEY)).rates||[])
  if(fresh.rows.find(r=>r.slot===slot).micro>row.micro||plan.rows.reduce((n,r)=>n+r.micro,0)>plan.limit*10000)fail('Tarifa ou limite alterado. Envio bloqueado.')
  const input=payload(plan,slot,slot==='clean'?plan.photo:parent?.url)
  await write('lock-'+slot,{micro:row.micro,at:Date.now()})
  const r=await get(queue+row.id,{method:'POST',headers:fal,body:JSON.stringify(input)})
  const id=r.ok?(await r.json()).request_id:null
  if(!id||!/^[-a-z0-9]+$/i.test(id))fail('Envio sem confirmação. Reenvio bloqueado.')
  await write('job-'+slot,{id})
  return reply({waiting:true})
 }catch(e){
  const safe=/^(Registro|Operação|Reserva|Worker|Dados|Foto|Roteiro|Tarifa|Confirme|Etapa|Arquivo|Consulte|Fornecedor|Mídia|Nova etapa|Envio|Falta)/.test(e.message)
  return reply({error:safe?e.message:'Operação interrompida. Confira a conta e retome sem nova cobrança.'},409)
 }
}
