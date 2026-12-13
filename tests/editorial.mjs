import assert from 'node:assert/strict'
import {titles,pace,sportsCut} from '../worker/editorial.mjs'
import '../nexora-score.js'
import director from '../nexora-director.js'
const shots=sportsCut({push:1,sprint:2,profile:3,track:4,macro:5,powder:6,bag:7,water:8,stage:9})
assert.equal(shots.length,18)
let body=0
shots.forEach((s,i)=>{
 if(s.clip<=3)body+=s.until-(shots[i-1]?.until||0)
 assert.ok(s.end>s.start&&s.end<=1)
 for(const p of shots.slice(0,i))if(p.clip===s.clip)assert.ok(p.end<=s.start)
})
assert.ok(body>=2.25&&body<=3.75)
assert.equal(shots.at(-1).until,15)
const caps=[{start:0,end:1.4,text:'Hora de treinar agora',times:[0,.2,.6,.99]},{start:1,end:2,text:'{test}'}]
const lines=titles(caps,15).split('\n').filter(x=>x.startsWith('Dialogue'))
assert.equal(lines.length,5)
assert.match(lines[4],/0:00:01.40/)
assert.ok(!lines.join('').includes('{TEST}'))
const revised=pace(Array.from({length:9},(_,i)=>({clip:i,start:0,end:1,until:(i+1)*15/9})),15,caps)
assert.equal(revised.at(-1).until,15)
assert.equal(revised.length,17)
const {music,fx}=NexoraScore.score(2,[.4,.8,1.2])
assert.ok(music[0].some(Boolean)&&fx[0].some(Boolean))
const text=director.scriptFor({title:'Creatina Hardcore Integral Médica 300g',description:'Creatina monohidratada em pó'},15,{seed:2}).text
assert.ok(text.length>=230&&text.length<=280)
assert.doesNotMatch(text,/confira a oferta/i)
console.log('OK chapters, timing, stems, script')
