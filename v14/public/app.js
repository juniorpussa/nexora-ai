"use strict";
const $=s=>document.querySelector(s),form=$("#import"),view=$("#view"),statusLine=$("[role=status]");
let capture=[],record=null;
window.nxClearCapture=()=>{capture=[];record=null;form.elements.confirmedSource.checked=false;form.elements.title.value="";form.elements.images.value="";form.elements.listing.value="";$("#raw").textContent=""};
form.elements.url.oninput=window.nxClearCapture;
window.NX_HANDLE_CAPTURE=(p,url)=>{
 if(!p||p.blocked)throw Error("Não foi possível confirmar a origem do produto.");
 const {x=[],imageDataUrl,...source}=p;
 if(imageDataUrl&&p.imageUrl&&p.images?.includes(p.imageUrl))x[p.images.indexOf(p.imageUrl)]=imageDataUrl;
 record=source;form.elements.confirmedSource.checked=false;
 form.elements.url.value=url;
 form.elements.title.value=p.title||p.t||p.pageTitle||p.productName||"";
 $("#raw").textContent=JSON.stringify(record,null,2);
 statusLine.textContent=p.description||p.props||p.s||p.d?"Confira a identidade e as fontes antes de continuar.":"Cartão parcial. Faltam descrição ou especificações comprovadas.";
 const dt=new DataTransfer();
 for(const [i,data] of x.entries())if(typeof data==="string"&&/^data:image\/(jpeg|png|webp);base64,/.test(data)){
  dt.items.add(new File([Uint8Array.from(atob(data.split(",")[1]),c=>c.charCodeAt(0))],"preview-"+i+".jpg",{type:data.split(";")[0].slice(5)}));
 }
 if(dt.files.length)form.elements.images.files=dt.files;
};
function add(tag,text,parent=view){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
async function api(route,body){
 const res=await fetch(route,body?{method:"POST",headers:{"X-NX14":"1"},body}:{}),data=await res.json();
 if(!res.ok)throw Error(data.error);return data;
}
function report(e){statusLine.textContent=e.message}
async function submit(url,body){
 document.querySelectorAll("button").forEach(x=>x.disabled=true);
 statusLine.textContent="Processando a etapa. O último estado salvo continua disponível.";
 try{const r=await api(url,body);location.href="/?id="+r.id}
 catch(e){report(e);document.querySelectorAll("button").forEach(x=>x.disabled=false)}
}
form.onsubmit=e=>{
 e.preventDefault();const data=new FormData(form);data.set("record",JSON.stringify(record));data.set("capture",JSON.stringify(capture));submit("/import",data);
};
function details(label,value){
 const d=add("details","");add("summary",label,d);add("pre",JSON.stringify(value,null,2),d);
}
function check(text,key,type="checkbox",value="1"){
 const label=add("label",text),el=document.createElement("input");el.type=type;el.name=key;el.value=value;label.prepend(el);return el;
}
const labels=["importado","produto","cenas","roteiro","voz","prévia","liberado"];
async function init(){
 const cfg=await api("/projects");
 for(const item of cfg.list)add("a",item.title+" · "+item.stage,$("nav")).href="/?id="+item.id;
 for(const [p,opts] of Object.entries(cfg.actions))for(const [d,cta] of Object.entries(opts))form.elements.target.add(new Option(p+" / "+d+" · "+cta,p+"/"+d));
 const id=new URLSearchParams(location.search).get("id");
 if(!id){
  if(opener){
   let guard;
   window.addEventListener("message",async e=>{
    if(e.origin!==location.origin||e.source!==opener||e.data?.type!=="nx14-capture")return;
    const d=e.data;
    const live=opener.NXCapture134?.snapshot();
    if(live&&(live.pending||live.state!==opener.NXProduct134.phases[2]||JSON.stringify(live.sources)!==JSON.stringify(d.sources)))return report(Error("Aguarde o produto atual e reabra a revisão."));
    window.nxClearCapture();
    guard?.abort();
    guard=new AbortController();
    if(live){
     const before=JSON.stringify(live);
     form.addEventListener("submit",evt=>{
      if(opener&&!opener.closed&&before!==JSON.stringify(opener.NXCapture134.snapshot())){
       evt.preventDefault();evt.stopImmediatePropagation();report(Error("Produto atualizado. Reabra a revisão."));
      }
     },{capture:true,signal:guard.signal});
    }
    capture=d.sources;form.elements.title.value=d.title;form.elements.listing.value=d.listing;
    if(d.record&&(d.record.title||d.record.t||d.record.pageTitle))window.NX_HANDLE_CAPTURE(d.record,d.url||d.record.finalUrl);
    else if(d.url)form.elements.url.value=d.url;
    form.elements.target.value=d.target;
    form.elements.url.value ||= d.listing?.match(/https:\/\/(?:[\w.]+\.)?tiktok\.com\/[^\s]+/i)?.[0]||"";
    const files=new DataTransfer(),images=new DataTransfer();
    if(d.file)files.items.add(d.file);
    for(const url of d.prints||[])if(typeof url==="string"&&/^data:image\/(jpeg|png|webp);base64,/.test(url)){
     const bytes=Uint8Array.from(atob(url.split(",")[1]),c=>c.charCodeAt(0));
     images.items.add(new File([bytes],"print.jpg",{type:"image/jpeg"}));
    }
    form.elements.base.files=files.files;if(images.files.length){for(const f of form.elements.images.files)images.items.add(f);form.elements.images.files=images.files;}
    details("Captura recebida",capture);
    form.elements.title.oninput=()=>{record=null;capture=[];form.elements.images.value="";form.elements.base.value="";form.elements.listing.value="";form.elements.url.value="";view.replaceChildren()};
   });
   opener.postMessage("nx14-ready",location.origin);
  }
  return;
 }
 form.remove();
 const s=await api("/project?id="+encodeURIComponent(id)),stage=s.stage,i=labels.indexOf(stage);
 const url=(f,r="media")=>"/"+r+"?id="+s.id+"&file="+f;
 $("#step").textContent="0"+(i+2)+" / "+stage.toUpperCase();
 $("h1").textContent=s.title;
 $("#info").textContent=s.platform+" • "+s.destination+" • "+s.base.width+" × "+s.base.height+" • "+s.base.count+" quadros • "+s.base.fps+" fps";
 add("p","Estimativa de uma rodada • US$ "+s.estimate.total.toFixed(4)+" com uma transcrição Scribe v2. Com arredondamento para um minuto por voz, US$ "+s.estimate.withRounding.toFixed(4)+". Teto global de US$ 10.");
 details("Estimativa por operação",s.estimate);
 details("Consumo e reservas deste comercial",s.ledger);
 const video=add("video","");video.src=url(s.file||s.base.file);video.controls=true;video.setAttribute("controlslist","nodownload");
 const comparison={};
 if(s.file){
  const panel=add("div","");panel.className="compare";
  const left=add("div","Base aprovada",panel),right=add("div","Comercial",panel);
  const original=add("video","",left);original.src=url(s.base.file);original.muted=true;original.playsInline=true;
  right.append(video);
  const sync=()=>{if(Math.abs(original.currentTime-video.currentTime)>.08)original.currentTime=video.currentTime};
  video.onplay=()=>{sync();original.play().catch(report)};
  video.onpause=()=>{original.pause();sync()};
  video.onseeking=video.ontimeupdate=sync;
  video.onratechange=()=>original.playbackRate=video.playbackRate;
  const audio=add("button","Ouvir base aprovada");
  audio.onclick=()=>{
   if(original.muted){video.muted=true;original.muted=false}
   else{original.muted=true;video.muted=false}
   audio.textContent=original.muted?"Ouvir base aprovada":"Ouvir comercial";
  };
  add("p","Use os controles do comercial. Compare o mesmo instante e alterne o áudio.");
  for(const t of s.base.cuts.slice(0,-1)){
   const jump=add("button",t.toFixed(2)+" s");jump.className="cut";
   jump.onclick=()=>{video.pause();original.currentTime=video.currentTime=t};
  }
 }
 details("Base e integridade",{id:s.id,sha256:s.base.hash,cortes:s.base.cuts,revision:s.revision});
 if(i<=2)for(const f of (i===2?s.base.frames:s.images)){const img=add("img","");img.src=url(f.file);img.alt=f.time!==undefined?f.time+"s":"Anúncio"}
 if(i===1){
  details("Página consultada",[s.page?.url,s.page?.collected]);
  details("Estratégia e classificação das evidências",s.productAnalysis);
  details("Leitura das imagens",s.observations);
  add("p","Marque somente fatos comprovados deste produto. Resolva divergências selecionando a fonte correta.");
  s.facts.forEach((f,j)=>check(f.key+" · "+f.value+" — "+(f.origin<0?"anúncio":"imagem "+(f.origin+1))+" · "+f.evidence,"selected","checkbox",j));
  add("input","",add("label","Validade de oferta confirmada (opcional)")).type="datetime-local";
  check("Avaliações verificadas","proof");
 }
 if(s.p)details("Contexto aprovado e cenas",{produto:s.p,cenas:s.scenes});
 if(s.patterns)details("Padrões AIDA selecionados",s.patterns);
 if(i===3){
  s.candidates.forEach((c,j)=>{
   details("Validação final",c.final);
   check(c.c.pattern+" · "+c.script,"choice","radio",j).disabled=!!c.reasons.length;
   details(c.model+" • "+(c.reasons.join(", ")||"elegível"),c.audit);
  });
 }
 if(i>=4)add("p",s.script);
 if(i===4)s.samples.forEach((v,j)=>{
  check(v.model+" • "+v.duration+" s","choice","radio",j);
  const a=add("audio","");a.src=url(v.file);a.controls=true;details("Transcrição e níveis",v);
 });
 if(s.audit)add("p",s.audit.report.profile+" • "+s.audit.report.fps+" fps • "+s.audit.report.frames+" quadros"+(s.audit.report.upscale?" • ampliado da base original":""));
 if(s.audit)details("Auditoria técnica do MP4",s.audit);
 if(i===6){details("Notas aprovadas",{...s.review,...s.comparison});add("a","Baixar MP4").href=url(s.file,"download");return}
 const scores={},names=["Clareza","Pronúncia","Energia","Naturalidade","Ritmo","Integridade","CTA","Equilíbrio"];
 if(i>=4)(i===4?cfg.vocal:cfg.final).forEach((k,j)=>{
  const el=add("input","",add("label",i===4?names[j]:k.replace("_"," ")));el.type="number";el.min=0;el.max=10;el.step=.1;scores[k]=el;
 });
 if(i===5){
  add("h3","Comparação com a base • 0 a 10");
  for(const k of cfg.comparison){
   const el=add("input","",add("label",k));el.type="number";el.min=0;el.max=10;el.step=.1;comparison[k]=el;
  }
 }
 if(i===3&&(s.candidates[0].reasons.length||s.candidates[0].model!=="openai/gpt-6.2-sol")){
  statusLine.textContent="Roteiro sem aprovação V3. Voz bloqueada.";return;
 }
 const confirm=check(["Autorizo analisar as imagens e o anúncio dentro do teto aprovado.","Confirmei identidade, fatos, restrições e destino.","Conferi as cenas e autorizo a redação pelo GPT-6.2 Sol Medium.","Aprovo a seleção e autorizo uma narração.","Ouvi a narração e aprovo a voz selecionada e a composição de teste.","Assisti ao MP4 completo no celular, conferi o cinema e a mixagem e aprovo a entrega."][i],"confirm");
 function next(){
  if(!confirm.checked)return report(Error("Confirme a revisão antes de continuar."));
  submit("/advance?id="+s.id,JSON.stringify({revision:s.revision,confirm:true,index:$("[name=choice]:checked")?.value,selected:[...document.querySelectorAll("[name=selected]:checked")].map(x=>+x.value),proof:!!$("[name=proof]:checked"),until:$("[type=datetime-local]")?.value?new Date($("[type=datetime-local]").value).toISOString():null,comparison:Object.fromEntries(Object.entries(comparison).map(([k,v])=>[k,+v.value])),scores:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,+v.value]))}));
 }
 const btn=add("button",["Analisar anúncio","Analisar cenas","Redigir e auditar","Gerar voz","Compor comercial","Liberar download"][i]);
 btn.onclick=()=>next();
 if(!s.enabled&&i<4){btn.disabled=true;statusLine.textContent="IA bloqueada até validar tarifas, acesso à mídia e aprovação do orçamento deste projeto."}
}
init().catch(report);
