if(typeof module!=="undefined"&&module.exports&&!globalThis.NXPlatform)require("./worker/platform.js")
// Shared by the Shop reader, server-side quote and the 15s master.
;(function(root){
 'use strict'
 const CTA='CLIQUE NA SACOLINHA AQUI EMBAIXO!'
 const hash=s=>Array.from(String(s)).reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
 const count=s=>s.trim().split(/\s+/).length
 // Purchase contexts are creative hypotheses, never claims about a buyer.
 const contexts={
  supplement:['quem compara suplementos','comparar o custo da mesma quantidade','Qual tamanho compensa mais?','balança de cozinha','organiza a bancada de preparo'],
  activewear:['quem treina','escolher a roupa pelo ajuste','Vai treinar com que tipo de roupa?','fita métrica','faz alongamento no vestiário'],
  apparel:['quem monta o próprio look','acertar o caimento','Vai vestir como você gosta?','cabide','combina peças no espelho'],
  swim:['quem vai à praia','escolher o ajuste para a praia','Já escolheu o look de praia?','toalha','prepara a bolsa de praia'],
  watch:['quem usa relógio','conferir a proporção no pulso','Vai ficar grande no pulso?','fita métrica','mede o contorno do pulso'],
  fragrance:['quem escolhe uma fragrância','decidir o volume para a rotina','Pra levar ou deixar na penteadeira?','fita olfativa','organiza a penteadeira'],
  beauty:['quem cuida da beleza','montar o nécessaire','O que vai no seu nécessaire?','espelho','prepara o espaço diante do espelho'],
  tech:['quem equipa a rotina digital','conferir a configuração','Essa versão combina com seu equipamento?','cabo sem marca','organiza uma estação digital'],
  audio:['quem escolhe equipamento de áudio','conferir a conexão','Vai conectar no seu aparelho?','celular sem marca','confere as conexões na mesa de som'],
  footwear:['quem procura calçados','conferir a medida dos pés','Já mediu o pé antes de escolher?','régua','mede o comprimento do pé'],
  bags:['quem carrega itens pessoais','acomodar o que precisa levar','Cabe tudo que você leva?','caderno','separa os itens para sair'],
  jewelry:['quem escolhe acessórios','combinar o acabamento com o look','Qual detalhe falta no seu look?','estojo de veludo','combina acessórios diante do espelho'],
  eyewear:['quem procura óculos','conferir a largura da armação','Como escolher a largura da armação?','estojo','mede a própria armação'],
  food:['quem faz compras de mercado','planejar a quantidade da compra','Quanto levar pra sua mesa?','prato','arruma a mesa para servir'],
  coffee:['quem prepara bebidas','planejar o preparo','Como você prepara sua bebida?','xícara','prepara a mesa do café'],
  appliance:['quem cozinha','planejar espaço na cozinha','Cabe na sua bancada?','trena','mede a bancada da cozinha'],
  tools:['quem trabalha em projetos','escolher a especificação do projeto','Serve pro seu projeto?','esquadro','marca uma medida na bancada'],
  kids:['adultos responsáveis','conferir a faixa etária indicada','Já conferiu a idade indicada?','caixa organizadora','prepara a mesa de atividades'],
  baby:['adultos cuidadores','escolher a versão para a rotina do bebê','Qual versão levar pro bebê?','bolsa de passeio','organiza o quarto do bebê'],
  cleaning:['quem cuida da casa','planejar a limpeza','O que você vai limpar?','pano','organiza os itens de limpeza'],
  auto:['quem cuida do veículo','verificar a aplicação no veículo','Serve no seu veículo?','chave do carro','confere o manual com carro estacionado'],
  home:['quem organiza a casa','planejar o ambiente','Onde vai ficar na sua casa?','trena','mede o espaço da sala'],
  pet:['tutores de animais','escolher conforme o porte do pet','Qual é o porte do seu pet?','guia de passeio','organiza o cantinho do pet'],
  fitness_eq:['quem monta um espaço de treino','planejar o treino','Onde você vai treinar?','toalha de treino','aquece os braços antes do treino'],
  outdoor:['quem planeja passeios','organizar o passeio','Já planejou o que levar?','mapa sem texto','organiza a saída ao ar livre'],
  health:['adultos que planejam o autocuidado','conferir o uso indicado','Já conferiu a indicação de uso?','manual sem texto legível','prepara um ambiente tranquilo'],
  office:['quem organiza a mesa','montar o espaço de trabalho','O que falta na sua mesa?','pasta','organiza a mesa para trabalhar'],
  garden:['quem cultiva plantas','planejar os cuidados no jardim','Qual é a tarefa no jardim?','regador','organiza a bancada de jardinagem'],
  music:['quem toca um instrumento','preparar o ensaio','O que falta pro ensaio?','estante de partituras','prepara a sala de ensaio'],
  generic:['quem compara modelos','distinguir as versões','Qual versão faz sentido pra você?','amostra de referência','organiza uma mesa de comparação']
 }
 function strategy(d,domain,cls,seed,opts){
  const spec=d.DOMAINS[domain]||d.DOMAINS.generic
  const [audience,need,question,prop,demo]=contexts[domain]||contexts.generic
  const eligible=d.FORMATS.filter(f=>!f.proof&&f.id!==4&&!f.blk.some(tag=>spec.tags.includes(tag)))
  const rank=f=>spec.tags.reduce((n,t)=>n+(f.w[t]||0),0)
  const matrix=eligible.sort((a,b)=>rank(b)-rank(a)).slice(0,12)
  if(matrix.length<12)throw Error('Matriz insuficiente para a categoria.')
  const format=matrix[opts.variant==null?seed%3:Math.abs(Math.trunc(opts.variant))%12]
  const [low,high]=spec.music.bpm
  const bpm=Math.round(low+(high-low)*(.55+.45*(seed%11)/10))
  return {domain,niche:cls.niche?.name||spec.name,audience,need,question,prop,demo,format,seed,bpm,
   delivery:spec.voice,matrix:matrix.map(x=>x.id),sound:spec.music.style}
 }

 const voices={sport:'Chris',tech:'Charlie',fashion:'Jessica',beauty:'Sarah',home:'Laura',tools:'Brian',auto:'Eric',outdoor:'George',kids:'Matilda',luxury:'Daniel',food:'Alice',pet:'Lily',generic:'Aria'}
 function voice(theme,text){
  const name=voices[theme]||voices.generic
  const energy=['sport','tech','tools'].includes(theme)
  const words=count(text)
  const speed=Number(Math.min(1.20,1.15+Math.max(0,words-46)*.005+Math.max(0,text.length/words-5)*.01+(energy?.03:0)).toFixed(2))
  return {voice:name,language_code:'pt',timestamps:true,stability:energy?.22:.29,style:energy?.76:.61,similarity_boost:.8,speed}
 }
 const strategies=['Oportunidade única','Quebra de objeção','Solução de um problema','Antes e depois','Curiosidade e descoberta','Review sincero','Prova social','Comparativo direto','Presente perfeito','Demonstração e teste de resistência']
 // Only the server's approved records may supply proof. Never use a review as first-person testimony.
 function pitch(d,plan,opts,p,fact){
  const channel=plan.channel
  const sensitive=['baby','kids','health','supplement'].includes(plan.domain)
  const proofs=(Array.isArray(opts.records)?opts.records:[]).filter(r=>r&&r.productId===opts.seed&&r.approved===true&&r.rights===true&&
    r.platform===channel.id&&/^https:\/\//.test(r.source)&&typeof r.text==='string'&&r.text.length>=6&&r.text.length<=60&&
    !/[!?{}<>]|sacolinha|clique|garantido|confira a oferta|eu usei|últimas unidades/i.test(r.text)&&!d.claimIssues(r.text).length&&
    Number.isFinite(r.expires)&&r.expires>Date.now()&&(!sensitive||r.categoryReviewed===true))
  const mode=channel.goal==='gift'?9:channel.goal==='discovery'?5:channel.goal==='contact'?2:
    /medid|voltagem|tensão|bluetooth/i.test(p[4])?2:/divid/i.test(p[4])?8:channel.strategy
  const templates={
   1:['Quer aproveitar esta condição?', 'Condição anunciada'],
   4:['O que mudou de verdade?', 'Comparação documentada'],
   6:['Quer saber o que avaliaram?', 'Trecho da avaliação'],
   7:['O que dizem os compradores?', 'Dados da loja'],
   10:['Como foi o teste?', 'Resultado do teste']
  }
  const record=proofs.find(r=>Number.isInteger(r.strategy)&&Object.hasOwn(templates,r.strategy)&&
   (r.strategy!==4||r.beforeAfterAllowed===true)&&(r.strategy!==10||r.testReport===true))
  let id=record?.strategy||mode
  if(!record&&/medid|material|capacidade/i.test(fact+' '+p[4])&&channel.goal==='sale'&&channel.id==='ecommerce')id=10
  if(record){
   const [hook,prefix]=templates[id]
   p[1]=p[2]=p[3]=hook
   p[4]=prefix+': '+record.text.replace(/[.]$/,'')+'.'
   plan.source=record.source
  }else if(id===9){
   p[1]=p[2]=p[3]='Quer acertar no presente?'
   p[5]='Compare com o que a pessoa já usa antes de escolher.'
  }else if(id===5){
   p[1]='Já reparou nesse detalhe?'
   p[3]='Olha o que muda na escolha!'
  }else if(id===3){
   p[1]=p[2]=p[3]='Como '+plan.need+'?'
  }else if(id===10){
   p[1]=p[2]=p[3]='Veja o que conferir de perto!'
   p[5]='Olhe o detalhe na imagem e confira a ficha antes de escolher.'
  }
  plan.sales={id,name:strategies[id-1],proof:!!record}
 }
 function sell(d,input,opts={}){
  const channel=root.NXPlatform.resolve(opts)
  const seconds=Number(opts.seconds||15),range=root.NXPlatform.range(seconds)
  const ratio=seconds/15
  const CTA=channel.cta
  const base=d.scriptFor(input,15,{...opts,platform:'tiktok',tiktokShop:true,legacy:true})
  const title=input.title.trim(), f=d.adFacts(input,base.fatos.name,d.classify(input)), seed=hash((opts.seed??title)+'|'+(opts.variant||0))
  const domain=base.dominio, theme=domain==='appliance'?'home':d.themeOf(domain)
  const cls=d.classify(input)
  const plan=strategy(d,domain,cls,seed,opts)
  plan.channel=channel
  plan.bpm=Math.max(80,Math.min(166,plan.bpm+channel.tempo))
  const raw=[title,input.description||''].join(' ')
  const source=raw.toLowerCase()
  let name=(f.name||title).replace(/\b(\d+)\s*(g|ml|kg|cm|v|w)\b/gi,'').replace(/\s+/g,' ').trim()
  if(!name||name.length>84||/[!?]|cupom|desconto|frete gr[aá]tis|estoque|avaliaç|vendidos|garantido|sacolinha|oferta|% off/i.test(name)||d.claimIssues(name).length)throw Error('Nome comercial ambíguo. Revise os dados do produto.')
  const powder=/\bem p[oó](?![a-z])/i.test(source)
  if(f.material)name=name.replace(new RegExp('(?:100% )?'+f.material+'$','i'),'').trim()
  const qty=f.qty?.replace(/(\d+) g$/,'$1 gramas').replace(/(\d+) ml$/,'$1 mililitros')
  if(/\b(?:cura|milagros[ao]|garantid[ao]|emagrece|vendas|vendidos|estoque|cupom|desconto|depoimento|gratis|replica|falsificado|vape|cigarro|municao|pistola|medicamento)\b/.test(d.norm(title)))throw Error('Revisão de política necessária antes de gerar.')
  const countPack=source.match(/\b[1-9]\d*\s*(?:unidades|peças|folhas|pares|itens)\b/i)?.[0]
  const extra=source.match(/\b[1-9]\d*\s*(?:gb|tb|mb|metros|anos|meses|páginas|cordas|canais|portas|velocidades|lugares|gavetas)\b/i)?.[0]
  const facts=[countPack,qty,extra,...f.spec,f.material,f.servings].filter(Boolean)
  if(/(?:a partir de|até|menos de|mais de|sem|não inclui|não contém|livre de)\s+\d/i.test(source))throw Error('Confirme se a medida é do produto ou apenas um limite.')
  const factSet=[...new Set(facts)]
  for(const value of factSet)if(name.toLowerCase().endsWith(' '+value.toLowerCase()))name=name.slice(0,-value.length).trim()
  let fact=factSet.slice(0,2).join(' e ')
  if(!fact||!name||/\b(?:sem|não contém|livre de)\s+(?:\w+\s+)?/i.test(source)&&f.material)throw Error('Falta uma característica verificável e inequívoca do anúncio.')
  const unit=!countPack&&!/\b(?:dose|porção|porcao|porções|porcoes)\b/i.test(source)&&['supplement','food','coffee','cleaning','beauty','fragrance','pet'].includes(domain)&&qty?.endsWith(' gramas')&&parseFloat(qty)>0
  let p=['',plan.question,'Quer '+plan.need+'?','Vai escolher só pela foto?',
   'Confira qual modelo você precisa pra '+plan.need+'.','Compare a ficha com a do modelo que você já conhece.','É a versão certa? Escolha agora!']
  if(unit){
   p[1]='Vai pagar mais por menos?'
   p[2]='Qual tamanho compensa mais?'
   p[3]='Vai escolher só pelo peso?'
   fact=qty+(f.comp?' de '+f.comp:'')+(powder?' em pó':'')
   p[4]='Divide o preço por '+qty.split(' ')[0]+'.'
   p[5]='Agora, compara o custo por grama com o da outra opção.'
   p[6]='Vale pra você? Leva a sua!'
  }else if(countPack){
   p[3]='Quanto sai cada unidade?'
   p[4]='Divide o preço pelo número de unidades.'
   p[5]='Compare o custo de cada uma com o do outro pacote.'
  }else if(extra&&/páginas/i.test(extra)){
   p[1]='Quer planejar sua leitura?'
   p[4]='Pense em quantas páginas você costuma ler por dia.'
   p[5]='Divida o total por esse número pra organizar a leitura.'
  }else if(extra&&/cordas/i.test(extra)){
   p[1]='Já escolheu a configuração do instrumento?'
   p[4]='Confira quantas cordas você usa nas músicas que toca.'
   p[5]='Compare com a configuração da versão que está no anúncio.'
  }else if(extra&&/(gb|tb|mb)/i.test(extra)){
   p[1]='É memória ou armazenamento?'
   p[4]='Confira na ficha se o número se refere à memória ou ao armazenamento.'
   p[5]='Compare a mesma especificação nos dois aparelhos.'
  }else if(f.spec.some(x=>/bluetooth/i.test(x))){
   p[4]='Confira se o seu aparelho aceita essa versão do Bluetooth.'
   p[5]='Veja a conexão antes de escolher o que vai parear.'
  }else if(f.spec.some(x=>/\d\s?v$/i.test(x))){
   p[4]='Confira a tensão no manual e na ficha do anúncio.'
   p[5]='Veja a qual componente essa voltagem se refere antes da compra.'
  }else if(f.spec.some(x=>/\d\s*(cm|mm|polegadas)$/i.test(x))){
   p[4]='Confira qual lado foi medido e use a mesma unidade.'
   p[5]='Compare com a medida que você precisa pra '+plan.need+'.'
  }else if(f.spec.some(x=>/\d\s?w$/i.test(x))){
   p[4]='Confira na ficha a que essa potência se refere.'
   p[5]='Compare o valor em watts usando o mesmo critério nos dois modelos.'
  }else if(qty&&/litro/.test(qty)&&['appliance','bags','home'].includes(domain)){
   p[1]='Será que cabe tudo?'
   p[4]='Litros indicam capacidade. Confira também as medidas externas.'
   p[5]='Compare com o espaço que você tem antes de decidir.'
  }else if(f.material){
   p[4]='Veja em qual parte da peça esse material aparece.'
   p[5]='Compare a composição com a de uma peça que você já usa.'
  }else if(qty){
   p[4]='Compare essa quantidade com a que você usa hoje.'
   p[5]='Assim fica mais fácil '+plan.need+' sem escolher só pela foto.'
  }
  pitch(d,plan,opts,p,fact)
  plan.objection=p[4]
  plan.evidence=fact
  const hooks=p.slice(1,4).filter((_,i)=>!opts.usedHooks?.includes(domain+'-sales-'+i))
  const hook=hooks[(opts.variant??(unit?seed:plan.format.id%3))%hooks.length]||p[1]
  const intro=unit?'Faz a conta comigo! '+name+'.':'Olha aqui: '+name+'!'
  const proof=unit?'São '+fact+'.':f.material&&!qty&&!f.spec.length?'O material indicado é '+fact+'.':'Nesta versão, você tem '+fact+'.'
  const close=unit?'Valeu? Leva a sua!':'É pra você? Escolha agora!'
  const options=[[hook,intro,proof,p[4],p[5],close,CTA],[hook,intro,proof,p[4],p[5],p[6],CTA],[hook,intro,proof,p[4],p[5],'Decidiu? Então escolha agora!',CTA],[hook,intro,proof,p[4],p[5],CTA],[hook,intro,proof,p[4],p[6],CTA]]
  options.push([hook,name+'.',proof,p[4],p[5],CTA],[hook,name+'.',proof,p[4],'Confira a ficha e escolha a versão que faz sentido pra você!',CTA])
  if(!unit)options.push([hook,name+'.',proof,p[4],p[5],'Faz sentido? Leve o seu!',CTA],
   [hook,name+'.',proof,p[4],'Olha a ficha e veja se é a versão que você quer levar.',CTA])
  if(!unit)options.push([hook,name+'.',proof,p[4],'Compare com o que você usa hoje e escolha o seu!',CTA])
  // Place the buying question, evidence and decision on distinct speech beats.
  const resolve=unit?'Agora você sabe quanto custa cada grama!':'É o que você procura? Então escolha essa versão!'
  options.unshift([hook,name+'!',proof,p[4],p[5],resolve,CTA],
   [hook,intro,proof,p[4],p[5],'É o que você procura? Aproveite e escolha agora!',CTA])
  const reason=unit?'Assim você compara a mesma quantidade em embalagens diferentes.':'Use essa informação pra '+plan.need+'.'
  options.unshift([hook,intro,proof,p[4],reason,'É o que você quer? Escolha agora!',CTA],
   [hook,name+'!',proof,p[4],p[5],'É essa a versão que você procura? Aproveite e faça sua escolha!',CTA])
  if(!plan.sales.proof)options.unshift(
   [hook,name+'!',proof,p[4],p[5],'Quer ter certeza da escolha? Compare as opções e confira a versão que você quer!',CTA],
   [hook,intro,proof,p[4],p[5],'Qual delas compensa mais? Confira os detalhes e garanta o seu hoje!',CTA])
  if(seconds===10)options.unshift([hook,name+'!',proof,p[4],CTA],[hook,intro,proof,p[4],CTA])
  if(seconds>15){
   const more=options.map(lines=>{
    const added=[plan.question,'Pra '+plan.need+', confira as informações da mesma versão.']
    if(seconds===30)added.push('Anote o que é essencial pra você. Quando comparar as opções, procure esse detalhe na ficha e confira se aparece no modelo que você escolheu.')
    return [...lines.slice(0,-1),...added.filter(v=>!lines.includes(v)),CTA]
   })
   options.unshift(...more)
  }
  const candidates=options.map(lines=>{
   const text=lines.join(' '),words=count(text),tts=voice(theme,text)
   tts.speed=Math.max(1.15,Math.min(1.20,Number((tts.speed+channel.tempo*.002).toFixed(2))))
   // Conservative estimate. The actual waveform is checked before the first image.
   const syllables=(text.match(/[aeiouáéíóúâêôãõü]+/gi)||[]).length
   const duration=(.104*words+.129*syllables+.08*lines.length+.32*(text.match(/\d+/g)||[]).length)/tts.speed
   return {lines,text,words,tts,duration,score:Math.abs(51*ratio-words)+Math.max(0,range.min-text.length)/2}
  }).filter(x=>x.words>=(seconds===15?40:Math.floor(34*ratio))&&x.words<=Math.ceil(55*ratio)&&x.text.length<=range.max&&x.duration<=16.7*ratio&&!d.claimIssues(x.text).length)
  const pick=candidates.sort((a,b)=>a.score-b.score)[0]
  if(!pick)throw Error('Roteiro sem argumento suficiente ou longo demais para dicção clara.')
  const {text,words,tts,lines,duration}=pick
  if(!['sport','tools','tech'].includes(theme)){
   tts.style=Number((.58+.02*(seed%7)).toFixed(2))
   tts.stability=Number((.24+.01*(seed%8)).toFixed(2))
  }
  tts.style=Math.max(.5,Math.min(.82,Number((tts.style+channel.tempo*.006).toFixed(2))))
  return {...base,text,lines,palavras:words,caracteres:text.length,faixa:{min:Math.round(48*ratio),max:Math.round(55*ratio),alvo:Math.round(51*ratio)},faixaCaracteres:range,gancho:{id:domain+'-sales-'+(p.indexOf(hook)-1),texto:hook},evidence:fact,objection:p[4],theme,tts,duracaoEstimadaS:duration,fonte:'v12',format:plan.format,plan}
 }
 function validate(script,submitted){
  const CTA=script.plan.channel.cta
  if(!script.evidence||submitted!==script.text||!submitted.includes(script.objection)||!submitted.includes(script.evidence)||!submitted.endsWith(CTA)||submitted.split(CTA).length!==2||!/^[^.!?]{3,67}[!?]/.test(submitted)||/confira a oferta|toque no produto|saiba mais|só hoje|últimas unidades|resultado garantido/i.test(submitted))throw Error('Roteiro reprovado. Revise gancho, argumentos e CTA.')
 }
 root.NX12={strategies,CTA,sell,validate,voice,hash}
})(globalThis)
