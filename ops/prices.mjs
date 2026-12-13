import {quote} from "./pilot-quote.mjs"
// Only catalog reads. No inference endpoint or user-controlled destinations.
export const models=['flux-2/edit','birefnet','nano-banana-pro/edit','flux-pro/v1.1','kling-video/v3/pro/image-to-video','kling-video/v2.6/pro/image-to-video','elevenlabs/tts/multilingual-v2','any-llm/vision'].map(x=>'fal-ai/'+x)
export async function prices(key,signal){
 if(!key)return {configured:false}
 const url=new URL('https://api.fal.ai/v1/models/pricing')
 url.searchParams.set('endpoint_id',models[0])
 const read=async auth=>fetch(url.href,{method:'GET',redirect:'manual',signal,headers:auth?{Authorization:'Key '+key}:{}})
 const control=await read(false)
 await control.body?.cancel()
 const results=await Promise.all(models.map(async model=>{
 const target=new URL(url.href)
 target.searchParams.set('endpoint_id',model)
 const res=await fetch(target.href,{method:'GET',redirect:'manual',signal,headers:{Authorization:'Key '+key}})
 const rows=res.ok?(await res.json()).prices: []
 const rates=[]
 for(const {endpoint_id:id,unit,unit_price:price,currency} of rows||[]){
  if(models.includes(id)&&Number.isFinite(price)&&currency==='USD'&&/^[a-zA-Z0-9 ._-]{1,48}$/.test(unit))rates.push({id,unit,price})
 }
 return {model,status:res.status,rate:rates.find(r=>r.id===model)}
 }))
 const rates=results.map(r=>r.rate||r.model)
 let pilot=null
 try{pilot=quote(rates)}catch{}
 return {control:control.status,status:results.map(r=>r.status),rates,pilot}
}
