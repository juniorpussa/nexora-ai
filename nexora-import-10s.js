/* Importar Vídeo: montagem exata do material existente, sem gerar voz, imagem ou trilha. */
(function(root){
  "use strict";
  const SEC=10, FPS=30, FRAMES=300, WIDTH=1080, HEIGHT=1920, SR=48000;
  const isTenSecondSource=duration=>Number.isFinite(duration)&&Math.abs(duration-SEC)<=0.05;
  function frameTime(n){
    if(!Number.isInteger(n)||n<0||n>=FRAMES)throw Error("Quadro inválido.");
    const timestamp=Math.round(n*1e6/FPS);
    return {timestamp,duration:Math.round((n+1)*1e6/FPS)-timestamp,sec:n/FPS};
  }
  function assertInput(duration, voiceDuration, originalRequested, originalDecoded, baseOnly=false){
    if(!isTenSecondSource(duration)||duration<frameTime(FRAMES-1).sec)
      throw Error("O vídeo base deve cobrir os 300 quadros de 10 segundos.");
    if(baseOnly===true){
      if(voiceDuration!=null || !originalRequested || !originalDecoded)throw Error("O teste de base exige o áudio original e não usa narração adicional.");
    }else if(!Number.isFinite(voiceDuration)||voiceDuration<=0||voiceDuration>SEC)
      throw Error("A narração não cabe em 10 segundos. O áudio original não será cortado ou acelerado.");
    if(originalRequested&&!originalDecoded)throw Error("Não foi possível ler o áudio do vídeo. Nenhuma exportação sem a trilha solicitada.");
  }
  function assertResult({videoFrames,audioChunks,duration,width,height}){
    if(videoFrames!==FRAMES||!Number.isInteger(audioChunks)||audioChunks<1||
       !Number.isFinite(duration)||Math.abs(duration-SEC)>1/FPS||
       width!==WIDTH||height!==HEIGHT)throw Error("MP4 não atingiu o padrão técnico de 10 s, Full HD, 300 quadros e áudio.");
  }
  function captions(chunks,script,voiceDuration,ctaWords,norm){
    // The spelling lock may not fabricate timecodes or silently caption a different script.
    const words=String(script||"").replace(/[—–]/g," ").trim().split(/\s+/).filter(w=>norm(w));
    const spoken=Array.isArray(chunks)?chunks:[];
    if(words.length<2||words.length!==spoken.length||!words.every((w,i)=>norm(w)===norm(spoken[i].text)))
      throw Error("A transcrição local diverge do roteiro. Revise as palavras antes de exportar.");
    let previous=0;
    const blocks=[];
    let current=[];
    function flush(){if(current.length){blocks.push({start:current[0].start,end:current.at(-1).end,words:current});current=[];}}
    for(let i=0;i<words.length;i++){
      const t=spoken[i].timestamp;
      if(!Array.isArray(t)||t.length!==2||!t.every(Number.isFinite)||t[0]<previous||t[0]<0||t[1]<=t[0]||t[1]>Math.min(SEC,voiceDuration)+0.0001)
        throw Error("Tempo de legenda fora da narração original.");
      previous=t[0];
      if(current.length>=3||current.length>=2&&current.map(w=>w.text).join(" ").length+1+words[i].length>17)flush();
      current.push({text:words[i],start:t[0],end:t[1],isCta:ctaWords.has(norm(words[i]))});
      if(/[.!?]$/.test(words[i]))flush();
    }
    flush();
    for(let i=0;i+1<blocks.length;i++)blocks[i].end=Math.min(blocks[i].end,blocks[i+1].start);
    return blocks;
  }
  const api={SEC,FPS,FRAMES,WIDTH,HEIGHT,SR,isTenSecondSource,frameTime,assertInput,assertResult,captions};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_IMPORT_10S=api;
})(typeof window!=="undefined"?window:globalThis);
