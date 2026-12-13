;(()=>{
 const el=id=>document.getElementById(id)
 const button=el('btnNxLinkImport'),input=el('nxLinkInput'),status=el('nxLinkStatus')
 if(!button||!input||!status)return
 const panel=document.createElement('section')
 panel.style.cssText='margin:12px 0;padding:14px;border:1px solid #6455a7;border-radius:14px;background:#11162b;color:#e4eaff;line-height:1.55;font-size:14px'
 status.after(panel)
 const note='Prévia de 15 s · leitura pública gratuita. Geração paga bloqueada.'
 panel.textContent=note
 function duration(){
  if(el('minDuration')?.value!=='15')document.querySelector('.nx-dur-pill[data-dur="15"]')?.click()
  if(el('nxServerRender'))el('nxServerRender').checked=true
 }
 if(location.hash==='#piloto'){
  addEventListener('load',()=>{duration();input.scrollIntoView({block:'center'})},{once:true})
 }
 let busy=false
 async function prepare(){
  if(busy)return
  const url=input.value.trim()
  if(!url){status.textContent='Cole o link do TikTok Shop.';return}
  const sb=window.NexoraSaas?.client()
  if(!sb||!window.NexoraSaas.userId()){window.NexoraSaas?.openAuthModal('login');return}
  busy=true;button.disabled=true
  panel.textContent=note
  status.textContent='Lendo o anúncio público…'
  try{
   duration()
   const {data:{session}}=await sb.auth.getSession()
   if(!session)throw Error('Faça login para continuar.')
   const r=await fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({url})})
   const data=await r.json()
   if(!r.ok)throw Error(data.error||'Falha ao consultar o anúncio.')
   if(session.user.id!==window.NexoraSaas.userId()||input.value.trim()!==url)return
   window.NX_HARD_RESET_PRODUCT?.()
   const gallery=window.NexoraPrints
   if(gallery){
     data.images.forEach((dataUrl,i)=>gallery.items.push({dataUrl,name:'TikTok Shop '+(i+1)}))
     gallery.render()
   }
   const heading=document.createElement('h3')
   heading.textContent=data.title
   panel.prepend(heading)
   for(const value of [data.description,data.specs].filter(Boolean)){
     const p=document.createElement('p');p.textContent=value;panel.append(p)
   }
   for(const src of data.images){
     const img=new Image()
     img.alt=data.title;img.src=src;img.style.cssText='width:30%;margin:1%;border-radius:12px;object-fit:contain;aspect-ratio:1'
     panel.append(img)
   }
   status.textContent='Anúncio lido via '+data.source+' · '+data.images.length+' foto(s). '+(data.images.length?'Confira a referência.':'Foto indisponível. Geração bloqueada.')
   if(data.productId==='1738868781101254444'&&data.title==='Creatina Integral Medica 300g'){
     const plan=document.createElement('div')
     plan.style.whiteSpace='pre-line'
     plan.textContent=`Roteiro editorial preliminar · 15 s
0–3 s · Atleta adulto ajusta o cadarço e se levanta. Batida crescente.
“Vai treinar? A primeira escolha vem antes da primeira série!”
3–8 s · Travelling até o pote. Corte no movimento da bolsa.
“Creatina Hardcore, da Integral Médica.”
8–11,8 s · Macro frontal e aproximação com paralaxe.
“Creatina monohidratada em pó. Trezentos gramas.”
11,8–15 s · Hero shot com luz lateral e CTA inferior único.
“É a sua escolha? Toque no produto e garanta a sua no TikTok Shop!”

Proposta premium · 9 clipes Kling 3 Pro, 6 mockups e voz ElevenLabs. Sem regenerações automáticas.`
     panel.append(plan)
     const cost=document.createElement('p')
     cost.textContent='Consultando tarifas sem gerar mídia…'
     panel.append(cost)
     fetch('/api/shop?prices',{method:'POST',headers:{Authorization:'Bearer '+session.access_token}})
       .then(r=>r.json()).then(({pilot})=>{
         if(!pilot)throw Error()
         cost.textContent='Estimativa fal.ai em US$ '+pilot.usd.toFixed(2).replace('.',',')+' · recorte e megapixels variáveis. Revisão editorial manual. Sem autorização de gasto.'
       }).catch(()=>{cost.textContent='Orçamento indisponível. Geração bloqueada.'})
     if(el('inlineVoiceScript'))el('inlineVoiceScript').value=Array.from(plan.textContent.matchAll(/“([^”]+)”/g),m=>m[1]).join(' ')
     if(data.reviewed){
       const warning=document.createElement('p')
       warning.style.color='#ffce78'
       warning.textContent='Referência conferida · Creatina Hardcore monohidratada em pó, 300 g. Foto 630 × 630 com mão à esquerda e tampa cortada. Usar apenas como referência frontal. Mockup completo pendente de foto integral do anúncio.'
       panel.append(warning)
     }
   }
   if(el('inlineProductName'))el('inlineProductName').value=data.title
   if(el('productDetailHint'))el('productDetailHint').value=data.description||''
  }catch(e){status.textContent=e.message}
  finally{busy=false;button.disabled=false}
 }
 button.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();prepare()},true)
 input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();prepare()}},true)
 addEventListener('nx-account-change',()=>{panel.textContent=note;status.textContent=''})
})()
