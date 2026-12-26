/* Local software MP4 fallback. No generation or media upload. */
(function(root){
"use strict";
const API="https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.15/dist/esm/index.js";
const CORE="https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm/";
const W=1080,H=1920,FPS=30,FRAMES=300,SR=48000,MAX_BYTES=180*1024*1024;
const filename=i=>"frame-"+String(i).padStart(4,"0")+".jpg";
function wav(mixed){
  if(mixed.sampleRate!==SR||mixed.numberOfChannels!==2||mixed.length!==SR*10)throw Error("Mixagem fora de 10 s / 48 kHz / estéreo.");
  const n=mixed.length,buf=new ArrayBuffer(44+n*4),v=new DataView(buf);
  const str=(offset,s)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
  str(0,"RIFF");v.setUint32(4,buf.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);
  v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,SR,true);v.setUint32(28,SR*4,true);
  v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*4,true);
  const l=mixed.getChannelData(0),r=mixed.getChannelData(1);let peak=0;
  for(let i=0;i<n;i++)for(let c=0;c<2;c++){
    const x=c?r[i]:l[i];if(!Number.isFinite(x))throw Error("Amostra inválida na mixagem.");
    peak=Math.max(peak,Math.abs(x));const y=Math.min(1,Math.max(-1,x));
    v.setInt16(44+i*4+c*2,Math.round(y*(y<0?32768:32767)),true);
  }
  if(peak<.0001)throw Error("Mixagem silenciosa: exportação bloqueada.");
  return new Uint8Array(buf);
}
const codecArgs=()=>["-c:v","libx264","-preset","ultrafast","-crf","17","-pix_fmt","yuv420p","-profile:v","high","-level:v","4.1","-threads","1","-g","30","-c:a","aac","-b:a","192k","-ar","48000","-ac","2","-movflags","+faststart"];
function outputArgs(){return ["-framerate","30","-start_number","0","-i","frame-%04d.jpg","-i","mix.wav","-map","0:v:0","-map","1:a:0",...codecArgs(),"-frames:v","300","-t","10","output.mp4"];}
async function create({signal,onProgress=()=>{},loadModule=()=>import(API)}={}){
  if(signal?.aborted)throw Error("ABORTED_RUN");
  let ff,disposed=false,timeout,frames=0,bytes=0;
  const check=()=>{if(disposed||signal?.aborted)throw Error("Codificação interrompida. Arquivos originais preservados.");};
  const dispose=()=>{if(disposed)return;disposed=true;clearTimeout(timeout);signal?.removeEventListener("abort",dispose);try{ff?.terminate();}catch{}};
  const arm=(ms)=>{clearTimeout(timeout);timeout=setTimeout(dispose,ms);};
  signal?.addEventListener("abort",dispose,{once:true});
  try{
    onProgress("Preparando codificador MP4 por software (primeiro acesso baixa o motor).");
    const m=await loadModule();check();ff=new m.FFmpeg();
    arm(180000);
    await ff.load({classWorkerURL:new URL("./nexora-ffmpeg-worker.js?v=1",root.location.href).href,coreURL:CORE+"ffmpeg-core.js",wasmURL:CORE+"ffmpeg-core.wasm"});
    clearTimeout(timeout);check();
    ff.on("progress",({progress})=>{if(Number.isFinite(progress))onProgress("Codificando MP4 por software: "+Math.round(Math.max(0,Math.min(1,progress))*100)+"%");});
    async function putFrame(canvas,i){
      check();if(i!==frames||i>=FRAMES||canvas.width!==W||canvas.height!==H)throw Error("Quadro fora do contrato Full HD.");
      const b=await new Promise((resolve,reject)=>canvas.toBlob(x=>x&&x.size?resolve(x):reject(Error("Quadro não pôde ser compactado.")),"image/jpeg",.94));
      check();if(b.type!=="image/jpeg")throw Error("JPEG indisponível neste dispositivo.");
      bytes+=b.size;if(bytes>MAX_BYTES)throw Error("Memória de quadros excedeu o limite seguro; arquivos preservados.");
      arm(30000);await ff.writeFile(filename(i),new Uint8Array(await b.arrayBuffer()));clearTimeout(timeout);check();frames++;
    }
    async function encode(mixed){
      check();if(frames!==FRAMES)throw Error("Apenas 300 quadros completos podem ser exportados.");
      arm(30000);await ff.writeFile("mix.wav",wav(mixed));clearTimeout(timeout);check();
      onProgress("Finalizando H.264/AAC • 300 quadros • sem API paga.");arm(420000);
      const code=await ff.exec(outputArgs(),400000);clearTimeout(timeout);check();
      if(code!==0)throw Error("FFmpeg não concluiu a codificação MP4.");
      arm(30000);const out=await ff.readFile("output.mp4");clearTimeout(timeout);check();
      if(!(out instanceof Uint8Array)||out.length<100)throw Error("MP4 não foi produzido.");
      const verified=root.NX_IMPORT_10S?.inspectExactMp4(out,{duration:10,width:W,height:H});
      if(!verified)throw Error("MP4 por software não passou pela validação de contêiner.");
      return {bytes:out,meta:verified};
    }
    async function smoke(){
      // Verify real codecs at the target size before a paid request.
      arm(90000);const code=await ff.exec(["-f","lavfi","-i","color=c=black:s=1080x1920:r=30","-f","lavfi","-i","anullsrc=r=48000:cl=stereo",...codecArgs(),"-t","0.1","smoke.mp4"],85000);
      clearTimeout(timeout);check();
      if(code!==0)throw Error("Codificador alternativo não passou no teste de H.264/AAC.");
      const b=await ff.readFile("smoke.mp4");check();
      if(b.length<100||String.fromCharCode(...b.subarray(4,8))!=="ftyp")throw Error("O teste não produziu MP4 válido.");
    }
    return {putFrame,encode,smoke,dispose};
  }catch(e){dispose();throw e;}
}
let verified=false;
async function prepare(opts={}){
  if(verified)return;
  const enc=await create(opts);
  try{await enc.smoke();verified=true;}finally{enc.dispose();}
}
const api={create,prepare,wav,outputArgs};
if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_SOFTWARE_MP4=api;
})(typeof window!=="undefined"?window:globalThis);
