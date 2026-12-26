/* NEXORA: local tempo calibration (speech only). No API, network, or provider changes. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_VOICE_PACE=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const DEFAULT_SPEED=1.20, MAX_LOCAL_RATE=1.18, DYNAMIC_RATE=1.07;
function charRange(sec){const d=Number(sec);const s=Number.isFinite(d)&&d>0?d:10;return {min:Math.round(s*21),target:Math.round(s*22),max:Math.round(s*23)};}
function valid(ch,sr){if(!Array.isArray(ch)||!ch.length||ch.length>2||!Number.isFinite(sr)||sr<8000||sr>96000||ch[0].length<sr*.1||ch[0].length>sr*60||ch.some(c=>!(c instanceof Float32Array)||c.length!==ch[0].length))throw Error("Áudio local inválido para calibrar.");}
function shortenPauses(ch,sr){
  const n=ch[0].length,block=Math.round(sr*.01),min=Math.round(sr*.30),keep=Math.round(sr*.17),cuts=[];let start=-1;
  function close(end){if(start>=0&&start>0&&end<n&&end-start>=min)cuts.push([start+Math.floor(keep/2),end-Math.ceil(keep/2)]);start=-1;}
  // Require a sustained, low-peak interval in ALL channels. Leave the onset,
  // offset and a natural pause; quiet isolated consonants are never removed.
  for(let i=0;i<n;i+=block){let quiet=true;const stop=Math.min(i+block,n);
    for(const c of ch){for(let j=i;j<stop;j++){if(Math.abs(c[j])>.014){quiet=false;break;}}if(!quiet)break;}
    if(quiet){if(start<0)start=i;}else close(i);
  }
  close(n);
  if(!cuts.length)return ch;
  let len=n;for(const [a,b] of cuts)len-=b-a;
  const fade=Math.max(1,Math.round(sr*.003));
  return ch.map(c=>{const out=new Float32Array(len);let src=0,dst=0;
    for(const [a,b] of cuts){out.set(c.subarray(src,a),dst);dst+=a-src;
      for(let j=0;j<fade;j++)out[dst-1-j]*=j/fade;
      src=b;
      // Copy the preserved quiet continuation with a tiny zero-boundary ramp.
      const next=Math.min(fade,n-src);for(let j=0;j<next;j++)out[dst+j]=c[src+j]*j/fade;
      src+=next;dst+=next;
    }
    out.set(c.subarray(src),dst);return out;
  });
}
// WSOLA: overlap-add unresampled waveform frames, search for phase-aligned
// overlaps on a mono reference. The first and last source frames are anchors.
function fitTempo(ch,sr,outN){
  const n=ch[0].length;if(outN>=n)return ch;
  const frame=Math.round(sr*.040),hop=Math.round(frame/2),search=Math.round(sr*.008);
  if(n<frame*3||outN<frame*2)throw Error("Áudio curto demais para calibrar.");
  const out=ch.map(c=>{const dst=new Float32Array(outN);dst.set(c.subarray(0,frame));return dst;});
  let prevPos=0,prevSrc=0;
  while(prevPos<outN-frame){
    const pos=Math.min(prevPos+hop,outN-frame),ov=frame-(pos-prevPos),last=pos===outN-frame;
    const expected=Math.round(pos*(n-frame)/(outN-frame));
    let src=last?n-frame:Math.max(prevSrc+1,Math.min(n-frame,expected));
    if(!last){
      const lo=Math.max(prevSrc+1,0,expected-search),hi=Math.min(n-frame,expected+search);
      let best=-Infinity;
      for(let q=lo;q<=hi;q+=Math.max(1,Math.round(sr/12000))){
        let dot=0,aa=0,bb=0;
        for(let j=0;j<ov;j+=4){const a=out[0][pos+j],b=ch[0][q+j];dot+=a*b;aa+=a*a;bb+=b*b;}
        const corr=aa*bb>1e-12?dot/Math.sqrt(aa*bb):0;
        const score=corr-.025*Math.abs(q-expected)/Math.max(1,search);
        if(score>best){best=score;src=q;}
      }
    }
    for(let k=0;k<ch.length;k++){const c=ch[k],dst=out[k];
      for(let j=0;j<ov;j++){const mix=(j+1)/(ov+1);dst[pos+j]=dst[pos+j]*(1-mix)+c[src+j]*mix;}
      dst.set(c.subarray(src+ov,src+frame),pos+ov);
    }
    prevPos=pos;prevSrc=src;
  }
  return out;
}
function calibrate(ch,sr,seconds,{dynamic=true}={}){
  valid(ch,sr);const target=Number(seconds);
  if(!Number.isFinite(target)||target<3||target>60)throw Error("Duração alvo inválida.");
  const original=ch[0].length/sr;
  const work=(dynamic||original>target)?shortenPauses(ch,sr):ch;
  const available=Math.floor(sr*(target-.08));
  const localRate=Math.max(dynamic?DYNAMIC_RATE:1,work[0].length/available);
  if(localRate>MAX_LOCAL_RATE+1e-9){
    return {channels:ch,duration:original,originalDuration:original,changed:false,fits:original<=target,rate:1,pauseRemoved:0,reason:"A fala excede o limite de ajuste natural. Revise o roteiro; o áudio pago foi preservado."};
  }
  const dstN=Math.min(work[0].length,Math.floor(work[0].length/localRate),available);
  const out=dstN<work[0].length?fitTempo(work,sr,dstN):work;
  return {channels:out,duration:out[0].length/sr,originalDuration:original,changed:out!==ch,fits:out[0].length/sr<=target,rate:work[0].length/out[0].length,pauseRemoved:(ch[0].length-work[0].length)/sr};
}
function wav(ch,sr){valid(ch,sr);const count=ch.length,n=ch[0].length,b=new ArrayBuffer(44+n*count*2),v=new DataView(b);
  const str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  str(0,"RIFF");v.setUint32(4,b.byteLength-8,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,count,true);v.setUint32(24,sr,true);v.setUint32(28,sr*count*2,true);v.setUint16(32,count*2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*count*2,true);
  for(let i=0;i<n;i++)for(let k=0;k<count;k++){const x=Math.max(-1,Math.min(1,ch[k][i]));v.setInt16(44+2*(i*count+k),Math.round(x*(x<0?32768:32767)),true);}return b;
}
async function prepare(blob,seconds,options={}){
  const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error("Calibração local indisponível neste navegador.");
  const ctx=new C();try{const decoded=await ctx.decodeAudioData(await blob.arrayBuffer()),ch=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
    const r=calibrate(ch,decoded.sampleRate,seconds,options);
    return {blob:r.changed?new Blob([wav(r.channels,decoded.sampleRate)],{type:"audio/wav"}):blob,duration:r.duration,originalDuration:r.originalDuration,changed:r.changed,fits:r.fits,rate:r.rate,pauseRemoved:r.pauseRemoved,reason:r.reason};
  }finally{try{await ctx.close();}catch{}}
}
return {charRange,DEFAULT_SPEED,MAX_LOCAL_RATE,calibrate,shortenPauses,fitTempo,wav,prepare};
});
