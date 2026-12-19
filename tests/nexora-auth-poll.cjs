const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const text=fs.readFileSync(path.join(__dirname,"../nexora-saas.js"),"utf8");
const source=text.slice(text.indexOf("  function installFetchInterceptor()"),text.indexOf("  async function boot()"));
function setup({modal=false,session=null}={}){
  const context={state:{session},Headers,calls:0,
    document:{getElementById:()=>({classList:{contains:()=>modal}})},
    renderTopBar(){},openAuthModal(){context.calls++;},
    window:{async fetch(){return new Response(JSON.stringify({error:"Unauthorized"}),{status:401});}}};
  vm.createContext(context);vm.runInContext(source+"\ninstallFetchInterceptor();",context);
  return context;
}
async function request(c,task){await c.window.fetch("/api/generate",{method:"POST",body:JSON.stringify({task})});await new Promise(r=>setTimeout(r,10));}
test("recovery polls never open the login dialog or clear active fields",async()=>{for(const modal of [false,true]){const c=setup({modal});for(const task of ["v5_start","v5_runs","v5_jobs","v5_manifest","v5_budget"])await request(c,task);assert.equal(c.calls,0);}});
test("an explicit generation may prompt auth when no modal is open, not replace an existing one",async()=>{const open=setup({modal:true});await request(open,"generate");assert.equal(open.calls,0);const closed=setup();await request(closed,"generate");assert.equal(closed.calls,1);});
test("stale unauthorized result does not reopen the sign-in after a new session",async()=>{const c=setup();const p=request(c,"generate");c.state.session={access_token:"dummy-new-session"};await p;assert.equal(c.calls,0);});
