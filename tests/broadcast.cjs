const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs')
const read=f=>fs.readFileSync(f,'utf8')
  const el = () => ({ style: {}, dataset: {}, appendChild() {}, addEventListener() {}, querySelector: () => el(), insertBefore() {}, setAttribute() {}, value: "" });
  const win = { localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, addEventListener() {} };
  const doc = { readyState: "complete", getElementById: () => null, createElement: () => el(), body: el(), addEventListener() {}, querySelector: () => null };
  win.window = win; win.document = doc;
  const ctx = vm.createContext(Object.assign(win, { document: doc, console, setTimeout:()=>0, clearTimeout, setInterval:()=>0, clearInterval, Date, Math, JSON, Object, Array, String, Number, Promise, URL, Uint8Array, Float32Array, Error, RegExp, Event: function () {}, navigator: {} }));
for(const f of ['nexora-broadcast.js','nexora-director.js','nexora-v5-commercial.js'])vm.runInContext(read(f),ctx)
const v=ctx.NX_V5,b=ctx.NX11,d=ctx.NX_DIRECTOR
const items=v.items(15,Array.from({length:9},(_,i)=>'local'+i),[])
assert.equal(items.length,21)
assert.equal(v.productShare(items,15).seconds,9)
assert.equal(v.gatePreGeracao(15).bloqueios.length,0)
assert.equal(new Set(items.map(x=>x.cutIdx)).size,9)
for(const [i,s] of items.entries()){
 assert.notEqual(s.cutIdx,items[i-1]?.cutIdx)
 for(const p of items.slice(0,i))if(p.cutIdx===s.cutIdx)assert.ok(p.sliceEnd<=s.sliceStart)
}
const chunks=b.CTA.split(' ').map((text,i)=>({text,timestamp:[i*.4,i*.4+.35]}))
const blocks=b.captions(b.CTA,chunks,0,0,1,15)
assert.ok(blocks.every(g=>g.words.length>=2&&g.words.length<=4))
assert.equal(blocks.at(-1).words.at(-1).start,1.6)
assert.throws(()=>b.captions(b.CTA,chunks.slice(1),0,0,1,15))
assert.throws(()=>b.captions(b.CTA,null,0,0,1,15))
assert.equal(b.nativeWords({characters:['a',' ','b'],character_start_times_seconds:[0,.1,.2],character_end_times_seconds:[.1,.2,.3]})[1].timestamp[0],.2)
const plan=b.align(items,blocks,[.4,1,1.4])
assert.equal(plan.at(-1).start,12.5)
assert.equal(plan.at(-1).end,15)
assert.ok(plan.every(x=>x.dur>=.4))
assert.ok(b.fitVoice(.1,15,15,1.12).end<=14.81)
assert.throws(()=>b.fitVoice(0,16,15,1.12))
assert.equal(b.close('Vamos! Confira a oferta. Saiba mais.'),'Vamos! '+b.CTA)
assert.equal(b.close(b.close('Vamos!')),'Vamos! '+b.CTA)
assert.match(b.close('Vamos!','instagram','messages'),/Direct!$/)
assert.match(b.close('Vamos!','facebook','messages'),/Messenger!$/)
assert.equal(d.claimIssues('procura').length,0)
assert.ok(d.claimIssues('cura').length)
const refs=[{dataUrl:'a',productId:'X',occluded:true},{dataUrl:'b',productId:'Y',verifiedFull:true}]
assert.throws(()=>b.reference('a',refs))
assert.equal(b.reference('a',refs.concat({dataUrl:'c',productId:'X',verifiedFull:true})),'c')
for(const {name:title} of d.NICHES){
 const t=d.scriptFor({title},15,{seed:1}).text
 assert.ok(t.endsWith(b.CTA),title)
 assert.equal(t.split(b.CTA).length,2)
 assert.doesNotMatch(t,/confira a oferta|toque no produto|saiba mais/i)
}
console.log('OK',d.NICHES.length,'nichos, CTA, referências, voz, tempos e planos')
const sport=d.scriptFor({title:'Creatina Integral Medica 300g'},15,{seed:'1738868781101254444'})
assert.ok(sport.text.length>=230&&sport.text.length<=280&&sport.palavras>=40&&sport.palavras<=48)
assert.ok(sport.text.endsWith(b.CTA)&&b.close(sport.text)===sport.text)
assert.ok((sport.text.match(/rotina/gi)||[]).length<2)
assert.doesNotMatch(sport.text,/^Já escolheu\?|monohidratada|ganhe massa/i)
const native=[{characters:['O','i','!',' ','V','á'],character_start_times_seconds:[0,.1,.2,.3,.4,.5],character_end_times_seconds:[.1,.2,.3,.4,.5,.6]}]
assert.equal(b.nativeWords(native)[1].text,'Vá')
const final='Não deixe pra depois! '+b.CTA
const cues=b.captions(final,final.split(' ').map((text,i)=>({text,timestamp:[i*.3,i*.3+.25]})),0,0,1,15)
assert.equal(cues.slice(-2).flatMap(c=>c.words.map(w=>w.text)).join(' '),b.CTA)
