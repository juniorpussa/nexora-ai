#!/usr/bin/env node
/* Node pixel tests + optional real images through a native canvas adapter.
 * Requires @napi-rs/canvas for real-image benchmark only. Not a browser substitute. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../nexora-local-image.js');let n=0;
const ok=(label,condition)=>{assert.ok(condition,label);n++;console.log('OK '+label);};
(async()=>{
 ok('dimensões 2x',E.dimensions(1089,1920,2).width===2178);
 for(const x of [[2000,2200,2],[5000,2,1],[200,100,3],[NaN,100,1]]){assert.throws(()=>E.dimensions(...x));n++;}
 const source=new Uint8ClampedArray(100);for(let i=0;i<source.length;i+=4)source.set([80,100,130,255],i);source.set([160,180,210,255],48);source[3]=0;const before=source.slice(),out=E.sharpen(source,5,5);
 ok('fonte intacta',source.every((v,i)=>v===before[i]));ok('alfa preservado',source.every((v,i)=>i%4!==3||out[i]===v));ok('alteração <=7',source.every((v,i)=>Math.abs(v-out[i])<=7));ok('transparência intacta',out.slice(0,4).every((v,i)=>v===source[i]));ok('nitidez efetiva',out[48]>source[48]);ok('diferença RGB preservada',out[49]-out[48]===source[49]-source[48]);
 await assert.rejects(()=>E.open({type:'text/plain',size:10}));n++;
 if(process.argv.length>2){
  const {createCanvas,loadImage}=require('@napi-rs/canvas');
  global.document={createElement(tag){assert.equal(tag,'canvas');const c=createCanvas(1,1);Object.defineProperty(c,'toBlob',{value:cb=>cb(new Blob([c.toBuffer('image/png')],{type:'image/png'}))});return c;}};
  for(const input of process.argv.slice(2)){
   const start=performance.now();const bmp=await loadImage(input);const r=await E.enhance(bmp,2,true);const png=Buffer.from(await r.blob.arrayBuffer());const actual=await loadImage(png);
   ok('PNG real '+path.basename(input),actual.width===2*bmp.width&&actual.height===2*bmp.height&&r.externalProviderCalls===0);console.log('REAL '+JSON.stringify({input:path.basename(input),width:r.width,height:r.height,bytes:png.length,coreMs:r.elapsedMs,totalMs:Math.round(performance.now()-start)}));
   if(process.env.NX_OUTPUT)fs.writeFileSync(path.join(process.env.NX_OUTPUT,path.basename(input,'.webp')+'-2x-local.png'),png);
  }
 }
 console.log(`${n}/${n} testes passaram (núcleo/adapter Node)`);
})().catch(e=>{console.error(e);process.exitCode=1;});
