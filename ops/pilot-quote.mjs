// Single pass, editorial review. No provider submission or authorization here.
export function quote(rates){
 const items=[
 ['Higienização FLUX.2', 'flux-2/edit', 'processed megapixels',2],
 ['Recorte BiRefNet','birefnet','compute seconds',10],
 ['Oito imagens de até 2 MP','flux-pro/v1.1','megapixels',16],
 ['Seis mockups','nano-banana-pro/edit','images',6],
 ['Nove clipes de 5 s sem áudio','kling-video/v3/pro/image-to-video','seconds',45],
 ['Uma locução PT-BR','elevenlabs/tts/multilingual-v2','1000 characters',.190]
 ].map(([label,model,unit,quantity])=>{
  const rate=rates.find(r=>r.id==='fal-ai/'+model&&r.unit===unit)
  if(!rate||!Number.isFinite(rate.price)||rate.price<=0)throw Error('Tarifa indisponível')
  return {label,quantity,unit,amount:Math.round(rate.price*quantity*1e6)/1e6}
 })
 const usd=Math.ceil(items.reduce((n,i)=>n+Math.round(i.amount*1e6),0)/10000)/100
 return {items,usd}
}
