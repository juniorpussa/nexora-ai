/* NEXORA — auditoria local de sequências de AÇÃO. Sem modelos, rede, cobrança ou aprovação artística.
 * Modo de homologação: resultados consultivos; preservar bytes e encaminhar suspeitas à revisão. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NX_ACTION_AUDIT = factory();
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";
  const W = 64, H = 112, FRACS = [0.12, 0.30, 0.48, 0.66, 0.84];
  const finite = Number.isFinite;
  function stats(a, b) {
    if (!a || !b || a.length !== W * H || b.length !== a.length) return null;
    let sa = 0, sb = 0, aa = 0, bb = 0, ab = 0, mad = 0;
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = b[i]; if (!finite(x) || !finite(y)) return null;
      sa += x; sb += y; aa += x*x; bb += y*y; ab += x*y; mad += Math.abs(x-y);
    }
    const n = a.length, va = Math.max(0, aa/n - (sa/n)**2), vb = Math.max(0, bb/n - (sb/n)**2);
    return { mad: mad/n, corr: va > 0 && vb > 0 ? (ab/n - sa*sb/n/n)/Math.sqrt(va*vb) : null, texture: Math.sqrt(Math.min(va,vb)) };
  }
  function close(a,b) {
    const s = stats(a,b);
    // Um quadro com iluminação parecida ou parede sem textura não é evidência de duplicação.
    return !!s && s.texture >= 12 && s.corr >= 0.985 && s.mad <= 14;
  }
  function delta(a,b) { return Float32Array.from(a,(x,i)=>b[i]-x); }
  function orderedMatches(a,b) {
    const dp = Array.from({length:a.length+1},()=>Array.from({length:b.length+1},()=>[]));
    for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++){
      let best=dp[i-1][j].length>=dp[i][j-1].length?dp[i-1][j]:dp[i][j-1];
      if(close(a[i-1],b[j-1])){
        const match=dp[i-1][j-1].concat([[i-1,j-1]]);
        if(match.length>=best.length)best=match;
      }
      dp[i][j]=best;
    }
    return dp[a.length][b.length];
  }
  function compareScenes(a,b) {
    if (!a || !b || !a.frames || !b.frames || a.frames.length !== FRACS.length || b.frames.length !== FRACS.length ||
      a.frames.concat(b.frames).some(f=>!f || f.length!==W*H || typeof f.every!=="function" || !f.every(finite))) return {status:"inconclusivo",matches:0,temporal:0};
    if (a.digest && a.digest===b.digest) return {status:"duplicado_exato",matches:5,temporal:null};
    const m=orderedMatches(a.frames,b.frames);
    let temporal=0;
    for(let k=1;k<m.length;k++){
      const [i0,j0]=m[k-1], [i1,j1]=m[k];
      const s=stats(delta(a.frames[i0],a.frames[i1]),delta(b.frames[j0],b.frames[j1]));
      // Exige mudança temporal correlacionada, não só fundo/produto parecido.
      if(s && s.texture>=4 && s.corr>=0.80 && s.mad<=8)temporal++;
    }
    return {status:m.length>=3 && temporal>=2?"duplicado_provavel":m.length?"suspeita":"sem_indicio",matches:m.length,temporal};
  }
  // Registro global subpixel: testa translação mais zoom antes de interpretar o resíduo do block matching.
  // Compara as mesmas posições internas em todas as hipóteses; bordas e pixels fora do quadro não contam.
  function globalFit(a,b) {
    let best={error:Infinity,dx:0,dy:0,z:1};
    function score(dx,dy,z) {
      let err=0,n=0;
      for(let y=10;y<H-10;y+=4)for(let x=10;x<W-10;x+=4){
        const xx=(x-W/2)*z+W/2+dx, yy=(y-H/2)*z+H/2+dy;
        const ix=Math.floor(xx),iy=Math.floor(yy),u=xx-ix,v=yy-iy;
        if(ix<0||iy<0||ix>=W-1||iy>=H-1)return Infinity;
        const j=iy*W+ix, val=(1-v)*((1-u)*b[j]+u*b[j+1])+v*((1-u)*b[j+W]+u*b[j+W+1]);
        err+=Math.abs(a[y*W+x]-val);n++;
      }
      return err/n;
    }
    function consider(dx,dy,z){const error=score(dx,dy,z);if(error<best.error)best={error,dx,dy,z};}
    for(let k=-3;k<=3;k++)for(let y=-3;y<=3;y++)for(let x=-3;x<=3;x++)consider(x,y,1+k*0.02);
    const coarse=best;
    for(let k=-1;k<=1;k++)for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++)consider(coarse.dx+x*0.25,coarse.dy+y*0.25,coarse.z+k*0.01);
    return {globalResidual:best.error,globalRaw:score(0,0,1)};
  }
  function motionPair(a,b,flowPair) {
    const s=stats(a,b);
    if(!s || s.mad>28 || s.texture<8 || typeof flowPair!=="function")return null;
    const f=flowPair(a,b,W,H);
    return f?{...f,...globalFit(a,b)}:null;
  }
  function motionEvidence(pairs) {
    const p=(pairs||[]).filter(x=>x && [x.residual,x.active,x.camera,x.zoom,x.globalResidual].every(finite));
    const votes=p.filter(x=>x.residual>=0.80 && x.active>=0.10 && x.globalResidual>=4.0).length;
    const low=p.filter(x=>x.residual<0.65 || x.active<0.08 || x.globalResidual<2.5).length;
    // Cinco janelas; nunca aprovar por uma única amostra, corte seco ou erro de leitura.
    const status=p.length<4?"inconclusivo":votes>=3?"indicio_movimento_independente":low>=3?"suspeita_camera_ou_estatico":"inconclusivo";
    return {status,validas:p.length,positivas:votes,baixas:low,residual:p.length?p.reduce((s,x)=>s+x.residual,0)/p.length:null};
  }
  function waitEvent(el, name, trigger, timeout) {
    return new Promise((resolve,reject)=>{
      let timer;
      const clean=()=>{clearTimeout(timer);el.removeEventListener(name,done);el.removeEventListener("error",bad);};
      const done=()=>{clean();resolve();};
      const bad=()=>{clean();reject(new Error("vídeo não decodificado: "+name));};
      el.addEventListener(name,done,{once:true});el.addEventListener("error",bad,{once:true});timer=setTimeout(bad,timeout);
      try{trigger();}catch(e){clean();reject(e);}
    });
  }
  async function sampleBlob(blob, flowPair) {
    if(!blob || !blob.size) throw new Error("clipe ausente");
    const v=document.createElement("video"), url=URL.createObjectURL(blob);
    try{
      v.muted=true;v.playsInline=true;v.preload="auto";
      await waitEvent(v,"loadeddata",()=>{v.src=url;v.load();},8000);
      if(!finite(v.duration)||v.duration<1||!v.videoWidth||!v.videoHeight)throw new Error("metadados inválidos");
      const c=document.createElement("canvas");c.width=W;c.height=H;
      const g=c.getContext("2d",{willReadFrequently:true});if(!g)throw new Error("canvas indisponível");
      async function frame(t){
        const goal=Math.min(t,v.duration-0.04);
        if(Math.abs(v.currentTime-goal)>0.001 || v.seeking) await waitEvent(v,"seeked",()=>{v.currentTime=goal;},3000);
        if(v.seeking||v.readyState<2||Math.abs(v.currentTime-goal)>0.12)throw new Error("seek inconclusivo");
        g.drawImage(v,0,0,W,H);const p=g.getImageData(0,0,W,H).data;
        const f=new Float32Array(W*H);for(let i=0;i<f.length;i++)f[i]=0.3*p[4*i]+0.59*p[4*i+1]+0.11*p[4*i+2];return f;
      }
      const frames=[],pairs=[];
      for(const f of FRACS){
        const t=Math.min(v.duration*f,v.duration-0.25), a=await frame(t), b=await frame(t+0.2);
        frames.push(a);
        pairs.push(motionPair(a,b,flowPair));
      }
      let digest=null;
      // Hash exato opcional; nunca precisa transmitir o arquivo.
      try{if(blob.size<=64*1024*1024 && globalThis.crypto && crypto.subtle) digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await blob.arrayBuffer())),x=>x.toString(16).padStart(2,"0")).join("");}catch(e){}
      return {frames,pairs,digest};
    }finally{try{v.removeAttribute("src");v.load();}finally{URL.revokeObjectURL(url);}}
  }
  async function auditBlobs(blobs,indices,flowPair,sampler=sampleBlob) {
    const samples={}, clips=[], pairs=[];
    for(const i of indices){
      try{const s=await sampler(blobs[i],flowPair);samples[i]=s;clips.push({idx:i,motion:motionEvidence(s.pairs)});}
      catch(e){clips.push({idx:i,motion:motionEvidence([]),erro:"leitura indisponível"});}
    }
    for(let i=0;i<indices.length;i++)for(let j=i+1;j<indices.length;j++){
      const a=indices[i], b=indices[j]; pairs.push({a,b,...compareScenes(samples[a],samples[b])});
    }
    return {mode:"local_consultivo",clips,pairs,reviewRequired:clips.some(c=>c.motion.status!=="indicio_movimento_independente")||pairs.some(p=>p.status!=="sem_indicio")};
  }
  return { W,H,stats,compareScenes,motionPair,motionEvidence,sampleBlob,auditBlobs };
});
