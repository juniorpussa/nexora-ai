;(()=>{
 const el=(parent,tag,text)=>{
  const node=document.createElement(tag)
  node.textContent=text||''
  node.style.cssText='display:block;margin:10px 0;max-width:100%;white-space:pre-line'
  if(tag==='button'){node.type='button';node.className='btn-rand'}
  parent.append(node)
  return node
 }
 const usd=n=>'US$ '+(n/100).toFixed(2).replace('.',',')
 async function call(uid,op,data={}){
  const sb=window.NexoraSaas.client(),{data:{session}}=await sb.auth.getSession()
  if(!session||session.user.id!==uid)throw Error('Sessão alterada.')
  const r=await fetch('/api/studio',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:JSON.stringify({...data,op}),redirect:'error',signal:AbortSignal.timeout(65000)})
  if(r.ok&&op==='media')return r.blob()
  const json=await r.json()
  if(!r.ok)throw Error(json.error||'Conta sem acesso.')
  return json
 }
 window.NXStudioMaster=async(plan,times,voiceBytes)=>{
  const voice=await new OfflineAudioContext(2,720000,48000).decodeAudioData(voiceBytes)
  const chunks=NX11.nativeWords(times)|| (Array.isArray(times)?times.map(w=>({text:w.word||w.text,timestamp:w.timestamp||[w.start??w.start_time,w.end??w.end_time]})):null)
  const g=NX_V5_VOICE_GAPS(voice)
  const fit=NX11.fitVoice(g.start,Math.max(g.end,chunks?.at(-1)?.timestamp?.[1]||0),15,1.12)
  const blocks=NX11.captions(plan.text,chunks,fit.trim,fit.offset,fit.rate,15)
  if(!plan.text.endsWith(NX11.CTA))throw Error('CTA inválida.')
  const score=NexoraScore.score(15,[],false,plan.theme,plan.title)
  const music=new AudioBuffer({length:720000,numberOfChannels:2,sampleRate:48000})
  score.music.forEach((channel,i)=>music.copyToChannel(channel,i))
  const items=NX11.direct(Array.from({length:9},(_,cutIdx)=>({cutIdx,clipIdx:cutIdx,type:'video'})))
  const segments=NX11.align(items,blocks,NX_V5.beatGrid(music,15).beats||[])
  const env=Array.from({length:Math.ceil(voice.length/960)},(_,i)=>voice.getChannelData(0).subarray(i*960,i*960+960).some(x=>Math.abs(x)>.07)?.13:0)
  const old=[window.__nxVoiceRate,window.__nxVoiceOffset,window.__nxV5Active]
  let mix
  try{
   window.__nxVoiceRate=fit.rate;window.__nxVoiceOffset=fit.offset;window.__nxV5Active=true
   mix=await window.NX11Mix({totalSec:15,segments,voiceDecodedForSubs:voice,voiceTrimForSubs:fit.trim,voiceEnvelope:env,voiceEnvStepSec:.02,voiceMixedOk:true,soundtrackDecoded:music,soundtrackPreTrimmed:true,withSfx:true,fxOn:true})
   const m=window.__nxAudioMeters
   if(!mix||!(m?.voiceMusicDb>=4&&m.voiceMusicDb<=8&&m.effectsRms>0))throw Error('Mixagem fora dos limites.')
  }finally{[window.__nxVoiceRate,window.__nxVoiceOffset,window.__nxV5Active]=old}
  return {segments,blocks,mix}
 }
 async function execute(uid,area,status){
  const plan=await call(uid,'resume')
  const slot=async name=>{
   for(let i=0;i<240;i++){
    const result=await call(uid,'step',{slot:name})
    if(result.ready)return result
    await new Promise(r=>setTimeout(r,4000))
   }
   throw Error('Fila ainda em andamento.')
  }
  const file=name=>call(uid,'media',{slot:name})
  const pool=async fn=>{
   let next=0,stop=false
   const run=async()=>{while(next<9&&!stop){try{await fn(next++)}catch(e){stop=true;throw e}}}
   const results=await Promise.allSettled([run(),run()])
   for(const r of results)if(r.status==='rejected')throw r.reason
  }
  status('Verificando a locução e a frase final…')
  const {times}=await slot('voice')
  const {segments,blocks,mix}=await window.NXStudioMaster(plan,times,await (await file('voice')).arrayBuffer())
  status('Higienizando a referência…')
  await slot('clean')
  const review=el(area,'div')
  const show=async name=>{
   const img=el(review,'img')
   img.style.cssText='max-width:30%;margin:1%'
   img.src=URL.createObjectURL(await file(name))
   await img.decode()
   URL.revokeObjectURL(img.src)
  }
  const approve=async label=>{
   status('Confira a fidelidade antes de continuar. As etapas já concluídas podem ter sido cobradas.')
   const yes=el(review,'button',label),no=el(review,'button','Parar aqui')
   const ok=await new Promise(resolve=>{yes.onclick=()=>resolve(true);no.onclick=()=>resolve(false)})
   review.replaceChildren()
   if(!ok)throw Error('Processamento pausado.')
  }
  await show('clean')
  await approve('Aprovar produto higienizado e criar os 9 quadros')
  status('Preparando cenas e Hero Shot…')
  await pool(async i=>{await slot('frame'+i)})
  for(let i=0;i<9;i++)await show('frame'+i)
  await approve('Aprovar fidelidade e variedade dos quadros e gerar clipes')
  status('Processando os nove clipes. Mantenha esta página aberta até a entrada na fila FFmpeg.')
  const loaded=[]
  try{
   await pool(async i=>{
    await slot('clip'+i)
    const blob=await file('clip'+i)
    if([2,4,6].includes(i)){
     const check=await NX_V5.motionAudit(blob)
     if(!check.ok||check.skipped)throw Error('Movimento corporal não confirmado no clipe '+(i+1)+'.')
    }
    loaded[i]={type:'video',blobUrl:URL.createObjectURL(blob)}
   })
   const cloud=await import('/nexora-cloud.js')
   if(window.NexoraSaas.userId()!==uid)throw Error('Sessão alterada.')
   const mp4=await cloud.enqueue(segments,loaded,mix,blocks,15,status,uid)
   const video=el(area,'video')
   video.controls=true;video.src=URL.createObjectURL(mp4);video.style.width='320px'
   const link=el(area,'a','Baixar MP4 de 15 segundos')
   link.href=video.src;link.download='Nexora-V11.mp4'
   status('MP4 disponível para avaliação.')
  }finally{loaded.forEach(item=>URL.revokeObjectURL(item.blobUrl))}
 }
 window.NXStudio=async(panel,uid,data)=>{
  let access=await call(uid,'access')
  for(let i=0;i<4&&access.starting;i++){
   await new Promise(r=>setTimeout(r,2500))
   access=await call(uid,'access')
  }
  if(!panel.isConnected||window.NexoraSaas.userId()!==uid)return
  const area=el(panel,'div'),msg=el(area,'p')
  const status=t=>{msg.textContent=t}
  const controls=el(area,'div')
  async function start(){
   controls.replaceChildren()
   const main=document.getElementById('btnNxLinkImport')
   main.disabled=true
   try{await execute(uid,controls,status)}
   catch(e){status(e.message+' Retome esta produção sem reenviar etapas já solicitadas.');resume()}
   finally{main.disabled=false}
  }
  function resume(){el(controls,'button','Retomar a produção autorizada').onclick=start}
  if(access.active){status('Já existe uma autorização nesta conta. Retomar mantém o produto e o limite originais.');resume();return}
  if(!access.online){status('Worker temporário indisponível. Nenhuma despesa autorizada.');return}
  status('Selecione uma foto integral, sem partes ocultas, do produto anunciado.')
  const choice=el(controls,'select')
  data.images.forEach((src,i)=>{if(i||!data.reviewed){const o=el(choice,'option','Foto '+(i+1));o.value=i}})
  const local=el(controls,'input')
  local.type='file';local.accept='image/png,image/jpeg,image/webp'
  const estimate=el(controls,'button','Calcular limite da produção')
  const detail=el(controls,'div')
  choice.onchange=local.onchange=()=>detail.replaceChildren()
  estimate.onclick=async()=>{
   detail.replaceChildren();estimate.disabled=true
   try{
    const f=local.files[0]
    if(f?.size>4000000)throw Error('Foto acima de 4 MB.')
    const photo=f?await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)}):data.images[choice.value]
    if(!photo)throw Error('Falta foto completa do mesmo produto.')
    const product={title:data.title,productId:data.productId,description:[data.description,data.specs].filter(Boolean).join('. '),photo}
    const q=await call(uid,'quote',product)
    const img=el(detail,'img');img.src=photo;img.style.width='140px'
    el(detail,'p',q.text)
    const sum=id=>usd(Math.ceil(q.rows.filter(r=>r.slot.startsWith(id)).reduce((a,r)=>a+r.micro,0)/10000))
    el(detail,'p','Reserva máxima · '+usd(q.cents)+'\nVoz até '+sum('voice')+' · Higienização '+sum('clean')+' · 9 quadros '+sum('frame')+' · 9 vídeos '+sum('clip')+'\nUma produção de 15 s. Autorização válida por 1 hora. Etapas feitas podem ser cobradas mesmo se a produção parar. Sem nova tentativa paga automática.')
    const label=el(detail,'label','Meu limite em US$')
    const limit=el(label,'input');limit.type='number';limit.step='0.01';limit.min=(q.cents/100).toFixed(2);limit.max='100';limit.required=true
    const confirm=el(detail,'label','Confirmo que a foto está completa, aprovo o roteiro e autorizo as despesas até meu limite.')
    const check=el(confirm,'input');check.type='checkbox'
    const go=el(detail,'button','Autorizar e iniciar geração paga')
    go.onclick=async()=>{
     if(!check.checked||!limit.reportValidity()){status('Confirme a autorização e o limite.');return}
     go.disabled=estimate.disabled=true
     try{
      await call(uid,'confirm',{...product,hash:q.hash,text:q.text,cents:q.cents,consent:true,limit:Math.round(limit.valueAsNumber*100)})
      await start()
     }catch(e){status(e.message+' Importe novamente para conferir a autorização.')}
    }
   }catch(e){status(e.message)}finally{estimate.disabled=false}
  }
 }
})()
