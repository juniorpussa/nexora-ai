// Verificação sem geração. Analisa início das palavras de um ensaio de contagem
// com pausas. Nunca é usada para inferir timestamps de um comercial.
const fs=require("node:fs"),{spawnSync}=require("node:child_process");
const {alignment}=require("./providers.cjs");
const {need}=require("../gates-134.cjs");
const [file,transcript]=process.argv.slice(2);
const duration=fs.statSync(file).size/32000;
const {words}=alignment(JSON.parse(fs.readFileSync(transcript,"utf8")),duration);
const r=spawnSync("ffmpeg",["-hide_banner","-nostdin","-f","s16le","-ar","16000","-i",file,"-af","silencedetect=n=-38dB:d=0.10","-f","null","-"],{encoding:"utf8"});
const starts=Array.from(r.stderr.matchAll(/silence_end: ([0-9.]+)/g),m=>Number(m[1])).filter(x=>x<duration-.01);
need(r.status===0&&starts.length===words.length,"CONTAGEM_DIVERGENTE");
const {refine}=require("./pauses.cjs");
function evaluate(sequence){
 const errors=starts.map((x,i)=>Math.round(Math.abs(x-sequence[i].start)*1000));
 return {errorsMs:errors,worstMs:Math.max(...errors),meanMs:errors.reduce((a,b)=>a+b)/errors.length};
}
const before=evaluate(words),after=evaluate(refine(words,fs.readFileSync(file)));
console.log({duration,before,after});
need(after.worstMs<=100,"SINCRONIA_REPROVADA");
