"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),crypto=require("node:crypto");
if(!globalThis.crypto)Object.defineProperty(globalThis,"crypto",{value:crypto.webcrypto});
const caption=require("../nexora-local-caption.js");
const html=fs.readFileSync("index.html","utf8");
const start=html.indexOf("function nxEcoCaptionPicker("),end=html.indexOf("async function nxEcoRetrieve(",start);
assert.ok(start>0&&end>start);
const voice=new Blob(["test voice bytes"],{type:"audio/mpeg"});
const hash=crypto.createHash("sha256").update("test voice bytes").digest("hex");
const doc={version:1,audioSha256:hash,duration:9.61,chunks:[{text:"Veja",timestamp:[.02,.3]},{text:"agora",timestamp:[.31,.6]}]};
const asFile=x=>new Blob([JSON.stringify(x)],{type:"application/json"});
const session={voice,readOnly:true,text:"stale"},messages=[],controls=[];
let closes=0;
class AC{constructor(){this.state="suspended"}async resume(){this.state="running"}async decodeAudioData(){return {duration:9.61}}async close(){closes++}}
function elem(tag){return {tag,style:{},items:[],append(x){this.items.push(x)},addEventListener(event,cb){this[event]=cb}}}
const scope={window:{AudioContext:AC,NX_LOCAL_CAPTION:caption},document:{createElement:elem},Blob,AbortController,nxEcoSession:session,activeRunController:null,setAllButtonsDisabled:x=>controls.push(x),nxEcoRecovery:(s,msg)=>messages.push(msg),nxEcoButton:()=>{},downloadBlob:()=>{}};
const picker=vm.runInNewContext(html.slice(start,end)+"\n;nxEcoCaptionPicker",scope);
async function select(file){const box=elem("section");picker(box,session);const input=box.items[0].items[0];assert.equal(input.accept,".json,application/json");input.files=[file];await input.change();assert.equal(scope.activeRunController,null);assert.equal(controls.at(-1),false);}
(async()=>{
 const valid=asFile(doc);await select(valid);assert.equal(session.captionDoc,valid);assert.equal(session.text,"");assert.match(messages.at(-1),/2 palavras sincronizadas/);
 await select(asFile({...doc,audioSha256:"0".repeat(64)}));assert.equal(session.captionDoc,valid);assert.match(messages.at(-1),/não correspondem/);
 await select(asFile({...doc,chunks:[{text:"erro",timestamp:[8,11]}]}));assert.equal(session.captionDoc,valid);assert.match(messages.at(-1),/tempos inválidos/);
 await select(new Blob(["not JSON"]));assert.equal(session.captionDoc,valid);assert.match(messages.at(-1),/JSON não aceito/);
 await select(new Blob([]));assert.equal(session.captionDoc,valid);assert.match(messages.at(-1),/JSON vazio/);
 assert.equal(closes,4);
 const finish=html.slice(html.indexOf("async function nxEcoFinish("),html.indexOf("async function nxEconomyBuild("));
 assert.match(finish,/s\.captionDoc\?Promise\.resolve\(s\.captionDoc\):window\.NX_LOCAL_CAPTION\.request/);
 assert.match(finish,/s\.captionDoc=candidate;/);assert.match(finish,/if\(s\.captionDoc===candidate\)s\.captionDoc=null/);
 assert.doesNotMatch(html.slice(start,end),/callApi|fetch\(|nxEconomyBuild|NX_PAID/);
 console.log("JSON validado contra hash real dos bytes; rejeições preservam legenda anterior; finalização sem nova API.");
})().catch(e=>{console.error(e);process.exitCode=1});
