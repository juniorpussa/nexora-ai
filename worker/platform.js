// Shared, closed set of destinations. Never accept CTA text or filter dimensions from a request.
;(function(root){
 const routes={
  shop:'CLIQUE NA SACOLINHA AQUI EMBAIXO!',bio:'ACESSE O LINK NA BIO!',
  whatsapp:'CHAME AGORA NO WHATSAPP!',sticker:'TOQUE NO LINK E GARANTA O SEU!',
  buy:'CLIQUE EM COMPRAR AGORA!',link:'ACESSE O LINK INDICADO!',
  order:'FAÇA SEU PEDIDO AGORA!',checkout:'COMPRE AGORA!',message:'MANDE UMA MENSAGEM AGORA!'
 }
 const rows=[
  ['tiktok','TikTok Shop','shop','vertical',1440,0,'criador, demonstração imediata',8],
  ['tiktok-video','TikTok convencional','bio message','vertical',1430,4,'descoberta em primeira pessoa, câmera móvel',5],
  ['instagram','Instagram Reels','whatsapp bio message','vertical',1410,2,'rotina editorial, luz natural',3],
  ['instagram-stories','Instagram Stories','sticker message whatsapp','vertical',1450,5,'conversa direta, câmera próxima',2],
  ['instagram-ads','Instagram Ads','buy whatsapp link','feed',1480,1,'demonstração objetiva em estúdio',2],
  ['facebook-reels','Facebook Reels','message whatsapp link','vertical',1420,-2,'situação cotidiana e solução prática',3],
  ['facebook','Facebook Ads','buy whatsapp link','feed',1490,-4,'decisão de compra, demonstração frontal',8],
  ['youtube-shorts','YouTube Shorts','link','vertical',1400,3,'revelação rápida, detalhe em macro',5],
  ['youtube-ads','YouTube Ads','link buy','wide',1490,-3,'abertura com produto e argumento central',2],
  ['whatsapp','WhatsApp','order message','vertical',1480,-5,'atendimento pessoal e próximo',2],
  ['ecommerce','E-commerce','checkout','square',1490,-6,'catálogo premium, detalhe da variante',8],
  ['universal','Outras plataformas','','vertical',1420,0,'apresentação clara, linguagem direta',5]
 ]
 const aliases={'tiktok-shop':'tiktok','instagram-reels':'instagram','facebook-ads':'facebook'}
 const sizes={vertical:[1080,1920],feed:[1080,1350],square:[1080,1080],wide:[1920,1080]}
 const profiles=Object.fromEntries(rows.map(([id,label,targets,shape,y,tempo,style,strategy])=>[id,
  {id,label,targets:targets.split(' ').filter(Boolean),shape,y,tempo,style,strategy,size:sizes[shape]}]))
 function resolve(opts={}){
  const key=opts.platform??'tiktok'
  const id=key==='tiktok'&&opts.tiktokShop===false?'tiktok-video':Object.hasOwn(aliases,key)?aliases[key]:key
  const p=Object.hasOwn(profiles,id)?profiles[id]:profiles.universal
  const goal=['sale','gift','contact','discovery'].includes(opts.goal)?opts.goal:'sale'
  const target=opts.destination??(p.id==='tiktok'?'shop':'')
  if(p.id==='tiktok'&&target!=='shop')throw Error('Confirme que a sacolinha está disponível.')
  if(target&&(!p.targets.includes(target)||target!=='shop'&&opts.confirmed!==true))throw Error('Destino incompatível ou não confirmado.')
  if(goal==='contact'&&!['message','whatsapp'].includes(target))throw Error('Confirme o canal de contato.')
  const cta=target?routes[target]:goal==='discovery'?'CONHEÇA OS DETALHES!':'ESCOLHA O SEU AGORA!'
  return {...p,goal,destination:target,cta,ctaWords:cta.split(' ').length}
 }
 function range(seconds){
  if(![10,15,20,30].includes(seconds))throw Error('Duração não suportada')
  return {min:Math.round(310*seconds/15),max:Math.round(340*seconds/15)}
 }
 root.NXPlatform={profiles,routes,resolve,range}
})(globalThis)
