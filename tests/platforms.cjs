const assert=require('node:assert/strict')
global.fetch=()=>{throw Error('offline')}
const d=require('../nexora-director.js')
require('../nexora-sales.js')
require('../nexora-shots.js')
const examples=['Mochila 30 litros','Furadeira 12 V','Vestido Aurora 100% algodão','Perfume 50 ml','Notebook 512 GB','Coleira 30 cm','Creatina 300 g']
const modes=new Set()
let count=0
for(const p of Object.values(NXPlatform.profiles)){
 const target=p.targets[0]||''
 for(const title of examples){
  const s=d.scriptFor({title},15,{platform:p.id,destination:target,confirmed:true})
  NX12.validate(s,s.text)
  modes.add(s.plan.sales.id)
  const ch=s.plan.channel
  assert.equal(ch.id,p.id)
  assert.equal(ch.cta,NXPlatform.routes[target]||'ESCOLHA O SEU AGORA!')
  assert.equal(s.text.includes('SACOLINHA'),p.id==='tiktok')
  assert.ok(s.text.endsWith(ch.cta))
  const shots=NXShots.storyboard(d,s)
  const words=s.text.split(' ').map((text,i)=>({text,start:14.7*i/s.palavras}))
  const cuts=NXShots.edit(shots,[{words}],[])
  assert.equal(cuts.length,shots.length)
  assert.equal(cuts.at(-1).end,15)
  assert.ok(cuts.every((x,i)=>x.channel.id===p.id&&(!i||x.start===cuts[i-1].end)&&Number.isInteger(x.act.sfxKind)))
  assert.ok(new Set(cuts.map(x=>x.act.sfxKind)).size>=cuts.length-1)
  count++
 }
 if(p.id!=='tiktok')assert.ok(!NXPlatform.resolve({platform:p.id}).cta.includes('LINK'))
 if(target&&target!=='shop')assert.throws(()=>NXPlatform.resolve({platform:p.id,destination:target}))
}
assert.throws(()=>NXPlatform.resolve({platform:'instagram',destination:'shop',confirmed:true}))
assert.equal(NXPlatform.resolve({platform:'new'}).id,'universal')
const product={title:'Mochila 30 litros'}
for(const id of [1,4,6,7,10]){
 const r={strategy:id,productId:'item',approved:true,rights:true,platform:'instagram',source:'https://example.org/review',expires:Date.now()+60000,beforeAfterAllowed:true,testReport:true,text:'Ficha revisada pela loja'}
 for(const valid of [true,false]){
  const s=NX12.sell(d,product,{platform:'instagram',seed:'item',records:[{...r,rights:valid}]})
  assert.equal(s.text.includes(r.text),valid)
  assert.equal(s.plan.sales.proof,valid)
  if(valid){assert.equal(s.plan.sales.id,id);modes.add(id)}
 }
}
modes.add(NX12.sell(d,product,{goal:'gift'}).plan.sales.id)
assert.equal(modes.size,10)
console.log('OK',count,'platform/product pairs;',modes.size,'strategies')
let last=0
for(const seconds of [10,15,20,30]){
 const s=d.scriptFor(product,seconds,{campaign:true,platform:'instagram-stories',confirmed:true,destination:'sticker'})
 NX12.validate(s,s.text)
 assert.ok(s.caracteres>last&&s.caracteres<=s.faixaCaracteres.max)
 last=s.caracteres
}
