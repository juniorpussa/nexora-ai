"use strict";
// Homologação offline: bytes de MP4 existentes + fixtures FFmpeg; nenhuma API ou geração externa.
const A=require("../nexora-action-audit.js"),fs=require("fs"),cp=require("child_process"),path=require("path"),os=require("os"),crypto=require("crypto"),assert=require("node:assert/strict");
const root=path.join(__dirname,".."),temp=fs.mkdtempSync(path.join(os.tmpdir(),"nx-action-")),src=fs.readFileSync(path.join(root,"nexora-v5-commercial.js"),"utf8");
const flow=new Function(src.match(/  function flowPair\([\s\S]*?\n  \}/)[0]+";return flowPair;")();
const run=(a)=>cp.execFileSync("ffmpeg",["-v","error","-y",...a],{maxBuffer:16<<20});
let pass=0,fail=0;
function t(name,fn){try{fn();pass++;console.log("✔ "+name);}catch(e){fail++;console.error("✘ "+name+": "+e.message);}}
const p=n=>path.join(temp,n);
function samples(f){
 const d=+cp.execFileSync("ffprobe",["-v","error","-show_entries","stream=duration","-select_streams","v:0","-of","csv=p=0",f],{encoding:"utf8"}).trim();
 const shot=t=>cp.execFileSync("ffmpeg",["-v","error","-ss",String(t),"-i",f,"-frames:v","1","-vf","scale=64:112,format=gray","-f","rawvideo","-"]);
 const frames=[],pairs=[];
 for(const x of [.12,.30,.48,.66,.84]){const t=Math.min(d*x,d-.25),a=shot(t),b=shot(t+.2);assert.equal(a.length,A.W*A.H);assert.equal(b.length,a.length);frames.push(a);pairs.push(A.motionPair(a,b,flow));}
 return {frames,pairs,digest:crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex")};
}
(async()=>{
try{
 const demo=n=>path.join(root,"showcase","demo-"+n+".mp4");
 run(["-i",demo(2),"-t","3","-vf","scale=270:480","-an","-c:v","libx264","-preset","veryfast",p("base.mp4")]);
 run(["-i",p("base.mp4"),"-c:v","libx264","-crf","28","-preset","veryfast","-an",p("recode.mp4")]);
 run(["-i",demo(4),"-t","3","-vf","scale=270:480","-an","-c:v","libx264","-preset","veryfast",p("different.mp4")]);
 run(["-f","lavfi","-i","testsrc2=s=320x560:r=30:d=3","-frames:v","1",p("still.png")]);
 run(["-loop","1","-i",p("still.png"),"-vf","crop=270:480:x='10+t*10':y=20","-t","3","-r","30","-an","-c:v","libx264","-pix_fmt","yuv420p",p("pan.mp4")]);
 run(["-loop","1","-i",p("still.png"),"-vf","zoompan=z='1+0.002*on':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=270x480:fps=30","-t","3","-an","-c:v","libx264","-pix_fmt","yuv420p",p("zoom.mp4")]);
 run(["-f","lavfi","-i","testsrc2=s=270x480:r=30:d=3","-c:v","libx264","-pix_fmt","yuv420p","-preset","veryfast",p("moving.mp4")]);
 const [base,recode,other,pan,zoom,moving]=["base","recode","different","pan","zoom","moving"].map(n=>samples(p(n+".mp4")));
 t("clipe idêntico (hash de bytes)",()=>assert.equal(A.compareScenes(base,base).status,"duplicado_exato"));
 t("mesma sequência recodificada: hashes diferentes mas ≥3 correspondências temporais",()=>{assert.notEqual(base.digest,recode.digest);let r=A.compareScenes(base,recode);assert.equal(r.status,"duplicado_provavel");assert(r.matches>=3&&r.temporal>=2);});
 t("dois comerciais diferentes do acervo: não sinaliza duplicata",()=>assert.equal(A.compareScenes(base,other).status,"sem_indicio"));
 t("apenas 1 quadro compartilhado: suspeita, não duplicata",()=>{const a={frames:base.frames},b={frames:other.frames.slice()};b.frames[2]=a.frames[2];const r=A.compareScenes(a,b);assert.equal(r.status,"suspeita");assert.equal(r.matches,1);});
 t("mesma imagem estática em frames sem hash exato: suspeita, não sequência comprovada",()=>{const a={frames:Array(5).fill(base.frames[1])};assert.equal(A.compareScenes(a,a).status,"suspeita");});
 t("quadros ausentes ou inválidos são inconclusivos",()=>{assert.equal(A.compareScenes(base,null).status,"inconclusivo");assert.equal(A.compareScenes(base,{frames:Array(5).fill([])}).status,"inconclusivo");});
 t("repetição de plano não é inferida de fundo plano sem textura",()=>{const a={frames:Array(5).fill(new Uint8Array(A.W*A.H).fill(128))};assert.equal(A.compareScenes(a,a).status,"sem_indicio");});
 t("foto com pan digital: compensação identifica suspeita",()=>assert.equal(A.motionEvidence(pan.pairs).status,"suspeita_camera_ou_estatico"));
 t("foto com zoom digital: compensação identifica suspeita",()=>assert.equal(A.motionEvidence(zoom.pairs).status,"suspeita_camera_ou_estatico"));
 t("clipe sintético com movimento independente: evidência em ≥3 janelas",()=>assert.equal(A.motionEvidence(moving.pairs).status,"indicio_movimento_independente"));
 t("comercial existente: indício de movimento independente, não prova corporal",()=>assert.equal(A.motionEvidence(base.pairs).status,"indicio_movimento_independente"));
 t("uma amostra positiva e falhas de leitura: inconclusivo",()=>assert.equal(A.motionEvidence([base.pairs[1],null,null,null,null]).status,"inconclusivo"));
 t("dados de fluxo vazios ou inválidos: inconclusivos",()=>assert.equal(A.motionEvidence([{residual:7,active:0.9,camera:0,zoom:0}]).status,"inconclusivo"));
 t("modo experimental é opt-in; atividade e aHash não disparam regen nesse modo",()=>{assert(src.includes("window.NX_ACTION_AUDIT_STAGING === true"));assert(src.includes("!actionAuditStage && di < dups.length"));assert(src.includes("if (!actionAuditStage) try {"));const b=src.slice(src.indexOf("    if (actionAuditStage) {"),src.indexOf("    } else try {",src.indexOf("    if (actionAuditStage) {")));assert(b.includes("auditBlobs(")&&!b.includes("regenKeep(")&&!b.includes("delete cache.blobs"));});
 t("Studio carrega módulo antes do V5 e exibe alertas consultivos",()=>{const h=fs.readFileSync(path.join(root,"index.html"),"utf8");assert(h.indexOf("nexora-action-audit.js")<h.indexOf("nexora-v5-commercial.js"));assert(h.includes("sem regeneração automática por este teste")&&h.includes("não comprova movimento corporal real"));});
 const blobs={1:{id:1},2:{id:2},3:{id:3}},saved=JSON.stringify(blobs);
 const report=await A.auditBlobs(blobs,[1,2,3],flow,async b=>{if(b.id===3)throw Error("decode");return b.id===1?base:recode;});
 t("relatório sinaliza suspeita/erro sem remover ou alterar os clipes",()=>{assert(report.reviewRequired);assert.equal(report.clips.length,3);assert(report.pairs.some(r=>r.status==="duplicado_provavel"));assert(report.pairs.some(r=>r.status==="inconclusivo"));assert.equal(JSON.stringify(blobs),saved);});
 const absent=await A.auditBlobs({},[9],flow,async()=>{throw Error("decode");});
 t("erro de leitura isolado não aprova movimento",()=>assert(absent.reviewRequired&&absent.clips[0].motion.status==="inconclusivo"));
 // Adapter de DOM simulado: testa listeners registrados ANTES do seek, erro e limpeza.
 // A decodificação real foi testada acima pelo FFmpeg; não equivale a homologar Chromium.
 const priorDoc=global.document, priorRevoke=URL.revokeObjectURL;let revoke=0,seekCount=0,failSeek=false;
 class Video extends EventTarget{
   constructor(){super();this.duration=3;this.videoWidth=270;this.videoHeight=480;this.readyState=2;this.seeking=false;this._t=0;}
   get currentTime(){return this._t;} set currentTime(t){this._t=t;seekCount++;this.dispatchEvent(new Event(failSeek?"error":"seeked"));}
   load(){if(this.src)this.dispatchEvent(new Event("loadeddata"));}
   removeAttribute(){this.src="";}
 }
 try{
   URL.revokeObjectURL=(u)=>{revoke++;priorRevoke.call(URL,u);};
   global.document={createElement(tag){if(tag==="video")return new Video();let current=0;return {getContext(){return {drawImage(v){current=v.currentTime;},getImageData(){return {data:Uint8Array.from({length:A.W*A.H*4},(_,i)=>(i+Math.floor(current*30))%256)};}};}};}};
   const b=new Blob(["fixture"]);
   const sm=await A.sampleBlob(b,flow);
   t("adaptador simulado: 5 amostras e 10 seeks, URL liberada",()=>{assert.equal(sm.frames.length,5);assert.equal(seekCount,10);assert.equal(revoke,1);});
   failSeek=true;let erro=false;try{await A.sampleBlob(b,flow);}catch(e){erro=true;}
   t("adaptador simulado: seek falho não entrega amostra e libera URL",()=>assert(erro&&revoke===2));
 }finally{global.document=priorDoc;URL.revokeObjectURL=priorRevoke;}
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log(pass+" passaram • "+fail+" falharam");process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;});
