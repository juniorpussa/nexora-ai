const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"../nexora-saas.js"),"utf8");
const slice=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)+1));
const funcs=slice("  function escapeHtml(","  function loadScript(");
const interceptor=slice("  function installFetchInterceptor(","  async function boot(");
const calls=[];
const response={clone(){return {json:async()=>({})}},status:200};
const window={location:new URL("https://nexora-ai-czd.pages.dev/"),fetch:async(a,b)=>{calls.push({a,b});return response;}};
const state={session:{access_token:"sample-token"},credits:0};
const scope={window,state,Headers,URL,Request,renderTopBar(){},openAuthModal(){}};
vm.createContext(scope);vm.runInContext(funcs+interceptor+"\ninstallFetchInterceptor()",scope);
(async()=>{
 assert.equal(vm.runInContext('escapeHtml("<img onerror=1>")',scope),"&lt;img onerror=1&gt;");
 assert.equal(vm.runInContext('safeCheckoutUrl("https://checkout.stripe.com/c/pay/test")',scope),"https://checkout.stripe.com/c/pay/test");
 for(const url of ["https://checkout.stripe.com.evil.test/","javascript:alert(1)","https://checkout.stripe.com@evil.test/"])assert.equal(scope.safeCheckoutUrl(url),"");
 for(const url of ["/api/generate","/api/me","/api/checkout"]) {
  await window.fetch(url);assert.equal(calls.at(-1).b.headers.get("Authorization"),"Bearer sample-token");
 }
 await window.fetch("https://evil.test/api/generate");assert.equal(calls.at(-1).b.headers,undefined);
 await window.fetch("/api/generate-other");assert.equal(calls.at(-1).b.headers,undefined);
 await window.fetch(new Request("https://nexora-ai-czd.pages.dev/api/generate",{headers:{"x-nx-intent":"user"}}));assert.equal(calls.at(-1).b.headers.get("x-nx-intent"),"user");
 await window.fetch("/api/me",{headers:{Authorization:"Bearer supplied"}});assert.equal(calls.at(-1).b.headers.get("Authorization"),"Bearer supplied");
 const ret=slice("  function handlePaymentReturnBanner(","  function openAuthModal(");
 assert.match(ret,/searchParams.get\("payment"\)/);assert.doesNotMatch(ret,/Pagamento Aprovado|pagamento foi confirmado/);assert.match(ret,/url.pathname \+ url.search \+ url.hash/);
 console.log("SAAS: 13 verificações: origem, cabeçalhos, redirect Stripe, escape HTML, confirmação não forjada.");
})().catch(e=>{console.error(e);process.exitCode=1});
