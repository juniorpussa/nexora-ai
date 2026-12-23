/* Auth/DOM/network doubles only; no real Supabase, AI or payments. */
const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const test = require("node:test");
const source = fs.readFileSync(__dirname + "/../nexora-saas.js", "utf8");
const A = { access_token: "fixture-A", user: { id: "A" } };
const B = { access_token: "fixture-B", user: { id: "B" } };
const R = { ...A, access_token: "fixture-A-renewed" };
const response = (s, credits = 8, admin = s.user.id === "A") => Response.json({
  user: { id: s.user.id, email: s.user.id + "@example.test", credits, plan_name: "Fixture", is_admin: admin },
  ledger: [{ description: "private-" + s.user.id, delta: 1 }],
  adminUsers: [{ id: "other-fixture", email: "private-admin@example.test" }]
});
const config = { publicConfig: { supabaseUrl: "https://example.supabase.test", supabaseAnonKey: "fixture" } };
const defer = () => { let resolve; const promise = new Promise(r => resolve = r); return { resolve, promise }; };
function storage() {
  const data = new Map();
  return { get length() { return data.size; }, key: i => [...data.keys()][i], getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k) };
}
async function harness(initial=A) {
  const elements = new Map(), modalIds = new Set(), delay = [], calls = [];
  const make = id => {
    let html = "";
    const classes = new Set();
    const el = { id, textContent:"", value:"", style:{}, classList:{add:(...c)=>c.forEach(x=>classes.add(x)),remove:(...c)=>c.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:()=>{}},
      setAttribute(){}, removeAttribute(){}, addEventListener(){}, focus(){},
      replaceChildren(){this.innerHTML="";},
      get innerHTML(){return html;}, set innerHTML(h){html=h;if(id==="nxExecModalCard"){for(const old of modalIds)elements.delete(old);modalIds.clear();for(const m of h.matchAll(/id="([^"]+)"/g)){modalIds.add(m[1]);make(m[1]);}}}
    };
    elements.set(id,el);return el;
  };
  for(const id of ["nexoraLuxurySaasStyles","nxExecTopBar","nxExecOverlay","nxExecModalCard","nxExecPlanText","nxExecCreditsPill","nxExecUserEmail","nxExecBtnAuth","nxExecBtnAdmin","nxExecBtnPlans","nxExecBtnLedger"])make(id);
  let ready, event, current=initial, profileHandler, genHandler, logoutHandler;
  const sdk={auth:{
    getSession:async()=>({data:{session:current}}),
    onAuthStateChange:fn=>{event=fn;},
    signOut:async()=>{if(logoutHandler) await logoutHandler(); current=null; event("SIGNED_OUT",null);},
    signInWithPassword:async()=>{current=B; event("SIGNED_IN",B);return {data:{session:B}};}
  }};
  const mock=async(input,init={})=>{
    const raw=typeof input==="string"?input:input.url||String(input);
    const u=new URL(raw,"https://nexora.test/");
    const headers=new Headers(init.headers ?? input.headers ?? {});
    calls.push({url:u.href,headers});
    if(u.origin!=="https://nexora.test")return Response.json({credits:999999});
    if(u.pathname==="/api/me") {
      const token=headers.get("authorization");
      if(!token)return Response.json(config);
      if(profileHandler)return profileHandler(token,init);
      const session=[A,B,R].find(s=>"Bearer "+s.access_token===token);
      return session?response(session):Response.json({}, {status:401});
    }
    if(u.pathname==="/api/generate")return genHandler?genHandler():Response.json({credits:8});
    return Response.json({});
  };
  const ctx=vm.createContext({URL,URLSearchParams,Headers,Request,Response,console,fetch:mock,location:new URL("https://nexora.test/"),
    supabase:{createClient:()=>sdk},sessionStorage:storage(),localStorage:storage(),
    document:{body:{},readyState:"loading",getElementById:id=>elements.get(id)||null,addEventListener:(k,fn)=>{if(k==="DOMContentLoaded")ready=fn;}},
    setTimeout:(fn,ms)=>{if(ms===0)delay.push(fn);return 1;}
  });
  ctx.window=ctx;
  vm.runInContext(source,ctx);
  await ready();
  const flush=async()=>{for(const fn of delay.splice(0))fn();await new Promise(r=>setImmediate(r));};
  return {ctx, elements, calls, flush, api:ctx.NexoraSaas,
    emit:(type,s)=>{current=s;event(type,s);},
    profile:fn=>profileHandler=fn, gen:fn=>genHandler=fn, logout:fn=>logoutHandler=fn,
    email:()=>elements.get("nxExecUserEmail").textContent, admin:()=>elements.get("nxExecBtnAdmin").style.display,
    balance:()=>elements.get("nxExecCreditsPill").textContent
  };
}
test("late admin profile cannot overwrite second account; private modal cleared immediately",async()=>{
  const h=await harness();assert.equal(h.email(),"A@example.test");
  await h.api.openAdminModal();assert.match(h.elements.get("nxExecModalCard").innerHTML,/private-admin/);
  const old=defer();h.profile(token=>token==="Bearer "+A.access_token?old.promise:response(B,17,false));
  const pending=h.api.refreshProfileFromServer();h.emit("SIGNED_IN",B);
  assert.equal(h.email(),"");assert.equal(h.admin(),"none");assert.equal(h.elements.get("nxExecModalCard").innerHTML,"");
  await h.flush();assert.equal(h.email(),"B@example.test");
  old.resolve(response(A,3054));await pending;assert.equal(h.email(),"B@example.test");assert.match(h.balance(),/17/);assert.equal(h.admin(),"none");
});
test("late profiles and generation balance cannot resurrect logged-out account",async()=>{
  const h=await harness(), late=defer(), profile=defer(), logout=defer();
  h.profile(()=>profile.promise);h.gen(()=>late.promise);h.logout(()=>logout.promise);
  const p=h.api.refreshProfileFromServer(), g=h.ctx.fetch("/api/generate");
  const l=h.elements.get("nxExecBtnAuth").onclick();
  assert.equal(h.email(),"");assert.equal(h.admin(),"none");
  h.emit("TOKEN_REFRESHED",R);profile.resolve(response(A,1000));late.resolve(Response.json({credits:777}));await p;await g;await h.flush();
  assert.equal(h.email(),"");assert.doesNotMatch(h.balance(),/777|1000/);
  logout.resolve();await l;h.emit("SIGNED_IN",A);await h.flush();
  assert.equal(h.email(),"");assert.equal(h.admin(),"none");
});
test("old token 401 cannot log out newly authenticated account",async()=>{
  const h=await harness(), old=defer();h.profile(token=>token==="Bearer "+A.access_token?old.promise:response(B,21,false));
  const p=h.api.refreshProfileFromServer();h.emit("SIGNED_IN",B);await h.flush();old.resolve(Response.json({}, {status:401}));await p;
  assert.equal(h.email(),"B@example.test");assert.match(h.balance(),/21/);
});
test("latest profile wins for same token; old token after refresh ignored",async()=>{
  const h=await harness(), old=defer(), newer=defer();let n=0;h.profile(()=>++n===1?old.promise:newer.promise);
  const p=h.api.refreshProfileFromServer(), q=h.api.refreshProfileFromServer();
  newer.resolve(response(A,18));await q;old.resolve(response(A,45));await p;assert.match(h.balance(),/18/);
  const prior=defer();h.profile(token=>token==="Bearer "+A.access_token?prior.promise:response(R,22));
  const pending=h.api.refreshProfileFromServer();h.emit("TOKEN_REFRESHED",R);await h.flush();prior.resolve(response(A,77));await pending;
  assert.equal(h.email(),"A@example.test");assert.match(h.balance(),/22/);
});
test("mismatched user and failed profile clear private status",async()=>{
  const h=await harness();await h.api.openAdminModal();
  h.profile(()=>Response.json({}, {status:503}));await h.api.refreshProfileFromServer();assert.equal(h.email(),"");assert.equal(h.admin(),"none");assert.equal(h.elements.get("nxExecModalCard").innerHTML,"");
  h.profile(()=>response(B));await h.api.refreshProfileFromServer();
  assert.equal(h.email(),"");assert.equal(h.admin(),"none");assert.equal(h.elements.get("nxExecBtnAuth").textContent,"Entrar / Criar Conta");
});
test("authorization only exact same-origin routes, Request retains caller headers",async()=>{
  const h=await harness();
  for(const url of ["https://external.test/api/generate","https://external.test/?x=/api/me","/api/generate-preview","/test?url=/api/checkout"]){
    await h.ctx.fetch(url);assert.equal(h.calls.at(-1).headers.has("authorization"),false);
  }
  await h.ctx.fetch(new Request("https://nexora.test/api/generate",{headers:{"x-fixture":"keep"}}));
  assert.equal(h.calls.at(-1).headers.get("authorization"),"Bearer "+A.access_token);
  assert.equal(h.calls.at(-1).headers.get("x-fixture"),"keep");
  await h.ctx.fetch(new Request("https://nexora.test/api/generate",{headers:{authorization:"Bearer other-fixture"}}));
  assert.equal(h.calls.at(-1).headers.get("authorization"),"Bearer other-fixture");
});
test("admin panel pending across switch cannot be opened by former admin",async()=>{
  const h=await harness(), old=defer();h.profile(token=>token==="Bearer "+A.access_token?old.promise:response(B));
  const p=h.api.openAdminModal();h.emit("SIGNED_IN",B);await h.flush();old.resolve(response(A));await p;
  assert.doesNotMatch(h.elements.get("nxExecModalCard").innerHTML,/private-admin/);
  assert.equal(h.admin(),"none");
});
test("explicit login after logout works without stale admin or auto-navigation",async()=>{
  const h=await harness();await h.elements.get("nxExecBtnAuth").onclick();
  h.elements.get("nxExecEmail").value="fixture@example.test";h.elements.get("nxExecPass").value="fixture";
  await h.elements.get("nxExecAuthSubmit").onclick();await h.flush();
  assert.equal(h.email(),"B@example.test");assert.equal(h.admin(),"none");
  assert.equal(h.elements.get("nxExecOverlay").classList.contains("open"),false);
});
