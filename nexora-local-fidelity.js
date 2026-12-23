/* Triagem local das duas imagens EXATAS. Nenhum provedor; nunca aprova um Hero. */
(function(root){
  "use strict";
  const LOCAL="http://127.0.0.1:8765",REF_MAX=5*1024*1024,CAND_MAX=12*1024*1024;
  const types=["image/png","image/jpeg","image/webp"], SHA=/^[a-f0-9]{64}$/;
  function decodeDataUrl(url,max) {
    const m=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(url||"");
    if(!m || m[2].length>4*Math.ceil(max/3))throw Error("Foto inválida ou acima do limite local.");
    const raw=root.atob(m[2]),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
    if(!bytes.length||bytes.length>max)throw Error("Imagem acima do limite de comparação.");
    return new Blob([bytes],{type:m[1].toLowerCase()});
  }
  function options(input){
    const brand=String(input?.brand||"").trim(),raw=input?.grams, grams=raw===""||raw==null?null:Number(raw);
    if(brand.length>80||/[\u0000-\u001f\u007f]/.test(brand))throw Error("Marca inválida.");
    if(grams!==null&&(!Number.isFinite(grams)||grams<=0||grams>1000000))throw Error("Peso inválido.");
    return {comparable:input?.comparable===true,brand,grams};
  }
  function validate(doc,refHash,candidateHash){
    if(!doc||doc.version!==1||!SHA.test(refHash)||!SHA.test(candidateHash)||doc.referenceSha256!==refHash||doc.candidateSha256!==candidateHash||doc.externalProviderCalls!==0||
      !["alert","review","no-alert"].includes(doc.verdict)||!Array.isArray(doc.alerts)||!Array.isArray(doc.review)||
      doc.alerts.length>12||doc.review.length>20||![...doc.alerts,...doc.review].every(x=>typeof x==="string"&&x.length<=300))throw Error("Triagem não corresponde às imagens atuais.");
    const expected=doc.alerts.length?"alert":doc.review.length?"review":"no-alert";
    if(doc.verdict!==expected)throw Error("Triagem inconsistente.");
    const metrics=doc.metrics;
    if(!metrics||typeof metrics!=="object"||Array.isArray(metrics)||!Object.entries(metrics).every(([k,v])=>["aspect_delta","silhouette_iou","hue_distance"].includes(k)&&Number.isFinite(v)&&v>=0))
      throw Error("Métricas inválidas.");
    return {verdict:expected,alerts:doc.alerts.slice(),review:doc.review.slice(),metrics:{...metrics}};
  }
  // Scoped to one reference and one processed image; changing either invalidates the review.
  function createTracker(){
    let reference="", candidate="", active=null, report=null, attempted=false, reviewed=false;
    return {
      set(url,derived=false){
        if(url && url===candidate && reference && (derived||reference!==candidate))return;
        const keepPending=Boolean(url&&derived&&reference&&attempted);
        if(!url){reference=candidate="";}
        else if(!derived||!reference){reference=candidate=url;}
        else{candidate=url;}
        active=null;report=null;attempted=keepPending;reviewed=false;
      },
      pair(){return reference&&candidate&&reference!==candidate?{reference,candidate}:null;},
      current(){return {report,attempted,reviewed,pending:Boolean(active),reference,candidate};},
      begin(){if(!reference||!candidate||reference===candidate)throw Error("Não há resultado para comparar.");active={reference,candidate};attempted=true;report=null;reviewed=false;return active;},
      finish(ticket,result){if(active!==ticket||ticket.reference!==reference||ticket.candidate!==candidate)return false;active=null;if(result)report=result;return true;},
      invalidate(){if(attempted){active=null;report=null;reviewed=false;}},
      confirm(){if(!report||report.verdict==="alert"||active)return false;reviewed=true;return true;},
      blocked(){return Boolean(active)||Boolean(attempted&&(!report||report.verdict==="alert"||!reviewed));}
    };
  }
  async function hash(blob){return Array.from(new Uint8Array(await root.crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");}
  function request(pair,input,signal){
    let opts;
    try{opts=options(input);if(!pair?.reference||!pair?.candidate||pair.reference===pair.candidate)throw Error("Escolha um resultado diferente da referência.");}
    catch(e){return Promise.reject(e);}
    if(signal?.aborted)return Promise.reject(Error("Comparação cancelada."));
    const nonce=Array.from(root.crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
    const popup=root.open(LOCAL+"/#nx-fidelity="+nonce,"_blank","popup,width=960,height=760");
    if(!popup)return Promise.reject(Error("Janela do motor local bloqueada."));
    return new Promise((resolve,reject)=>{
      let sent=false,settled=false,timer,interval,refHash,candHash;
      function finish(err,value){if(settled)return;settled=true;root.removeEventListener("message",receive);signal?.removeEventListener("abort",abort);root.clearInterval(interval);root.clearTimeout(timer);if(err){try{popup.close()}catch{}reject(err);}else resolve(value);}
      function abort(){finish(Error("Comparação cancelada."));}
      async function receive(event){
        if(event.origin!==LOCAL||event.source!==popup||event.data?.nonce!==nonce||settled)return;
        const m=event.data;
        if(m.type==="nx-fidelity-ready"&&!sent){
          sent=true;root.clearTimeout(timer);timer=root.setTimeout(()=>finish(Error("Tempo de triagem excedido.")),180000);
          try{
            const reference=decodeDataUrl(pair.reference,REF_MAX),candidate=decodeDataUrl(pair.candidate,CAND_MAX);
            [refHash,candHash]=await Promise.all([hash(reference),hash(candidate)]);
            if(settled)return;
            if(refHash===candHash)throw Error("A referência e o resultado são idênticos.");
            popup.postMessage({type:"nx-fidelity-input",nonce,reference,candidate,options:opts},LOCAL);
          }catch(e){finish(e);}
        }else if(m.type==="nx-fidelity-result"&&sent&&refHash&&candHash){
          try{finish(null,validate(m.doc,refHash,candHash));}catch(e){finish(e);}
        }
      }
      root.addEventListener("message",receive);signal?.addEventListener("abort",abort,{once:true});
      timer=root.setTimeout(()=>finish(Error("Motor OCR local indisponível; nenhuma API paga usada.")),10000);
      interval=root.setInterval(()=>{try{if(popup.closed)finish(Error("Janela de comparação fechada."));}catch{}},500);
    });
  }
  const api={options,validate,createTracker,request};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_LOCAL_FIDELITY=api;
})(typeof window!=="undefined"?window:globalThis);
