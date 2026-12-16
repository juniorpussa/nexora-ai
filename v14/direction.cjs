"use strict";
const A=require("../hidden-aida-engine"),N=require("../hidden-narration-engine"),{need}=require("../gates-134.cjs");
const L=A.library;
need(A.validateLibrary(L).ok&&L.patterns.length===50,"BIBLIOTECA_AIDA");
// Evidências opcionais só entram quando selecionadas na conferência das fontes.
const extra="discovery_context demo_asset detail_asset verified_before_after category_permission rating_evidence sales_count_evidence stock_fresh deadline_fresh edition_evidence availability_fresh unboxing_asset package_contents value_evidence".split(" ");
const dated=new Set(["stock_fresh","availability_fresh","deadline_fresh","value_evidence"]);
function enrich(p,selected,review){
 for(const f of selected){
  if(!extra.includes(f.key)||f.value.trim().length<3)continue;
  if(dated.has(f.key)){
   if(!(Date.parse(review.offerUntil)>Date.now()))continue;
   p.offerUntil=review.offerUntil;
  }
  if(["rating_evidence","sales_count_evidence"].includes(f.key)&&!review.reviewsVerified)continue;
  p.facts.push({id:"F"+(p.facts.length+1),key:f.key,value:f.value,origin:f.origin,trust:"confirmado pelo revisor"});
 }
 return p;
}
function plan(p){
 const fields=k=>p.fields[k]?.entries.map(e=>e.value).join(" ")||"";
 const audience=fields("audience"),description=[fields("description"),fields("niche"),audience].join(" ");
 const input={title:p.title,category:fields("category"),description};
 const niche=A.nicheOf(input),profile=A.NICHE_MAP[niche],base=L.durations[p.seconds];
 need(base,"DURAÇÃO");
 const {phase_boundaries_s,voice_target_s,voice_start_max_s,tail_min_s}=base;
 const timing={seconds:p.seconds,phase_boundaries_s:p.seconds===10?[0,1.5,3.5,8,10]:phase_boundaries_s,voice_target_s,voice_start_max_s,tail_min_s,
  word_target:[3*p.seconds,3.6*p.seconds],characters:[21*p.seconds,25*p.seconds],wpm:[180,216]};
 const has=k=>p.facts.some(f=>f.key===k);
 const proof=new Set(["sku_match",...extra.filter(has)]);
 const benefits=new Set(p.facts.filter(f=>f.key==="benefits").map(f=>f.value));
 if(["features","specs","materials","differences","ingredients","uses","instructions","dimensions","quantity","weight","yield","benefits"].some(has))proof.add("claim_support");
 if(benefits.size>=3)proof.add("three_distinct_benefits");
 if(has("price")){proof.add("current_price");proof.add("price_fresh")}
 if(has("discount")){proof.add("discount_active");proof.add("promotion_active")}
 if(has("coupon")&&has("conditions")){proof.add("coupon_active");proof.add("coupon_terms")}
 if(has("reviews"))proof.add("review_evidence");
 if(has("materials"))proof.add("material_evidence");
 if(has("demo_asset")||has("specs"))proof.add("demo_or_spec");
 if(has("instructions"))proof.add("verified_instructions");
 const platform={tiktok:[1,4,21,41,42],instagram:[14,22,41,44,48],facebook:[6,9,26,29,45],youtube:[2,21,23,32,35],whatsapp:[16,17,38,41,45],site:[17,22,25,29,33]}[p.platform]||[];
 const ranked=[];
 for(const pattern of L.patterns){
  if(!pattern.required_evidence.every(k=>proof.has(k)))continue;
  const id=+pattern.id.slice(1),priority=profile.pri.indexOf(pattern.id);
  const hook=pattern.aida.attention;
  let score=priority<0?0:12-priority/2;
  if(platform.includes(id))score+=6;
  if(p.seconds<=15)score+=Math.max(0,8-hook.split(/\s+/).length);
  else score+=pattern.variables.length+(id===33?4:0);
  if(has("pain")&&id>=6&&id<=10)score+=9;
  if(audience&&[9,41,43].includes(id))score+=5;
  if(/iniciante|primeir|aprend/i.test(audience)&&[2,21,35,45].includes(id))score+=9;
  if(/profissional|especialista|exigente/i.test(audience)&&[13,22,25,48].includes(id))score+=9;
  if(pattern.required_evidence.length>2)score+=3;
  const {attention,interest,desire}=pattern.aida;
  ranked.push({id:pattern.id,name:pattern.name,score,attention,interest,desire,action:p.cta,required:pattern.required_evidence});
 }
 ranked.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
 need(ranked.length,"CONFIRME_BENEFÍCIO_E_CARACTERÍSTICA");
 return {niche,voice:L.voice_profiles[profile.voice],timing,ranked};
}
function direction(p,script,pattern){
 const {voice,niche,timing}=plan(p);
 const profile=N.pickVoice({title:p.title,description:[p.platform,p.scene,...["category","niche","audience","description"].flatMap(k=>p.fields[k]?.entries.map(e=>e.value)||[])].join(" ")});
 const energetic=[1,4,5,47,50].includes(+pattern.slice(1))||/fitnessgear|supplement/.test(niche);
 const target=timing.voice_target_s.reduce((a,b)=>a+b)/2;
 const speed=Math.min(1.57,Math.max(1,script.length/(14*target),script.split(/\s+/).length/(2.35*target)));
 return {...profile,niche,voice,speed:+speed.toFixed(2),style:energetic ? .57 : .39,stability:energetic ? .32 : .43,emotion:energetic?"happy":"neutral"};
}
function validate(p,c,patterns){
 const reasons=[],pattern=patterns.find(x=>x.id===c.pattern);
 if(!pattern)reasons.push("padrão indisponível");
 const refs=p.facts.filter(f=>Array.isArray(c.refs)&&c.refs.includes(f.id));
 if(p.facts.some(f=>f.key==="benefits")&&!refs.some(f=>f.key==="benefits"))reasons.push("benefício sem fonte");
 if(![c.interest,c.desire].every(v=>typeof v==="string"&&v.trim().length>2)||c.interest===c.desire)reasons.push("AIDA incompleta");
 if(!c.hook||c.hook.split(/\s+/).length>Math.ceil(L.durations[p.seconds].phase_boundaries_s[1]*3.5))reasons.push("gancho longo");
 if(/\[|\]|garantido|milagros|cura\b/i.test([c.hook,c.interest,c.desire].join(" ")))reasons.push("alegação ou variável");
 return reasons;
}
module.exports={plan,extra,enrich,direction,validate};
