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
const analyze=src.slice(src.indexOf('async function autoAnalyzeUploadedProduct('),src.indexOf('function resetWorkspaceForNewProductUpload()'));
assert.doesNotMatch(analyze,/describeProductAuto\(|callApi\(/);
const clean=src.slice(src.indexOf('window.NX_AUTO_CLEAN_TRIGGER = function'),src.indexOf('btnGen3Angles?.addEventListener'));
assert.match(clean,/__nxHeroCleanOk = false/);
assert.doesNotMatch(clean,/generateSingleHeroPng\(|callApi\(/);
console.log("Contrato local: 10 validações + 5 guardas de integração aprovados. Sem chamadas externas.");
// New integration: the original provider result is transferred without re-synthesizing.
const transfer=src.slice(src.indexOf('document.getElementById("btnUseVoiceInImportedVideo")?.addEventListener'),src.indexOf('document.getElementById("btnUseVoiceInVideo")?.addEventListener'));
assert.match(transfer,/labStudioVoice = \{file:audioBlob, text:res\.pilot\?res\.narrationText:text, engine:res.engine/);
assert.match(transfer,/labVoiceScript.value = labStudioVoice.text/);
assert.doesNotMatch(transfer,/generateVoiceWithTripleFallback|callApi\(|fetchMediaBlob/);
const sync=src.slice(src.indexOf('document.getElementById("btnLabSyncLocal")?.addEventListener'),src.indexOf('btnRunVideoLab.addEventListener("click"'));
assert.match(sync,/NX_LOCAL_CAPTION.request\(source/);
assert.doesNotMatch(sync,/callApi\(|generateVoiceWithTripleFallback/);
const bridge=fs.readFileSync(require("node:path").join(__dirname,"../nexora-local-caption.js"),"utf8");
assert.match(bridge,/event.origin!==LOCAL\|\|event.source!==popup\|\|event.data\?\.nonce!==nonce/);
assert.match(bridge,/popup.postMessage\(\{type:"nx-caption-input",nonce,blob:voice,language\},LOCAL\)/);
console.log("Ponte da voz original: transferência do Blob e sincronização local isoladas do provedor de síntese.");
