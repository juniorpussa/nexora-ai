// Synthetic geometry and test tone only. Never contact a provider.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {render} from '../worker/render.mjs'
import director from '../nexora-director.js'
import '../nexora-sales.js'
import '../nexora-shots.js'
import {masterInputs} from '../nexora-cloud.js'
const cwd=await mkdtemp(tmpdir()+'/nx12-')
const ff=(src,...extra)=>execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',src,...extra],{cwd,timeout:15000})
try{
 const script=NX12.sell(director,{title:'Mochila 30 litros'},process.env.NX_WIDE?{platform:'youtube-ads',destination:'link',confirmed:true}:{})
 const shots=NXShots.storyboard(director,script)
 const blocks=(process.env.NX_WIDE?['ACESSE O','LINK INDICADO!']:['CLIQUE NA SACOLINHA','AQUI EMBAIXO!']).map((text,i)=>({start:12+i,end:13+i,words:text.split(' ').map((text,j)=>({text,start:12+i+j*.3}))}))
 const seg=NXShots.edit(shots,blocks,[])
 const files=masterInputs(seg,shots.map((_,i)=>({type:'video',blobUrl:'blob:'+i})),null,blocks,15,new Blob([],{type:'image/png'}))
 const plan=JSON.parse(await files.at(-1).blob.text())
 assert.equal(plan.broadcast,12)
 assert.ok(!files.some(f=>f.name==='product.png'))
 await assert.rejects(render(cwd,{...plan,scenes:plan.scenes.slice(0,5)}),/Número/)
 ff('sine=frequency=1000:duration=15:sample_rate=48000,volume=3.2','-ac','2','-f','f32le','mix.raw')
 for(let i=0;i<shots.length;i++)ff('testsrc2=size=144x256:rate=24:duration=5,scroll=horizontal=0.01:vertical=0.005:hpos='+i/20+':vpos='+(i*7%19)/19+',drawbox=x='+(i%5)*27+':y='+Math.floor(i/5)*60+':w=27:h=60:color=white:t=fill','-preset','ultrafast',i+'.mp4')
 const report=await render(cwd,plan)
 assert.equal(report.frames,450)
 console.log(report)
}finally{await rm(cwd,{recursive:true,force:true})}
