const assert = require("node:assert/strict");
const fs = require("node:fs");
const caption = require("../nexora-local-caption.js");
const hash = "a".repeat(64);
const doc = {version:1,audioSha256:hash,duration:10,chunks:[{text:"Olá",timestamp:[0.2,0.6]},{text:"agora",timestamp:[0.7,1.0]}]};
assert.deepEqual(caption.validate(doc,hash,10),doc.chunks);
for (const bad of [
  {...doc, version:2}, {...doc,audioSha256:"b".repeat(64)}, {...doc,duration:8},
  {...doc,chunks:[]}, {...doc,chunks:[{text:"fake",timestamp:[-1,1]}]},
  {...doc,chunks:[{text:"fake",timestamp:[9,10.2]}]}, {...doc,chunks:[{text:"fake",timestamp:[1,1]}]},
  {...doc,chunks:[{text:"",timestamp:[0,1]}]}, {...doc,chunks:[...doc.chunks,{text:"fake",timestamp:[0,0.1]}]}
]) assert.throws(()=>caption.validate(bad,hash,10));
const src=fs.readFileSync(require("node:path").join(__dirname,"../index.html"), "utf8");
const lab=src.slice(src.indexOf('btnRunVideoLab.addEventListener("click"'),src.indexOf('  // === KIT 6 ÂNGULOS'));
assert.match(lab,/NX_LOCAL_CAPTION\.load/);
assert.doesNotMatch(lab,/generateVoiceWithTripleFallback|transcribeWordsWithWhisper|callApi\(/);
// New integration: the original provider result is transferred without re-synthesizing.
const transfer=src.slice(src.indexOf('document.getElementById("btnUseVoiceInImportedVideo")?.addEventListener'),src.indexOf('document.getElementById("btnUseVoiceInVideo")?.addEventListener'));
assert.match(transfer,/labStudioVoice = \{file:audioBlob, text:text, engine:res.engine/);
assert.match(transfer,/labVoiceScript.value = labStudioVoice.text/);
assert.doesNotMatch(transfer,/generateVoiceWithTripleFallback|callApi\(|fetchMediaBlob/);
const sync=src.slice(src.indexOf('document.getElementById("btnLabSyncLocal")?.addEventListener'),src.indexOf('btnRunVideoLab.addEventListener("click"'));
assert.match(sync,/NX_LOCAL_CAPTION.request\(source/);
assert.doesNotMatch(sync,/callApi\(|generateVoiceWithTripleFallback/);
assert.match(lab,/audioCtx, false, true/);
assert.match(lab,/local\.duration > 10/);
assert.match(src,/if\(baseOnly===true \|\| localOnly===true\)/);
assert.match(src,/if\(baseOnly===true && subStyle==="none"/);
const bridge=fs.readFileSync(require("node:path").join(__dirname,"../nexora-local-caption.js"),"utf8");
assert.match(bridge,/event.origin!==LOCAL\|\|event.source!==popup\|\|event.data\?\.nonce!==nonce/);
assert.match(bridge,/popup.postMessage\(\{type:"nx-caption-input",nonce,blob:voice,language\},LOCAL\)/);
console.log("Ponte da voz original: transferência do Blob e sincronização local isoladas do provedor de síntese.");

// Empty script is populated from the validated local words; a supplied script is preserved.
const vm=require("node:vm");
const fillCode=sync.match(/if\(!scriptAtStart && \(labVoiceFileInput\.files\[0\] \|\| labStudioVoice\?\.fromFile\)\)\{[\s\S]*?\n        \}/)?.[0];
assert.ok(fillCode);
for(const [scriptAtStart,uploaded,expected,updates,calibrated] of [["",true,"Olá agora",1],["Roteiro original",true,"Roteiro original",0],["Roteiro do Studio",false,"Roteiro do Studio",0],["",false,"",0],["",false,"Olá agora",1,true]]){
  const labVoiceScript={value:scriptAtStart};let calls=0;
  vm.runInNewContext(fillCode,{window:{NX_IMPORT_10S:require("../nexora-import-10s.js")},language:"pt",scriptAtStart,labVoiceFileInput:{files:uploaded?[{}]:[]},labStudioVoice:calibrated?{fromFile:true,text:""}:null,labVoiceScript,doc,updateLabCharUI:()=>calls++});
  assert.equal(labVoiceScript.value,expected);assert.equal(calls,updates);
}
assert.match(lab,/if\(!scriptText && whisperChunks\?\.length\)/);
assert.match(lab,/subStyle!=="none"&&!scriptText/);
console.log("Preenchimento pelo áudio real: cinco casos aprovados; roteiro original preservado.");

const paceClick=src.slice(src.indexOf('document.getElementById("btnLabCalibrateVoice").addEventListener'),src.indexOf('labVoiceFileInput.addEventListener("change"'));
assert.match(paceClick,/NX_VOICE_PACE.prepare\(source/);
assert.match(paceClick,/labLocalCaptionDoc=null;labCaptionFileInput.value=""/);
assert.doesNotMatch(paceClick,/callApi\(|generateVoiceWithTripleFallback|fetchMediaBlob/);
assert.match(paceClick,/prior\?\.calibrated/);
console.log("Ajuste local gratuito mantém a fala e invalida legendas associadas aos bytes antigos.");
