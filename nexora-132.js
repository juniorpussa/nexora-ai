(function(root){
"use strict";
const $=id=>document.getElementById(id);
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",
  value instanceof Blob?await value.arrayBuffer():new TextEncoder().encode(JSON.stringify(value)))),v=>v.toString(16).padStart(2,"0")).join("");
function payload(ctx,fields) {
  const {title,platform,source,feature,benefit,scene,confirmed,destination}=fields;
  const same=ctx.product===title||ctx.t===title;
  const page=same?ctx:{};
  const evidence=confirmed&&fields.strategy&&fields.hook;
  const attributes=Array.isArray(page.attributes)?page.attributes:Object.entries(page.attributes||{}).map(([k,v])=>k+" "+v);
  return {title,durationSec:fields.duration,engine:"v13.2",profile:"aida",brief:{platform,destination},
    description:[page.d,fields.description].filter(Boolean).join(" ").slice(0,1200),specs:page.s||fields.specs||"",
    page:{title:page.t,attributes,imageCount:page.imageCount,restrictions:page.restrictions},
    listing:{price:page.price,discount:page.discount},facts:{diferenciais:[feature],beneficios:[benefit]},
    review:{title,source,scene,confirmed,
      proof:evidence?[fields.strategy]:[], hooks:evidence?[fields.pattern+"|"+fields.hook]:[],
      priceFresh:confirmed&&fields.offer===true,promotionActive:confirmed&&fields.offer===true,confirmedFacts:[feature],permitted:[benefit],destinationVerified:confirmed}};
}
if(typeof module!=="undefined") {module.exports={payload,digest};return;}
const C=root.NXProduct134,T=root.NXCapture134,result=$("nxResult"),panel=$("nxReview");
const value=id=>$(id)?.value?.trim()||"",checked=id=>$(id).checked;
let current,revision=0,busy=false,automatic=false;
const status=v=>$("nxStatus").textContent=v;
const platform=()=>({universal:"site"})[value("selAdPlatformInline")]||value("selAdPlatformInline");
function destinations(){
 const options=C.actions[platform()]||{};
 $("nxDest").replaceChildren(...Object.entries(options).map(([id,label])=>new Option(label,id)));
}
destinations();
$("selAdPlatformInline").addEventListener("change",destinations);
const argumentsOf=s=>["features","specs","benefits","differences","materials","quantity","weight","dimensions","reviews","pain","price","previousPrice","discount","coupon","shipping","conditions"].flatMap(k=>s.fields[k]||[]);
function invalidate(){
 current=null;revision++;result.replaceChildren();
}
function render(){
 invalidate();const t=T.snapshot();
 $("nxVerified").checked=false;status(t.state);$("nxContext").textContent=t.sources.map(s=>s.kind+" • "+Object.values(s.fields).flat().join(" · ")).join("\n");
 $("nxFacts").replaceChildren();
 for(const v of new Set(t.sources.flatMap(argumentsOf))){
  const label=document.createElement("label"),box=document.createElement("input");
  box.type="checkbox";box.value=v;label.append(box,document.createTextNode(v));$("nxFacts").append(label);
 }
 if(t.pending||t.state!==C.phases[2])$("nxVerified").checked=false;
}
window.addEventListener("nx-product-state",render);render();
$("nxManual").onclick=()=>{T.reset();T.manual()};
document.addEventListener("input",e=>{
 if(e.target.matches("#nxVoiceFile,#nxAlignment"))return;
 if(panel.contains(e.target)||e.target.matches("#inlineProductName,#productDetailHint,#selAdPlatformInline,#labVideoFile,#minDuration")){
  invalidate();if(e.target.id!=="nxVerified")$("nxVerified").checked=false;
  if(e.target.matches("#labVideoFile,#nxApproved"))$("nxBaseReview").checked=false;
 }
},true);
async function videoDuration(file){
 const v=document.createElement("video");const url=URL.createObjectURL(file);
 try{return await new Promise((ok,no)=>{v.onloadedmetadata=()=>ok(v.duration);v.onerror=()=>no(Error("Vídeo ilegível"));v.src=url})}
 finally{URL.revokeObjectURL(url)}
}
async function collect(){
 const t=T.snapshot();
 if(t.state!==C.phases[2]||t.pending)throw Error(t.state);
 const file=$("nxApproved").files[0]||$("labVideoFile")?.files[0];
 if(!file||!checked("nxBaseReview"))throw Error("Confirme o vídeo aprovado.");
 const [base,duration]=await Promise.all([C.hash(file),videoDuration(file)]);
 const title=value("inlineProductName"),feature=value("nxFeature"),benefit=value("nxBenefit"),scene=value("nxScene");
 const info={title,description:value("productDetailHint"),differences:feature,benefits:benefit,scene,
  niche:root.NEXORA_DETECT_NICHE?.(title+" "+value("productDetailHint")),platform:platform(),destination:value("nxDest")};
 const spec=root.NX_PRODUCT_SPECS;
 if(t.sources.some(x=>["prints","link","extension","photo"].includes(x.kind))&&spec?.specsSummary&&
    t.sources.some(x=>x.fields.specs?.includes(spec.specsSummary)))info.restrictions=spec.restrictions;
 const accepted=[...$("nxFacts").querySelectorAll(":checked")].map(el=>el.value).concat([feature,benefit]).filter(Boolean);
 t.sources.push(C.source("manual",info));
 const proof={};if(value("nxProof"))proof[value("nxProof")]=value("nxProofText");
 const input={...t,base,duration,seconds:Math.round(duration),revision:revision+1,
  review:{id:t.id,base,revision:revision+1,source:value("nxSource"),title,scene,platform:platform(),destination:value("nxDest"),proof,
    accepted,confirmed:checked("nxVerified"),destinationVerified:checked("nxVerified"),identityReviewed:checked("nxIdentity"),
    policyReviewed:checked("nxPolicy"),reviewsVerified:checked("nxReviews"),offerVerified:checked("nxOffer"),
    offerUntil:value("nxOfferUntil")?new Date(value("nxOfferUntil")).toISOString():null}};
 C.analyze(input);return input;
}
async function post(body,path="/api/commercial-134"){
 const session=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.includes("auth-token")))||"null");
 if(!session?.access_token)throw Error("Entre na conta.");
 const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+session.access_token,
   ...(body.consent?{"x-nx-intent":"user"}:{})},body:JSON.stringify(body)});
 const data=await r.json();if(!r.ok||data.error)throw Error(data.error||"Ação bloqueada");return data;
}
const run=async fn=>{
 if(busy)return;busy=true;
 try{await fn()}catch(e){status(e.message)}finally{busy=false}
};
function button(label,fn){
 const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=()=>run(fn);result.append(b);
}
function save(file,blob){
 const a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=file;a.textContent="Baixar "+file;
 result.append(a,document.createElement("br"));setTimeout(()=>URL.revokeObjectURL(u),600000);
}
const json=(file,x)=>save(file,new Blob([JSON.stringify(x,null,2)],{type:"application/json"}));
async function act(action,data={}){
 const s=current;
 if(!s)throw Error("Reanalise os dados.");
 const input=await collect(),p=C.analyze(input);p.phase=C.phases[5];
 if(s!==current||await C.hash(p)!==s.hash)throw Error("Contexto alterado.");
 const out=await post({action,hash:s.hash,...data});
 if(s!==current)throw Error("Resposta obsoleta.");
 if(out.context)show(out);
 return out;
}
function show(s){
 current=s;result.replaceChildren();status(s.stage==="ready"?C.phases[5]:s.stage);
 const p=document.createElement("p");p.textContent="V13.4 • "+s.context.title+" • "+s.hash.slice(0,12)+" • "+s.context.facts.map(f=>f.value).join(" · ");result.append(p);
 if(["ready","review","failed"].includes(s.stage)&&s.attempt<2)button(s.attempt?"Corrigir e reavaliar":"Criar e auditar",async()=>{
  if(confirm("Autorizar até duas chamadas Gemini para esta rodada? Exige orçamento liberado pelo responsável."))await act("write",{consent:true});
 });
 if(s.stage==="review")s.rows.forEach((row,index)=>{
  const p=document.createElement("p");p.textContent=row.script+" • "+row.errors.join(", ");result.append(p);
  for(const f of row.findings||[]){const line=document.createElement("div");line.textContent=[f.criterion,f.score,f.why,f.fix].join(" · ");result.append(line)}
  if(row.eligible)button("Aprovar este texto",()=>act("approve",{index,script:row.script,confirm:true}));
 });
 if(s.script)result.append(document.createTextNode(s.script));
 if(s.stage==="approved")button("Solicitar uma amostra de voz",async()=>{
  if(!confirm("Autorizar uma síntese de voz? Estimativa interna de 1 crédito. A tarifa externa exige aprovação separada."))return;
  const input=await collect(),p=C.analyze(input);p.phase=C.phases[5];
  if(current!==s||await C.hash(p)!==s.hash)throw Error("Contexto alterado.");
  const q=await post({action:"submit_tts",text:s.script,hash:s.hash,consent:true},"/api/generate");
  const answer=q.statusUrl?await root.pollFalJob(q):q;
  const url=answer.audioUrl||answer.audio_url||answer.result?.audio?.url;
  if(!url||s!==current)throw Error("Revise a amostra na fila.");
  const audio=document.createElement("audio");audio.controls=true;audio.src=url;result.append(audio);
  button("Transcrever esta amostra",async()=>{
   if(!confirm("Autorizar uma transcrição Whisper desta amostra?"))return;
   const q=await post({action:"transcribe_words",audioUrl:url},"/api/generate");
   const a=q.statusUrl?await root.pollFalJob(q):q;
   const words=(a.result?.chunks||a.chunks||[]).map(w=>({word:w.word||w.text,start:w.start??w.timestamp?.[0],end:w.end??w.timestamp?.[1]}));
   if(!words.length)throw Error("Revisar transcrição");
   json("alinhamento.json",{source:"whisper",words});
  });
 });
}
async function prepare(){
 panel.open=true;const token=revision;status(C.phases[3]);const input=await collect();
 if(revision!==token)throw Error("Extração alterada");
 const s=await post({action:"prepare",input});if(revision===token){status(C.phases[4]);show(s)}
}
$("nxPlan").onclick=()=>run(prepare);
function automaticReview(){
 if(automatic)return;automatic=true;
 queueMicrotask(()=>{automatic=false;if(!current){panel.open=true;if(checked("nxVerified")&&checked("nxBaseReview"))run(prepare);else status("Aguarde a extração e confira a ficha, os argumentos e a base.")}});
}
root.NX_GENERATE_NARRATION=automaticReview;
root.NXReview134={request:automaticReview,platform:()=>{destinations();invalidate();$("nxVerified").checked=false}};
async function alignment(){
 const f=$("nxAlignment").files[0];if(!f)throw Error("Envie o JSON de alinhamento");return JSON.parse(await f.text());
}
$("nxCheckVoice").onclick=()=>run(async()=>{
 const file=$("nxVoiceFile").files[0],a=await alignment();
 if(!file||!confirm("Ouvi a voz inteira e confirmo as notas auditivas e os tempos do arquivo."))return;
 const ac=new AudioContext();let buf;
 try{buf=await ac.decodeAudioData(await file.arrayBuffer())}finally{await ac.close()}
 let peak=0;for(let i=0;i<buf.numberOfChannels;i++)for(const x of buf.getChannelData(i))peak=Math.max(peak,Math.abs(x));
 await act("reviewVoice",{confirm:true,voice:{source:a.source,words:a.words,review:a.review,uncertain:a.uncertain,duration:buf.duration,sha256:await C.hash(file),peakDb:20*Math.log10(peak)}});
});
$("nxCaptions").onclick=()=>run(async()=>{
 const a=await alignment(),file=$("nxVoiceFile").files[0];
 if(!file||current?.voiceHash!==await C.hash(file))throw Error("Selecione a voz aprovada");
 const out=await act("captions",{scenes:a.scenes,mixApproved:a.mixApproved===true});
 save("legendas.ass",new Blob([out.ass]));json("revisao-134.json",out.manifest);
 status("Preparado para FFmpeg local. Auditoria final pendente.");
});
})(globalThis);

// A ponte só aparece com o serviço isolado montado na mesma origem.
if(typeof window!=="undefined"&&window.NXCapture134&&window.fetch){
 fetch("/v14/health").then(r=>r.ok&&r.json()).then(data=>{
  const panel=document.getElementById("nxReview");
  if(data?.version!==14||!panel)return;
  const button=document.createElement("button");button.type="button";button.textContent="Revisar comercial na homologação";
  button.onclick=()=>{
   const snap=window.NXCapture134.snapshot();
   if(snap.pending||snap.state!==window.NXProduct134.phases[2])return;
   const get=id=>document.getElementById(id),value=id=>get(id)?.value||"";
   const target=(value("selAdPlatformInline").replace("universal","site"))+"/"+value("nxDest");
   const message={type:"nx14-capture",url:value("nxLinkInput"),record:window.NXCapture134.record(),title:value("inlineProductName"),listing:value("nxSource")||value("productDetailHint"),sources:snap.sources,target,
    file:get("nxApproved")?.files[0]||get("labVideoFile")?.files[0],prints:(window.NexoraPrints?.items||[]).map(x=>x.dataUrl)};
   const child=window.open("/v14/","_blank");
   function receive(e){
    if(e.origin!==location.origin||e.source!==child||e.data!=="nx14-ready")return;
    window.removeEventListener("message",receive);child.postMessage(message,location.origin);
   }
   window.addEventListener("message",receive);
  };
  // Na homologação, o botão principal continua no mesmo projeto e usa o
  // compositor V14. Nunca envia o texto aprovado ao sintetizador legado.
  window.addEventListener("click",e=>{
   if(!e.target.closest?.("#btnBuild,#btnBuildMirror,#btnDockBuild"))return;
   const v=window.__nxSalesV3,get=id=>document.getElementById(id)?.value;
   const id=v?.id||new URLSearchParams(location.search).get("nx14Project");
   // Sem base ou projeto V14, preservar a criação e a retomada das cenas.
   if(!id&&!v&&!document.getElementById("nxApproved")?.files[0]&&!document.getElementById("labVideoFile")?.files[0])return;
   e.preventDefault();e.stopImmediatePropagation();
   if(id&&(!v||(v.title===get("inlineProductName")?.trim()&&v.sec===Number(get("minDuration"))&&v.platform===get("selAdPlatformInline")))){
    window.open("/v14/?id="+encodeURIComponent(id),"_blank","noopener");return;
   }
   button.click();
  },true);
  panel.append(button);
 }).catch(()=>{});
}
