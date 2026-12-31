import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const source=readFileSync(new URL('../nexora-saas.js',import.meta.url),'utf8');
const start=source.indexOf('function openAuthModal(');
const end=source.indexOf('const isRegister = mode === "register";',start);
assert.ok(start>=0 && end>start);
const prefix=source.slice(start,end)+' renders++; }';
function fixture(mode,open=true,blocked=false) {
  const state={authMode:mode};
  const form={value:'draft'};
  const ctx={state,logoutInProgress:blocked,boundaryReload:false,renders:0,
    document:{getElementById:id=>id==='nxExecOverlay'?{classList:{contains:v=>v==='open'?open:v==='nx-auth-full'}}:id==='nxExecEmail'?form:null}};
  runInNewContext(prefix,ctx);
  return {ctx,state,form,openAuth:(...args)=>ctx.openAuthModal(...args)};
}
test('background login prompt preserves in-progress registration and input',()=>{
  const f=fixture('register');
  f.openAuth('login');
  assert.equal(f.state.authMode,'register'); assert.equal(f.ctx.renders,0); assert.equal(f.form.value,'draft');
});
test('background registration prompt cannot replace an open login',()=>{
  const f=fixture('login');f.openAuth('register');
  assert.equal(f.state.authMode,'login');assert.equal(f.ctx.renders,0);
});
test('explicit mode switch works in both directions',()=>{
  const f=fixture('login');f.openAuth('register',true);
  assert.equal(f.state.authMode,'register');assert.equal(f.ctx.renders,1);
  f.openAuth('login');assert.equal(f.ctx.renders,1);
  f.openAuth('login',true);assert.equal(f.state.authMode,'login');assert.equal(f.ctx.renders,2);
});
test('same-mode prompt is idempotent, closed modal opens normally, logout guard stays intact',()=>{
  const f=fixture('login');f.openAuth('login',true);assert.equal(f.ctx.renders,0);
  const closed=fixture('login',false);closed.openAuth('register');assert.equal(closed.ctx.renders,1);
  const blocked=fixture('login',false,true);blocked.openAuth('register',true);assert.equal(blocked.ctx.renders,0);
});
test('only the user-facing mode-switch button passes explicit switch intent',()=>{
  assert.ok(source.includes('openAuthModal(\'\${isRegister ? "login" : "register"}\', true)'));
  assert.ok(source.includes('if (resp.status === 401) openAuthModal("login");'));
});
