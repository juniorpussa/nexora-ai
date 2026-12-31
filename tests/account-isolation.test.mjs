import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const api = createRequire(import.meta.url)('../nexora-account-isolation.js');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const src = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=src('index.html');
const vault=html.slice(html.indexOf('(function initNexoraProductVault() {'),html.indexOf('  // NEXORA SUPERPRODUÇÃO v14.0')).split('    })();')[0]+'    })();';
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('server-confirmed account required; refresh does not switch owners',()=>{
 const a=api.createBoundary();
 assert.equal(a.owner(),''); a.observeSession(A); assert.equal(a.owner(),'');
 assert.equal(a.verify(A,B),''); assert.equal(a.verify(A,A),A);
 assert.equal(a.observeSession(A),false); assert.equal(a.owner(),A);
 assert.notEqual(api.vaultDbName(A),api.vaultDbName(B)); assert.throws(()=>api.vaultDbName('bad'));
});
test('logout permanently invalidates workspace until fresh page',()=>{
 const a=api.createBoundary(); a.verify(A,A); assert.equal(a.observeSession(null),true);
 assert.equal(a.owner(),''); assert.equal(a.verify(A,A),''); assert.equal(a.verify(B,B),'');
 assert.equal(api.createBoundary().verify(B,B),B);
});
test('different account cannot inherit an existing page',()=>{
 const a=api.createBoundary(); a.verify(A,A); assert.equal(a.observeSession(B),true);
 assert.equal(a.verify(B,B),''); assert.equal(a.requiresReload(),true);
});
function fakeDb(maps,opened){
 return {open(name){opened.push(name); const req={};
  queueMicrotask(()=>{
   const fresh=!maps.has(name); if(fresh) maps.set(name,new Map());
   const m=maps.get(name);
   req.result={objectStoreNames:{contains:()=>!fresh},createObjectStore(){},close(){},transaction(){
    const tx={objectStore(){return {getAll(){const q={result:[...m.values()]};queueMicrotask(()=>tx.oncomplete?.());return q;},put(r){m.set(r.id,r);queueMicrotask(()=>tx.oncomplete?.());},delete(id){m.delete(id);queueMicrotask(()=>tx.oncomplete?.());}}}};
    return tx;
   }};
   if(fresh)req.onupgradeneeded?.({target:req});
   req.onsuccess?.();
  });return req;
 }};
}
function setupVault(maps,opened){
 const boundary=api.createBoundary(), events={}, count={}, window={NXAccountIsolation:api,NexoraSaas:{getMediaOwner:boundary.owner},indexedDB:fakeDb(maps,opened),addEventListener:(n,f)=>events[n]=f};
 const ctx={window,indexedDB:window.indexedDB,document:{getElementById:n=>n==='nxVaultCountPill'?count:null},uploadedBase64:'abc',uploadedDataUrl:'data:image/png;base64,abc',uploadedMime:'image/png',uploadedIsTransparent:false,inlineProductName:{value:'Test'},productDetailHint:{value:''},macroTarget:{value:''},productOrientation:{value:'auto'},directorProfile:{value:'cinema'},setTimeout,clearTimeout,console:{warn(){}}};
 vm.runInNewContext(vault,ctx);
 return {boundary,count,save:window.__NEXORA_VAULT_AUTOSAVE__,verify(id){boundary.verify(id,id);events['nx:media-owner']();},logout(){boundary.observeSession(null);events['nx:media-owner']();}};
}
test('real vault code never reads unowned records; separate stores and logout clear cached list',async()=>{
 const legacy=new Map([['old',{id:'old',name:'legacy'}]]), maps=new Map([['nexora_product_vault_v1',legacy]]), opened=[];
 const a=setupVault(maps,opened); assert.equal(await a.save(),null); assert.equal(opened.length,0);
 a.verify(A); await tick(); assert.match(a.count.textContent,/^0 /); assert.ok(await a.save());
 assert.match(a.count.textContent,/^1 /);
 const b=setupVault(maps,opened); b.verify(B); await tick(); assert.match(b.count.textContent,/^0 /); assert.ok(await b.save());
 assert.equal(maps.get(api.vaultDbName(A)).size,1); assert.equal(maps.get(api.vaultDbName(B)).size,1);
 a.logout(); assert.match(a.count.textContent,/^0 /); assert.equal(await a.save(),null);
 assert.equal(legacy.size,1); assert.ok(!opened.includes('nexora_product_vault_v1'));
});
test('vault pending database open cannot write following logout',async()=>{
 const maps=new Map(), opened=[], a=setupVault(maps,opened); a.verify(A); await tick();
 const p=a.save();a.logout();assert.equal(await p,null);assert.equal(maps.get(api.vaultDbName(A)).size,0);
});
function libraryFixture(){
 let account='', token='', events={}; const w={NexoraSaas:{getMediaOwner:()=>account,getMediaToken:()=>token},addEventListener:(n,fn)=>events[n]=fn};
 const img={getAttribute:()=> 'data:image/png;base64,abc',naturalWidth:100,naturalHeight:100};
 vm.runInNewContext(src('media-library.js'),{window:w,document:{readyState:'loading',addEventListener(){},getElementById:()=>null,querySelectorAll:s=>s==='img.preview-png'?[img]:[]},atob,safeTimeout:()=>{},setTimeout:()=>0,clearTimeout,console});
 function jwt(id){return 'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';}
 return {lib:w.__nxMlInternals,change(id,sub){account=id;token=sub?jwt(sub):'';events['nx:media-owner']();}};
}
test('real cloud capture uses verified session only, rejects other JWT and clears previous account library',()=>{
 const x=libraryFixture(); assert.equal(x.lib.candidates().length,0);
 x.change(A,B); assert.equal(x.lib.candidates().length,0);
 x.change(A,A); assert.equal(x.lib.candidates()[0].owner,A);
 x.lib.state.items.push({id:'old'});x.change('','');assert.equal(x.lib.state.items.length,0);assert.equal(x.lib.candidates().length,0);
});
test('cache version and helper loading order',()=>{
 const isolation=html.match(/nexora-account-isolation\.js\?v=(\d+)/);
 const saas=html.match(/nexora-saas\.js\?v=(\d+)/);
 const media=html.match(/media-library\.js\?v=(\d+)/);
 assert.ok(isolation && Number(isolation[1])>=1, 'account isolation cache version must be >= 1');
 assert.ok(saas && Number(saas[1])>=45, 'SaaS cache version must be >= 45');
 assert.ok(isolation.index<saas.index, 'account isolation must load before SaaS');
 assert.ok(media && Number(media[1])>=41, 'media library cache version must be >= 41');
});
function authFixture(){
 const events=[], sessionMap=new Map(), store={getItem:k=>sessionMap.get(k),setItem:(k,v)=>sessionMap.set(k,v),removeItem:k=>sessionMap.delete(k)};
 let reloads=0, respond;
 const w={NXAccountIsolation:api,addEventListener(){},dispatchEvent:e=>events.push(e.detail.owner), location:{reload(){reloads++;}}};
 const ctx={window:w,document:{readyState:'loading',addEventListener(){}},sessionStorage:store,localStorage:{length:0},CustomEvent:class{constructor(_,v){this.detail=v.detail;}},fetch:()=>new Promise(r=>respond=r),setTimeout,clearTimeout,console};
 const script=src('nexora-saas.js').replace('function renderTopBar() {','function renderTopBar() { return;').replace('  window.NexoraSaas = {','  window.__fixture={state,observeMediaSession,handleLogout};\n  window.NexoraSaas = {');
 vm.runInNewContext(script,ctx);
 const f=w.__fixture, s=w.NexoraSaas;
 f.state.sb={auth:{signOut:async()=>{}}};
 return {f,s,events,store,reloads:()=>reloads,session(id){f.state.session={user:{id},access_token:'token-'+id}; return f.observeMediaSession(f.state.session);},resolve(id){respond({ok:true,status:200,json:async()=>({user:{id,credits:12}})});}};
}
test('actual profile refresh verifies ownership, real logout logic invalidates and reloads',async()=>{
 const t=authFixture(); t.session(A); assert.equal(t.s.getMediaToken(),'');
 const p=t.s.refreshProfileFromServer();t.resolve(A);assert.ok(await p);
 assert.equal(t.s.getMediaOwner(),A);assert.equal(t.s.getMediaToken(),'token-'+A);
 await t.f.handleLogout(); assert.equal(t.s.getMediaOwner(),'');assert.equal(t.s.getMediaToken(),'');assert.equal(t.reloads(),1);assert.equal(t.store.getItem('nxLoginOpen'),'login');
 assert.deepEqual(t.events,[A,'']);
});
test('actual profile refresh ignores response from previous session',async()=>{
 const t=authFixture();t.session(A);const p=t.s.refreshProfileFromServer();
 t.session(B);t.resolve(A);assert.equal(await p,null);assert.equal(t.s.getMediaOwner(),'');
 const q=t.s.refreshProfileFromServer();t.resolve(B);assert.ok(await q);assert.equal(t.s.getMediaOwner(),B);
});
