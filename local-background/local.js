"use strict";
const $=id=>document.getElementById(id);
const file=$("file"), run=$("run"), download=$("download"), state=$("state"), send=$("sendStudio");
const STUDIO="https://nexora-release-candidate-202.nexora-ai-czd.pages.dev";
const nonce=/^#nx-cut=([0-9a-f]{32})$/.exec(location.hash)?.[1];
const bridge=Boolean(nonce&&window.opener);
let sourceUrl=null, resultUrl=null, sourceBlob=null, resultBlob=null, busy=false;
function clearResult(){
  resultBlob=null;if(resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl=null; $("after").removeAttribute("src"); $("empty-out").hidden=false;
  download.hidden=true; download.removeAttribute("href"); send.hidden=true;send.disabled=false;
}
function select(f){
  clearResult(); if(sourceUrl)URL.revokeObjectURL(sourceUrl);
  sourceBlob=null;sourceUrl=null; $("before").removeAttribute("src"); $("empty-in").hidden=false;
  run.disabled=true;
  if(!f){state.textContent="Escolha uma foto.";return;}
  if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>5*1024*1024||!f.size){state.textContent="Use JPG, PNG ou WebP de até 5 MB.";return;}
  sourceBlob=f;sourceUrl=URL.createObjectURL(f); $("before").src=sourceUrl;$("empty-in").hidden=true;
  run.disabled=false;state.textContent="Foto selecionada. Confira e clique em Remover fundo.";
}
file.addEventListener("change",()=>select(file.files[0]));
if(bridge){
  file.disabled=true;state.textContent="Aguardando a foto selecionada no Studio...";
  window.addEventListener("message",event=>{
    if(event.origin!==STUDIO||event.source!==window.opener||event.data?.nonce!==nonce||event.data.type!=="nx-cut-input"||sourceBlob||busy||!(event.data.blob instanceof Blob))return;
    select(event.data.blob);
  });
  window.opener.postMessage({type:"nx-cut-ready",nonce},STUDIO);
}
run.addEventListener("click",async()=>{
  if(run.disabled||!sourceBlob||busy)return;
  const f=sourceBlob;busy=true;run.disabled=true;file.disabled=true;clearResult();
  state.textContent="Processando no computador. Aguarde...";
  try{
    const response=await fetch("/remove-background",{method:"POST",headers:{"Content-Type":f.type,"X-Nexora-Token":document.querySelector('meta[name="nexora-token"]').content},body:f});
    if(!response.ok)throw new Error(await response.text());
    const blob=await response.blob();
    if(blob.type!=="image/png")throw new Error("Resposta inesperada.");
    resultBlob=blob;resultUrl=URL.createObjectURL(blob);$("after").src=resultUrl;$("empty-out").hidden=true;download.href=resultUrl;download.hidden=false;
    send.hidden=!bridge;
    const ms=Number(response.headers.get("X-Nexora-Elapsed-Ms"));
    state.textContent="Recorte concluído"+(ms>0?" em "+(ms/1000).toFixed(2).replace(".",",")+" s":"")+". Confira o resultado.";
  }catch(err){state.textContent="Não foi possível recortar: "+err.message;}
  finally{busy=false;run.disabled=false;file.disabled=bridge;}
});
send.addEventListener("click",()=>{
  if(!bridge||busy||!resultBlob)return;
  window.opener.postMessage({type:"nx-cut-result",nonce,blob:resultBlob},STUDIO);
  state.textContent="PNG enviado para o Studio. Retorne à janela da NEXORA para aplicar e revisar.";
  send.disabled=true;
});
