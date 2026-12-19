const test=require("node:test"), assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const config={publicConfig:{supabaseUrl:"https://project.example.supabase.co/",supabaseAnonKey:"test-anon"}};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json"}});
async function setup({initial="",denied=false,providerError=null,configFailure=false,sessionError=false}={}){
  const {createNexoraAuth}=await import("../creative-intelligence-auth.mjs");
  let token=initial,fetchCalls=0,clientCalls=0,signCalls=[];
  const auth=createNexoraAuth({
    fetchImpl:async(url,init)=>{assert.equal(url,"/api/me");assert.equal(init.method,"GET");fetchCalls++;return configFailure&&fetchCalls===1?json({},500):json(config);},
    loadSdk:async()=>({createClient:(url,key,options)=>{
      clientCalls++;assert.equal(url,"https://project.example.supabase.co");assert.equal(key,"test-anon");assert.equal(options.auth.persistSession,true);
      return {auth:{
        getSession:async()=>sessionError?{error:Error("expired")}:{data:{session:token?{access_token:token}:null}},
        signInWithPassword:async(input)=>{signCalls.push(input);if(denied||providerError)return {error:providerError||Error("denied")};token="mock-session";return {data:{session:{access_token:token}}};}
      }};
    }})
  });
  return {auth,calls:()=>({fetchCalls,clientCalls,signCalls})};
}
test("existing session restored through same project without sending credentials",async()=>{
  const t=await setup({initial:"existing"});assert.equal(await t.auth.getAccessToken(),"existing");
  assert.equal(await t.auth.getAccessToken(),"existing");assert.deepEqual(t.calls(),{fetchCalls:1,clientCalls:1,signCalls:[]});
});
test("signed-out session/login succeeds in same SDK without creative API calls",async()=>{
  const t=await setup();assert.equal(await t.auth.getAccessToken(),"");
  assert.equal(await t.auth.signIn("tester@example.com","not-a-real-password"),true);
  assert.equal(await t.auth.getAccessToken(),"mock-session");assert.equal(t.calls().signCalls.length,1);
});
test("rejected login does not fabricate authentication or expose provider response",async()=>{
  const t=await setup({denied:true});await assert.rejects(t.auth.signIn("tester@example.com","wrong"),/Não foi possível entrar/);assert.equal(await t.auth.getAccessToken(),"");
});
test("configuration failure blocks session and permits retry without paid calls",async()=>{
  const t=await setup({configFailure:true});await assert.rejects(t.auth.getAccessToken(),/configuração de acesso/);assert.equal(await t.auth.getAccessToken(),"");assert.equal(t.calls().fetchCalls,2);
});
test("invalid session is surfaced without silently signing in or generating",async()=>{
  const t=await setup({sessionError:true});await assert.rejects(t.auth.getAccessToken(),/sessão não pôde/);assert.equal(t.calls().signCalls.length,0);
});
test("login is a separate accessible form and does not navigate or submit a creative",()=>{
  const html=fs.readFileSync(path.resolve(__dirname,"../creative-intelligence.html"),"utf8");
  const ui=fs.readFileSync(path.resolve(__dirname,"../creative-intelligence-ui.mjs"),"utf8");
  assert.match(html,/<label for="loginEmail">/);assert.match(html,/<label for="loginPassword">/);
  assert.match(html,/<\/form><\/section><p id="sessionReady"[^>]*>[^<]*<\/p>\s*<form id="form">/);
  assert.doesNotMatch(html,/href="\/index\.html"/);
  const login=ui.slice(ui.indexOf('$("loginForm").addEventListener'),ui.indexOf("async function restoreSession"));
  assert.match(login,/await auth\.signIn/);assert.doesNotMatch(login,/creative-generate|location\.|\.click\(/);
});

test("auth diagnostics distinguish credential rejection, throttling and connection errors without exposing provider messages",async()=>{
  for(const [err,pattern] of [[{code:"invalid_credentials",message:"private payload"},/não reconhecidos/],[{code:"email_not_confirmed",message:"private payload"},/confirmado/],[{status:429,message:"private payload"},/Limite de tentativas/],[{name:"AuthRetryableFetchError",message:"private payload"},/temporariamente indisponível/]]){
    const t=await setup({providerError:err});
    await assert.rejects(t.auth.signIn("tester@example.com","test-only"),error=>pattern.test(error.message)&&!error.message.includes("private payload"));
    assert.equal(await t.auth.getAccessToken(),"");
  }
});
