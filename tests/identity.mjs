import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {identity} from '../worker/identity.mjs'
import {verifySku} from '../worker/visual.mjs'
import assert from 'node:assert/strict'
const cwd=mkdtempSync(tmpdir()+'/sku-')
const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,timeout:30000})
const title='AURORA ATLAS 300 g',label={text:title,confidence:95,logo:.95}
try{
 for(const weight of ['300 g','500 g']){
  run('convert','-size','1100x800','xc:white','-font','DejaVu-Sans-Bold','-pointsize','92','-fill','black','-gravity','center','-annotate','+0-125','AURORA ATLAS','-annotate','+0+80',weight,weight[0]+'.png')
 }
 const original=readFileSync(cwd+'/3.png')
 for(const id of [3,5]){
  run('ffmpeg','-v','error','-y','-loop','1','-framerate','30','-i','3.png','-loop','1','-framerate','30','-i',id+'.png','-filter_complex',"overlay=enable='gte(t,0.5)'",'-t','1','-pix_fmt','yuv420p','out.mp4')
  const result=await identity(cwd,{scenes:[{product:true,until:1}]},original,title)
  console.log(id,result.reference,result.results[0].frames.map(x=>x.text),result.results[0].reason)
  assert.equal(result.ok,id===3)
  if(id===5)assert.match(result.results[0].reason,/divergente/)
 }
 for(const bad of [{text:''},{text:'AURORA ATLAS 500g'},{logo:.43},{confidence:55},{text:'AURORA AXIS 300g'}]){
  const frames=Array(7).fill(label);frames[5]={...label,...bad}
  assert.equal(verifySku(title,label,frames,true).ok,false)
 }
}finally{rmSync(cwd,{recursive:true,force:true})}
