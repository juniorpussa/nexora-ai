// Shared between the Preview and the isolated FFmpeg worker.
export function inspect(sources){
  const issues=[]
  for(let i=0;i<sources.length;i++){
   const s=sources[i]
   if(!s.id||!(s.start>=0&&s.end>s.start&&s.end<=1))issues.push('intervalo inválido')
   if(!s.samples?.length)issues.push('sem quadros')
   for(const p of sources.slice(0,i)){
    if(p.id===s.id)issues.push(p.start<s.end&&p.end>s.start?'trecho sobreposto':'fonte repetida')
    if(s.action&&s.action===p.action)issues.push('mesma atividade')
    if(s.samples?.some(a=>p.samples?.some(b=>similar(a,b))))issues.push('quadros semelhantes')
   }
  }
  return [...new Set(issues)]
 }
 function similar(a,b){
  if(!a.length||a.length!==b.length)return false
  let delta=0,flips=0,edges=0
  for(let i=0;i<a.length;i++){
   delta+=Math.abs(a[i]-b[i])
   if(i&&Math.abs(a[i]-a[i-1])+Math.abs(b[i]-b[i-1])>12){
    edges++
    if((a[i]>a[i-1])!==(b[i]>b[i-1]))flips++
   }
  }
  return delta/a.length<5||edges>20&&flips/edges<.13&&delta/a.length<26
 }

// Exact identity, not fuzzy token overlap. Unknown is never an approval.
const words=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().match(/[A-Z]{3,}/g)||[]
const units=s=>[...String(s).toLowerCase().matchAll(/\b(\d+(?:[.,]\d+)?)\s*(kg|mg|g|ml|l|cm|mm|gb|tb|v|w|unidades?)\b/g)].map(m=>Number(m[1].replace(',','.'))+m[2])
export function verifySku(title,reference,frames,hero=false){
 const quantities=units(title)
 const labels=[...new Set(words(title).filter(t=>t.length>=4&&!/^UNIDADES?$/.test(t)))]
 const ref=words(reference?.text)
 const deny=reason=>({ok:false,reason})
 if(!labels.length||!labels.every(t=>ref.includes(t))||!(reference.confidence>=65)||!quantities.every(u=>units(reference.text).includes(u)))return deny('referência incompleta')
 if(frames.length<(hero?7:5))return deny('amostragem insuficiente')
 for(const frame of frames){
  const read=units(frame.text)
  if(quantities.some(q=>read.some(v=>v.replace(/[\d.]/g,'')===q.replace(/[\d.]/g,'')&&!quantities.includes(v))))return deny('medida divergente')
  if(!(frame.confidence>=65)||quantities.some(q=>!read.includes(q))||!labels.every(t=>words(frame.text).includes(t)))return deny('rótulo inconclusivo')
  if(frame.logo!==undefined&&!(frame.logo>=.82))return deny('marca divergente ou ilegível')
 }
 return {ok:true,labels,quantities}
}

// Reject discontinuities in a single action take. This is not an anatomy classifier.
export function motionContinuity(frames){
 if(frames.length<8)return false
 const changes=frames.slice(1).map((b,i)=>b.reduce((v,x,j)=>v+Math.abs(frames[i][j]-x),0)/b.length)
 const median=[...changes].sort((a,b)=>a-b)[Math.floor(changes.length/2)]
 return median>1&&Math.max(...changes)<Math.max(40,median*6)&&!changes.some((v,i)=>i>=3&&changes.slice(i-3,i+1).every(x=>x<.5))
}
