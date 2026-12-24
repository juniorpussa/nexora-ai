/* Pixel invariants for reversible finishing of the supplied transparent PNG. */
const assert=require("node:assert/strict");
const {refineProduct}=require("../nexora-local-flux.js");
const w=11,h=11,src=new Uint8ClampedArray(w*h*4);
const pos=(x,y)=>(y*w+x)*4;
const set=(x,y,r,g,b,a=255)=>src.set([r,g,b,a],pos(x,y));
const px=(buf,x,y)=>Array.from(buf.slice(pos(x,y),pos(x,y)+4));
for(let y=2;y<=8;y++)for(let x=3;x<=8;x++)set(x,y,28,32,36);
for(let y=3;y<=7;y++)set(2,y,91,95,99,150); // white matte residue
set(2,4,180,25,80,150); // colored detail, not white residue
set(6,5,140,145,150); // genuine metal detail
set(7,7,0,0,0,0); // internal opening
set(1,1,220,220,220,100); // isolated transparent fine detail
const saved=src.slice();
assert.deepEqual(refineProduct(src,w,h),src,"off equals original bytes");
const cleaned=refineProduct(src,w,h,{fringe:100});
assert(cleaned[pos(2,5)]<src[pos(2,5)],"neutral bright fringe reduced");
assert(cleaned[pos(2,5)+3]<150,"partial residue alpha reduced");
assert.deepEqual(px(cleaned,2,4),px(src,2,4),"chromatic edge untouched");
assert.deepEqual(px(cleaned,6,5),px(src,6,5),"opaque highlight untouched by cleanup");
assert.deepEqual(px(cleaned,7,7),[0,0,0,0],"opening preserved");
assert.deepEqual(px(cleaned,1,1),px(src,1,1),"isolated fine edge preserved");
const sharp=refineProduct(src,w,h,{detail:100});
assert(sharp[pos(6,5)]>src[pos(6,5)],"interior detail enhanced");
assert(sharp[pos(6,5)]-src[pos(6,5)]<=10,"bounded sharpening");
assert.deepEqual(px(sharp,2,5),px(src,2,5),"no sharpen on alpha edge");
assert.deepEqual(px(sharp,7,7),[0,0,0,0],"no new alpha/hole fill");
const fill=refineProduct(src,w,h,{fill:30});
assert(fill[pos(5,4)]>src[pos(5,4)],"interior shadow lifted");
const mixed=refineProduct(src,w,h,{fringe:65,detail:55,fill:12});
for(let i=0;i<src.length;i+=4){
 assert(mixed[i+3]<=src[i+3],"alpha cannot grow");
 if(src[i+3]>=250)assert.equal(mixed[i+3],src[i+3],"opaque geometry immutable");
 if(src[i+3]===0)assert.deepEqual(mixed.slice(i,i+4),src.slice(i,i+4),"transparent pixels untouched");
 assert(Math.abs((mixed[i]-mixed[i+1])-(src[i]-src[i+1]))<=1,"RGB differences retained");
 assert(Math.abs((mixed[i+1]-mixed[i+2])-(src[i+1]-src[i+2]))<=1,"hue differences retained");
}
assert.deepEqual(src,saved,"input unchanged");
assert.deepEqual(refineProduct(src,w,h,{fringe:65,detail:55,fill:12}),mixed,"repeated edits start from original");
console.log("OK: reversible alpha-aware fringe, real-detail contrast, bounded neutral fill, unchanged source and opaque geometry; no fabricated texture.");
