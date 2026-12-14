// Offline regression with an archived take only: node tests/sales-audio.mjs <take-dir> <png>
// take-dir must contain script.txt, voice.mp3 and the original timing result.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const {chromium}=createRequire(import.meta.url)('playwright-core')
import fs from 'node:fs'
import path from 'node:path'
import {masterInputs} from '../nexora-cloud.js'
import director from '../nexora-director.js'
const repo=path.resolve('.')
const asset=f=>path.resolve(process.argv[2],f)
const read=f=>fs.readFileSync(asset(f),'utf8')
const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 await page.route('**/*',r=>{
  const u=new URL(r.request().url())
  const f=path.resolve(repo,'.'+(u.pathname==='/'?'/index.html':u.pathname))
  if(u.origin==='http://localhost'&&f.startsWith(repo+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f})
  return r.abort()
 })
 await page.goto('http://localhost/',{waitUntil:'domcontentloaded'})
 await page.addScriptTag({path:repo+'/ops/studio-client.js'})
 const plan=process.argv[4]?JSON.parse(read(process.argv[4])):{title:'Creatina Hardcore da Integral Médica 300 g',text:read('script.txt')}
 plan.theme=director.themeOf(director.classify({title:plan.title}).domain)
 if(process.argv[3]!=='--audio-only'){
 const check=await page.evaluate(async photo=>{
   const cut=await NXShots.cut(photo)
   const img=await createImageBitmap(cut)
   return [img.width,img.height]
 },'data:image/png;base64,'+fs.readFileSync(process.argv[3]).toString('base64'))
 assert.ok(Math.min(...check)>=200)
 }
 const [segments,blocks,meters,report]=await page.evaluate(async({voice,plan,times})=>{
   // 1.12 is the rate of this archived take, not the new TTS request.
   plan.version=12;plan.tts??={speed:1.12}
   const script=NX12.sell(NX_DIRECTOR,{title:plan.title})
   plan.direction??=script.plan
   plan.shots=NXShots.storyboard(NX_DIRECTOR,script)
   const {segments,blocks,mix}=await window.NXStudioMaster(plan,times,Uint8Array.from(atob(voice),c=>c.charCodeAt(0)).buffer)
   window.m=mix
   return [segments,blocks,window.__nxAudioMeters,window.__nxMasterReport]
 },{voice:fs.readFileSync(asset('voice.mp3')).toString('base64'),plan,times:JSON.parse(read('result')).data.timestamps})
 console.log(plan.theme,segments.length,blocks.length,meters,report)
 const cues=await page.evaluate(()=>window.__nxV5SfxTrack.events)
 const transitions=cues.filter(c=>c.seg>0&&c.whoosh)
 assert.equal(transitions.length,segments.length-1)
 for(const c of transitions)assert.ok(Math.abs(c.t-segments[c.seg].start)<.001)
 console.log('whooshes',transitions.length)
 const tracks=[]
 for(let i=0;i<2;i++){
  const result=await page.evaluate(i=>{
   let s='',arr=new Uint8Array(window.m.getChannelData(i).buffer)
   for(let j=0;j<arr.length;j+=24000)s+=String.fromCharCode(...arr.subarray(j,j+24000))
   return btoa(s)
  },i)
  tracks.push(new Float32Array(Uint8Array.from(Buffer.from(result,'base64')).buffer))
 }
 const audio={length:tracks[0].length,numberOfChannels:2,getChannelData:i=>tracks[i]}


 assert.ok(meters.voiceMusicDb>=3&&meters.voiceMusicDb<=3.6&&meters.effectsRms>0)
 assert.equal(blocks.flatMap(b=>b.words).slice(-5).map(w=>w.text).join(' '),'CLIQUE NA SACOLINHA AQUI EMBAIXO!')
 assert.ok(blocks.at(-1).end<=15)
 assert.ok(blocks.every(c=>c.words.length>=2&&c.words.length<=4))
 const exposure=segments.reduce((t,s)=>t+(s.act.product?s.dur:0),0)
 assert.ok(exposure>=11.25&&exposure<=12.75)
 const inputs=masterInputs(segments,segments.map((_,i)=>({type:'video',blobUrl:'blob:'+i})),audio,blocks,15,new Blob([],{type:'image/png'}))
 assert.equal(JSON.parse(await inputs.at(-1).blob.text()).broadcast,12)
 const raw=await inputs.find(x=>x.name==='mix.raw').blob.arrayBuffer()
 const encoded=execFileSync('ffmpeg','-v error -f f32le -ar 48000 -ac 2 -i - -c:a aac -b:a 192k -f adts -'.split(' '),{input:Buffer.from(raw),timeout:15000})
 const checkAudio=createRequire(import.meta.url)('node:child_process').spawnSync('ffmpeg','-nostats -i - -af ebur128=peak=true -f null -'.split(' '),{input:encoded,timeout:15000,encoding:'utf8'})
 assert.equal(checkAudio.status,0)
 const summary=checkAudio.stderr.split('Summary:').at(-1)
 const lufs=Number(summary.match(/I:\s+([-\d.]+) LUFS/)[1])
 const peak=Number(summary.match(/Peak:\s+([-\d.]+) dBFS/)[1])
 console.log({exposure,lufs,peak})
 assert.ok(lufs>=-12&&lufs<=-10&&peak<=-1)
}finally{await browser.close()}
