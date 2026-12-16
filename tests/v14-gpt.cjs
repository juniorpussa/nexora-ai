"use strict";
const assert=require("node:assert/strict"),Policy=require("../v14/policy.cjs"),B=require("../v14/budget.cjs");
assert.equal(B.judge,"openai/gpt-5.4");
global.fetch=()=>assert.fail("rede");
const c=require("../commercial-134");
for(const seconds of [10,15,20,30]){
 const title=seconds<=15?"Cafeteira":"Mochila";
 const p={seconds,title,platform:"tiktok",cta:Policy.cta("tiktok"),fields:{},facts:[{id:"F1",key:"features",value:"teste"}]};
 const s={title,p,platform:p.platform,scenes:[{time:0,description:"teste"}]};
 const {input}=Policy.savedInput(s);
 assert.equal(input.patterns.length,50);
 assert.equal(input.examples.length,5);
 assert.equal(input.criteria.length,19);
 assert.equal(input.timing.seconds,seconds);
 assert.equal(input.cta,"CLIQUE NA SACOLINHA AQUI EMBAIXO.");
 assert(!Policy.approved({grounded:true,scores:{}}));
}
console.log("OK GPT, durações, características sem benefício opcional, AIDA e CTA");
