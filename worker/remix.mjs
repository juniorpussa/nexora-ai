import {execFileSync} from 'node:child_process'
import {writeFile} from 'node:fs/promises'
import {render} from './render.mjs'
import {sportsCut} from './editorial.mjs'

// Re-edit existing approved narration by phrase, never synthesize or submit new media.
export async function remix(dir,{seconds,roles,scenes,phrases},score){
 scenes=scenes||sportsCut(roles)
 const rate=48000
 const raw=execFileSync('ffmpeg',['-v','error','-protocol_whitelist','file','-i','voice.bin','-t',String(seconds*2),'-af','highpass=f=78,equalizer=f=3000:t=q:w=1:g=1.8','-ac','1','-ar','48000','-f','f32le','-'],{cwd:dir,env:{PATH:process.env.PATH},maxBuffer:15000000})
 const src=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 const voice=new Float32Array(seconds*rate),captions=[]
 let last=0
 for(const {from,to,at,gain=1,lines} of phrases){
  const len=Math.round((to-from)*rate),off=Math.round(at*rate)
  if(!(from>=0&&to<=src.length/rate&&len>0&&off>=last&&off+len<=voice.length))throw Error('Voice edit outside timeline')
  for(let i=0;i<len;i++)voice[off+i]=src[Math.round(from*rate)+i]*Math.min(1,i/260,(len-i)/430)*gain
  last=off+len
  for(const [i,[time,text]] of lines.entries())captions.push({start:at+time-from,end:at+(lines[i+1]?.[0]??to)-from,text})
 }
 const mix=score.mix(score.score(seconds,scenes.map(s=>s.until)),voice)
 await writeFile(dir+'/mix.raw',new Uint8Array(mix.buffer))
 await render(dir,{seconds,scenes,captions})
}
