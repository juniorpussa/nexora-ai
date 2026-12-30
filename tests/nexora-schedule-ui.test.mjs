import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const source=fs.readFileSync(new URL("../social-publisher.js",import.meta.url),"utf8");
const boot='  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();';
assert.ok(source.includes(boot));
const instrumented=source.replace(boot, `  loadStatus = function(){return Promise.resolve();};
  window.testUI = {state,readSlots,submit,toggleSchedule,addSlot,localDateTime};`);
function fixture() {
 const elements=new Map(),calls=[],dialogs=[];
 let answer=false;
 function el(tag="div",id=""){
  let txt="";
  return {tag,id,children:[],value:"",hidden:false,disabled:false,checked:false,attrs:{},
   get textContent(){return txt;},set textContent(v){txt=v;this.children=[];},
   setAttribute(k,v){this.attrs[k]=v;},getAttribute(k){return this.attrs[k];},
   addEventListener(k,fn){this["on"+k]=fn;},
   appendChild(c){this.children.push(c);if(typeof c==="object")c.parent=this;return c;},
   remove(){if(this.parent)this.parent.children=this.parent.children.filter(c=>c!==this);},
   querySelectorAll(tag){const list=[];function walk(n){for(const c of n.children||[]){if(c?.tag===tag)list.push(c);if(typeof c==="object")walk(c);}}walk(this);return list;}
  };
 }
 for(const id of ["spSlots","spSchedule","spScheduleToggle","spNow","spAddSlot","spConfirmSchedule","spScheduleSummary","spMsg","spChk_youtube","spChk_tiktok","spChk_facebook","spChk_instagram","spTitle","spCaption","spTags","spKeywords","spMedia","spTtMode","spTtConsent"])elements.set(id,el("div",id));
 elements.get("spSchedule").hidden=true;elements.get("spChk_youtube").checked=true;elements.get("spChk_tiktok").checked=true;
 elements.get("spCaption").value="Descrição";
 elements.get("spTtMode").value="draft";elements.get("spTtConsent").checked=true;
 elements.get("spMedia").querySelector=tag=>tag==="video"?{duration:10}:null;
 const user="aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa",token="x."+btoa(JSON.stringify({sub:user}))+".x";
 const window={NexoraSaas:{getMediaOwner:()=>user,getMediaToken:()=>token},confirm:s=>{dialogs.push(s);return answer;}};
 const localStorage={"auth-token":"",getItem:()=>JSON.stringify({access_token:token})};
 const ctx={window,document:{getElementById:id=>elements.get(id),createElement:tag=>el(tag),createTextNode:s=>s},
  localStorage,Date,Intl,atob,console,fetch:async(url,init)=>{
   assert.equal(url,"/api/social");const b=JSON.parse(init.body);calls.push(b);
   const d=b.action==="schedule-batch"?{ok:true,scheduled:true,results:b.scheduledForList.flatMap(t=>b.platforms.map(p=>({platform:p,status:"pending",postId:p+"-"+t,scheduledFor:t})))}:{ok:true,scheduled:false,results:[{platform:"youtube",status:"published"}]};
   return {ok:true,json:async()=>d};
  }};
 vm.runInNewContext(instrumented,ctx);
 const ui=window.testUI;ui.state.media={type:"video",libraryId:"bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb",owner:user,source:"Teste"};
 ui.state.tt={owner:user,media:ui.state.media,creator:{accountId:"tt-test",nickname:"Conta de teste",maxDuration:60}};
 return {ui,elements,calls,dialogs,accept(v=true){answer=v;}};
}
async function idle(ui){for(let i=0;i<50&&ui.state.busy;i++)await new Promise(r=>setTimeout(r,0));assert.equal(ui.state.busy,false);}
test("separate buttons wired to schedule and now, no old selector",()=>{
 assert.match(source,/id="spNow">[^<]*PUBLICAR AGORA/);
 assert.match(source,/id="spScheduleToggle"[^>]*>[^<]*AGENDAR PUBLICAÇÃO/);
 assert.match(source,/\$\("spNow"\)\.onclick = function\(\)\{submit\(false\);\}/);
 assert.match(source,/\$\("spConfirmSchedule"\)\.onclick=function\(\)\{submit\(true\);\}/);
 assert.doesNotMatch(source,/id="spMode"/);
});
test("schedule form adds/removes slots, validates duplicates and confirms batch only after consent",async()=>{
 const {ui,elements,calls,dialogs,accept}=fixture();
 ui.toggleSchedule(true);assert.equal(elements.get("spSchedule").hidden,false);
 ui.addSlot();ui.addSlot();
 const slots=elements.get("spSlots");
 const inputs=slots.querySelectorAll("input");assert.equal(inputs.length,3);
 assert.match(elements.get("spScheduleSummary").textContent,/6 publicações/);
 const original=inputs[1].value;inputs[1].value=inputs[0].value;
 ui.submit(true);assert.equal(dialogs.length,0);assert.equal(calls.length,0);
 assert.match(elements.get("spMsg").textContent,/horários repetidos/);
 inputs[1].value=original;
 slots.querySelectorAll("button")[2].onclick();assert.equal(slots.querySelectorAll("input").length,2);
 ui.addSlot();assert.equal(slots.querySelectorAll("input").length,3);
 ui.submit(true);assert.equal(dialogs.length,1);assert.equal(calls.length,0);
 accept();ui.submit(true);await idle(ui);
 assert.equal(calls.length,1);assert.equal(calls[0].action,"schedule-batch");assert.equal(calls[0].scheduledForList.length,3);
 assert.equal(calls[0].scheduledFor,undefined);assert.equal(calls[0].platforms.length,2);assert.equal(calls[0].tiktokOptions.mode,"draft");assert.equal(calls[0].tiktokOptions.consent,true);
 assert.match(elements.get("spMsg").textContent,/6 publicações agendadas/);
 assert.equal(elements.get("spSchedule").hidden,true);
});
test("publish now is separate and requires explicit confirmation",async()=>{
 const {ui,calls,dialogs,accept}=fixture();ui.submit(false);
 assert.equal(dialogs.length,1);assert.equal(calls.length,0);
 accept();ui.submit(false);await idle(ui);assert.equal(calls.length,1);
 assert.equal(calls[0].action,"publish-or-schedule");assert.equal(calls[0].scheduledFor,"now");assert.equal(calls[0].scheduledForList,undefined);
});

test("compact responsive layout lets buttons wrap based on available panel width",()=>{
 assert.match(source,/\.sp-publish-actions\{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-start/);
 assert.match(source,/\.sp-publish-actions button\{box-sizing:border-box;flex:0 1 auto;width:auto;max-width:100%;min-width:0;min-height:36px/);
 assert.doesNotMatch(source,/\.sp-publish-actions\{[^}]*grid-template-columns/);
 assert.match(source,/\.sp-schedule\{box-sizing:border-box;width:100%;max-width:720px;min-width:0/);
 assert.match(source,/#spSlots\{display:grid;grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,320px\),1fr\)\)/);
 assert.match(source,/@media \(max-width:640px\),\(pointer:coarse\)\{[^}]*min-height:44px/);
});

test("TikTok upload requires fresh creator context and explicit consent",()=>{
 const {ui,elements,calls,dialogs}=fixture();elements.get("spTtConsent").checked=false;ui.submit(false);assert.equal(calls.length,0);assert.equal(dialogs.length,0);assert.match(elements.get("spMsg").textContent,/confirme as opções do TikTok/);
});

test("publishing touch layout uses 16px inputs and reachable controls",()=> {
 const src = fs.readFileSync(new URL("../social-publisher.js", import.meta.url),"utf8");
 assert.match(src, /@media \(max-width:640px\),\(pointer:coarse\)\{#nxSpPanel\{box-sizing:border-box;min-width:0;max-width:100%/);
 assert.match(src, /#nxSpPanel select\{font-size:16px;min-width:0;box-sizing:border-box\}/);
 assert.match(src, /#nxSpPanel button,#nxSpPanel select\{min-height:44px\}/);
 assert.match(src, /#nxSpPanel #spQueue\{max-width:100%;-webkit-overflow-scrolling:touch\}/);
});
