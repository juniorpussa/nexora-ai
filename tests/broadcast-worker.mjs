import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {render} from '../worker/render.mjs'
import '../nexora-broadcast.js'
import assert from 'node:assert/strict'
const dir=await mkdtemp(tmpdir()+'/nx-tv-')
const ff=(...args)=>execFileSync('ffmpeg',['-v','error',...args],{cwd:dir,timeout:30000,maxBuffer:4000000})
try{
 const src=Array.from({length:9},(_,cutIdx)=>({cutIdx}))
 const cuts=NX11.align(NX11.direct(src),[],[])
 const scenes=cuts.map(x=>({clip:x.cutIdx,start:x.sliceStart,end:x.sliceEnd,until:x.end,move:x.v5Move}))
 const captions=[{start:0,end:1,text:'TESTE TÉCNICO',times:[0,.5]}]
 const plan={broadcast:11,seconds:15,scenes,captions}
 await assert.rejects(render(dir,{...plan,captions:[]}),/Legenda/)
 await assert.rejects(render(dir,{...plan,scenes:scenes.map((x,i)=>i===4?scenes[1]:x)}),/Repetição/)
 for(let i=0;i<9;i++)ff('-f','lavfi','-i','testsrc2=s=180x320:d=3:r=30,hue=h='+i*40,'-c:v','libx264','-preset','ultrafast',i+'.mp4')
 ff('-f','lavfi','-i','sine=frequency=440:d=15','-ar','48000','-ac','2','-f','f32le','mix.raw')
 await render(dir,plan)
 const ass=await readFile(dir+'/words.ass','utf8')
 assert.equal(ass.match(/Dialogue:/g).length,2)
 assert.match(ass,/fs42/)
 const pixels=ff('-f','lavfi','-i','color=black:s=1080x1920:d=1,ass=words.ass','-ss','0.2','-frames:v','1','-pix_fmt','gray','-f','rawvideo','-')
 let left=1080,right=0,top=1920,bottom=0
 pixels.forEach((v,i)=>{if(v>45){const x=i%1080,y=Math.floor(i/1080);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}})
 assert.ok(right>left&&right-left<756&&top>1280&&bottom<1536)
 console.log('OK FFprobe 450 frames 1080x1920 30fps H264 AAC', {left,right,top,bottom})
}finally{await rm(dir,{recursive:true,force:true})}
