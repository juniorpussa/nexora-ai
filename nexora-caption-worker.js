/* Speech recognition entirely on-device. No paid endpoint or voice synthesis. */
import { env, pipeline } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1";
env.allowLocalModels=false;
env.useBrowserCache=true;
env.backends.onnx.wasm.numThreads=1;
const MODEL="onnx-community/whisper-base";
const REVISION="27a07b4b52b3a4c5886134bb4320e93e1a4bbc7c";
const languageNames={pt:"portuguese",en:"english",es:"spanish"};
let recognizer=null,busy=false;
async function prepare(id) {
  if(recognizer)return;
  self.postMessage({id,type:"progress",message:"Preparando modelo multilíngue gratuito (primeiro acesso baixa os arquivos)."});
  recognizer=await pipeline("automatic-speech-recognition",MODEL,{
    revision:REVISION,dtype:"q8",device:"wasm",
    progress_callback:p=>{
      if(p.status==="progress"&&Number.isFinite(p.progress))
        self.postMessage({id,type:"progress",message:"Carregando modelo de legenda: "+Math.max(0,Math.min(100,Math.round(p.progress)))+"% do arquivo atual."});
    }
  });
}
self.onmessage=async({data:m})=>{
  if(!Number.isSafeInteger(m?.id)||busy||!["prepare","transcribe"].includes(m.type))return;
  busy=true;
  try{
    if(m.type==="transcribe"&&(!(m.audio instanceof Float32Array)||!m.audio.length||m.audio.length>960001||!languageNames[m.language]))throw Error("Áudio ou idioma inválido.");
    await prepare(m.id);
    if(m.type==="prepare"){self.postMessage({id:m.id,type:"result",result:true});return;}
    const out=await recognizer(m.audio,{language:languageNames[m.language],task:"transcribe",return_timestamps:"word",chunk_length_s:30,stride_length_s:5});
    if(!Array.isArray(out?.chunks)||!out.chunks.length)throw Error("Nenhuma palavra com tempo real reconhecida.");
    self.postMessage({id:m.id,type:"result",result:out.chunks.map(c=>({text:c.text,timestamp:c.timestamp}))});
  }catch(e){
    self.postMessage({id:m.id,type:"error",message:"Reconhecimento não concluído. Use o JSON verificado ou o motor instalado. Nenhuma nova cobrança."});
  }finally{busy=false;}
};
