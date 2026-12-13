import {mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {render} from '../worker/render.mjs'
import assert from 'node:assert/strict'
const dir=await mkdtemp(tmpdir()+'/nx-test-')
const ff=(...args)=>execFileSync('ffmpeg',['-v','error','-f','lavfi','-i',...args],{cwd:dir,timeout:30000})
ff('testsrc2=s=540x960:d=5:r=30','-c:v','libx264','-preset','ultrafast','0.mp4')
ff('sine=frequency=440:d=10','-ar','48000','-ac','2','-f','f32le','mix.raw')
const plan={seconds:10,scenes:[{clip:0,start:0,end:1,until:5},{clip:0,start:1,end:0,until:10}],captions:[{start:7,end:10,text:'Teste técnico NEXORA'}]}
await assert.rejects(render(dir,{...plan,scenes:[{clip:'../',start:0,end:1,until:10}]}))
console.time('FFmpeg + FFprobe')
await render(dir,plan)
console.timeEnd('FFmpeg + FFprobe')
console.log(dir+'/out.mp4')
