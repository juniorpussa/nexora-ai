"use strict";
const C=require("./commercial-134.js"),N=require("./hidden-narration-engine.js"),A=require("./hidden-aida-engine.js");
const criteria=["gancho","especificidade","benefício","desejo","naturalidade","fluidez","plataforma","cenas","credibilidade","CTA"];
const model="anthropic/claude-opus-4.6";
function need(ok,error){if(!ok)throw Error(error)}
const text=v=>typeof v==="string"&&v.trim().length>0;
const fold=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"").replace(/^(clique|click)$/,"clica");
async function generate(){throw Error("USE_V14_OPUS")}
function deterministic(p,c){
 const reasons=[];
 if(!c||![c.hook,c.body,c.cta].every(text))return ["estrutura"];
 const copy=c.hook+" "+c.body;
 if(c.cta!==p.cta||/sacolinha|carrinho|clica agora/i.test(copy))reasons.push("CTA");
 if(!copy.toLowerCase().includes(p.title.toLowerCase()))reasons.push("produto");
 if(!p.strategies.includes(c.strategy))reasons.push("estratégia");
 const refs=Array.isArray(c.refs)?c.refs.map(id=>p.facts.find(f=>f.id===id)):[];
 if(!refs.length||refs.some(f=>!f))reasons.push("evidência");
 if(c.strategy==="P01"&&!refs.some(f=>["price","discount"].includes(f?.key)))reasons.push("oferta sem fonte");
 if(c.strategy==="P07"&&!refs.some(f=>f?.key==="reviews"))reasons.push("avaliações sem fonte");
 if(/frete|desconto|cupom|R\$|%/i.test(copy)&&!p.strategies.includes("P01"))reasons.push("oferta não confirmada");
 const proof=refs.filter(Boolean).map(f=>f.value).join(" ").toLowerCase()+" "+p.title.toLowerCase();
 for(const n of copy.match(/\d+(?:[.,]\d+)?%?|frete grátis|desconto|cupom|R\$/gi)||[])if(!proof.includes(n.toLowerCase()))reasons.push("oferta ou número");
 if(/calcule|compare|pesquise|vale conferir|dê uma olhada|olha isso|talvez|divida o preço|últimas unidades|resultado garantido|cura\b|ganhe massa/i.test(copy))reasons.push("atrito ou promessa");
 if(copy.length>760||/[{}\\]/.test(copy))reasons.push("formato");
 return [...new Set(reasons)];
}
async function round(){throw Error("USE_V14_OPUS")}
function speech(p,script,voice){
 const {words,duration,sha256,source,peakDb,review}=voice;
 need(["whisper","forced-alignment","scribe-v2"].includes(source)&&/^[0-9a-f]{64}$/.test(sha256)&&Array.isArray(words),"ALIGNMENT_REQUIRED");
 need(Number.isFinite(duration)&&duration>0&&duration<=p.duration&&Number.isFinite(peakDb)&&peakDb<0,"VOICE_LEVEL_OR_DURATION");
 need(words.length&&words.every((w,i)=>text(w.word)&&Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.start<w.end&&w.end<=duration&&(!i||w.start>=words[i-1].end)),"INVALID_TIMESTAMPS");
 need(words.every(w=>w.confidence==null||(Number.isFinite(w.confidence)&&w.confidence>=.7)),"REVIEW_ASR");
 const status=N.checkCTA(words,p.cta,voice.uncertain);
 need(status==="complete",status==="absent"?"CTA_ABSENT":"REVIEW_ASR");
 const expected=script.split(/\s+/);
 need(words.length===expected.length&&words.every((w,i)=>fold(w.word)===fold(expected[i])),"REVIEW_ASR");
 need(words[0].start<=.3&&words.at(-1).end<=p.duration-.3&&words.at(-1).end-words[0].start>=p.seconds*.65,"REVIEW_TIMING");
 for(const k of ["clarity","pronunciation","energy","naturalness","rhythm","noCuts","cta","balance"])
  need(Number.isFinite(review?.[k])&&review[k]>=9.5&&review[k]<=10,"HUMAN_VOICE_REVIEW");
 return words.map((w,i)=>({...w,word:expected[i]}));
}
function captions(s,scenes){
 need(s.stage==="voice-approved","VOICE_NOT_APPROVED");
 const p=s.context,sub=N.position(N.buildSubtitles(s.words,p.duration,{premium:true,v13:true,cta:p.cta}),p.platform,scenes,p.duration);
 need(N.validateSubtitles(sub,p.duration).ok&&sub.cues.at(-1)?.kind==="cta","CAPTION_REVIEW");
 return sub;
}
function voiceConfig(p){
 const voice=N.pickVoice({title:p.title,description:p.fields.description.entries.map(x=>x.value).join(" ")});
 return {voiceId:voice.voiceId,gender:voice.gender,niche:voice.niche,speed:1.10,engineIndex:0};
}
async function prepare(input){
 const context=C.analyze(input);
 need(A.eligibility({title:context.title,category:context.fields.category.entries.map(e=>e.value).join(" ")}).ok,"POLICY_BLOCKED");
 context.phase=C.phases[5];
 return {stage:"ready",context,hash:await C.hash(context),attempt:0};
}
module.exports={need,model,criteria,prepare,voiceConfig,round,generate,speech,captions,deterministic};
