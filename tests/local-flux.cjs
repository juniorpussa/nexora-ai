const assert=require('node:assert/strict'), fs=require('fs'), vm=require('vm');
const x=require('../nexora-local-flux.js');
const src=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const handler=src.slice(src.indexOf('    btnOnlyImg.addEventListener("click"'),src.indexOf('    // ===========================================================================',src.indexOf('    btnOnlyImg.addEventListener("click"')));
assert(handler.includes('NX_LOCAL_FLUX.request'));assert(handler.includes('NX_LOCAL_FLUX.compose'));assert(!/callApi|pollFalJob|submit_scene/.test(handler));
assert(handler.includes('NX_LOCAL_FLUX.scenePrompt(selectedImgModel)'));
const start=src.indexOf('const RAW_VIDEO_MODELS ='),end=src.indexOf('const ORIENTATION_RULES =',start);
const models=vm.runInNewContext(src.slice(start,end)+'\nIMAGE_MODELS');
assert.equal(models.length,105);
const prompts=new Set();
for(const m of models){
 assert(m.genre&&m.surface&&m.lighting,`Missing catalogue field ${m.id}`);
 const p=x.scenePrompt(m);prompts.add(p);
 assert(p.includes(m.genre.slice(0,170))&&p.includes(m.surface.slice(0,170))&&p.includes(m.lighting.slice(0,170)),`Lost selected scenario ${m.id}`);
 assert(p.length<=1500&&!/undefined|null/i.test(p)&&p.includes('EMPTY')&&p.includes('two-thirds of image height'),`Invalid scenario ${m.id}`);
}
assert.equal(prompts.size,105);
assert(x.scenePrompt({genre:'x'.repeat(1000),surface:'y'.repeat(1000),lighting:'z'.repeat(1000)}).length<=1500);
assert(!x.scenePrompt(null).includes('undefined'));
assert.deepEqual(x.bounds(new Uint8ClampedArray([0,0,0,0,0,0,0,255,0,0,0,255,0,0,0,0]),2,2),{x:0,y:0,w:2,h:2});
assert.throws(()=>x.bounds(new Uint8ClampedArray([0,0,0,255]),1,1),/PNG/);
assert(x.layout(10000,10000).w<=820);assert.equal(x.layout(100,200).w,100);
for(const w of [40,100,400,820,1080,3000,10000])for(const h of [40,100,600,1200,1920,4000,10000]){
 const d=x.layout(w,h);
 assert(Math.abs(d.w/d.h-w/h)<1e-10&&d.w<=w&&d.h<=h);
 assert(d.x>=0&&d.y>=0&&d.x+d.w<=1080&&Math.abs(d.y+d.h-1296)<1e-8);
 for(const s of x.shadowGeometry(d,{center:.5,width:.7})){
  assert(s.y>=d.y+d.h && s.y+s.ry<1920 && s.rx>0&&s.ry>0);
 }
}
const mask=new Uint8ClampedArray(10*10*4);
for(let y=1;y<9;y++)for(let col=y===8?3:1;col<=(y===8?5:8);col++)mask[(y*10+col)*4+3]=255;
const rect=x.bounds(mask,10,10), foot=x.support(mask,10,rect);
assert.equal(foot.width,3/8);assert.equal(foot.center,3.5/8);
// Exercise the actual composition and paint order with an instrumented canvas.
// Synthetic mask only, no generated media or API. Browser pixel QA is separate.
async function composition(){
 const ops=[], old={fetch:global.fetch,createImageBitmap:global.createImageBitmap,document:global.document};
 const product={width:10,height:10,close:()=>ops.push('close product')}, bg={width:576,height:1024,close:()=>ops.push('close bg')};
 const source=new Blob(['png'],{type:'image/png'}),background=new Blob(['bg'],{type:'image/png'});
 global.fetch=async()=>({blob:async()=>source});global.createImageBitmap=async b=>b===source?product:bg;
 let n=0;
 global.document={createElement:()=>{
  const id=n++, c={width:0,height:0};
  c.getContext=()=>id===0?{drawImage(){},getImageData:()=>({data:mask})}:{
   drawImage:(img,...args)=>ops.push([img===product?'product':'background',...args]),
   save(){},restore(){},translate(){},scale(){},createRadialGradient:()=>({addColorStop(){}}),fillRect:()=>ops.push('shadow')
  };
  c.toBlob=(cb,type)=>{assert.equal(c.width,1080);assert.equal(c.height,1920);assert.equal(type,'image/png');cb(source);};return c;
 }};
 try{
  assert.equal(await x.compose('data:image/png;mock',background),source);
  assert.deepEqual(ops.slice(0,4),[['background',0,0,1080,1920],'shadow','shadow',['product',rect.x,rect.y,rect.w,rect.h,...Object.values(x.layout(rect.w,rect.h))]]);
  assert(ops.includes('close product')&&ops.includes('close bg'));
 }finally{Object.assign(global,old);}
}
for(const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/\bsrc=|type=["']application\/json/.test(m[1])||!m[2].trim())continue;
 if(/type=["']module/.test(m[1]))continue;
 new vm.Script(m[2]);
}
composition().then(()=>console.log('OK: 105 cenários distintos, 49 geometrias, máscara, sombras atrás do produto, fluxo sem API paga e sintaxe inline.')).catch(err=>{console.error(err);process.exitCode=1;});
