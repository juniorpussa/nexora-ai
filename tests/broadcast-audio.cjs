// Usage: node tests/broadcast-audio.cjs path/to/approved-15s-voice.mp3 (offline)
const {chromium}=require('playwright-core')
const fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true})
try{
const page=await browser.newPage({viewport:{width:360,height:640}})
await page.route('**/*',r=>r.abort())
for(const path of ['nexora-score.js','nexora-broadcast.js','nexora-director.js','nexora-v5-commercial.js'])await page.addScriptTag({path})
const html=fs.readFileSync('index.html','utf8')
await page.addScriptTag({content:'window.__nxV5Active=true;function nxV188MarkAudio(){};'+html.slice(html.indexOf('    const NX_WHOOSH_KINDS'),html.indexOf('    // SFX rápido de snap'))+html.slice(html.indexOf('    function nxStemRms'),html.indexOf('    async function pickSupportedWebCodecsVideoConfig'))})
const result=await page.evaluate(async voice=>{
const ctx=new OfflineAudioContext(2,720000,48000)
const buf=await ctx.decodeAudioData(Uint8Array.from(atob(voice),c=>c.charCodeAt(0)).buffer)
const items=NX_V5.items(15,Array.from({length:9},(_,i)=>'local'+i),[])
const segments=NX11.align(items,[],[])
const soundtrackDecoded=ctx.createBuffer(2,720000,48000)
NexoraScore.score(15,[],false,'sport','Teste').music.forEach((x,i)=>soundtrackDecoded.copyToChannel(x,i))
const env=Array.from({length:750},(_,i)=>buf.getChannelData(0).subarray(i*960,i*960+960).some(v=>Math.abs(v)>.07)?.13:0)
const m=await mixMasterAudioOffline({totalSec:15,segments,voiceDecodedForSubs:buf,voiceTrimForSubs:0,voiceEnvelope:env,voiceEnvStepSec:.02,voiceMixedOk:true,soundtrackDecoded,soundtrackPreTrimmed:true,withSfx:true,fxOn:true})
const pcm=new Float32Array(1440000)
for(let ch=0;ch<2;ch++)m.getChannelData(ch).forEach((x,i)=>pcm[i*2+ch]=x)
window.audio=new Uint8Array(pcm.buffer)
return [window.__nxAudioMeters,window.__nxMasterReport,items.length]
},fs.readFileSync(process.argv[2]).toString('base64'))
console.log(result)
const [meters,report,count]=result
assert.equal(count,21)
assert.ok(meters.voiceMusicDb>=4&&meters.voiceMusicDb<=8&&meters.effectsRms>0)
assert.ok(report.lufs>=-12&&report.lufs<=-10&&report.samplePeakDb<=-1)
const raw=[]

for(let j=0;j<5760000;j+=480000)raw.push(Buffer.from(await page.evaluate(j=>{let s='';for(let i=j;i<j+480000;i+=24000)s+=String.fromCharCode(...window.audio.subarray(i,i+24000));return btoa(s)},j),'base64'))
const run=require('node:child_process').spawnSync
const aac=run('ffmpeg','-v error -f f32le -ac 2 -ar 48000 -i - -c:a aac -b:a 192k -f adts -'.split(' '),{input:Buffer.concat(raw),timeout:15000})
assert.equal(aac.status,0)
const check=run('ffmpeg','-hide_banner -nostats -i - -af ebur128=peak=true -f null -'.split(' '),{input:aac.stdout,encoding:'utf8',timeout:15000})
assert.equal(check.status,0)
const summary=check.stderr.split('Summary:').at(-1)
console.log(summary.slice(0,300))
const integrated=Number(summary.match(/I:\s*([-\d.]+) LUFS/)[1])
assert.ok(integrated>=-12&&integrated<=-10)
assert.ok(Number(summary.match(/Peak:\s*([-\d.]+) dBFS/)[1])<=-1)

}finally{await browser.close()}
})()
