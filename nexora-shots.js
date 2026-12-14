// Exactly one independent source per cut. The source contains the physical product.
;(function(root){
 const moves=['wide handheld following','over-shoulder POV','side tracking','low-angle close action','top-down handheld','medium moving portrait','wide gimbal lateral']
 const cast=['woman with short curly hair','man with a beard','woman with a braid','man with a shaved head','middle aged woman in a ponytail','man with wavy hair','woman with straight black hair']
 const fail=message=>{throw Error(message)}
 function storyboard(d,script){
  const domain=d.DOMAINS[script.dominio]||d.DOMAINS.generic
  const plan=script.plan
  if(!plan||plan.domain!==script.dominio)fail('Direção incompleta.')
  const {seed,prop,demo,format,bpm}=plan
  const offset=(seed+format.id+plan.channel.strategy)%7
  const opening=plan.matrix.indexOf(format.id)
  const hookMove=['tracking reveal','extreme macro pullback','first-person push','side dolly','whip focus','low-angle rise','orbital move','overhead descent','rack focus','lateral slide','rim-light reveal','crane down'][opening]
  const n=plan.shotCount
  const actors=[1,n-2]
  const frames=Array.from({length:n},(_,i)=>i===n-1?450:Math.round(378*(i+1)/(n-1)))
  const channelShift=Math.abs(plan.channel.tempo)
  const palette=domain.pal+', '+domain.style
  const scene=plan.channel.style+'. '+plan.sales.name+'. '+plan.niche+' — '+plan.audience+' — '+plan.need+'. '+palette+'. '+(format.id===10?'Revelação de estúdio sem embalagem inventada':format.name)+', '+format.cam+'. Original setting, no celebrities, licensed characters, claims or testimonials. '
  const accents={food:'pour',pet:'shake',luxury:'tap',tech:'tap',outdoor:'shake',kids:'shake'}
  const details=['reveal in context','size and scale','material or finish','construction detail','use context','side perspective','verified feature','purchase decision','final reveal']
  let plate=0
  const shots=frames.map((frame,i)=>{
   const a=actors.indexOf(i),person=a>=0,role=person?'action':i===n-1?'hero':i===2||n===8&&i===n-4?'macro':'product'
   const purpose=i===0?script.gancho.texto:i===n-1?plan.channel.cta:i===2?plan.evidence:i===actors[1]?plan.objection:plan.need
   const action=person?[demo,'retoma o gesto de '+demo+' e mostra o detalhe de '+plan.niche+' em uso'][a]:
    role==='hero'?'final hero orbit':i===0?hookMove+' in '+domain.style:details[++plate]
   const cam=domain.cam[(i+seed+channelShift)%domain.cam.length]
   const setting='Same location, support, left-to-right axis, lens family, wardrobe and key light throughout. Match the previous gesture and preserve orientation. Single continuous full frame. No panels, collage, extra packages or typography. '
   const brief=person?'Adult '+cast[(offset+a)%7]+', '+domain.ward+', '+moves[(a+format.id)%7]+', '+action+'. Visible articulated body movement. Keep product on the same support, do not cover label.':
    (role==='hero'?'Hero orbit, soft rim light and gentle focus pull. ':role==='macro'?'Macro optical detail, label in focus, shallow background. ':i%2?'Slow dolly out. ':'Dolly in. ')+action
   return {channel:plan.channel,role,action,frame,purpose,accent:accents[script.theme]||'tap',phase:offset,brief:scene+setting+cam+'. '+brief+
    '. Intent only, never print: '+purpose+'. One exact reference item resting on a real supporting surface or worn naturally as appropriate. Maintain weight, contact shadows, scale, matching reflections, perspective, logo and original lettering. No levitation or pasted cutouts.'}
  })
  if(new Set(shots.map(x=>x.action)).size!==shots.length||shots.some(x=>!x.action))fail('Faltam ações independentes.')
  return shots
 }
 function edit(shots,blocks,beats){
  const n=shots.length
  if(n<6||n>8||shots.at(-1).role!=='hero'||new Set(shots.map(s=>s.action)).size!==n)fail('Fontes independentes insuficientes.')
  const channel=shots[0].channel,words=blocks.flatMap(b=>b.words)
  const hero=Math.round(30*Math.max(12.5,Math.min(13,words.at(-channel.ctaWords).start)))
  const anchors=[...words.filter(w=>w.text.length>=5).map(w=>w.start),...beats].map(t=>Math.round(t*30))
  // Keep two uninterrupted actions at real time. Distribute the rest across evidence and context.
  const weights=shots.map((s,i)=>s.role==='action'||s.role==='hero'?0:s.role==='macro'?1.15:i===0?.92:1+((i+s.phase)%3-1)*.1)
  const total=weights.reduce((a,b)=>a+b,0)
  const periods=[62+(shots[0].phase%5),68+(channel.strategy%6)]
  const reserved=periods[0]+periods[1]
  if(shots.filter(s=>s.role==='action').length!==2)fail('Duas ações independentes obrigatórias.')
  let cursor=0,ideal=0,actor=0
  return shots.map(({role,action,phase,accent},i)=>{
   const product=role!=='action',macro=role==='macro',final=i===n-1
   const span=product?(hero-reserved)*weights[i]/total:periods[actor++]
   ideal+=span
   const at=Math.round(ideal),start=cursor
   const near=anchors.filter(x=>Math.abs(x-at)<=3).sort((a,b)=>Math.abs(a-at)-Math.abs(b-at))[0]
   const end=final?450:i===n-2?hero:product&&shots[i+1].role!=='action'?near??at:at
   cursor=end
   const dur=(end-start)/30,sliceStart=.07+((i*17)%14)/100
   const z=macro?1.13:final?1.07:product?1.09:1.018,toward=final||(i+phase)%2===0
   return {channel,tv12:true,clipIdx:i,cutIdx:i,start:start/30,end:end/30,dur,sliceStart,sliceEnd:sliceStart+dur*(product?1.06:1)/5,
    act:{key:action,product,useSfx:macro?[[accent,.26]]:null,heroFinal:final,v5Kind:final?'b3':!i?'b1':product?'bp':'b2',sfxKind:final?4:(i*3+channel.strategy)%8},
    v5Move:{macro,settle:final,ramp:product&&!macro&&!final,pan:toward?14:-14,z0:toward?1.005:z,z1:toward?z:1.005,anchorY:.47}}
  })
 }
 async function cut(photo){
  if(!/^data:image\/(png|jpeg|webp);base64,/.test(photo))fail('Selecione a foto original.')
  const img=await createImageBitmap(await (await fetch(photo)).blob())
  const {width:w,height:h}=img
  if(w*h>12000000||Math.min(w,h)<300)fail('Resolução inadequada para recorte.')
  const c=document.createElement('canvas');c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0);img.close()
  const frame=ctx.getImageData(0,0,w,h),d=frame.data
  // Only remove the contiguous studio background. Never infer missing label pixels.
  const queue=new Int32Array(w*h),seen=new Uint8Array(w*h)
  let size=0
  function add(i){
   if(seen[i])return
   seen[i]=1
   const k=i*4
   if(d[k+3]<16||Math.min(d[k],d[k+1],d[k+2])>=242){
    queue[size++]=i;d[k+3]=0
   }
  }
  const transparent=NX_V5.analyzeProduct(c,'alpha').areaFrac<.97
  if(!transparent){
   for(let i=0;i<w;i++){add(i);add(w*h-w+i)}
   for(let i=0;i<h;i++){add(i*w);add(i*w+w-1)}
   for(let j=0;j<size;j++){
    const i=queue[j]
    if(i%w)add(i-1)
    if(i%w<w-1)add(i+1)
    if(i>=w)add(i-w)
    if(i<w*h-w)add(i+w)
   }
   ctx.putImageData(frame,0,0)
  }
  const a=NX_V5.analyzeProduct(c,'alpha')
  let x=w,y=h,r=-1,b=-1
  for(let i=0;i<w*h;i++)if(d[4*i+3]>32){
   x=Math.min(x,i%w);y=Math.min(y,Math.floor(i/w));r=Math.max(r,i%w);b=Math.max(b,Math.floor(i/w))
  }
  if(a.skinLargest>.06||a.fill<.26||a.areaFrac<.07||a.areaFrac>.97||Math.min(r-x,b-y)<200||(!transparent&&Math.min(x,y,w-r-1,h-b-1)<1))
   fail('Produto possivelmente cortado, encoberto ou com fundo complexo. Selecione outra foto do mesmo produto.')
  c.width=r-x+1;c.height=b-y+1;ctx.putImageData(frame,-x,-y)
  return new Promise((ok,no)=>c.toBlob(blob=>blob?ok(blob):no(Error('PNG inválido')),'image/png'))
 }
 function sample(img){
  const c=document.createElement('canvas');c.width=24;c.height=40
  const ctx=c.getContext('2d');ctx.drawImage(img,0,0,24,40)
  const d=ctx.getImageData(0,0,24,40).data
  return Array.from({length:960},(_,i)=>.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2])
 }
 root.NXShots={cut,sample,storyboard,edit}
})(globalThis)
