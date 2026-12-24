const assert=require('node:assert/strict'), fs=require('fs'), vm=require('vm');
const x=require('../nexora-local-flux.js');
const src=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const handler=src.slice(src.indexOf('    btnOnlyImg.addEventListener("click"'),src.indexOf('    // ===========================================================================',src.indexOf('    btnOnlyImg.addEventListener("click"')));
assert(handler.includes('NX_LOCAL_FLUX.request'));assert(handler.includes('NX_LOCAL_FLUX.compose'));assert(!/callApi|pollFalJob|submit_scene/.test(handler));
assert.deepEqual(x.bounds(new Uint8ClampedArray([0,0,0,0,0,0,0,255,0,0,0,255,0,0,0,0]),2,2),{x:0,y:0,w:2,h:2});
assert.throws(()=>x.bounds(new Uint8ClampedArray([0,0,0,255]),1,1),/PNG/);
assert(x.layout(10000,10000).w<=820);assert.equal(x.layout(100,200).w,100);
for(const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/\bsrc=|type=["']application\/json/.test(m[1])||!m[2].trim())continue;
 if(/type=["']module/.test(m[1]))continue;
 new vm.Script(m[2]);
}
console.log('OK: fluxo de imagem, composição proporcional, opacidade e sintaxe inline.');
