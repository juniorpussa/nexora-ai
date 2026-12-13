const el = id => document.getElementById(id)
async function checked(promise) {
  const {data,error}=await promise
  if(error) throw error
  return data
}
async function account(){
  const sb=window.NexoraSaas?.client()
  if(!sb) throw Error('Entre na sua conta para continuar.')
  const {user}=await checked(sb.auth.getUser())
  return {sb,store:sb.storage.from('nx-private'),uid:user.id}
}
const json = data => new Blob([JSON.stringify(data)],{type:'application/json'})
const path = (uid,row) => uid+'/output/'+row.id+'-'+row.attempts+'.mp4'
export async function enqueue(segments,loaded,audio,captions,seconds,status){
  const {uid,store,sb}=await account()
  const id=crypto.randomUUID(), root=uid+'/input/'+id+'/'
  const files=new Map()
  const scenes=segments.map(s=>{
    const item=loaded[s.clipIdx]
    if(item.type!=='video'||!item.blobUrl.startsWith('blob:')) throw Error('Selecione clipes de vídeo para renderização remota.')
    if(!files.has(item.blobUrl)) files.set(item.blobUrl,files.size)
    const {z0,z1,pan,anchorY,settle,ramp}=s.v5Move || {}
    return {clip:files.get(item.blobUrl),start:s.sliceStart,end:s.sliceEnd,until:s.end,
      move:{z0,z1,pan,anchorY,settle,ramp,hero:s.act?.heroFinal}}
  })
  const upload=(name,blob)=>checked(store.upload(root+name,blob))
  status('Enviando clipes ao servidor. Mantenha a página aberta.')
  const pending=[...files]
  async function send(){
    while(pending.length){
      const [url,clip]=pending.shift()
      await upload(clip+'.mp4',await (await fetch(url)).blob())
    }
  }
  await Promise.all([send(),send()])
  const pcm=new Float32Array(seconds*48000*2)
  if(audio){
    const l=audio.getChannelData(0), r=audio.getChannelData(audio.numberOfChannels-1)
    for(let i=0;i<Math.min(audio.length,pcm.length/2);i++){pcm[2*i]=l[i];pcm[2*i+1]=r[i]}
  }
  await upload('mix.raw',new Blob([pcm],{type:'application/octet-stream'}))
  await upload('plan.json',json({scenes,seconds,captions:captions.map(c=>({start:c.start,end:c.end,text:c.words.map(w=>w.text).join(' ')}))}))
  await checked(sb.from('nx_renders').insert({id}))
  status('Na fila do servidor. Você já pode fechar a página e consultar Minhas exportações.')
  for(let i=0;i<240;i++){
    await new Promise(resolve=>setTimeout(resolve,5000))
    const row=await checked(sb.from('nx_renders').select('*').eq('id',id).single())
    if(row.state==='done') return checked(store.download(path(uid,row)))
    if(row.state==='failed') throw Error('Falha no servidor. Consulte Minhas exportações.')
  }
  throw Error('Renderização ainda na fila. Consulte Minhas exportações.')
}
function button(parent,label,fn){
  const b=document.createElement('button')
  b.type='button'
  b.className='nx-vault-btn'
  b.textContent=label
  parent.append(b)
  b.onclick=()=>action(b,fn)
}
async function action(b,fn){
  b.disabled=true
  try{await fn()}catch(e){alert(e.message)}finally{b.disabled=false}
}
export async function exportsList(){
  const {uid,store,sb}=await account()
  const rows=await checked(sb.from('nx_renders').select('*').order('created_at',{ascending:false}).limit(50))
  const panel=el('nxCloudList')
  panel.replaceChildren('Exportações recentes ('+rows.length+') ')
  for(const row of rows){
    const date=new Date(row.created_at).toLocaleString('pt-BR')
    const state={queued:'na fila',running:'renderizando',failed:'falhou',done:'baixar MP4'}[row.state]
    const line=document.createElement('div')
    panel.append(line)
    if(row.state!=='done') line.textContent=date+' · '+state
    else button(line,date+' · '+state,async()=>{
      const data=await checked(store.createSignedUrl(path(uid,row),120,{download:'NEXORA.mp4'}))
      location.assign(data.signedUrl)
    })
  }
}
export async function library(){
  const {store,uid}=await account()
  const root=uid+'/products/'
  const panel=el('nxCloudList')
  panel.replaceChildren()
  button(panel,'Salvar produto atual',async()=>{
    const data=await window.nxProductSnapshot()
    if(!data) throw Error('Envie uma foto primeiro.')
    const name=(data.name.normalize("NFD").replace(/[^a-zA-Z0-9 _-]/g,"").slice(0,50) || "Produto")+'_'+crypto.randomUUID()+'.json'
    const version=json(data)
    if(version.size>52428800) throw Error('Esta versão ultrapassa 50 MiB. Reduza as imagens antes de salvar.')
    await checked(store.upload(root+name,version))
    await library()
  })
  const list=document.createElement('div')
  panel.append(list)
  for(let offset=0;;offset+=100){
    const rows=await checked(store.list(root,{limit:100,offset,sortBy:{column:'created_at',order:'desc'}}))
    for(const row of rows){
      if(!row.name.endsWith('.json'))continue
      const title=row.name.replace(/_[a-f0-9-]{36}\.json$/i,'').replace(/\.json$/i,'')
      const date=row.created_at ? ' · '+new Date(row.created_at).toLocaleString('pt-BR') : ''
      button(list,title+date,async()=>{
        const file=await checked(store.download(root+row.name))
        const record=JSON.parse(await file.text())
        window.nxRestoreProduct(record)
        panel.replaceChildren('Produto carregado.')
      })
    }
    if(rows.length<100)break
  }
}
