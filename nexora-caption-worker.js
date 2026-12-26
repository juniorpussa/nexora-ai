/* Speech recognition entirely on-device. No paid endpoint or voice synthesis. */
import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js";
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/";
const MODEL="Xenova/whisper-base";
const REVISION="f0e21103f667c0e3b5f22dde28bd93685f0d72e2";
const languageNames={pt:"portuguese",en:"english",es:"spanish"};
let recognizer=null,busy=false,lastProgress=-1;
async function prepare(id) {
  if(recognizer)return;
  self.postMessage({id,type:"progress",message:"Preparando modelo multilíngue gratuito (primeiro acesso baixa os arquivos)."});
  recognizer=await pipeline("automatic-speech-recognition",MODEL,{
    revision:REVISION,dtype:"q8",device:"wasm",
    progress_callback:p=>{
      if(p.status==="progress"&&Number.isFinite(p.progress)){
        const percent=Math.max(0,Math.min(100,Math.round(p.progress)));
        if(percent!==lastProgress){lastProgress=percent;self.postMessage({id,type:"progress",message:"Carregando modelo de legenda: "+percent+"% do arquivo atual."});}
      }
    }
  });
}
self.onmessage=async({data:m})=>{
  if(!Number.isSafeInteger(m?.id)||busy||!["prepare","transcribe"].includes(m.type))return;
  busy=true;
  try{
    if(m.type==="transcribe"&&(!(m.audio instanceof Float32Array)||!m.audio.length||m.audio.length>960001||!languageNames[m.language]))throw Error("Áudio ou idioma inválido.");
    await prepare(m.id);
    if(m.type==="prepare"){
      // Real inference with word timestamps catches incompatible ONNX exports
      // before paying for the commercial. Silence is only a capability probe.
      await recognizer(new Float32Array(16000),{language:"portuguese",task:"transcribe",return_timestamps:"word",max_new_tokens:4});
      self.postMessage({id:m.id,type:"result",result:true});return;
    }
    const out=await recognizer(m.audio,{language:languageNames[m.language],task:"transcribe",return_timestamps:"word",chunk_length_s:30,stride_length_s:5});
    if(!Array.isArray(out?.chunks)||!out.chunks.length)throw Error("Nenhuma palavra com tempo real reconhecida.");
    self.postMessage({id:m.id,type:"result",result:out.chunks.map(c=>({text:c.text,timestamp:c.timestamp}))});
  }catch(e){
    self.postMessage({id:m.id,type:"error",message:"Reconhecimento não concluído. Use o JSON verificado ou o motor instalado. Nenhuma nova cobrança."});
  }finally{busy=false;}
};
