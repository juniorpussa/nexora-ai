'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {align,MODEL}=require('../tools/native-render-asr.cjs');
const {lockKnownCtaSpelling}=require('../nexora-import-10s.js');
const voiceHash='a'.repeat(64);
const words=['Toca','la','bolsa','de','compras','aquí','abajo','y','hazlo','tuyo.'];
const split=['Toca','la','bolsa','de','compras','aquí','abajo','y','haz','lo','tuyo.'];
const make=(script=words.join(' '),raw=split,language='es')=>({
 manifest:{version:2,language,script,music:'none',style:'viral_yellow',asr:MODEL},
 proof:{model:MODEL,voiceSha256:voiceHash,language,duration:10,chunks:raw.map((text,i)=>({text,timestamp:[i*0.3,i*0.3+0.2]}))}
});
const run=f=>align(f.manifest,f.proof,voiceHash,lockKnownCtaSpelling);
const reject=f=>assert.throws(()=>run(f),/NATIVE_ASR_INPUT_INVALID/);
test('real observed Spanish enclitic pattern uses combined actual endpoints only',()=>{
 const f=make(),original=structuredClone(f.proof);
 const result=run(f);
 assert.deepEqual(result.chunks.map(x=>x.text),words);
 assert.deepEqual(result.chunks,[
 ...original.chunks.slice(0,8),{text:'hazlo',timestamp:[original.chunks[8].timestamp[0],original.chunks[9].timestamp[1]]},original.chunks[10]
 ]);
 assert.deepEqual(f.proof,original);
});
test('unsplit Spanish remains identical',()=>{const f=make(words.join(' '),words);assert.deepEqual(run(f).chunks,f.proof.chunks);});
test('approved spelling lock still applies only in context alongside exact split',()=>{
 const f=make();f.proof.chunks[4].text='compra';assert.equal(run(f).chunks[4].text,'compras');
});
test('do not accept different enclitic',()=>{const f=make();f.proof.chunks[9].text='la';reject(f);});
test('do not accept missing or inserted word elsewhere',()=>{const f=make();f.proof.chunks[0].text='Compra';reject(f);});
test('do not accept additional token',()=>{const f=make();f.proof.chunks.push({text:'ya',timestamp:[4,4.1]});reject(f);});
test('do not accept missing text around the CTA',()=>{const f=make();f.proof.chunks[7].text='pero';reject(f);});
test('do not generalize to other contexts',()=>reject(make('Ahora hazlo bien',['Ahora','haz','lo','bien'])));
test('do not generalize to other languages',()=>reject(make(words.join(' '),split,'en')));
test('do not merge a long silence',()=>{const f=make();f.proof.chunks[9].timestamp=[3.3,3.4];f.proof.chunks[10].timestamp=[3.5,3.7];reject(f);});
test('do not merge overlapping timing',()=>{const f=make();f.proof.chunks[9].timestamp[0]=f.proof.chunks[8].timestamp[0];reject(f);});
test('reject timing outside source duration',()=>{const f=make();f.proof.chunks[10].timestamp[1]=11;reject(f);});
test('reject incorrect proof digest',()=>{const f=make();f.proof.voiceSha256='b'.repeat(64);reject(f);});
test('reject different language or model',()=>{const f=make();f.proof.language='pt';reject(f);f.proof.language='es';f.proof.model='wrong';reject(f);});
