const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('    const nxSavedFluxInput=');
const end=html.indexOf('    // ===========================================================================',start);
assert(start>=0&&end>start);
const handler=html.slice(start,end);
function element(){
 const e={files:[],disabled:false,textContent:'',events:{},addEventListener(k,fn){this.events[k]=fn},replaceChildren(){},append(){}};
 Object.defineProperty(e,'value',{set(v){if(v==='')this.files=[]}});
 return e;
}
const ids=Object.fromEntries(['nxSavedFluxScene','nxApplySavedFluxScene','nxClearSavedFluxScene','nxSavedFluxStatus','nxFluxNewCatalog'].map(k=>[k,element()]));
const input=ids.nxSavedFluxScene, apply=ids.nxApplySavedFluxScene, clear=ids.nxClearSavedFluxScene;
const generated=new Blob(['generated'],{type:'image/png'}),saved=new Blob(['saved'],{type:'image/png'});saved.name='nexora-cenario.png';
let requests=0, edits=[],session={owner:'owner',epoch:1};
const primary=element(),stage=element();
const c=vm.createContext({window:{NexoraSaas:{librarySession:()=>session},NX_LOCAL_FLUX:{
 request:async()=>{requests++;return generated},scenePrompt:()=>'',edit:async(source,bg,stage,options)=>{assert(options.valid());edits.push(bg)}
}},document:{getElementById:k=>ids[k],createElement:element},btnOnlyImg:primary,stage,uploadedDataUrl:'data:image/png;mock',uploadedIsTransparent:true,fidelityTracker:{blocked:()=>false},activeMode:'image',activeRunController:null,generateUniqueDNA:()=>({id:'test'}),AbortController,setAllButtonsDisabled:b=>{primary.disabled=b},selectedImgModel:{},downloadBlob:()=>{},console});
vm.runInContext(handler,c);
(async()=>{
 assert(primary.textContent.includes('NOVO'));assert(apply.disabled);assert.equal(ids.nxFluxNewCatalog.hidden,false);
 await apply.events.click();assert.equal(requests,0);assert.equal(edits.length,0);
 input.files=[saved];input.events.change();assert.equal(requests,0);assert.equal(edits.length,0);assert.equal(input.files[0],saved);
 assert(!apply.disabled&&primary.textContent.includes('sem FLUX'));assert.equal(ids.nxFluxNewCatalog.hidden,true);
 await vm.runInContext('runLocalFlux("generate")',c);assert.equal(requests,0);
 await apply.events.click();assert.deepEqual(edits,[saved]);assert.equal(requests,0);
 await primary.events.click();assert.deepEqual(edits,[saved,saved]);assert.equal(requests,0);
 assert.equal(input.files[0],saved);
 session={owner:'other',epoch:2};await primary.events.click();assert.equal(edits.length,2);assert.equal(requests,0);assert(stage.textContent.includes('Sessão alterada'));
 input.files=[new Blob(['bad'],{type:'image/webp'})];input.events.change();
 await primary.events.click();assert.equal(edits.length,2);assert.equal(requests,0);assert(stage.textContent.includes('PNG'));
 clear.events.click();assert.equal(input.files.length,0);assert(primary.textContent.includes('NOVO'));assert(apply.disabled);assert.equal(ids.nxFluxNewCatalog.hidden,false);
 await primary.events.click();assert.equal(requests,1);assert.deepEqual(edits,[saved,saved,generated]);
 console.log('OK: seleção persistente, aplicar/reaplicar sem FLUX, falha fechada, sessão e geração nova explícita.');
})().catch(e=>{console.error(e);process.exitCode=1});
