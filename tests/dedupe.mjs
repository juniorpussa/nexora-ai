import assert from 'node:assert/strict'
import {enqueue} from '../nexora-cloud.js'
const rows=new Map(),objects=new Map()
let uid='A',uploads=0,inserts=0
const store={
 async upload(k,b){
  uploads++
  if(objects.has(k))return {error:{statusCode:'409'}}
  objects.set(k,b);return {}
 },
 async download(k){return {data:objects.get(k)??k}}
}
const queue={
 select(){return {eq:(_,id)=>({maybeSingle:()=>({data:rows.get(id)}),single:()=>({data:rows.get(id)})})}},
 async insert({id}){
  inserts++
  if(rows.has(id))return {error:{code:'23505'}}
  rows.set(id,{id,state:'done',attempts:1})
  return {}
 }
}
globalThis.window={NexoraSaas:{client:()=>({
 auth:{getUser:async()=>({data:{user:{id:uid}}})},
 storage:{from:()=>store},from:()=>queue
})}}
const run=async(text='CTA')=>{
 const blobUrl=URL.createObjectURL(new Blob(['same video']))
 try{
  return await enqueue([{clipIdx:0,sliceStart:0,sliceEnd:1,end:10}],
    [{type:'video',blobUrl}],null,[{start:8,end:10,words:[{text}]}],10,()=>{})
 }finally{URL.revokeObjectURL(blobUrl)}
}
const [a,b]=await Promise.all([run(),run()])
assert.equal(a,b)
assert.equal(rows.size,1)
assert.equal(objects.size,3)
assert.equal(uploads,3)
assert.equal(inserts,1)
assert.equal(await run(),a)
assert.notEqual(await run('Novo CTA'),a)
uid='B'
assert.notEqual(await run(),a)
assert.equal(rows.size,3)
uid='A'
rows.values().next().value.state='failed'
assert.notEqual(await run(),a)
assert.equal(rows.size,4)
console.log('OK duplicidade, reabertura, mudança do CTA, isolamento e nova tentativa após falha')
