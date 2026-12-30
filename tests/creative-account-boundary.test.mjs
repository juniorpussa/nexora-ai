import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL('../'+n,import.meta.url),'utf8');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const jwt=id=>'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';
const script=read('creative-intelligence-ui.mjs');
const excerpt=(a,b)=>script.slice(script.indexOf(a),script.indexOf(b,script.indexOf(a)));
const code=excerpt('async function verifiedAccess(){','async function request(')+excerpt('function libraryOwner(access){','function libraryNote(')+excerpt('async function handoff(){','$("useNexora").onclick');
function fixture({embed=false}={}){
 let id=A,server=A,parentOwner=A,reads=[],writes=[],reloads=0,fetches=0,record=null,readHook=null;
 const ctx={embed,workspaceOwner:'',ownerBlocked:false,atob,parent:{NexoraSaas:{getMediaOwner:()=>parentOwner}},auth:{getAccessToken:async()=>id?jwt(id):''},location:{reload(){reloads++;}},fetch:async(u,options)=>{fetches++;assert.equal(u,'/api/me');assert.equal(options.headers.Authorization,'Bearer '+jwt(id));return {ok:true,json:async()=>({user:{id:server}})};},idbGet:async(...args)=>{reads.push(args);readHook?.();return record;},Date};
 vm.runInNewContext(code,ctx);
 return {ctx,reads,change(v){id=v;},server(v){server=v;},parent(v){parentOwner=v;},setRecord(v){record=v;},onRead(f){readHook=f;},get reloads(){return reloads;},get fetches(){return fetches;}};
}
test('standalone creative handoff requires server-verified identity, never reads global legacy key',async()=>{const x=fixture();x.server(B);assert.equal(await x.ctx.handoff(),null);assert.equal(x.reads.length,0);x.server(A);x.setRecord({owner:A,hero:'own hero',ts:Date.now()});assert.equal((await x.ctx.handoff()).hero,'own hero');assert.deepEqual(x.reads[0],['ci_handoff','h',A+'|latest']);});
test('foreign or unowned cached handoff is ignored even if stored under own key',async()=>{const x=fixture();x.setRecord({owner:B,hero:'foreign',ts:Date.now()});assert.equal(await x.ctx.handoff(),null);x.setRecord({hero:'legacy',ts:Date.now()});assert.equal(await x.ctx.handoff(),null);});
test('pending handoff cannot install another account state',async()=>{const x=fixture();x.setRecord({owner:A,hero:'secret',ts:Date.now()});x.onRead(()=>x.change(B));assert.equal(await x.ctx.handoff(),null);assert.equal(x.reloads,1);assert.equal(await x.ctx.verifiedAccess(),'');});
test('embedded module requires verified parent owner, even with valid local JWT',async()=>{const x=fixture({embed:true});x.parent(B);assert.equal(await x.ctx.verifiedAccess(),'');x.parent(A);assert.equal(await x.ctx.verifiedAccess(),jwt(A));x.parent('');assert.equal(await x.ctx.verifiedAccess(),'');assert.equal(x.fetches,0);});
test('bridge never writes legacy global handoff; account switch during database open drops pending write',()=>{let owner='',tick,req,records=[];const db={close(){},transaction(){return{objectStore(){return{put(v,k){records.push({v,k});}};}};}};const ctx={window:{NexoraSaas:{getMediaOwner:()=>owner},__nxHeroPngDataUrl:'x'.repeat(200)},document:{getElementById:()=>({value:'relogio'})},setInterval:f=>{tick=f;},indexedDB:{open(){req={result:db};return req;}},Date};vm.runInNewContext(read('creative-intelligence-bridge.js'),ctx);tick();assert.equal(req,undefined);owner=A;tick();req.onsuccess();assert.equal(records[0].k,A+'|latest');assert.equal(records[0].v.owner,A);owner=B;tick();owner='';req.onsuccess();assert.equal(records.length,1);});
test('embedded handoff includes ownership and rejects old protocol; cache-busted assets',()=>{const src=read('creative-intelligence-embed.js');assert.match(src,/owner!==window\.NexoraSaas\?\.getMediaOwner/);assert.match(src,/postMessage\(\{ v: 2,owner:owner/);assert.match(script,/m\.v!==2/);assert.match(read('creative-intelligence.html'),/creative-intelligence-ui\.mjs\?v=15/);assert.match(read('index.html'),/social-publisher\.js\?v=51/);});
