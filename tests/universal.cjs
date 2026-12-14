// Run offline with Node 24. Every registered niche must reach the real editor.
const assert=require('node:assert/strict')
globalThis.fetch=()=>{throw Error('Network is forbidden')}
const d=require('../nexora-director.js')
for(const name of ['sales','shots','score'])require('../nexora-'+name+'.js')
const domains=new Set(),tempos=new Set(),voices=new Set(),openings=new Set(),heroes=new Set(),cuts=new Set()
for(const n of d.NICHES){
 const input={title:n.kw[0]+' Aurora',description:'Caixa com 3 unidades'}
 const s=d.scriptFor(input,15,{tiktokShop:true})
 const plan=s.plan
 assert.equal(plan.domain,n.domain,n.name)
 assert.ok(plan.audience&&plan.need&&plan.demo&&plan.objection&&plan.niche)
 assert.equal(new Set(plan.matrix).size,12)
 for(const id of plan.matrix){
  const f=d.FORMATS.find(x=>x.id===id)
  assert.ok(!f.proof&&!f.blk.some(t=>d.DOMAINS[n.domain].tags.includes(t)))
 }
 NX12.validate(s,s.text)
 assert.ok(s.text.includes('3 unidades')&&s.text.endsWith('CLIQUE NA SACOLINHA AQUI EMBAIXO!'))
 const shots=NXShots.storyboard(d,s)
 assert.equal(new Set(shots.map(x=>x.action)).size,shots.length)
 assert.ok(shots.length>=10&&shots.length<=12)
 assert.ok(shots.some(x=>x.action===plan.demo))
 assert.ok(shots.every(x=>!x.brief.includes('undefined')))
 const words=s.text.split(' ').map((text,i)=>({text,start:i*14.8/s.palavras}))
 const edit=NXShots.edit(shots,[{words}],[])
 assert.equal(edit.length,shots.length)
 assert.equal(edit.at(-1).end,15)
 assert.ok(edit.every(x=>x.dur>=.799&&x.sliceEnd<=1))
 const time=edit.filter(x=>x.act.product).reduce((t,x)=>t+x.dur,0)
 assert.ok(time>=11.25&&time<=12.75)
 const score=NexoraScore.score(1,[],false,s.theme,input.title,plan)
 assert.equal(score.bpm,plan.bpm)
 assert.ok(score.music[0].some(x=>Math.abs(x)>.02))
 domains.add(n.domain);tempos.add(score.bpm);voices.add(s.tts.voice)
 openings.add(shots[0].brief);heroes.add(shots.at(-1).brief);cuts.add(edit.map(x=>x.end).join())
}
assert.ok(domains.size>=25&&tempos.size>=10&&voices.size>=10&&cuts.size>=10&&heroes.size>=80&&openings.size>=80)
for(const title of ['Produto sem ficha','Perfume milagroso 50 ml','Creme cura 30 ml','Produto vendido com desconto 40 g'])assert.throws(()=>NX12.sell(d,{title}))
console.log({niches:d.NICHES.length,domains:domains.size,tempos:tempos.size,voices:voices.size,openings:openings.size,heroes:heroes.size,cuts:cuts.size})
for(const [title,expected] of [
 ['Livro 200 páginas',/ler por dia/],['Violão 6 cordas',/cordas você usa/],
 ['Mochila 30 litros',/capacidade/],['Notebook 512 GB',/armazenamento/],
 ['Luminária 15 W',/potência/],['Coleira 30 cm',/medido/],['Perfume 50 ml',/quantidade/]
]){
 const s=NX12.sell(d,{title})
 assert.match(s.text,expected,title)
 assert.doesNotMatch(s.text,/creatina|treino|academia|suplemento/i)
}
for(const title of ['Mochila 30 litros','Relógio 42 mm','Vestido 100% algodão','Coleira 30 cm']){
 const variations=new Set(),moves=new Set()
 for(let variant=0;variant<12;variant++){
  const s=NX12.sell(d,{title},{variant})
  NX12.validate(s,s.text)
  variations.add(s.format.id)
  moves.add(NXShots.storyboard(d,s)[0].action)
 }
 assert.equal(variations.size,12,title)
 assert.equal(moves.size,12,title)
}
console.log('OK varied evidence and 48 format selections')
