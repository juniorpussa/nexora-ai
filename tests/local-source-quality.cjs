const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {sourceQuality,qualityMessage}=require('../nexora-local-flux.js');
function fixture(w,h,kind,opaque=false){
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),a=opaque||x>10&&y>10&&x<w-11&&y<h-11?255:0;
  const v=kind==="sharp"?((x%47)<23?50:205):kind==="soft"?Math.round(120+100*Math.sin(x*.09)):kind==="white"?245:65;
  data.set([v,v,v,a],i);
 }
 return data;
}
const sharp=sourceQuality(fixture(850,1100,"sharp"),850,1100);
const soft=sourceQuality(fixture(850,1100,"soft"),850,1100);
const plain=sourceQuality(fixture(850,1100,"white"),850,1100);
const tiny=sourceQuality(fixture(240,380,"sharp"),240,380);
const opaque=sourceQuality(fixture(600,900,"white",true),600,900);
console.log("Referências sintéticas:",sharp.detail,soft.detail,plain.detail,tiny.coverage.toFixed(2),opaque.productWidth);
assert.equal(sharp.detail,"no-strong-alert");
assert.equal(soft.detail,"soft");assert(soft.recommendedDetail<sharp.recommendedDetail);
assert.equal(plain.detail,"uncertain");assert.equal(plain.recommendedDetail,85);
assert(tiny.coverage<.75&&tiny.recommendedDetail===55&&qualityMessage(tiny).includes("Poucos pixels úteis"));
assert.equal(opaque.productWidth,null);assert.equal(opaque.coverage,null);
assert(qualityMessage(opaque).includes("após o recorte"));
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const chunk=html.slice(html.indexOf('    function optimizeUpload('),html.indexOf('    async function detectActualAlpha'));
let dimensions=[1089,1920],draws=0,alpha=255,format="image/png";
const ctx=vm.createContext({
 FileReader:class{readAsDataURL(f){this.result='data:'+f.type+';base64,QUJD';this.onload()}},
 Image:class{set src(v){this.naturalWidth=dimensions[0];this.naturalHeight=dimensions[1];this.onload()}},
 document:{createElement(){return {width:0,height:0,getContext(){return {drawImage(){draws++},getImageData(){return {data:Uint8ClampedArray.from([0,0,0,alpha,30,30,30,255])}}}},toDataURL(mime){format=mime;return 'data:'+mime+';base64,REVG'}}}},
 Uint8ClampedArray,
});
vm.runInContext(chunk,ctx);
const upload=(file,local)=>{ctx.file=file;ctx.local=local;return vm.runInContext('optimizeUpload(file,local)',ctx)};
(async()=>{
 const png={type:'image/png',size:2250000};
 let res=await upload(png,true);assert.equal(res.base64,'QUJD');assert.equal(draws,0);
 res=await upload(png,false);assert.equal(res.base64,'REVG');assert.equal(draws,1);
 dimensions=[500,600];await upload(png,false);assert.equal(draws,2); // legacy compression without upscale
 res=await upload({type:'image/jpeg',size:3500000},true);assert.equal(res.base64,'QUJD');assert.equal(draws,2);
 dimensions=[1089,1920];alpha=0;
 res=await upload({type:'image/webp',size:1500000},true);assert.equal(res.mime,'image/png');assert.equal(format,'image/png');assert.equal(draws,3);
 alpha=255;res=await upload({type:'image/webp',size:1500000},true);assert.equal(res.mime,'image/webp');assert.equal(res.base64,'QUJD');
 await assert.rejects(upload({type:'image/jpeg',size:6*1024*1024},true),/5 MB/);
 dimensions=[5000,3000];await assert.rejects(upload(png,true),/12 megapixels/);
 assert(html.includes('activeMode==="image"||activeMode==="removebg"'));
 assert(html.includes('ticket===productUploadSerial'));assert(html.includes('now?.owner===session?.owner&&now?.epoch===session?.epoch'));assert(html.includes('ticket!==sourceQualitySerial||uploadedDataUrl!==dataUrl'));
 console.log('OK: resolução original no fluxo local, conversão WebP transparente sem redução, limites, triagem conservadora e nitidez adaptativa.');
})().catch(e=>{console.error(e);process.exitCode=1});
