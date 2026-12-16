// Cenários em USD. Não são tarifas confirmadas nem autorização de cobrança.
const rates={flash:[.3,2.5],mini:[.75,4.5],pro:[1.25,10],gpt:[2.5,15],sonnet:[3,15],opus:[5,25],preview:[2,12]};
const cost=(model,ip,op)=>(ip*rates[model][0]+op*rates[model][1])/1e6;
const rows=[];
for(const seconds of [10,15,20,30]){
 const frames=2+Math.ceil(seconds/1.75);
 for(const [name,eye,authors,auditor,count] of [
  ["A","flash",["flash"],"mini",1],["B","pro",["gpt"],"sonnet",1],
  ["C","pro",["gpt","sonnet","preview"],"opus",2]]){
  const vision=cost(eye,4000+800*(4+frames),3200);
  const scripts=authors.reduce((sum,k)=>sum+cost(k,4000,500),0);
  const audit=authors.length*cost(auditor,4500,900);
  const voice=seconds*15*.00008*count,alignment=seconds*.0001*count;
  const total=vision+scripts+audit+voice+alignment;
  rows.push([name,seconds,...[vision,scripts,audit,voice,alignment,total,total*100,total*1000].map(x=>x.toFixed(4))].join(" | "));
 }
}
console.log(rows.join("\n"));
