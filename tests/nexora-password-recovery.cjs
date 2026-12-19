const test=require("node:test"),assert=require("node:assert/strict");
async function setup({rejectSend=false,rejectUpdate=false}={}){
  const {createNexoraRecovery}=await import("../creative-intelligence-auth.mjs");
  const calls=[],changes=[];
  let fn,session=null;
  const client={auth:{
    onAuthStateChange(cb){fn=cb;},
    async getSession(){return {data:{session}};},
    async resetPasswordForEmail(email,opts){calls.push(["email",email,opts]);return rejectSend?{error:{status:429,message:"private text"}}:{data:{}};},
    async updateUser(input){calls.push(["update",input]);return rejectUpdate?{error:{message:"private text"}}:{data:{user:session.user}};}
  }};
  const origin="https://pilot.example.test";
  const auth=createNexoraRecovery({origin,onRecovery:v=>changes.push(v),fetchImpl:async(url,options)=>{
    assert.equal(url,"/api/me");assert.equal(options.method,"GET");
    return new Response(JSON.stringify({publicConfig:{supabaseUrl:"https://mock.example.test",supabaseAnonKey:"fake-key"}}));
  },loadSdk:async()=>({createClient:(url,key,opts)=>{assert.equal(url,"https://mock.example.test");assert.equal(opts.auth.detectSessionInUrl,true);assert.equal(opts.auth.flowType,"implicit");return client;}})});
  await auth.prepare();
  const set=(event,id)=>{session=id?{user:{id},access_token:"test-token"}:null;fn(event,session);};
  return {auth,set,calls,changes};
}
test("request uses the canonical recovery callback; never generates or modifies password",async()=>{
  const t=await setup();assert.equal(await t.auth.send("test@example.test"),true);
  assert.deepEqual(t.calls,[["email","test@example.test",{redirectTo:"https://pilot.example.test/nexora-password-recovery"}]]);
});
test("normal sign-in and URL-independent calls cannot change password",async()=>{
  const t=await setup();t.set("SIGNED_IN","test-user");
  await assert.rejects(t.auth.update("testing-only-password","testing-only-password"),/Abra o link/);
  assert.equal(t.calls.length,0);
});
test("verified recovery session is required and password is changed once",async()=>{
  const t=await setup();t.set("PASSWORD_RECOVERY","test-user");assert.deepEqual(t.changes,[true]);
  await assert.rejects(t.auth.update("testing-only-password","different"),/confirme/);
  await assert.rejects(t.auth.update("short","short"),/12 caracteres/);
  assert.equal(t.calls.length,0);
  assert.equal(await t.auth.update("testing-only-password","testing-only-password"),true);
  await assert.rejects(t.auth.update("testing-only-password","testing-only-password"),/Abra o link/);
  assert.deepEqual(t.calls,[["update",{password:"testing-only-password"}]]);
});
test("session switch invalidates recovery and rejects update",async()=>{
  const t=await setup();t.set("PASSWORD_RECOVERY","test-user");t.set("SIGNED_IN","other-user");
  assert.deepEqual(t.changes,[true,false]);
  await assert.rejects(t.auth.update("testing-only-password","testing-only-password"),/Abra o link/);
  assert.equal(t.calls.length,0);
});
test("rate-limited and failed recovery responses are not leaked or retried",async()=>{
  const t=await setup({rejectSend:true});await assert.rejects(t.auth.send("test@example.test"),/Limite de envios/);assert.equal(t.calls.length,1);
  const q=await setup({rejectUpdate:true});q.set("PASSWORD_RECOVERY","test-user");
  await assert.rejects(q.auth.update("testing-only-password","testing-only-password"),e=>/não foi confirmada/.test(e.message)&&!e.message.includes("private text"));
});
