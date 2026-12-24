const assert=require('node:assert/strict'), fs=require('fs'), vm=require('vm');
const x=require('../nexora-local-flux.js');
const src=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const handler=src.slice(src.indexOf('    const nxSavedFluxInput='),src.indexOf('    // ===========================================================================',src.indexOf('    const nxSavedFluxInput=')));
assert(handler.includes('NX_LOCAL_FLUX.request'));assert(handler.includes('NX_LOCAL_FLUX.edit'));assert(!/callApi|pollFalJob|submit_scene/.test(handler));
assert(handler.includes('NX_LOCAL_FLUX.scenePrompt(selectedImgModel)'));
assert(handler.includes('kind==="reuse" ? savedScene : await window.NX_LOCAL_FLUX.request'));
assert(handler.includes('nxSavedFluxScene'));
assert(handler.includes('now?.owner===binding.owner && now?.epoch===binding.epoch'));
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
for(const w of [50,600,2000])for(const h of [100,900,3000])for(const ground of [.43,.58,.89])for(const center of [.08,.5,.92])for(const size of [40,100,110]){
 const d=x.layout(w,h,{ground,center,size});assert(d.x>=0&&d.y>=0&&d.x+d.w<=1080&&d.y+d.h<=1920);
 assert(Math.abs(d.w/d.h-w/h)<1e-10&&d.w<=w&&d.h<=h);
 assert(Math.abs(d.y+d.h-ground*1920)<1e-8);
}
const plane=new Uint8ClampedArray(96*170*4);
for(let y=0;y<170;y++)for(let i=0;i<96;i++){const j=(y*96+i)*4;plane[j]=plane[j+1]=plane[j+2]=y<102?32:128;plane[j+3]=255;}
const hint=x.suggestSupport(plane,96,170);
assert(hint.detected&&hint.ground>.56&&hint.ground<.60);
assert(!x.suggestSupport(new Uint8ClampedArray(96*170*4),96,170).detected);
assert(x.shadowGeometry(x.layout(200,400),{center:.5,width:.7},0).every(s=>s.alpha===0));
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
  c.getContext=()=>id===0?{drawImage(){},getImageData:()=>({data:mask})}:id===1?{drawImage(){},getImageData:()=>({data:new Uint8ClampedArray(96*170*4)})}:{
   drawImage:(img,...args)=>ops.push([img===product?'product':'background',...args]),
   save(){},restore(){},translate(){},scale(){},clearRect(){},createRadialGradient:()=>({addColorStop(){}}),fillRect:()=>ops.push('shadow')
  };
  c.toBlob=(cb,type)=>{assert.equal(c.width,1080);assert.equal(c.height,1920);assert.equal(type,'image/png');cb(source);};return c;
 }};
 try{
  assert.equal(await x.compose('data:image/png;mock',background),source);
  assert.deepEqual(ops.slice(0,4),[['background',0,0,1080,1920],'shadow','shadow',['product',rect.x,rect.y,rect.w,rect.h,...Object.values(x.layout(rect.w,rect.h))]]);
  assert(ops.includes('close product')&&ops.includes('close bg'));
 n=0;ops.length=0;
 const prepared=await x.prepare('data:image/png;mock',background);
 const canvas=global.document.createElement('canvas');
 prepared.paint(canvas,{ground:.57,center:.4,size:70,light:115,separation:50,shadow:90});
 prepared.paint(canvas,{ground:.55,center:.6,size:80,shadow:0});
 assert.equal(n,3,'reuses decoded assets and one render canvas');
 assert.equal(ops.filter(a=>Array.isArray(a)&&a[0]==='product').length,2);
 assert(!ops.includes('close product'));prepared.dispose();
 assert(ops.includes('close product')&&ops.includes('close bg'));
 assert.throws(()=>prepared.paint(canvas),/encerrada/);
 }finally{Object.assign(global,old);}
}
// Execute the editor events against a minimal DOM, verifying the gesture does
// not create more bitmaps, PNG encodes, or library exports until explicit save.
async function editorEvents(){
 const ops=[],old={},keys=["fetch","createImageBitmap","document","MutationObserver","requestAnimationFrame","cancelAnimationFrame","setInterval","clearInterval"];
 for(const k of keys)old[k]=global[k];
 const source=new Blob(["p"],{type:"image/png"}), bg=new Blob(["b"],{type:"image/png"});
 let creates=0,encodes=0,network=0,loop,frames=[],valid=true;
 const ctx={drawImage(){},getImageData(){return {data:mask}},clearRect(){},save(){},restore(){},translate(){},scale(){},createRadialGradient(){return {addColorStop(){}}},fillRect(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){}};
 function element(tag){
  const node={tag,style:{},children:[],events:{},attrs:{},textContent:"",width:0,height:0,
    setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,f){this.events[k]=f;},
    append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children;},
    contains(target){return this===target||this.children.some(c=>c.contains?.(target))},
    getBoundingClientRect(){return {left:0,top:0,width:300,height:533}},
    getContext(){return {...ctx,getImageData:()=>({data:this.width===96?plane:new Uint8ClampedArray(mask.slice(0,this.width*this.height*4))}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}}},
    toBlob(cb,type){assert.equal(this.width,1080);assert.equal(this.height,1920);encodes++;cb(source)}
  };return node;
 }
 global.fetch=async src=>{assert(src.startsWith("data:image/png;"));network++;return {blob:async()=>source}};
 global.createImageBitmap=async b=>{creates++;return b===source?{width:10,height:10,close(){ops.push("close product")}}:{width:576,height:1024,close(){ops.push("close bg")}}};
 global.document={createElement:element};global.MutationObserver=class{observe(){}disconnect(){}};
 global.requestAnimationFrame=f=>{frames.push(f);return frames.length;};global.cancelAnimationFrame=()=>{frames=[];};
 global.setInterval=f=>{loop=f;return 1;};global.clearInterval=()=>{};
 try{
  const stage=element("main"),downloads=[],exported=[];
  await x.edit("data:image/png;mock",bg,stage,{valid:()=>valid,filename:"final.png",download:(b,name)=>downloads.push([b,name]),onExport:b=>exported.push(b)});
  const all=(node)=>[node,...node.children.flatMap(all)], get=(predicate)=>all(stage).find(predicate);
  const ground=get(e=>e.attrs["aria-label"]==="Altura do apoio"), center=get(e=>e.attrs["aria-label"]==="Posição horizontal"),size=get(e=>e.attrs["aria-label"]==="Tamanho (limitado ao original)");
  const initial=Number(ground.value);assert(initial>56&&initial<60);
  get(e=>e.textContent==="Marcar apoio no cenário").events.click();
  get(e=>e.tag==="canvas").events.click({clientX:123,clientY:299});
  assert(Math.abs(Number(ground.value)-56)<.2);assert.equal(Number(center.value),41);
  const finish=get(e=>e.attrs["aria-label"]==="Nitidez de detalhes");
  assert.equal(Number(finish.value),55);// tiny fixture suggests conservative detail
  assert(get(e=>e.textContent.includes("Poucos pixels úteis")));
  finish.value=80;finish.events.input();size.value=70;size.events.input();for(const f of frames.splice(0))f();
  const comp=get(e=>e.textContent==="Comparar com produto sem acabamento");
  comp.events.click();assert.equal(comp.attrs["aria-pressed"],"true");
  comp.events.click();assert.equal(comp.attrs["aria-pressed"],"false");
  assert.equal(creates,2);assert.equal(network,1);assert.equal(encodes,0);assert.equal(exported.length,0);
  get(e=>e.textContent==="Baixar cenário (reutilizar)").events.click();
  await get(e=>e.textContent==="Baixar PNG 9:16").events.click();
  assert.deepEqual(downloads,[[bg,"nexora-cenario.png"],[source,"final.png"]]);assert.equal(encodes,1);assert.deepEqual(exported,[source]);
  get(e=>e.textContent==="Restaurar sugestão").events.click();assert.equal(Number(ground.value),initial);
  valid=false;loop();assert(stage.textContent.includes("Referência ou sessão alterada"));assert(ops.includes("close product")&&ops.includes("close bg"));
 } finally{Object.assign(global,old);}
}
for(const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
 if(/\bsrc=|type=["']application\/json/.test(m[1])||!m[2].trim())continue;
 if(/type=["']module/.test(m[1]))continue;
 new vm.Script(m[2]);
}
composition().then(editorEvents).then(()=>console.log('OK: 105 cenários distintos, geometrias ajustáveis, detecção de apoio, render reutilizado, máscara, sombras atrás do produto, fluxo sem API paga e sintaxe inline.')).catch(err=>{console.error(err);process.exitCode=1;});
