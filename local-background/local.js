"use strict";
const $=id=>document.getElementById(id);
const file=$("file"), run=$("run"), download=$("download"), state=$("state");
let sourceUrl=null, resultUrl=null;
function clearResult(){
  if(resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl=null; $("after").removeAttribute("src"); $("empty-out").hidden=false;
  download.hidden=true; download.removeAttribute("href");
}
file.addEventListener("change",()=>{
  clearResult(); if(sourceUrl)URL.revokeObjectURL(sourceUrl);
  sourceUrl=null; $("before").removeAttribute("src"); $("empty-in").hidden=false;
  const f=file.files[0];
  run.disabled=true;
  if(!f){state.textContent="Escolha uma foto.";return;}
  if(!["image/jpeg","image/png","image/webp"].includes(f.type)||f.size>5*1024*1024||!f.size){state.textContent="Use JPG, PNG ou WebP de até 5 MB.";return;}
  sourceUrl=URL.createObjectURL(f); $("before").src=sourceUrl; $("empty-in").hidden=true;
  run.disabled=false; state.textContent="Foto selecionada. Pronto para processar.";
});
run.addEventListener("click",async()=>{
  if(run.disabled||!file.files[0])return;
  const f=file.files[0]; run.disabled=true;file.disabled=true;clearResult();
  state.textContent="Processando no computador. Aguarde...";
  try{
    const response=await fetch("/remove-background",{method:"POST",headers:{"Content-Type":f.type,"X-Nexora-Token":document.querySelector('meta[name="nexora-token"]').content},body:f});
    if(!response.ok)throw new Error(await response.text());
    const blob=await response.blob();
    if(blob.type!=="image/png")throw new Error("Resposta inesperada.");
    resultUrl=URL.createObjectURL(blob);$("after").src=resultUrl;$("empty-out").hidden=true;download.href=resultUrl;download.hidden=false;
    const ms=Number(response.headers.get("X-Nexora-Elapsed-Ms"));
    state.textContent="Recorte concluído"+(ms>0?" em "+(ms/1000).toFixed(2).replace(".",",")+" s":"")+". Confira o resultado.";
  }catch(err){state.textContent="Não foi possível recortar: "+err.message;}
  finally{run.disabled=false;file.disabled=false;}
});
