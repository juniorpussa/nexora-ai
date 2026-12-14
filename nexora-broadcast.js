// NEXORA V11. Shared timeline. All units in seconds except explicit frame numbers.
;(function(root){
  'use strict'
  const CTA='CLIQUE NA SACOLINHA AQUI EMBAIXO!'
  const normalize=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'')
  const platform=()=>root.document?.getElementById('selAdPlatformInline')?.value||'tiktok'
  function close(text,channel=platform(),goal='shop'){
    const end=root.NXPlatform?root.NXPlatform.resolve({platform:channel}).cta:/^tiktok$/i.test(channel)?CTA:
      channel==='instagram'?(goal==='shop'?'Veja o produto na loja do Instagram!':'Mande uma mensagem no Direct!'):
      channel==='facebook'?(goal==='shop'?'Visite a loja no Facebook!':'Fale com a gente pelo Messenger!'):
      channel==='whatsapp'?'Chame a gente no WhatsApp!':'Escolha o seu agora!'
    const clean=String(text||'').replace(/\s+/g,' ').trim()
    const bad=/\b(?:confira a oferta|toque no produto|confira no tiktok shop|saiba mais|(?:clique|toque|clica|toca|aperte) (?:aqui |agora )?(?:na|no|em|aqui)|(?:garanta|leve|escolha) (?:já |agora )?(?:o seu|a sua|para casa)|visite a loja|mande uma mensagem|fale com a gente|chame (?:a gente|no)|veja o produto na loja|sacolinha)\b/i
    let lines=clean.split(/(?<=[.!?])\s+/)
    const at=lines.findIndex(l=>bad.test(l))
    if(at>=0){
      let before=lines[at].slice(0,lines[at].search(bad)).replace(/[,;: –—-]+$/,'').trim()
      lines=lines.slice(0,at)
      if(before.split(' ').length>=4&&!/\b(?:e|ou|então)$/i.test(before))lines.push(before+'!')
    }
    const body=lines.join(' ').trim()
    return body+(body&&!/[.!?]$/.test(body)?'.':'')+(body?' ':'')+end
  }
  function fitVoice(start,end,seconds,providerRate=1){
    if(![start,end,seconds].every(Number.isFinite)||start<0||end-start<1)throw Error('Duração de voz inválida')
    const trim=Math.max(0,start-.035),offset=.065
    const rate=Math.max(1,(end-trim)/(seconds-.20-offset))
    if(!Number.isFinite(providerRate)||providerRate<1||rate*providerRate>1.200001)throw Error('Locução longa. Encurte uma frase inteira antes de montar. Última palavra preservada.')
    return {trim,offset,rate,end:offset+(end-trim)/rate}
  }
  // Refuse invented timings. Only punctuation and accent differences are ignored.
  function captions(script,chunks,trim,offset,rate,seconds){
    if(!Array.isArray(chunks)||!chunks.length)throw Error('Marcação de palavras ausente')
    const clean=script.trim().split(/\s+/).filter(w=>normalize(w))
    let word=0,prev=0
    const words=[]
    for(const c of chunks){
      if(!normalize(c.text))continue
      const [a,b]=c.timestamp||[]
      if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||a<prev-.05||/\S\s+\S/.test(c.text.trim()))throw Error('Marcas de voz inválidas')
      const start=Math.max(0,offset+(a-trim)/rate),end=offset+(b-trim)/rate
      if(end>seconds+.01||normalize(c.text)!==normalize(clean[word]||''))throw Error('O texto e a locução divergem. Revise o alinhamento antes de exportar.')
      words.push({text:clean[word++],start,end:Math.min(seconds,end)})
      prev=b
    }
    if(word!==clean.length||!words.length)throw Error('Locução incompleta')
    const blocks=[]
    for(let i=0;i<words.length;){
      // Keep sentence boundaries, especially the spoken CTA, out of adjacent captions.
      let n=words.length-i
      for(let j=i+1;j<words.length-1;j++){
        if(/[.!?]$/.test(words[j].text)&&words.length-j>2){n=j-i+1;break}
      }
      let size=n===4?2:Math.min(3,n)
      while(size>2&&words.slice(i,i+size).map(w=>w.text).join(' ').length>29)size--
      if(n-size===1&&size===3)size=2
      const g=words.slice(i,i+size)
      blocks.push({start:g[0].start,end:Math.min(g.at(-1).end+.07,words[i+size]?.start??seconds),words:g})
      i+=size
    }
    return blocks
  }
  // Cut to non-overlapping portions, never count a crop as another source.
  const edits=[0,2,1,4,3,6,5,2,7,1,4,3,6,5,2,7,4,1,6,3,8]
  const frames=[12,30,42,66,84,102,120,138,156,174,198,216,234,252,270,288,312,330,348,375,450]
  function direct(items){
    const groups=Array.from({length:9},(_,i)=>items.filter(s=>s.cutIdx===i))
    if(groups.some(g=>!g.length))throw Error('Faltam clipes para a montagem de 15 segundos')
    const used=Array(9).fill(0)
    return edits.map((id,i)=>{
      const k=used[id]++,g=groups[id],src=g[k%g.length]
      const product=id===0||id%2===1||id===8
      const macro=product&&[3,7].includes(id)
      const hero=id===8
      const act={...src.act,v5Kind:hero?"b3":id===0?"b1":product?"bp":"b2",product,heroFinal:hero,key:'tv'+i,sfxKind:[1,0,2,4,3,5,6,7][i%8]}
      const span=hero?[.31,.97]:id===0?[.69,.96]:[[.025,.315],[.347,.64],[.67,.966]][k]
      const mv={...src.v5Move,macro,settle:hero,pan:(i%2?1:-1)*(product?19:13),anchorY:.48,
        z0:macro?1.035:product?(i%2?1.075:1.035):(i%3?1.04:1.12),
        z1:macro?1.14:product?(i%2?1.035:1.075):(i%3?1.12:1.04),
        ramp:!product&&k===1}
      if(product&&!hero&&id!==0)act.bpMove=macro?'macro':'orbit'
      return {...src,act,v5Move:mv,sliceStart:span[0],sliceEnd:span[1],nxDur:(frames[i]-(frames[i-1]||0))/30,tv11:true}
    })
  }
  function align(segments,blocks,beats){
    const words=blocks.flatMap(b=>b.words).filter(w=>normalize(w.text).length>4)
    let start=0
    return segments.map((s,i)=>{
      const target=frames[i],lo=Math.max(start+12,target-2),hi=Math.min(target+2,(frames[i+1]||999)-12)
      const near=xs=>xs.map(t=>Math.round(t*30)).filter(f=>f>=lo&&f<=hi).sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]
      const end=i>=19?target:(near(words.map(w=>w.start))??near(beats||[])??target)
      const result={...s,tv11:true,start:start/30,end:end/30,dur:(end-start)/30}
      start=end
      return result
    })
  }
  function draw(ctx,w,h,blocks,t,accent='#FFDA63'){
    const block=blocks.find(b=>t>=b.start&&t<b.end)
    if(!block)return
    ctx.save()
    ctx.scale(w/1080,h/1920)
    ctx.font='700 42px "Inter", Arial, sans-serif'
    const label=block.words.map(x=>x.text.toUpperCase())
    const width=label.reduce((sum,str)=>sum+ctx.measureText(str).width+12,0)
    ctx.translate(508,(block.y||1460)+9*Math.max(0,1-(t-block.start)/.08))
    ctx.scale(Math.min(1,746/width),1)
    ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.shadowOffsetY=2
    let x=-width/2
    label.forEach((str,i)=>{
      const word=block.words[i],active=t>=word.start&&t<word.end
      ctx.font='700 '+(active?42:36)+'px "Inter", Arial, sans-serif'
      ctx.fillStyle=active?(block.accent?"#"+block.accent:accent):'white'
      ctx.fillText(str,x,0)
      ctx.font='700 42px "Inter", Arial, sans-serif'
      x+=ctx.measureText(str).width+12
    })
    ctx.restore()
  }
  function reference(src,photos=[]){
    const current=photos.find(p=>p.dataUrl===src)
    if(!current?.occluded)return src
    const other=photos.find(p=>p.productId&&p.productId===current.productId&&p.verifiedFull===true&&!p.occluded&&p.dataUrl&&p.dataUrl!==src)
    if(!other)throw Error('Foto parcial. Falta uma referência integral verificada do mesmo produto.')
    return other.dataUrl
  }
  function nativeWords(alignment){
    if(!alignment)return null
    if(Array.isArray(alignment)){
      if(!alignment.length||!alignment.every(x=>Array.isArray(x?.characters)))return null
      alignment=Object.fromEntries(['characters','character_start_times_seconds','character_end_times_seconds'].map(k=>[k,alignment.flatMap(x=>x[k])]))
    }
    const {characters,character_start_times_seconds:starts,character_end_times_seconds:ends}=alignment
    if(!Array.isArray(characters)||characters.length!==starts?.length||characters.length!==ends?.length)return null
    const out=[]
    let word
    for(const [i,ch] of characters.entries()){
      if(!Number.isFinite(starts[i])||!Number.isFinite(ends[i]))return null
      if(/\s/.test(ch)){word=null;continue}
      if(!word){word={text:'',timestamp:[starts[i],ends[i]]};out.push(word)}
      word.text+=ch
      word.timestamp[1]=ends[i]
    }
    return out.length?out:null
  }
  root.NX11={reference,nativeWords,close,platform,CTA,fitVoice,captions,direct,align,draw}
})(globalThis)
