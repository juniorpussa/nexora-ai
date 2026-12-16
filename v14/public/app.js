"use strict";
const $=s=>document.querySelector(s),form=$("#import"),view=$("#view"),statusLine=$("[role=status]");
let capture=[];
function add(tag,text,parent=view){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
}
async function api(route,body){
 const res=await fetch(route,body?{method:"POST",headers:{"X-NX14":"1"},body}:{}),data=await res.json();
 if(!res.ok)throw Error(data.error);return data;
}
function report(e){statusLine.textContent=e.message}
async function submit(url,body){
 const btn=$("button:not([hidden])");
 document.querySelectorAll("button").forEach(x=>x.disabled=true);
 statusLine.textContent="Processando a etapa. O último estado salvo continua disponível.";
 try{const r=await api(url,body);location.href="/?id="+r.id}
 catch(e){report(e);document.querySelectorAll("button").forEach(x=>x.disabled=false)}
}
form.onsubmit=e=>{
 e.preventDefault();const data=new FormData(form);data.set("capture",JSON.stringify(capture));submit("/import",data);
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
   window.addEventListener("message",async e=>{
    if(e.origin!==location.origin||e.source!==opener||e.data?.type!=="nx14-capture")return;
    const d=e.data;
    capture=d.sources;form.elements.title.value=d.title;form.elements.listing.value=d.listing;
    form.elements.target.value=d.target;
    const files=new DataTransfer(),images=new DataTransfer();
    if(d.file)files.items.add(d.file);
    for(const url of d.prints)if(/^data:image\/(jpeg|png|webp);base64,/.test(url)){
     const bytes=Uint8Array.from(atob(url.split(",")[1]),c=>c.charCodeAt(0));
     images.items.add(new File([bytes],"print.jpg",{type:"image/jpeg"}));
    }
    form.elements.base.files=files.files;form.elements.images.files=images.files;
    details("Captura recebida",capture);
    form.elements.title.oninput=()=>{capture=[];form.elements.images.value="";form.elements.base.value="";form.elements.listing.value="";view.replaceChildren()};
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
 const video=add("video","");video.src=url(s.file||s.base.file);video.controls=true;video.setAttribute("controlslist","nodownload");
 details("Base e integridade",{id:s.id,sha256:s.base.hash,cortes:s.base.cuts,revision:s.revision});
 if(i<=2)for(const f of (i===2?s.base.frames:s.images)){const img=add("img","");img.src=url(f.file);img.alt=f.time!==undefined?f.time+"s":"Anúncio"}
 if(i===1){
  details("Leitura das imagens",s.observations);
  add("p","Marque somente fatos comprovados deste produto. Resolva divergências selecionando a fonte correta.");
  s.facts.forEach((f,j)=>check(f.key+" · "+f.value+" — "+(f.origin<0?"anúncio":"imagem "+(f.origin+1))+" · "+f.evidence,"selected","checkbox",j));
  add("input","",add("label","Validade de oferta confirmada (opcional)")).type="datetime-local";
  check("Avaliações verificadas","proof");
 }
 if(s.p)details("Contexto aprovado e cenas",{produto:s.p,cenas:s.scenes});
 if(i===3){
  s.candidates.forEach((c,j)=>{
   check(c.script,"choice","radio",j).disabled=!!c.reasons.length;
   details(c.model+" • "+(c.reasons.join(", ")||"elegível"),c.audit);
  });
  if(s.round<3){add("textarea","").placeholder="Orientação para uma nova rodada";
   add("button","Reavaliar texto").onclick=()=>next(true)}
 }
 if(i>=4)add("p",s.script);
 if(i===4)s.samples.forEach((v,j)=>{
  check(v.model+" • "+v.duration+" s","choice","radio",j);
  const a=add("audio","");a.src=url(v.file);a.controls=true;details("Transcrição e níveis",v);
 });
 if(s.audit)details("Auditoria técnica do MP4",s.audit);
 if(i===6){details("Notas aprovadas",s.review);add("a","Baixar MP4 Full HD").href=url(s.file,"download");return}
 const scores={},names=["Clareza","Pronúncia","Energia","Naturalidade","Ritmo","Integridade","CTA","Equilíbrio"];
 if(i>=4)(i===4?cfg.vocal:cfg.final).forEach((k,j)=>{
  const el=add("input","",add("label",i===4?names[j]:k.replace("_"," ")));el.type="number";el.min=0;el.max=10;el.step=.1;scores[k]=el;
 });
 const confirm=check(["Autorizo analisar as imagens e o anúncio dentro do teto aprovado.","Confirmei identidade, fatos, restrições e destino.","Conferi as cenas e autorizo a comparação de roteiros.","Aprovo a seleção e autorizo comparar as vozes.","Ouvi as amostras e aprovo a voz selecionada e a composição de teste.","Assisti ao MP4 completo no celular, conferi o cinema e a mixagem e aprovo a entrega."][i],"confirm");
 function next(retry=false){
  if(!confirm.checked)return report(Error("Confirme a revisão antes de continuar."));
  submit("/advance?id="+s.id,JSON.stringify({revision:s.revision,confirm:true,retry,index:$("[name=choice]:checked")?.value,selected:[...document.querySelectorAll("[name=selected]:checked")].map(x=>+x.value),proof:!!$("[name=proof]:checked"),until:$("[type=datetime-local]")?.value?new Date($("[type=datetime-local]").value).toISOString():null,feedback:$("textarea")?.value,scores:Object.fromEntries(Object.entries(scores).map(([k,v])=>[k,+v.value]))}));
 }
 const btn=add("button",["Analisar anúncio","Analisar cenas","Comparar roteiros","Comparar vozes","Compor em Full HD","Liberar download"][i]);
 btn.onclick=()=>next();
 if(!s.enabled&&i<4){btn.disabled=true;statusLine.textContent="IA bloqueada. Aguardando autorização financeira, credenciais e tarifas verificadas para este projeto."}
}
init().catch(report);
