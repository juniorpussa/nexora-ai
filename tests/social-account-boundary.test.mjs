import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source=fs.readFileSync(new URL('../social-publisher.js',import.meta.url),'utf8');
const boot='  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();';
assert.ok(source.includes(boot));
const script=source.replace(boot,'  window.fixture={token,libraryOwner,lastCreative,api,uploadLocal};');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const jwt=id=>'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';
function setup(rows=[]){
 let owner=A,token=jwt(A),cursorSteps=[],opened=0,network=[],response;
 const db={close(){},transaction(){return{objectStore(){return{openCursor(){let n=0;const q={};function next(){const r=rows[n++];q.result=r?{key:r.key,value:r.value,continue(){cursorSteps.push(next);}}:null;q.onsuccess();}cursorSteps.push(next);return q;}};}};}};
 const indexedDB={open(){opened++;const q={result:db};cursorSteps.push(()=>q.onsuccess());return q;}};
 const window={NexoraSaas:{getMediaOwner:()=>owner,getMediaToken:()=>token}};
 vm.runInNewContext(script,{window,indexedDB,atob,localStorage:{'auth-token':JSON.stringify({access_token:jwt(B)}),getItem(){return JSON.stringify({access_token:jwt(B)});}},fetch:(u,i)=>{network.push([u,i]);return new Promise(r=>response=r);}});
 return {f:window.fixture,switch(id,sub=id){owner=id;token=sub?jwt(sub):'';},step(){cursorSteps.shift()?.();},drain(){while(cursorSteps.length)cursorSteps.shift()();},get opened(){return opened;},network,respond(r){response(r);}};
}
test('social API uses only the verified profile session, not other stored tokens',async()=>{const x=setup();assert.equal(x.f.token(),jwt(A));x.switch(A,B);assert.equal(x.f.token(),'');await assert.rejects(x.f.api({action:'status'}));assert.equal(x.network.length,0);x.switch('');assert.equal(await x.f.lastCreative(),null);assert.equal(x.opened,0);});
test('last creative selects most recent own row with matching key AND owner',async()=>{const x=setup([{key:A+'|1',value:{owner:A,data:'first',ts:1}},{key:B+'|2',value:{owner:B,data:'secret',ts:9}},{key:'legacy',value:{data:'legacy',ts:12}},{key:B+'|bad',value:{owner:A,data:'mismatch',ts:13}},{key:A+'|3',value:{owner:A,data:'latest',ts:2}}]);const p=x.f.lastCreative();x.drain();assert.equal((await p).data,'latest');});
test('pending creative selection is dropped when the account changes',async()=>{const x=setup([{key:A+'|1',value:{owner:A,data:'secret',ts:1}}]);const p=x.f.lastCreative();x.step();x.step();x.switch(B);x.drain();assert.equal(await p,null);});
test('pending social response cannot hydrate a new account',async()=>{const x=setup();const p=x.f.api({action:'status'});assert.equal(x.network[0][1].headers.Authorization,'Bearer '+jwt(A));x.switch(B);x.respond({ok:true,json:async()=>({ok:true})});await assert.rejects(p,/Sessão alterada/);});
test('local upload will not fetch the previous account media',async()=>{const x=setup();await assert.rejects(x.f.uploadLocal({owner:B,src:'blob:old'}),/Sessão alterada/);assert.equal(x.network.length,0);});
