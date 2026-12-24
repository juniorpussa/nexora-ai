"use strict";
const $=id=>document.getElementById(id);
const file=$("file"), run=$("run"), download=$("download"), state=$("state"), send=$("sendStudio");
$("previewBg").addEventListener("change",()=>{const frame=$("resultFrame");frame.classList.toggle("dark",$("previewBg").value==="dark");frame.classList.toggle("light",$("previewBg").value==="light");});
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
    state.textContent="Recorte Premium V6 concluído"+(ms>0?" em "+(ms/1000).toFixed(2).replace(".",",")+" s":"")+". Confira as bordas em fundo preto e branco.";
  }catch(err){state.textContent="Não foi possível recortar: "+err.message;}
  finally{busy=false;run.disabled=false;file.disabled=bridge;}
});
send.addEventListener("click",()=>{
  if(!bridge||busy||!resultBlob)return;
  window.opener.postMessage({type:"nx-cut-result",nonce,blob:resultBlob},STUDIO);
  state.textContent="PNG enviado para o Studio. Retorne à janela da NEXORA para aplicar e revisar.";
  send.disabled=true;
});

// Same loopback motor, same token and origin boundary; no external API.
const captionNonce=/^#nx-caption=([0-9a-f]{32})$/.exec(location.hash)?.[1];
if(captionNonce&&window.opener){
  $("captionPanel").hidden=false;
  document.querySelector("h1").textContent="Legendas sincronizadas";
  document.querySelector("main > p").textContent="Faster-Whisper CPU local. A voz original permanece intacta.";
  for(const el of document.querySelectorAll("main > section"))if(el.id!=="captionPanel")el.hidden=true;
  const status=$("captionState"),start=$("captionRun"),send=$("captionSend");
  let voice=null,language="pt",doc=null,inProgress=false;
  window.addEventListener("message",event=>{
    if(event.origin!==STUDIO||event.source!==window.opener||event.data?.nonce!==captionNonce||event.data.type!=="nx-caption-input"||voice||inProgress)return;
    const f=event.data.blob,lang=event.data.language;
    if(!(f instanceof Blob)||!f.size||f.size>20*1024*1024||!["pt","en","es"].includes(lang))return;
    voice=f;language=lang;start.disabled=false;status.textContent="Narração original recebida. Clique em Sincronizar localmente.";
  });
  window.opener.postMessage({type:"nx-caption-ready",nonce:captionNonce},STUDIO);
  start.addEventListener("click",async()=>{
    if(!voice||inProgress)return;
    inProgress=true;start.disabled=true;send.hidden=true;doc=null;status.textContent="Sincronizando no computador...";
    try{
      const response=await fetch("/transcribe",{method:"POST",headers:{"Content-Type":voice.type.split(";")[0]||"application/octet-stream","X-Nexora-Language":language,"X-Nexora-Token":document.querySelector('meta[name="nexora-token"]').content},body:voice});
      if(!response.ok)throw Error(await response.text());
      doc=await response.json();
      if(doc.version!==1||!Array.isArray(doc.chunks)||!doc.chunks.length)throw Error("Legenda inválida.");
      send.hidden=false;send.disabled=false;status.textContent=doc.chunks.length+" palavras sincronizadas. Nenhuma cobrança de API.";
    }catch(e){status.textContent=e.message;}
    finally{inProgress=false;start.disabled=false;}
  });
  send.addEventListener("click",()=>{
    if(!doc||inProgress)return;
    window.opener.postMessage({type:"nx-caption-result",nonce:captionNonce,doc},STUDIO);
    send.disabled=true;status.textContent="Legendas enviadas ao Studio.";
  });
}

// Existing loopback motor: pair is transferred only from the authorized Studio tab.
const fidelityNonce=/^#nx-fidelity=([0-9a-f]{32})$/.exec(location.hash)?.[1];
if(fidelityNonce&&window.opener){
  $("fidelityPanel").hidden=false;
  document.querySelector("h1").textContent="Fidelidade do produto";
  document.querySelector("main > p").textContent="OCR e OpenCV no computador, sem alterar as duas imagens.";
  for(const el of document.querySelectorAll("main > section"))if(el.id!=="fidelityPanel")el.hidden=true;
  const status=$("fidelityState"),start=$("fidelityRun"),sendReport=$("fidelitySend");
  let pair=null,opts=null,report=null,inProgress=false;
  const valid=(b,max)=>b instanceof Blob&&b.size>0&&b.size<=max&&["image/jpeg","image/png","image/webp"].includes(b.type);
  window.addEventListener("message",event=>{
    if(event.origin!==STUDIO||event.source!==window.opener||event.data?.nonce!==fidelityNonce||event.data.type!=="nx-fidelity-input"||pair)return;
    const {reference,candidate,options}=event.data;
    if(!valid(reference,5*1024*1024)||!valid(candidate,12*1024*1024)||!options)return;
    pair={reference,candidate};opts=options;
    $("fidelityReference").src=URL.createObjectURL(reference);$("fidelityCandidate").src=URL.createObjectURL(candidate);
    start.disabled=false;status.textContent="Fotos recebidas. Confira a referência e clique em Comparar localmente.";
  });
  window.opener.postMessage({type:"nx-fidelity-ready",nonce:fidelityNonce},STUDIO);
  function encoded(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve({mime:blob.type,base64:String(reader.result).split(",")[1]});
      reader.onerror=()=>reject(Error("Não foi possível ler a imagem."));
      reader.readAsDataURL(blob);
    });
  }
  start.addEventListener("click",async()=>{
    if(!pair||inProgress)return;
    inProgress=true;report=null;start.disabled=true;sendReport.hidden=true;status.textContent="Comparando no computador...";
    try{
      const [reference,candidate]=await Promise.all([encoded(pair.reference),encoded(pair.candidate)]);
      const response=await fetch("/fidelity",{method:"POST",headers:{"Content-Type":"application/json","X-Nexora-Token":document.querySelector('meta[name="nexora-token"]').content},body:JSON.stringify({reference,candidate,comparable:opts.comparable,brand:opts.brand,grams:opts.grams})});
      if(!response.ok)throw Error(await response.text());
      report=await response.json();
      if(report.version!==1||!Array.isArray(report.alerts)||!Array.isArray(report.review))throw Error("Triagem inválida.");
      status.textContent=(report.alerts.length?"Atenção: "+report.alerts.join(", "):report.review.length?"Revisão necessária.":"Nenhum alerta nos critérios examinados.")+" "+report.review.join("; ")+" A revisão visual continua obrigatória.";
      sendReport.hidden=false;sendReport.disabled=false;
    }catch(e){status.textContent=e.message;}
    finally{inProgress=false;start.disabled=false;}
  });
  sendReport.addEventListener("click",()=>{
    if(!report||inProgress)return;
    window.opener.postMessage({type:"nx-fidelity-result",nonce:fidelityNonce,doc:report},STUDIO);
    sendReport.disabled=true;status.textContent="Triagem devolvida ao Studio. Nenhuma foto foi modificada.";
  });
}
