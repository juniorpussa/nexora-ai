const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const {webcrypto,createHash}=require("node:crypto");
const bytes=Buffer.from("original narration fixture, not a generated voice");
const voice=new Blob([bytes]), hash=createHash("sha256").update(bytes).digest("hex");
const doc={version:1,audioSha256:hash,duration:10,chunks:[{text:"Olá",timestamp:[0,0.5]}]};
const source=fs.readFileSync(require("node:path").join(__dirname,"../nexora-local-caption.js"),"utf8");
async function simulate(answer,expectedError){
  let listener,nonce,closed=false,sent=0,cleaned=false;
  const popup={get closed(){return closed},close(){closed=true},postMessage(msg,origin){
    assert.equal(origin,"http://127.0.0.1:8765");
    assert.equal(msg.blob,voice);
    assert.equal(msg.language,"pt");
    sent++;
    queueMicrotask(()=>listener({origin,source:popup,data:{type:"nx-caption-result",nonce,doc:answer}}));
  }};
  const window={crypto:webcrypto,open(url){nonce=url.split("=")[1];return popup},
    addEventListener(_,fn){listener=fn},removeEventListener(_,fn){assert.equal(fn,listener);cleaned=true},
    setTimeout,clearTimeout,setInterval,clearInterval};
  vm.runInNewContext(source,{window,Blob});
  const pending=window.NX_LOCAL_CAPTION.request(voice,"pt",{mode:"installed"});
  // A valid-looking message from another origin must be ignored.
  listener({origin:"https://invalid.example",source:popup,data:{type:"nx-caption-ready",nonce}});
  assert.equal(sent,0);
  listener({origin:"http://127.0.0.1:8765",source:popup,data:{type:"nx-caption-ready",nonce}});
  if(expectedError){await assert.rejects(pending,expectedError);assert.equal(closed,true)}
  else assert.equal(await pending,answer);
  assert.equal(sent,1);assert.equal(cleaned,true);
}
(async()=>{
  await simulate(doc);
  await simulate({...doc,audioSha256:"f".repeat(64)},/não correspondem/);
  await simulate({...doc,duration:61},/Legendas inválidas/);
  await simulate({...doc,duration:NaN},/Legendas inválidas/);
  await simulate({...doc,chunks:[{text:"Olá",timestamp:[0,10.2]}]},/tempos inválidos/);
  await simulate({...doc,chunks:[{text:"",timestamp:[0,1]}]},/tempos inválidos/);
  await simulate(null,/Legendas inválidas/);
  console.log("7 casos novos aprovados: áudio original, hash incorreto, duração inválida/excedida, tempos inválidos, texto vazio, resposta ausente. Sem rede nem síntese.");
})().catch(e=>{console.error(e);process.exitCode=1});
