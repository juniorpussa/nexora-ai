/* V5 photographic integration: no generated pixels, change of alpha geometry, or requests. */
const assert=require("node:assert/strict");
const {exteriorBand,refineProduct,lightingProfile,contactPatches,naturalShadows}=require("../nexora-local-flux.js");
const w=40,h=40,src=new Uint8ClampedArray(w*h*4);
const pos=(x,y)=>(y*w+x)*4;
const set=(x,y,r,g,b,a=255)=>src.set([r,g,b,a],pos(x,y));
const px=(out,x,y)=>Array.from(out.slice(pos(x,y),pos(x,y)+4));
for(let y=5;y<35;y++)for(let x=6;x<34;x++)set(x,y,29,32,35);
for(let y=8;y<32;y++){set(4,y,100,103,106,130);set(5,y,88,91,94);set(6,y,70,73,76);}
set(5,18,55,95,165); // real blue edge
for(let y=18;y<22;y++)for(let x=19;x<22;x++)set(x,y,0,0,0,0); // internal opening
set(25,25,195,200,205);
const original=src.slice(),band=exteriorBand(src,w,h);
assert.equal(band[20*w+20],255,"disconnected interior opening");
assert.equal(band[15*w+4],1,"external ramp");
assert.equal(band[15*w+5],2,"near opaque rim");
const v5=refineProduct(src,w,h,{integration:80,fringe:85,detail:75,fill:18});
const v4=refineProduct(src,w,h,{fringe:85,detail:75,fill:18});
assert(v5[pos(5,15)]<v4[pos(5,15)],"V5 also reduces opaque contaminated rim");
assert(v5[pos(5,15)]>=src[pos(5,15)]-24,"bounded rim cleanup");
assert.deepEqual(px(v5,5,18),px(src,5,18),"colored edge protected");
for(let i=0;i<src.length;i+=4){
 if(src[i+3]>=250)assert.equal(v5[i+3],src[i+3],"opaque alpha identical");
 assert(v5[i+3]<=src[i+3],"no additional alpha");
 if(!src[i+3])assert.deepEqual(v5.slice(i,i+4),src.slice(i,i+4),"transparent pixels untouched");
 for(let k=0;k<2;k++)assert(Math.abs((v5[i+k]-v5[i+k+1])-(src[i+k]-src[i+k+1]))<=1,"neutral luminance changes only");
}
assert.deepEqual(src,original);
const scene=new Uint8ClampedArray(96*170*4);
for(let y=0;y<170;y++)for(let x=0;x<96;x++){const l=x<48?30:170;scene.set([l,l,l,255],(y*96+x)*4);}
const dest={x:250,y:350,w:580,h:850},p=lightingProfile(scene,96,170,dest);
assert(p.horizontal>.8,"infer right-side key light");
const feet=new Uint8ClampedArray(w*h*4);
for(let y=5;y<30;y++)for(let x=6;x<34;x++)feet[pos(x,y)+3]=255;
for(let y=30;y<35;y++)for(let x=6;x<34;x++)if(x<12||x>=27)feet[pos(x,y)+3]=255;
const patches=contactPatches(feet,w,{x:6,y:5,w:28,h:30});
assert.equal(patches.length,2,"distinct support points");
const foot={center:.5,width:1},shadows=naturalShadows(dest,foot,patches,p,105);
assert.equal(shadows.length,5);
assert(shadows[0].x<dest.x+dest.w/2,"broad shadow opposite key light");
assert.equal(shadows[1].x,dest.x+dest.w*patches[0].center,"contact anchored");
assert(naturalShadows(dest,foot,patches,p,0).every(s=>s.alpha===0),"shadow zero works");
console.log("OK V5: bounded exterior matte, opaque alpha invariance, color-edge and hole protection, directional lighting, independent contact patches, original unchanged.");
