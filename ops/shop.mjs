// Preview-only reader. No scraper service, paid vision, cache or generation.
const shops=['vt.tiktok.com','vm.tiktok.com','www.tiktok.com','shop.tiktok.com','www.tiktokshop.com','tiktok.com','m.tiktok.com']
const cdns=['tiktokcdn.com','tiktokcdn-us.com','tiktokcdn-eu.com','tiktokcdn-in.com','tiktokshop.com','tiktokv.com','ibytedtos.com','byteimg.com','tiktokcdn-eu.net']
function safe(value,image=false){
 const u=new URL(value)
 if(u.protocol!=='https:'||u.username||u.password||u.port||
    !(image?cdns.some(d=>u.hostname.endsWith('.'+d)):shops.includes(u.hostname))) throw Error('host')
 return u
}
async function read(url,image,signal,trace=[]){
 for(let i=0;i<7;i++){
  const u=safe(url,image)
  const response=await fetch(u.href,{signal,redirect:'manual',headers:{Accept:image?'image/jpeg,image/png,image/webp':'text/html','Accept-Language':'pt-BR,pt;q=0.9'}})
  const location=response.headers.get('location')
  trace.push({domain:u.hostname,status:response.status,kind:u.pathname.startsWith('/login')?'login':u.pathname.includes('product')?'product':'share'})
  if(response.status>=300&&response.status<400&&location){
    await response.body?.cancel()
    url=new URL(location,u)
    if(!image&&safe(url).pathname.startsWith('/login'))return {url:String(url),bytes:new Uint8Array()}
    continue
  }
  if(!response.ok)throw Error('unavailable')
  const type=response.headers.get('content-type')?.split(';')[0]||''
  if(image&&!['image/png','image/jpeg','image/webp'].includes(type))throw Error('format')
  const chunks=[]
  let size=0
  for await(const chunk of response.body){
    size+=chunk.length
    if(size>(image?4000000:3500000))throw Error('size')
    chunks.push(chunk)
  }
  if(!size)throw Error('empty')
  const bytes=new Uint8Array(size)
  let offset=0
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
  return {url:String(u),type,bytes}
 }
 throw Error('redirect')
}
export async function shop({request,env},parser){
 const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 const auth=request.headers.get('Authorization')||''
 if(!/^Bearer [^ ]+$/.test(auth))return reply({error:'Entre na conta de homologação.'},401)
 const trace=[]
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),24000)
 try{
  trace.push({step:'auth'});const user=await fetch(env.SUPABASE_URL+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:auth},redirect:'manual',signal:controller.signal})
  if(!user.ok||!(await user.json()).id)return reply({error:'Entre novamente.'},401)
  let start
  try{
   const {url}=await request.json()
   if(typeof url!=='string'||url.length>2048)throw Error()
   start=safe(url)
   if(!/^\/(?:Z|t\/|@|shop\/|view\/product\/|product\/|v\/)/i.test(start.pathname))throw Error()
  }catch{return reply({error:'Cole o link HTTPS do produto TikTok Shop.'},400)}
  trace.push({step:'listing'});const page=await read(start,false,controller.signal,trace)
  const html=new TextDecoder().decode(page.bytes)
  const direct=new URL(page.url)
  const card=direct.searchParams.has('og_info')&&direct.pathname.includes('/product/')
  const shared=parser.unwrapTikTokLogin(page.url)||(card&&parser.unwrapTikTokLogin('https://www.tiktok.com/login?redirect_url='+encodeURIComponent(page.url)))
  const item=parser.extractFromHtml(html,page.url)
  const productId=shared?.productId||parser.extractTikTokProductId(page.url,html)
  const title=(shared?.title||item.title||'').trim().slice(0,220)
  trace.push({size:page.bytes.length,id:!!productId,title:!!title,card,photo:!!shared?.image,shared:!!shared,images:item.images.length})
  if(!/^\d{8,24}$/.test(productId)||!title||/captcha|security check|verify to continue|^TikTok( Shop)?$/i.test(title))throw Error('incomplete')
  const images=[],photoTrace=[]
  for(const src of new Set([shared?.image,...item.images].filter(Boolean).slice(0,6))){
   try{
    const img=await read(src,true,controller.signal,photoTrace)
    images.push(parser.bytesToDataUrl(img.bytes,img.type))
    if(images.length===3||images.reduce((a,b)=>a+b.length,0)>4500000)break
   }catch(e){photoTrace.push({domain:new URL(src,page.url).hostname,reason:['host','format','size','unavailable'].includes(e.message)?e.message:'read'})}
  }
  return reply({stage:images.length?undefined:{photoTrace},productId,title,description:shared?undefined:item.description?.slice(0,1200),specs:shared?undefined:item.props?.slice(0,500),images,source:shared?'cartão compartilhado':'página pública'})
 }catch(error){if(trace.length===1)return reply({error:'Autenticação temporariamente indisponível.'},503);return reply({stage:{trace,kind:error.name,reason:['redirect','incomplete','host','unavailable','empty','size'].includes(error.message)?error.message:'read'},error:'O TikTok não disponibilizou dados suficientes neste link público. Nenhuma geração foi solicitada.'},422)}
 finally{clearTimeout(timer)}
}
