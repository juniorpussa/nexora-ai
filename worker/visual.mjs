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
