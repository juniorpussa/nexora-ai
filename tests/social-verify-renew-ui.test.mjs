import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const src=fs.readFileSync(new URL('../social-publisher.js',import.meta.url),'utf8');
const boot='  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();';
assert.ok(src.includes(boot));
const script=src.replace(boot,'  renderCards=window.renderCards;msg=window.msg;window.fixture={verifyConnections,renewConnections,state};');
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const jwt=id=>'x.'+Buffer.from(JSON.stringify({sub:id})).toString('base64url')+'.x';
function setup(){
 let owner=A,calls=[],pending=[],messages=[],renders=0;
 const btn={disabled:false};
 const window={NexoraSaas:{getMediaOwner:()=>owner,getMediaToken:()=>owner?jwt(owner):''},renderCards(){renders++;},msg(...a){messages.push(a);}};
 vm.runInNewContext(script,{window,atob,document:{getElementById(id){return id==='spVerify'?btn:null;}},
  fetch(url,opts){assert.equal(url,'/api/social');calls.push(JSON.parse(opts.body));return new Promise(resolve=>pending.push(resolve));}});
 return {f:window.fixture,calls,btn,messages,get renders(){return renders;},switch(id){owner=id;},
  respond(checks,ok=true){pending.shift()({ok,json:async()=>({ok,checks})});}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
test('one click renews only expired Google and TikTok grants, never posts',async()=>{
 const x=setup();const p=x.f.verifyConnections();await x.f.verifyConnections();await x.f.renewConnections(['tiktok']);
 assert.equal(x.calls.length,1);assert.equal(x.btn.disabled,true);
 x.respond([{platform:'youtube',status:'refresh_needed'},{platform:'tiktok',status:'refresh_needed'},{platform:'instagram',status:'refresh_needed'},{platform:'facebook',status:'verified'}]);await settle();
 assert.deepEqual(x.calls,[{action:'verify-connections'},{action:'renew-connections',platforms:['youtube','tiktok']}]);
 x.respond([{platform:'youtube',status:'verified'},{platform:'tiktok',status:'verified'}]);await p;
 assert.equal(x.f.state.checks.youtube,'verified');assert.equal(x.f.state.checks.instagram,'refresh_needed');assert.equal(x.renders,1);assert.equal(x.btn.disabled,false);assert.equal(x.messages.at(-1)[1],'ok');
});
test('verified, unavailable and revoked connections do not trigger renewal',async()=>{
 const x=setup();const p=x.f.verifyConnections();x.respond([{platform:'youtube',status:'verified'},{platform:'tiktok',status:'reauth_needed'},{platform:'facebook',status:'unavailable'}]);await p;assert.equal(x.calls.length,1);
});
test('changed user cannot trigger renewal or receive previous user status',async()=>{
 const x=setup();const p=x.f.verifyConnections();x.switch(B);x.respond([{platform:'youtube',status:'refresh_needed'}]);await p;assert.equal(x.calls.length,1);assert.equal(x.renders,0);assert.equal(x.messages.length,0);
});
test('failed renewal preserves status, does not retry, and unlocks control',async()=>{
 const x=setup();const p=x.f.verifyConnections();x.respond([{platform:'youtube',status:'refresh_needed'}]);await settle();x.respond([],false);await p;
 assert.equal(x.f.state.checks.youtube,'refresh_needed');assert.equal(x.calls.length,2);assert.equal(x.btn.disabled,false);assert.equal(x.messages.at(-1)[1],'err');
});
test('account switch while renewing prevents stale success display',async()=>{
 const x=setup();const p=x.f.verifyConnections();x.respond([{platform:'youtube',status:'refresh_needed'}]);await settle();x.switch(B);x.respond([{platform:'youtube',status:'verified'}]);await p;assert.equal(x.renders,0);assert.equal(x.messages.length,0);
});
