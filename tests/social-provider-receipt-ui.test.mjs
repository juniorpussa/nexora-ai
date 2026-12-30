import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../social-publisher.js',import.meta.url),'utf8');
const boot='  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();';
assert.ok(src.includes(boot));
const script=src.replace(boot,'  renderQueue=window.renderQueue;msg=window.msg;window.fixture={providerReceipt,providerConsult,state};');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const jwt=id=>'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';
function setup(){
 let owner=A,calls=[],pending=[],messages=[],renders=0;
 const btn={disabled:false},q={id:'post1',platform:'youtube',status:'published',external_post_id:'Abc12345_-Z'};
 const window={NexoraSaas:{getMediaOwner:()=>owner,getMediaToken:()=>owner?jwt(owner):''},renderQueue(){renders++;},msg(...a){messages.push(a);}};
 vm.runInNewContext(script,{window,atob,document:{},fetch(url,opts){assert.equal(url,'/api/social');calls.push(JSON.parse(opts.body));return new Promise(resolve=>pending.push(resolve));}});
 const f=window.fixture;f.state.queue=[q];
 return {f,q,calls,btn,messages,get renders(){return renders;},switch(id){owner=id;},respond(data,ok=true){pending.shift()({ok,json:async()=>({ok,...data})});}};
}
test('receipt lookup does not publish, duplicate checks blocked',async()=>{
 const x=setup();const p=x.f.providerConsult(x.q,x.btn);await x.f.providerConsult(x.q,x.btn);
 assert.deepEqual(x.calls,[{action:'provider-post-receipt',postId:'post1'}]);assert.equal(x.btn.disabled,true);
 x.respond({postId:'post1',platform:'youtube',status:'public_confirmed'});await p;
 assert.equal(x.q.receiptCheck,'public_confirmed');assert.equal(x.btn.disabled,false);assert.equal(x.renders,1);
});
test('different receipt, failed response, and unknown status never display confirmation',async()=>{
 for(const [data,ok] of [[{postId:'another',platform:'youtube',status:'public_confirmed'},true],[{postId:'post1',platform:'youtube',status:'bogus'},true],[{},false]]){
  const x=setup();const p=x.f.providerConsult(x.q,x.btn);x.respond(data,ok);await p;assert.equal(x.q.receiptCheck,'unavailable');assert.equal(x.messages.at(-1)[1],'err');
 }
});
test('account switch or replaced queue suppresses stale response',async()=>{
 for(const change of [x=>x.switch(B),x=>{x.f.state.queue=[];}]){
  const x=setup();const p=x.f.providerConsult(x.q,x.btn);change(x);x.respond({postId:'post1',platform:'youtube',status:'public_confirmed'});await p;
  assert.equal(x.renders,0);assert.equal(x.messages.length,0);assert.equal(x.q.receiptCheck,undefined);
 }
});
test('missing receipt and pending posts cannot start lookup',async()=>{
 const x=setup();x.q.external_post_id=null;await x.f.providerConsult(x.q,x.btn);x.q.external_post_id='Abc12345_-Z';x.q.status='pending';await x.f.providerConsult(x.q,x.btn);assert.equal(x.calls.length,0);
});
