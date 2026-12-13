// Original 150 BPM sports score. Stereo stems, side-chain and edit accents.
;(function(root){
 const R=48000, tau=Math.PI*2
 function score(seconds,cuts=[],effects=true){
  const n=seconds*R, pair=()=>[new Float32Array(n),new Float32Array(n)]
  const music=pair(),fx=pair()
  let seed=23851
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)
  function hit(dest,start,duration,fn,pan=0){
   const off=Math.round(start*R)
   for(let i=Math.max(0,-off);i<duration*R&&off+i<n;i++){
    const t=i/R,v=t/duration,p=typeof pan==='function'?pan(v):pan
    const x=fn(t,v)*Math.min(1,i/65,(duration-t)*150)
    dest[0][off+i]+=x*(1-p);dest[1][off+i]+=x*(1+p)
   }
  }
  const wave=x=>Math.sin(tau*x),dec=Math.exp
  function drum(at,power,freq){
   hit(music,at,.55,(t,v)=>power*(Math.tanh(1.8*wave(freq*t-3*dec(-t*45)))*dec(-8*t)+random()*.4*dec(-140*t)))
  }
  for(let i=0;i*.4<seconds-.45;i++){
   const a=i*.4,k=a/seconds,drop=k>.72&&k<.79
   const f=46.249*2**([0,0,3,-2,0,5,3,0,0,0][Math.floor(i/4)%10]/12)
   if(drop)continue
   if(i%4!==3||k>.4)drum(a,1.05,51)
   if(i%4===3)drum(a+.2,.72,76)
   if(i%2){
    for(let j=0;j<3;j++)hit(music,a+j*.014,.34,t=>(random()*.75+.5*wave(163*t-dec(-t*55)))*dec(-t*16)/(j+1),j*.34-.28)
   }
   for(let j=0;j<4;j++){
    if(k<.25&&j%2)continue
    let prev=0
    hit(music,a+.1*j,.095,t=>{const z=random(),r=z-prev;prev=z;return r*dec(-t*(j===2?34:70))*(j===2?.24:.134)},j%2?.48:-.48)
   }
   for(const j of i%4===2?[0,2,3]:[0,2]){
    hit(music,a+j*.1,j===3?.092:.165,t=>{
     const p=t*f
     return .47*Math.tanh(1.65*wave(p)+.58*wave(2*p)+.48*wave(3*p))*(j?1:Math.min(1,t*12))*dec(-t*3)
    })
   }
   // Detuned brass chord with a short attack, then a syncopated octave response.
   if(i%4===0||k>.48&&i%4===2)for(const side of [-1,1]){
    hit(music,a,.78,(t,v)=>{
     const p=t*f*(1+side*.004)
     const chord=wave(2*p)+wave(3*p)+.85*wave(4*p)+.46*wave(6*p)+.22*wave(9*p)
     return (.195+.105*k)*Math.tanh(1.45*chord)*Math.min(1,t*32)*dec(-v*3)
    },side*.68)
   }
   if(k>.22)for(let j=0;j<3;j++){
    const hz=f*2**([24,31,36,31,24,27,31,36][i%8]/12)
    hit(music,a+.2+j*.30,.36,t=>.23*(wave(hz*t)+.25*wave(2.004*hz*t))*dec(-t*12-j*.85),j%2?.46:-.46)
   }
  }
  if(effects){
   cuts.forEach((a,i)=>{
    if(a>=seconds-.1)return
    const heavy=i%3===0||i===cuts.length-2
    let low=0,mid=0
    hit(fx,a-.26,.48,(t,v)=>{
     const r=random()
     low+=(r-low)*(.03+.05*v);mid+=(r-mid)*.48
     return (heavy?1.1:.68)*dec(-((v-.54)**2)*27)*(low*4+.58*mid+.16*wave(t*(860-620*v)))
    },v=>(i%2?1:-1)*.85*Math.tanh(6*(v-.55)))
    if(heavy)hit(fx,a,1,t=>(wave(42*t-4.5*dec(-t*18))+.35*random()*dec(-t*28))*dec(-t*4))
   })
   hit(fx,seconds-4.1,1.9,(t,v)=>v*v*(.26*random()+.1*wave(t*(110+210*v))))
  }
  return {music,fx}
 }
 function mix(stems,voice){
  const {music,fx}=stems,n=music[0].length,out=new Float32Array(n*2)
  const rms=x=>Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length)||1
  const vg=.24/rms(voice),mg=.125/rms(music[0]),fg=.059/rms(fx[0])
  let duck=0
  for(let i=0;i<n;i++){
   const y=Math.tanh((voice[i]||0)*vg)
   duck=Math.max(duck*.9998,Math.min(1,Math.abs((voice[i+1440]||0)*vg)*2.3))
   for(let c=0;c<2;c++)out[i*2+c]=.87*Math.tanh(y+music[c][i]*mg*(1.25-.5*duck)+fx[c][i]*fg)*Math.min(1,(n-i)/18000)
  }
  return out
 }
 root.NexoraScore={score,mix}
})(globalThis)
