const assert=require('node:assert/strict')
const {inspect}=require('../worker/visual.mjs')
const director=require('../nexora-director.js')
require('../nexora-sales.js')
require('../nexora-shots.js')
const seed='1738868781101254444'
const input={title:'Creatina Hardcore da Integralmédica 300 g',description:'Creatina monohidratada em pó'}
const samples=[input,{title:'Fone Bluetooth Pulse X',description:'Bluetooth 5.3, 30 horas de bateria'},...['Air Fryer 5 L','Vestido Aurora 100% algodão','Sérum Facial 30ml','Furadeira 12 V'].map(title=>({title}))]
const voices=new Set(),themes=new Set()
for(const item of samples){
 const s=director.scriptFor(item,15,{tiktokShop:true,seed})
 NX12.validate(s,s.text)
 assert.equal(s.fonte,'v12')
 assert.ok(s.tts.speed>=1.15&&s.tts.speed<=1.2&&s.tts.timestamps)
 assert.equal(s.tts.language_code,'pt')
 voices.add(s.tts.voice);themes.add(s.theme)
 assert.throws(()=>NX12.validate(s,s.text.replace('CLIQUE','CONFIRA A OFERTA')))
 assert.throws(()=>NX12.validate(s,'Últimas unidades! '+s.text))
 const shots=NXShots.storyboard(director,s)
 assert.equal(new Set(shots.map(x=>x.action)).size,19)
 assert.equal(shots.filter(x=>x.role==='action').length,7)
 assert.throws(()=>NXShots.edit(shots.slice(0,9),[],[]))
 const words=s.text.split(' ').map((text,i)=>({text,start:14.7*i/s.palavras}))
 const segments=NXShots.edit(shots,[{words}],Array.from({length:37},(_,i)=>.4*i))
 assert.equal(segments.at(-1).end,15)
 assert.ok(segments.at(-1).dur>=2&&segments.at(-1).dur<=2.5)
 assert.ok(segments.every(x=>x.sliceEnd<=1&&x.dur>=.399))
 const exposure=segments.filter(x=>x.act.product).reduce((sum,x)=>sum+x.dur,0)
 assert.ok(exposure>=11.25&&exposure<=12.75,exposure)
 if(item===input){
  assert.ok(s.caracteres>=290&&s.caracteres<=330)
  assert.deepEqual(s.faixaCaracteres,{min:310,max:340})
  assert.ok(s.palavras>=48&&s.palavras<=55&&s.caracteres>=270&&s.caracteres<=320)
  console.log(s.text,s.tts,exposure)
 }
}
assert.equal(voices.size,6)
assert.equal(themes.size,6)
assert.throws(()=>NX12.sell(director,{title:'Produto sem dados'}))
const a={id:'a',start:0,end:.4,samples:[[20,85,90,200]]}
assert.ok(inspect([a,{...a,start:.2}]).includes('trecho sobreposto'))
assert.ok(inspect([a,{...a,id:'b',samples:[[21,84,92,199]]}]).includes('quadros semelhantes'))
assert.deepEqual(inspect([a,{...a,id:'b',samples:[[221,11,43,117]]}]),[])
console.log('OK sales, TTS, direction, cuts, similarity, six niches')
