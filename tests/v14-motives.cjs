"use strict";
const assert=require("node:assert/strict"),P=require("../v14/policy.cjs"),M=require("../v14/motives.cjs"),C=require("../commercial-134");
const items=["Creatina monohidratada","Batom duo","Vestido reversível","Carregador USB","Fone Bluetooth","Panela de cozinha","Furadeira","Organizador de porta-malas automotivo","Bolsa de maternidade","Divisória de gaveta"];
let count=0;
for(const title of items)for(const seconds of [10,15,20,30])for(const [platform,actions] of Object.entries(C.actions)){
 const cta=P.cta(platform,Object.keys(actions)[0]);
 const facts=[{key:"features",value:"detalhe verificado",id:"F1"},{key:"uses",value:"uso registrado",id:"F2"}];
 const p={title,platform,destination:Object.keys(actions)[0],seconds,cta,fields:{},facts};
 const {input}=P.savedInput({title,platform,p,scenes:[]});
 const b=input.brief;
 assert.equal(b.wordsAIDA.reduce((a,c)=>a+c),3*seconds+2);
 assert.equal(b.wordsAIDA[3],cta.split(/\s+/).length);
 assert.equal(new Set(b.hooks).size,3);
 assert(!input.examples);assert(input.patterns.every(x=>x.lesson&&x.reference));
 assert(input.patterns.length>0&&input.patterns.length<=3);assert.equal(b.lead,"F1");
 assert.deepEqual(b.benefits,[]);assert.deepEqual(b.audience,[]);
 assert(b.angles.every(([id])=>input.patterns.some(x=>x.id===id)));
 assert.equal(input.cta,cta);
 if(platform==="tiktok")assert.equal(cta,"CLIQUE NA SACOLINHA AQUI EMBAIXO.");
 count++;
}
const p={seconds:10,title:"Bolsa",cta:P.cta("tiktok"),facts:[{id:"a",key:"benefits",value:"alça confortável"},{id:"b",key:"features",value:"bolso para chaves"},{id:"c",key:"pain",value:"perder as chaves"}]};
assert.equal(M.brief(p,[]).lead,"b");
assert.equal(M.brief({...p,facts:[]},[]).lead,null);
assert(require("../hidden-aida-engine").library.patterns.every(x=>M.annotate(x).angle));
(async()=>{
 for(const flag of ["loading","pending","processing"]){
  for(const fn of [P.compose,P.request])await assert.rejects(fn({[flag]:true},{}),/CARREGAMENTO_INCOMPLETO/);
 }
 console.log(count,"combinações estruturais, relevância e travas OK");
})();
