// Exactly one independent source per cut. P = original RGBA pack over a moving plate.
;(function(root){
 const plates=[
  'Opening: low tracking shot, glancing hard light cuts through dark foreground',
  'Daylight window reflections, fast rack focus from a hand-built work surface',
  'Overhead on a broad matte inlay, shadows of objects moving outside frame',
  'Ground-level approach across brushed metal, sharp edge light',
  'Raking macro light grazing a tactile textile surface',
  'Sunbeam across an empty countertop, soft foreground bokeh',
  'Studio strip lights reflected in smoked glass, lateral glide',
  'Deep diagonal layers of frosted acrylic, moving silhouette of blinds',
  'Real location foreground, close dolly through a doorway onto empty bench',
  'Top-lit textured pedestal with shallow focus, side tracking',
  'Backlight through drifting fine dust over a black stone shelf',
  'Final hero: black mirrored plinth, controlled rim lights, 85 mm f/1.4 studio dolly in'
 ]
 const actors=[1,3,6,9,11,13,16]
 const moves=['wide handheld following','over-shoulder POV','side tracking','low-angle close action','top-down handheld','medium moving portrait','wide gimbal lateral']
 const sports=['adult boxer strikes a heavy bag','adult athlete lifts kettlebell','adult sprinter pushes off starting blocks','adult closes an unbranded gym bag','adult pours water into unbranded shaker at counter','adult does a pull-up','adult cyclist pedals standing on indoor bike']
 const cast=['woman with short curly hair','man with a beard','woman with a braid','man with a shaved head','middle aged woman in a ponytail','man with wavy hair','woman with straight black hair']
 const markers=[15,30,45,67,92,120,141,162,183,207,230,251,273,299,320,342,360,375,450]
 const fail=message=>{throw Error(message)}
 function storyboard(d,script){
  const domain=d.DOMAINS[script.dominio]||d.DOMAINS.generic
  const sequence=script.dominio==='supplement'?sports:[...domain.acts,'adult puts away accessories in a real home setting']
  const offset=script.format.id%sequence.length
  let plate=0
  const shots=markers.map((frame,i)=>{
   const a=actors.indexOf(i),person=a>=0,role=person?'action':i===18?'hero':[4,7,10,14].includes(i)?'macro':'product'
   const action=person?sequence[(a+offset)%sequence.length]:plates[plate++]
   const brief=person?'Different adult '+cast[a]+', '+moves[a]+', '+action+'. Natural purposeful full body movement. No packaging, no posing, no results or testimonials.':
     'EMPTY photographic background for compositing. '+action+'. Keep the center empty and lower third clear. Do not include the reference object, another product, a person, typography, logos or packaging. Move light and camera in depth.'
   return {role,action,frame,brief:domain.style+'. '+script.format.cam+'. '+brief}
  })
  if(new Set(shots.map(x=>x.action)).size!==shots.length||shots.some(x=>!x.action))fail('Faltam ações independentes.')
  return shots
 }
 function edit(shots,blocks,beats){
  if(shots.length!==19)fail('Material insuficiente para 18 cortes. Não repita os clipes.')
  const words=blocks.flatMap(x=>x.words)
  const hero=Math.round(30*Math.max(12.5,Math.min(13,words.at(-5).start)))
  // Bring the closest relevant detail into the spoken window before trimming.
  const order=shots.map((s,i)=>({...s,i}))
  const used=new Set()
  for(const w of words){
   const role=/^(?:textura|acabamento|gramas|algodão|mililitros|material|rótulo|bluetooth)/i.test(w.text)?'macro':
    /^(?:usar|uso|bancada|vestir|aplicar|treinar|parear)/i.test(w.text)?'action':null
   const target=markers.findIndex(x=>x>30*w.start)
   if(!role||target<2||target>16||used.has(target))continue
   const from=order.map((s,i)=>({s,i})).filter(x=>x.s.role===role&&x.i>0&&!used.has(x.i)).sort((a,b)=>Math.abs(a.i-target)-Math.abs(b.i-target))[0]?.i
   if(from==null)continue
   if(order[from].role!==order[target].role)[order[from],order[target]]=[order[target],order[from]]
   used.add(target)
  }
  let last=0
  const timeline=order.map(({i,role,action},k)=>{
   const product=role!=='action',macro=role==='macro',final=k===18
   const center=markers[k]
   const near=xs=>xs.map(x=>Math.round(30*x)).filter(f=>f>=last+12&&Math.abs(f-center)<=3&&f<=markers[k+1]-12).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center))[0]
   const end=final?450:k===17?hero:near(words.filter(w=>w.text.length>=6).map(w=>w.start))??near(beats)??center
   const start=last;last=end
   const dur=(end-start)/30
   const sliceStart=.08+((i*17)%21)/100
   const z=macro?1.14:final?1.09:1.07
   const toward=final||k%2===0
   return {tv12:true,clipIdx:i,cutIdx:i,start:start/30,end:end/30,dur,sliceStart,sliceEnd:sliceStart+dur*(product?1.3:1.04)/5,
    act:{key:action,product,useSfx:/pours water/.test(action)?[["pour",.1]]:macro?[["tap",.26]]:null,heroFinal:final,v5Kind:final?'b3':!k?'b1':product?'bp':'b2',sfxKind:final?4:macro?5:product?2:k%6},
    v5Move:{macro,settle:final,ramp:!product&&dur>.65,pan:toward?20:-20,z0:toward?1.01:z,z1:toward?z:1.01,anchorY:.43}}
  })
  // Keep each action legible, returning excess frames to an adjacent product shot.
  // The hero and the far side of each adjusted pair stay on the original cue.
  for(const [i,s] of timeline.entries()){
   if(s.act.product)continue
   let excess=Math.round(s.dur*30)-16
   const recipients=timeline.slice(0,18).map((t,j)=>({t,j})).filter(({t})=>t.act.product)
   recipients.sort((a,b)=>Math.abs(a.j-i)-Math.abs(b.j-i))
   for(const {t} of recipients){
    if(excess<=0)break
    const frames=Math.min(excess,36-Math.round(t.dur*30))
    if(frames>0){s.dur-=frames/30;t.dur+=frames/30;excess-=frames}
   }
  }
  last=0
  for(const s of timeline){
   s.start=last/30;last+=Math.round(s.dur*30);s.end=last/30
   s.sliceEnd=s.sliceStart+s.dur*(s.act.product?1.3:1.04)/5
  }
  return timeline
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
