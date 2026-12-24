// Deterministic tests for final-pixel photographic finishing; no model or network.
const assert=require('node:assert/strict');
const {photoProfile,photoFinish,exportPixelLayout,layout}=require('../nexora-local-flux.js');
const w=41,h=41;
const src=new Uint8ClampedArray(w*h*4);
const pixel=(x,y)=>4*(y*w+x);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=pixel(x,y),a=x<2||y<2||x>=w-2||y>=h-2||((x-20)**2+(y-20)**2<10)?0:255;
 const value=x<12?42:x<28?80:170;
 src.set([value,value+12,value+24,a],i);
}
src.set([0,0,0,255],pixel(7,7));src.set([255,255,255,255],pixel(33,33));
src.set([210,210,210,90],pixel(1,6));
const copy=src.slice(),settings={detail:85,fill:24,integration:85,fringe:0,profile:{horizontal:.2,vertical:-.3}};
assert.deepEqual(photoFinish(src,w,h),src);
assert(photoProfile(src,w,h).median<110);
const out=photoFinish(src,w,h,settings);
assert.deepEqual(src,copy);assert.notDeepEqual(out,src);
for(let i=0;i<src.length;i+=4){
 assert.equal(out[i+3],src[i+3],'alpha must be exact');
 const delta=out[i]-src[i];
 assert(delta>=-15&&delta<=23);
 assert.equal(out[i+1]-src[i+1],delta);
 assert.equal(out[i+2]-src[i+2],delta);
 if(src[i+3]<250)assert.deepEqual(out.slice(i,i+4),src.slice(i,i+4));
}
for(const [x,y] of [[7,7],[33,33],[20,16],[1,6]]){
 const i=pixel(x,y);
 assert.deepEqual(out.slice(i,i+4),src.slice(i,i+4),'black, highlight or hole edge');
}
assert(out[pixel(6,12)]>src[pixel(6,12)]);
// Flat or one-code-value noise must not get invented detail.
const low=new Uint8ClampedArray(w*h*4);
for(let i=0;i<low.length;i+=4)low.set([90+(i/4%2),90+(i/4%2),90+(i/4%2),255],i);
assert.deepEqual(photoFinish(low,w,h,{detail:100}),low);
for(const [width,height] of [[1089,1710],[300,700],[1000,1000],[10,3000]]){
 for(const size of [40,90,110]){
  const d=layout(width,height,{ground:.618,center:.5,size}),p=exportPixelLayout(d);
  for(const k of Object.keys(p))assert(Number.isInteger(p[k]));
  assert(p.w<=width&&p.h<=height);
  assert(Math.abs(p.y+p.h-(d.y+d.h))<=.5);
  assert(Math.abs(p.x+p.w/2-(d.x+d.w/2))<=.5);
 }
}
console.log('OK: acabamento no tamanho final, alfa intacto, delta RGB neutro, preto/branco protegidos, ruído, furos e geometria.');
