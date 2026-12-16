// Planejamento em USD. Estimativas com transcrição. Nenhuma chamada paga.
const {quote,writers,judge,rates}=require("./budget.cjs");
const fmt=x=>x.toFixed(4);
for(const sec of [10,15,20,30]){
 const q=quote(sec,4,2+Math.ceil(sec/1.75));
 const vision=q.lines[0].usd+q.lines[1].usd;
 for(const [name,models,auditor,count] of [
  ["A",[writers[2]],writers[0],1],["B",[writers[0]],writers[1],1],["C",writers,judge,2]]){
  const scripts=q.lines.filter(x=>x.step==="Roteiro"&&models.includes(x.model)).reduce((n,x)=>n+x.usd,0);
  const [a,b]=rates[auditor],audit=models.length*(a*4500+b*900)/1e6;
  const voice=count*q.lines.find(x=>x.step==="Voz").usd;
  const trans=count*q.lines.at(-1).usd/2,subtotal=vision+scripts+audit+voice+trans;
  console.log([name,sec,...[vision,scripts,audit,voice,trans,subtotal,subtotal*100,subtotal*1000].map(fmt)].join(" | "));
 }
}
