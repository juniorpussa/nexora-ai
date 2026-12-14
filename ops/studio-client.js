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
 // Trim verified silence even when the aligner includes trailing silence in a word.
 function compact(voice,chunks){
  const sr=voice.sampleRate
  const cuts=[]
  for(const {at,len} of NX_V5_VOICE_GAPS(voice).gaps){
   for(let i=1;i<chunks.length;i++){
    const a=Math.ceil((Math.max(at,chunks[i-1].timestamp[1])+.04)*sr)
    const b=Math.floor((Math.min(at+len,chunks[i].timestamp[0])-.04)*sr)
    if(b-a<=.04*sr)continue
    const quiet=j=>{
     for(let k=0;k<voice.numberOfChannels;k++)if(Math.abs(voice.getChannelData(k)[j])>.003)return false
     return true
    }
    let left=a,right=b
    while(left>Math.ceil(at*sr)&&quiet(left-1))left--
    while(right<Math.floor((at+len)*sr)&&quiet(right))right++
    const pad=Math.ceil(.06*sr)
    cuts.push([Math.min(a,Math.max(left+pad,Math.ceil((chunks[i-1].timestamp[0]+.04)*sr))),
               Math.max(b,Math.min(right-pad,Math.floor((chunks[i].timestamp[1]-.04)*sr)))])
   }
  }
  if(!cuts.length)return voice
  const out=new AudioBuffer({sampleRate:sr,numberOfChannels:voice.numberOfChannels,length:voice.length-cuts.reduce((n,[a,b])=>n+b-a,0)})
  for(let k=0;k<out.numberOfChannels;k++){
   const samples=voice.getChannelData(k)
   let pos=0,offset=0
   for(const [a,b] of [...cuts,[voice.length,voice.length]]){
    out.copyToChannel(samples.subarray(pos,a),k,offset)
    offset+=a-pos;pos=b
   }
  }
  for(const c of chunks)c.timestamp=c.timestamp.map(t=>t-cuts.reduce((n,[a,b])=>n+Math.max(0,Math.min(t*sr,b)-a),0)/sr)
  return out
 }
 // Variable-tempo waveform similarity overlap-add at 48 kHz. A single
 // time map drives both the synthesis windows and the word timestamps.
 function perform(voice,chunks,evidence='',ctaWords=5,shots=[],strategy=0){
  const sr=voice.sampleRate, gaps=NX_V5_VOICE_GAPS(voice)
  if(sr!==48000||!chunks?.length||!gaps.end)throw Error('Voz ou alinhamento ausente.')
  const first=Math.max(0,Math.min(gaps.start,chunks[0].timestamp[0])-.035)
  const last=Math.max(gaps.end,chunks.at(-1).timestamp[1])
  if(last>voice.duration+.02||last-first>16.75)throw Error('A locução excede o limite de dicção. Encurte o roteiro. Nenhuma repetição automática.')
  const strong=new Set(evidence.toLowerCase().split(/\s+/).filter(w=>w.length>3))
  const spans=[]
  let elapsed=0
  for(const [i,w] of chunks.entries()){
   const start=i?w.timestamp[0]:first,end=chunks[i+1]?.timestamp[0]??last
   if(!(end>start&&w.timestamp[1]>w.timestamp[0]))throw Error('Tempos inválidos')
   const cta=i>=chunks.length-ctaWords
   const key=strong.has(w.text.toLowerCase().replace(/[.!?,]+$/,''))||/\d/.test(w.text)
   const hit=/[!?]$/.test(w.text)
   const accentCut=shots.some(s=>s.role==='macro'&&Math.abs(s.frame/30-(start-first)*15/(last-first))<.12)
   const question=/[?]$/.test(w.text)
   const opening=[1,1.055,.985,1.045,1,.98,1.01,1.05,1.025,.99,1.035][strategy]||1
   const pace=cta?.975:(key||accentCut)?.98:question?.965:i<4?opening:hit?.99:1.055
   spans.push({start,end,at:elapsed,pace,db:cta?(/clique|embaixo/i.test(w.text)?2.5:1.4):key?1.7:i<4?1.3:hit?1:0})
   elapsed+=(end-start)/pace
  }
  const scale=Math.min(1.169/Math.max(...spans.map(s=>s.pace)),Math.max(.96,elapsed/14.46))
  if(spans.some(s=>s.pace*scale>1.17))throw Error('Ritmo comprometeria a dicção. Encurte a frase.')
  const mapped=t=>{
   const s=spans.find(x=>t<x.end)||spans.at(-1)
   return (s.at+(t-s.start)/s.pace)/scale
  }
  const length=Math.ceil(elapsed/scale*sr)
  const out=new AudioBuffer({length,numberOfChannels:voice.numberOfChannels,sampleRate:sr})
  const hop=720, search=288, ref=voice.getChannelData(0), rendered=out.getChannelData(0)
  let gain=1,idx=0
  for(let pos=0;pos<length;pos+=hop){
   const time=pos/sr*scale
   while(idx+1<spans.length&&time>=spans[idx+1].at)idx++
   const s=spans[idx], target=Math.round((s.start+(time-s.at)*s.pace)*sr)
   let best=target, score=-Infinity
   if(pos&&length-pos>=hop){
    for(let k=Math.max(0,target-search);k<=Math.min(target+search,ref.length-hop);k+=2){
     let cross=0,power=1e-8
     for(let j=0;j<hop;j+=6){
      cross+=rendered[pos+j]*ref[k+j];power+=ref[k+j]**2
     }
     const similarity=cross/Math.sqrt(power)-.00002*Math.abs(k-target)
     if(similarity>score){score=similarity;best=k}
    }
   }
   for(let c=0;c<voice.numberOfChannels;c++){
    const x=voice.getChannelData(c),y=out.getChannelData(c)
    for(let j=0;j<2*hop&&pos+j<length;j++){
     const fade=pos&&j<hop?.5-.5*Math.cos(Math.PI*j/hop):1
     y[pos+j]+=( (x[best+j]||0)-y[pos+j])*fade
    }
   }
  }
  idx=0
  for(let i=0;i<length;i++){
   while(idx+1<spans.length&&i>=spans[idx+1].at/scale*sr)idx++
   gain+=(10**(spans[idx].db/20)-gain)*.002
   for(let c=0;c<out.numberOfChannels;c++)out.getChannelData(c)[i]*=gain
  }
  for(const w of chunks)w.timestamp=w.timestamp.map(mapped)
  return out
 }
 window.NXStudioMaster=async(plan,times,voiceBytes)=>{
  const channel=plan.direction?.channel||NXPlatform.resolve()
  let voice=await new OfflineAudioContext(2,720000,48000).decodeAudioData(voiceBytes)
  const chunks=NX11.nativeWords(times)|| (Array.isArray(times)?times.map(w=>({text:w.word||w.text,timestamp:w.timestamp||[w.start??w.start_time,w.end??w.end_time]})):null)
  if(plan.version===12&&chunks)voice=perform(compact(voice,chunks),chunks,plan.direction?.evidence,channel.ctaWords,plan.shots,plan.direction?.sales?.id)
  const g=NX_V5_VOICE_GAPS(voice)
  if(plan.version===12&&(g.end-g.start<12||g.maxGap>.42))throw Error('Voz curta ou pausa excessiva. Quadros bloqueados.')
  const fit=NX11.fitVoice(g.start,Math.max(g.end,chunks?.at(-1)?.timestamp?.[1]||0),15,plan.tts?.speed||1.12)
  const blocks=NX11.captions(plan.text,chunks,fit.trim,fit.offset,fit.rate,15)
  if(!plan.text.endsWith(channel.cta))throw Error('CTA inválida.')
  for(const b of blocks)b.y=channel.y
  const cue=blocks.flatMap(b=>b.words).at(-channel.ctaWords).start
  const track=plan.direction.tracks[plan.musicIndex??0]
  if(!track||!NX12.licensed.some(t=>t.file===track.file&&t.sha256===track.sha256&&t.license==='CC0 1.0'))throw Error('Licença não identificada.')
  const bytes=await (await fetch('/'+track.file)).arrayBuffer()
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
  if(digest!==track.sha256)throw Error('Mídia diferente do catálogo.')
  const decoded=await new OfflineAudioContext(2,720000,48000).decodeAudioData(bytes)
  if(decoded.duration<15)throw Error('Música curta.')
  const music=new AudioBuffer({length:720000,numberOfChannels:2,sampleRate:48000})
  // Anchor the most pronounced low-frequency attack of a complete passage to the CTA.
  const samples=decoded.getChannelData(0)
  let best=-1,offset=0,prev=0,lp=0
  for(let i=Math.ceil(cue*48000);i+720000-cue*48000+960<samples.length;i+=960){
   let energy=0
   for(let k=i;k<i+960;k++){lp+=.024*(samples[k]-lp);energy+=lp*lp}
   if(prev&&energy-prev>best){best=energy-prev;offset=i-Math.round(cue*48000)}
   prev=energy
  }
  for(let c=0;c<2;c++){
   const source=decoded.getChannelData(c%decoded.numberOfChannels),out=music.getChannelData(c)
   for(let i=0;i<720000;i++)out[i]=source[i+offset]*Math.min(1,i/360,(720000-i)/9600)
  }
  window.__nxTrack={...track,offset:offset/48000,cue}
  const items=plan.version===12?null:NX11.direct(Array.from({length:9},(_,cutIdx)=>({cutIdx,clipIdx:cutIdx,type:'video'})))
  const segments=plan.version===12?NXShots.edit(plan.shots,blocks,NX_V5.beatGrid(music,15).beats||[]):NX11.align(items,blocks,NX_V5.beatGrid(music,15).beats||[])
  const env=Array.from({length:Math.ceil(voice.length/960)},(_,i)=>voice.getChannelData(0).subarray(i*960,i*960+960).some(x=>Math.abs(x)>.07)?.13:0)
  const old=[window.__nxVoiceRate,window.__nxVoiceOffset,window.__nxV5Active]
  let mix
  try{
   window.__nxVoiceRate=fit.rate;window.__nxVoiceOffset=fit.offset;window.__nxV5Active=true
   mix=await window.NX11Mix({totalSec:15,segments,voiceDecodedForSubs:voice,voiceTrimForSubs:fit.trim,voiceEnvelope:env,voiceEnvStepSec:.02,voiceMixedOk:true,soundtrackDecoded:music,soundtrackPreTrimmed:true,withSfx:true,fxOn:true})
   const m=window.__nxAudioMeters
   if(plan.version===12){
    const cues=window.__nxV5SfxTrack?.events||[]
    const {effects:fx,music:bed,voice:speech}=window.__nxAudioStems
    for(let i=0;i<speech[0].length;i+=12000){
     const energy=stem=>stem.reduce((v,ch)=>v+ch.subarray(i,i+12000).reduce((s,x)=>s+x*x,0),0)
     const spoken=energy(speech),music=energy(bed)
     if(spoken>20&&music<spoken*.012)throw Error('Trilha ausente durante a fala.')
    }
    if(cues.filter(c=>c.whoosh&&c.seg>0).length!==segments.length-1)throw Error('Contagem de transições inválida.')
    for(const [i,segment] of segments.entries()){
     if(!i)continue
     const samples=Math.round(segment.start*48000)
     const power=fx.reduce((sum,track)=>sum+track.subarray(samples-1440,samples+1920).reduce((a,v)=>a+v*v,0),0)
     if(!cues.some(c=>c.seg===i&&c.whoosh&&Math.abs(c.t-segment.start)<.001)||!(power>.01))
      throw Error('Efeito ausente no corte '+i)
    }
   }
   if(!mix||!(m?.voiceMusicDb>=3&&m.voiceMusicDb<=6&&m.effectsRms>0))throw Error('Mixagem fora dos limites.')
  }finally{[window.__nxVoiceRate,window.__nxVoiceOffset,window.__nxV5Active]=old}
  if(plan.version===12){
   // Conservative post-master headroom for AAC overshoot.
   for(let c=0;c<mix.numberOfChannels;c++){
    const x=mix.getChannelData(c)
    for(let i=0;i<x.length;i++)if(Math.abs(x[i])>.47)x[i]=Math.sign(x[i])*(.47+.082*Math.tanh((Math.abs(x[i])-.47)/.082))
   }
  }
  return {segments,blocks,mix}
 }
 async function checkSKU(blob,plan,reference,hero){
  const {verifySku}=await import('/visual.mjs')
  const video=document.createElement('video'),img=new Image()
  const read=async src=>{
   const result=await NX_V5.labelOCR(src,plan.title)
   return {text:result.texto,confidence:result.confianca}
  }
  img.src=reference;await img.decode()
  const original=await read(img)
  video.src=URL.createObjectURL(blob);video.muted=true
  try{
   await new Promise((ok,no)=>{video.onloadedmetadata=ok;video.onerror=no})
   const canvas=document.createElement('canvas')
   canvas.width=video.videoWidth;canvas.height=video.videoHeight
   const frames=[],count=hero?7:5
   for(let i=0;i<count;i++){
    await new Promise((ok,no)=>{video.onseeked=ok;video.onerror=no;video.currentTime=video.duration*(.04+.92*i/(count-1))})
    canvas.getContext('2d').drawImage(video,0,0)
    frames.push(await read(canvas))
   }
   const result=verifySku(plan.title,original,frames,hero)
   if(!result.ok)throw Error('Aceite bloqueado: '+result.reason)
  }finally{URL.revokeObjectURL(video.src)}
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
   const run=async()=>{while(next<plan.shots.length&&!stop){try{await fn(next++)}catch(e){stop=true;throw e}}}
   const results=await Promise.allSettled([run(),run()])
   for(const r of results)if(r.status==='rejected')throw r.reason
  }
  const {inspect}=await import('/visual.mjs')
  const product=await NXShots.cut(plan.photo)
  const reference=await new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result);reader.onerror=reject
   reader.readAsDataURL(product)
  })
  status('Verificando a locução e a frase final…')
  const {times}=await slot('voice')
  const take=await file('voice')
  let {segments,blocks,mix}=await window.NXStudioMaster(plan,times,await take.arrayBuffer())
  const review=el(area,'div')
  const show=async name=>{
   const img=el(review,'img')
   img.style.cssText='max-width:30%;margin:1%'
   img.src=URL.createObjectURL(await file(name))
   await img.decode()
   URL.revokeObjectURL(img.src)
   return NXShots.sample(img)
  }
  const approve=async label=>{
   status('Confira a fidelidade antes de continuar. As etapas já concluídas podem ter sido cobradas.')
   const yes=el(review,'button',label),no=el(review,'button','Parar aqui')
   const ok=await new Promise(resolve=>{yes.onclick=()=>resolve(true);no.onclick=()=>resolve(false)})
   review.replaceChildren()
   if(!ok)throw Error('Processamento pausado.')
  }
  const options=[{mix,segments,blocks}]
  options.push(await window.NXStudioMaster({...plan,musicIndex:1},times,await take.arrayBuffer()))
  const ctx=new AudioContext()
  let playing,choice=-1
  for(const [i,track] of plan.direction.tracks.entries()){
   el(review,'button','Ouvir voz e trilha · '+track.title).onclick=async()=>{
    await ctx.resume()
    playing?.stop()
    choice=-1
    const current=playing=ctx.createBufferSource()
    current.buffer=options[i].mix
    current.connect(ctx.destination)
    current.onended=()=>{if(current===playing)choice=i}
    current.start()
   }
  }
  const hero=plan.shots.length-1
  try{await approve('Aprovar voz e trilha ouvida e autorizar apenas a amostra de 1 quadro e 1 clipe (até US$ '+plan.sampleCents/100+')')}
  finally{await ctx.close()}
  if(choice<0)throw Error('Ouça a mixagem antes de continuar.')
  await call(uid,'approveAudio',{consent:true,hash:plan.hash,choice,cents:plan.sampleCents})
  ;({segments,blocks,mix}=options[choice])
  await slot('frame'+hero)
  await show('frame'+hero)
  await approve('Confirmar referência, logotipo, peso e apoio físico para animar a amostra')
  await slot('clip'+hero)
  const sample=await file('clip'+hero)
  const sampleVideo=el(review,'video')
  sampleVideo.controls=true;sampleVideo.src=URL.createObjectURL(sample)
  await checkSKU(sample,plan,reference,true)
  if(!sampleVideo.ended){
   status('Assista à amostra completa para liberar a decisão sobre os demais planos.')
   await new Promise((resolve,reject)=>{sampleVideo.onended=resolve;sampleVideo.onerror=()=>reject(Error('Amostra indisponível.'))})
  }
  await approve('Aprovar a amostra e autorizar os demais planos dentro do total de US$ '+plan.cents/100)
  await call(uid,'approveSample',{hash:plan.hash,cents:plan.cents,consent:true})
  await pool(async i=>{if(i!==hero)await slot('frame'+i)})
  const previews=[]
  for(const [i,shot] of plan.shots.entries())previews.push({id:'frame'+i,action:shot.action,start:0,end:1,samples:[await show('frame'+i)]})
  const issues=inspect(previews)
  if(issues.length)throw Error(issues.join(', '))
  await approve('Confirmar apoio físico, escala, rótulo, luz e continuidade em todos os quadros antes de animar')
  status('Processando os '+plan.shots.length+' clipes. Mantenha esta página aberta até a entrada na fila FFmpeg.')
  const loaded=[]
  try{
   await pool(async i=>{
    await slot('clip'+i)
    const blob=await file('clip'+i)
    if(plan.shots[i].role==='action'){
     const check=await NX_V5.motionAudit(blob)
     if(!check.ok||check.skipped)throw Error('Movimento corporal não confirmado no clipe '+(i+1)+'.')
    }
    if(plan.shots[i].role!=='action'){
     await checkSKU(blob,plan,reference,i===hero)
     const result=await NX_V5.auditIntegrationClip(blob,reference,{amostras:12})
     if(result.status==='reprovada')throw Error('Fidelidade reprovada no plano '+(i+1)+'. '+result.motivo)
     if(result.revisaoVisual||result.status==='inconclusiva')el(review,'p','Plano '+(i+1)+' exige inspeção de rótulo, cor, escala e apoio físico.')
    }
    loaded[i]={type:'video',blobUrl:URL.createObjectURL(blob)}
   })
   for(const item of loaded){
    const video=el(review,'video')
    video.src=item.blobUrl;video.controls=true;video.muted=true;video.style.width='30%'
   }
   await approve('Confirmar contato físico, sombras, fidelidade e ações naturais e distintas, sem pessoas imóveis, rótulos recriados ou textos extras')
   const cloud=await import('/nexora-cloud.js')
   if(window.NexoraSaas.userId()!==uid)throw Error('Sessão alterada.')
   const mp4=await cloud.enqueue(segments,loaded,mix,blocks,15,status,uid,product)
   const video=el(area,'video')
   video.controls=true;video.src=URL.createObjectURL(mp4);video.style.width='320px'
   const link=el(area,'a','Baixar MP4 de 15 segundos')
   link.href=video.src;link.download='Nexora-V12.mp4'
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
  data.invalidate=()=>detail.replaceChildren()
  choice.onchange=local.onchange=()=>detail.replaceChildren()
  estimate.onclick=async()=>{
   detail.replaceChildren();estimate.disabled=true
   try{
    const f=local.files[0]
    if(f?.size>4000000)throw Error('Foto acima de 4 MB.')
    let photo=f?await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)}):data.images[choice.value]
    if(!photo)throw Error('Falta foto completa do mesmo produto.')
    let pack
    for(const src of new Set([photo,...(f?[]:data.images.slice(data.reviewed?1:0))])){
     try{pack=await NXShots.cut(src);photo=src;break}catch{}
    }
    if(!pack)throw Error('Nenhuma referência integral segura. Confira as imagens originais antes de autorizar.')
    const campaign=data.campaign()
    const product={campaign,title:data.title,productId:data.productId,description:[data.description,data.specs].filter(Boolean).join('. '),photo}
    const q=await call(uid,'quote',product)
    const img=el(detail,'img');img.src=photo;img.style.width='140px'
    const preview=el(detail,'img');preview.src=URL.createObjectURL(pack);preview.style.width='140px'
    await preview.decode();URL.revokeObjectURL(preview.src)
    el(detail,'p','Ao autorizar, confirme que o recorte ao lado do original preserva todo o produto e o rótulo, sem mãos.')
    if(JSON.stringify(campaign)!==JSON.stringify(data.campaign()))throw Error('Recalcule após alterar o destino.')
    el(detail,'p',q.channel.label+' · '+q.channel.size.join(' × ')+' · '+q.strategy)
    el(detail,'p',q.text)
    el(detail,'p','São necessários '+q.shots+' planos independentes. Reenquadramentos do mesmo clipe não contam como novos planos. O orçamento inclui todos os novos planos.')
    const sum=id=>usd(Math.ceil(q.rows.filter(r=>r.slot.startsWith(id)).reduce((a,r)=>a+r.micro,0)/10000))
    el(detail,'p','Reserva máxima · '+usd(q.cents)+'\nVoz até '+sum('voice')+' · Recorte local gratuito · '+q.shots+' quadros '+sum('frame')+' · '+q.shots+' vídeos '+sum('clip')+'\nUma produção de 15 s. Autorização válida por 1 hora. Etapas feitas podem ser cobradas mesmo se a produção parar. Sem nova tentativa paga automática.')
    if(q.paused){status('Gerações pagas suspensas. Apenas orçamento.');return}
    const label=el(detail,'label','Meu limite em US$')
    const limit=el(label,'input');limit.type='number';limit.step='0.01';limit.min=(q.cents/100).toFixed(2);limit.max='100';limit.required=true
    const confirm=el(detail,'label','Confirmo que o destino e o recurso da chamada estão disponíveis, que tenho os direitos de uso, que a foto está completa, aprovo o roteiro e autorizo as despesas até meu limite.')
    const check=el(confirm,'input');check.type='checkbox'
    const go=el(detail,'button','Autorizar e iniciar geração paga')
    go.onclick=async()=>{
     if(JSON.stringify(campaign)!==JSON.stringify(data.campaign()))throw Error('Destino alterado.')
     if(!check.checked||!limit.reportValidity()){status('Confirme a autorização e o limite.');return}
     go.disabled=estimate.disabled=true
     try{
      await call(uid,'confirm',{...product,binding:q.binding,hash:q.hash,text:q.text,cents:q.cents,consent:true,limit:Math.round(limit.valueAsNumber*100)})
      await start()
     }catch(e){status(e.message+' Importe novamente para conferir a autorização.')}
    }
   }catch(e){status(e.message)}finally{estimate.disabled=false}
  }
 }
})()
