;(()=>{
 const el=id=>document.getElementById(id)
 const button=el('btnNxLinkImport'),input=el('nxLinkInput'),status=el('nxLinkStatus')
 if(!button||!input||!status)return
 const panel=document.createElement('section')
 panel.style.cssText='margin:12px 0;padding:14px;border:1px solid #6455a7;border-radius:14px;background:#11162b;color:#e4eaff;line-height:1.55;font-size:14px'
 status.after(panel)
 const note='NEXORA V12.3 · Importação do TikTok Shop · 15 s · Importação, roteiro e orçamento gratuitos. Geração paga somente para a conta autorizada, após confirmação.'
 panel.textContent=note
 function duration(){
  if(el('minDuration')?.value!=='15')document.querySelector('.nx-dur-pill[data-dur="15"]')?.click()
  if(el('nxServerRender'))el('nxServerRender').checked=true
 }
 if(['#piloto','#entrar','#cadastro'].includes(location.hash)){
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
     data.images.forEach((dataUrl,i)=>gallery.items.push({dataUrl,productId:data.productId,occluded:!!data.reviewed&&i===0,name:'TikTok Shop '+(i+1)}))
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
   if(window.NX_DIRECTOR && data.title){
     const initial=el('selAdPlatformInline')?.value||'tiktok'
     data.platform=NXPlatform.resolve({platform:initial}).id
     const controls=document.createElement('div')
     const plan=document.createElement('div')
     panel.append(controls,plan)
     const select=(label,items)=>{
      const box=document.createElement('label'),field=document.createElement('select')
      box.textContent=label+' '
      box.append(field);controls.append(box)
      for(const [value,name] of items)field.add(new Option(name,value))
      return field
     }
     const platform=select('Canal',Object.values(NXPlatform.profiles).map(p=>[p.id,p.label]))
     platform.value=data.platform
     const goal=select('Objetivo',[['sale','Venda'],['discovery','Descoberta'],['gift','Presente'],['contact','Contato']])
     const destination=select('Destino confirmado',[])
     const campaign=()=>({platform:platform.value,goal:goal.value,destination:destination.value,confirmed:true})
     data.campaign=campaign
     const refresh=()=>{
      data.invalidate?.()
      const voice=el('inlineVoiceScript')
      if(voice)voice.value=''
      try{
       const script=window.NX12.sell(window.NX_DIRECTOR,{title:data.title,description:[data.description,data.specs].filter(Boolean).join('. ')},{...campaign(),seed:data.productId})
       NX12.validate(script,script.text)
       plan.textContent='Roteiro preliminar · '+script.plan.sales.name+' · '+script.palavras+' palavras · '+script.text.length+' caracteres · '+script.text
       if(voice)voice.value=script.text
      }catch(e){plan.textContent=e.message}
     }
     platform.onchange=()=>{
      const p=NXPlatform.profiles[platform.value]
      destination.replaceChildren()
      if(p.id!=='tiktok')destination.add(new Option('Sem recurso específico',''))
      for(const key of p.targets)destination.add(new Option(NXPlatform.routes[key],key))
      refresh()
     }
     goal.onchange=destination.onchange=refresh
     platform.onchange()
     if(data.reviewed){
       const warning=document.createElement('p')
       warning.style.color='#ffce78'
       warning.textContent='Referência conferida · Creatina Hardcore monohidratada em pó, 300 g. Foto 630 × 630 com mão à esquerda e tampa cortada. Usar apenas como referência frontal. Mockup completo pendente de foto integral do anúncio.'
       panel.append(warning)
     }
     try{await window.NXStudio(panel,session.user.id,data)}
     catch(e){const notice=document.createElement('p');notice.textContent=e.message;panel.append(notice)}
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
