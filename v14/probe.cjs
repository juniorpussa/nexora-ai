"use strict";
// Somente GETs nos catálogos oficiais. Sem corpo de resposta, URL assinada ou segredo no log.
const {asr,minute}=require("./budget.cjs");
const {writers,judge,vision,voices}=require("./providers.cjs");
async function read(url,auth){
 const r=await fetch(url,{headers:auth?{Authorization:auth}:{},redirect:"error",signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error("HTTP_"+r.status);
 return r.json();
}
async function probe(){
 const key=process.env.OPENROUTER_API_KEY,fal=process.env.FAL_KEY;
 if(!key||!fal)throw Error("SEM_CREDENCIAL");
 const info=await read("https://openrouter.ai/api/v1/key","Bearer "+key);
 if(typeof info.data?.usage!=="number")throw Error("CHAVE");
 console.log("OpenRouter GET 200");
 const models=(await read("https://openrouter.ai/api/v1/models")).data;
 for(const id of new Set([...writers,judge,vision])){
  const m=models.find(x=>x.id===id);
  if(!m?.supported_parameters.includes("response_format")||id===vision&&!m.architecture.input_modalities.includes("image"))throw Error("MODELO_INCOMPATIVEL");
  console.log(id,"USD/M",+m.pricing.prompt*1e6,+m.pricing.completion*1e6);
 }
 for(const id of [...voices,asr,"fal-ai/whisper","fal-ai/wizper"]){
  const query="?endpoint_id="+encodeURIComponent(id);
  const model=(await read("https://api.fal.ai/v1/models"+query+"&expand=openapi-3.0")).models.find(m=>m.endpoint_id===id);
  const schemas=Object.values(model.openapi.components.schemas);
  const input=schemas.find(s=>s.properties?.audio_url&&s.properties?.chunk_level);
  if(input){
   const word=input.properties.chunk_level.enum?.includes("word")===true;
   console.log(id,"palavras",word);
   if(id==="fal-ai/whisper"&&!word)throw Error("SEM_PALAVRAS");
  }
  try{
   const data=await read("https://api.fal.ai/v1/models/pricing"+query,"Key "+fal);
   const p=data.prices.find(x=>x.endpoint_id===id);
   if(id===asr&&(p.currency!=="USD"||p.unit!=="minutes"||Number(p.unit_price)!==minute||!schemas.some(x=>x.properties?.words?.items)))throw Error("REVER_SCRIBE");
   console.log(id,p.currency,p.unit_price,p.unit);
  }catch(e){
   if(e.message!=="HTTP_404"||id!=="fal-ai/whisper")throw e;
   console.log(id,"preço indisponível 404");
  }
 }
}
probe().catch(e=>{console.error(/^HTTP_\d+$|^[A-Z_]+$/.test(e.message)?e.message:"FALHA_CONSULTA");process.exitCode=1});
