// Shared by the Shop reader, server-side quote and the 15s master.
;(function(root){
 'use strict'
 const CTA='CLIQUE NA SACOLINHA AQUI EMBAIXO!'
 const hash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
 const count=s=>s.trim().split(/\s+/).length
 const profiles={
  sport:['Roger','Pote maior ou preço menor?','Antes de escolher a creatina, olha isso!','Pote maior é sempre melhor negócio?','Divida o preço pelo peso em gramas.','Assim você compara o custo da mesma quantidade.','Se é essa a versão que você quer, escolha a sua!'],
  tech:['Charlie','Vai funcionar no seu aparelho?','Antes de trocar de aparelho, confere isso!','Já checou a versão que você precisa?','Compare a versão com o que seu aparelho aceita.','É assim que você evita levar o modelo errado.','Bateu com o seu? Escolha essa versão!'],
  fashion:['Jessica','Vai vestir do jeito que você gosta?','Tá em dúvida entre dois tamanhos?','E se o tamanho mudar de uma marca pra outra?','Compare as medidas com uma peça sua que veste bem.','Você escolhe pelo caimento que gosta, além da letra da etiqueta.','Achou seu tamanho? Escolha a sua peça!'],
  beauty:['Sarah','Qual versão vai pra sua nécessaire?','Tá comparando dois tamanhos?','Vai levar na bolsa ou deixar em casa?','Compare o volume com o que você já usa.','Assim você escolhe a quantidade que cabe na sua rotina.','Se é o tamanho que procura, escolha o seu!'],
  home:['Laura','Cabe onde você quer usar?','Já mediu o espaço aí na sua casa?','Antes de comprar pra casa, olha isso!','Meça o espaço que você tem antes de escolher.','Compare essas medidas com as da ficha do anúncio.','Se couber no seu espaço, escolha o seu!'],
  tools:['Brian','Vai servir no seu projeto?','Já conferiu a versão da ferramenta?','Antes de levar pra bancada, confira isso!','Confira o que o seu projeto exige e veja a versão no anúncio.','É esse detalhe que evita comprar a ferramenta errada.','Se é a versão certa, escolha a sua!'],
  generic:['Aria','Qual versão vale a pena levar?','Tá em dúvida entre duas opções?','Antes de escolher, confere esse detalhe!','Compare esse detalhe com o que você precisa no dia a dia.','Veja se é a mesma versão que você quer levar.','Se é a que você procura, escolha a sua!']
 }
 function voice(theme,text){
  const [name]=(profiles[theme==='appliance'?'home':theme]||profiles.generic)
  const energy=['sport','tech','tools'].includes(theme)
  const words=count(text)
  const speed=Number(Math.min(1.20,1.15+Math.max(0,words-46)*.005+Math.max(0,text.length/words-5)*.01+(energy?.03:0)).toFixed(2))
  return {voice:name,language_code:'pt',timestamps:true,stability:energy?.26:.34,style:energy?.68:.54,similarity_boost:.8,speed}
 }
 function sell(d,input,opts={}){
  const base=d.scriptFor(input,15,{...opts,platform:'tiktok',tiktokShop:true,legacy:true})
  const title=input.title.trim(), f=d.adFacts(input,base.fatos.name,d.classify(input)), seed=hash((opts.seed??title)+'|'+(opts.variant||0))
  const domain=base.dominio, theme=domain==='appliance'?'home':d.themeOf(domain)
  const raw=[title,input.description||''].join(' ')
  const source=raw.toLowerCase()
  let name=(f.name||title).replace(/\b(\d+)\s*(g|ml|kg|cm|v|w)\b/gi,'').replace(/\s+/g,' ').trim()
  if(!name||name.length>84||/[!?]|cupom|desconto|frete gr[aá]tis|estoque|avaliaç|vendidos|garantido|sacolinha|oferta|% off/i.test(name)||d.claimIssues(name).length)throw Error('Nome comercial ambíguo. Revise os dados do produto.')
  const powder=/\bem p[oó](?![a-z])/i.test(source)
  if(f.material)name=name.replace(new RegExp('(?:100% )?'+f.material+'$','i'),'').trim()
  const qty=f.qty?.replace(/(\d+) g$/,'$1 gramas').replace(/(\d+) ml$/,'$1 mililitros')
  let fact=[qty,f.material,...f.spec].filter(x=>x&&!name.toLowerCase().includes(x.toLowerCase())).slice(0,2).join(' e ')
  let p=[...(profiles[theme]||profiles.generic)]
  if(domain==='supplement'&&qty?.endsWith(' gramas')){
   p=[...profiles.sport]
   if(!/creatina/i.test(source))p[2]='Antes de escolher seu suplemento, olha isso!'
   fact=qty+(f.comp?' de '+f.comp:'')+(powder?' em pó':'')
   p[4]='Divide o preço por '+qty.split(' ')[0]+'.'
   p[5]='Agora, compara o custo por grama com o do outro pote.'
   p[6]='Vale pra você? Leva a sua!'
  }else if(domain==='tools'&&f.spec.some(s=>/\d\s?v$/i.test(s))){
   p[4]='Confira a tensão indicada no equipamento e na ficha do anúncio.'
   p[5]='Não confunda a tensão da bateria com a da tomada.'
  }else if(domain==='audio'&&/bluetooth/i.test(source)){
   p[4]='Confira se o seu celular aceita essa versão do Bluetooth.'
   p[5]='É a conexão que importa na hora de parear os dois.'
  }else if(domain==='appliance'&&qty){
   p=[...profiles.home];p[4]='Compare a capacidade com a do recipiente que você usa hoje.'
   p[5]='E confira as medidas antes de reservar um lugar na bancada.'
  }else if(domain==='cleaning'&&f.servings){
   p=[...profiles.generic];fact=[qty,f.servings].filter(Boolean).join(' para ')
   p[4]='Divida o preço pela quantidade de lavagens indicada.'
   p[5]='Compare o custo por lavagem usando a mesma dosagem do rótulo.'
  }else if(theme==='sport'||theme==='beauty'&&!qty||domain==='audio'||['bags','jewelry','eyewear'].includes(domain))p=[...profiles.generic]
  if(!fact)throw Error('Falta uma característica verificável do anúncio. Nenhuma geração autorizada.')
  const hooks=p.slice(1,4).filter((_,i)=>!opts.usedHooks?.includes(domain+'-sales-'+i))
  const hook=hooks[seed%hooks.length]||p[1]
  const intro=domain==='supplement'?'Faz a conta comigo! '+name+'.':'Olha aqui: '+name+'!'
  const proof=domain==='supplement'?'São '+fact+'.':f.material&&!qty&&!f.spec.length?'O material indicado é '+fact+'.':'Nesta versão, você tem '+fact+'.'
  const close=domain==='supplement'?'Valeu? Leva a sua!':'É pra você? Escolha agora!'
  const options=[[hook,intro,proof,p[4],p[5],close,CTA],[hook,intro,proof,p[4],p[5],p[6],CTA],[hook,intro,proof,p[4],p[5],'Decidiu? Então escolha agora!',CTA],[hook,intro,proof,p[4],p[5],CTA],[hook,intro,proof,p[4],p[6],CTA]]
  const candidates=options.map(lines=>{
   const text=lines.join(' '),words=count(text),tts=voice(theme,text)
   // Conservative estimate. The actual waveform is checked before the first image.
   const syllables=(text.match(/[aeiouáéíóúâêôãõü]+/gi)||[]).length
   const duration=(.104*words+.129*syllables+.08*lines.length+.32*(text.match(/\d+/g)||[]).length)/tts.speed
   return {lines,text,words,tts,duration,score:Math.abs(50-words)+Math.max(0,270-text.length)/10}
  }).filter(x=>x.words>=40&&x.words<=55&&x.text.length<=320&&x.duration<=14.9&&!d.claimIssues(x.text).length)
  const pick=candidates.sort((a,b)=>a.score-b.score)[0]
  if(!pick)throw Error('Roteiro sem argumento suficiente ou longo demais para dicção clara.')
  const {text,words,tts,lines,duration}=pick
  return {...base,text,lines,palavras:words,caracteres:text.length,faixa:{min:48,max:55,alvo:50},faixaCaracteres:{min:270,max:320},gancho:{id:domain+'-sales-'+(p.indexOf(hook)-1),texto:hook},evidence:fact,objection:p[4],theme,tts,duracaoEstimadaS:duration,fonte:'v12',format:d.FORMATS.filter(x=>!x.proof&&![4,10,18].includes(x.id))[seed%12]}
 }
 function validate(script,submitted){
  if(!script.evidence||submitted!==script.text||!submitted.includes(script.objection)||!submitted.includes(script.evidence)||!submitted.endsWith(CTA)||submitted.split(CTA).length!==2||!/^[^.!?]{3,67}[!?]/.test(submitted)||/confira a oferta|toque no produto|saiba mais|só hoje|últimas unidades|resultado garantido/i.test(submitted))throw Error('Roteiro reprovado. Revise gancho, argumentos e CTA.')
 }
 root.NX12={CTA,sell,validate,voice,hash}
})(globalThis)
