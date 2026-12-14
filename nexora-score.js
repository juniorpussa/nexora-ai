// Original 150 BPM sports score. Stereo stems, side-chain and edit accents.
;(function(root){
 const R=48000, tau=Math.PI*2
 const styles={
   sport:[150,46.249,.96,.95], beauty:[112,55,.42,.41], fashion:[124,51.91,.74,.65],
   tech:[136,41.20,.86,.81], tools:[132,43.65,.88,.94], home:[114,49,.47,.5],
   kids:[120,55,.33,.52],auto:[144,41.2,.97,1], pet:[128,55,.59,.62], generic:[120,49,.62,.68],
   outdoor:[138,49,.81,.79], luxury:[106,51.91,.36,.32], food:[122,55,.55,.52]
 }
 function score(seconds,cuts=[],effects=true,theme='sport',identity='',direction,cue){
  const [defaultBpm,baseHz,brass,attack]=styles[theme]||styles.generic
  const bpm=direction?.bpm>=70&&direction.bpm<=180?direction.bpm:defaultBpm
  const rootHz=baseHz*2**(((direction?.seed||0)%5)/12)
  if(direction)identity+='|'+direction.niche+'|'+direction.format.id
  if(direction?.channel)identity+='|'+direction.channel.id+'|'+direction.channel.goal+'|'+direction.sales.id
  const beat=60/bpm, hash=Array.from(identity).reduce((n,x)=>(Math.imul(n,31)+x.charCodeAt(0))>>>0,0)
  const pattern=[[0,0,3,-2,0,5,3,0,0,0],[0,5,7,3,0,-2,3,5,0,0],[0,-2,3,5,7,3,-2,0,0,0],[0,7,5,0,3,0,-2,5,0,0]][hash%4]
  const n=seconds*R, pair=()=>[new Float32Array(n),new Float32Array(n)]
  const music=pair(),fx=pair()
  let seed=23851^hash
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
  // Impact, build and release follow the actual spoken CTA, not a fixed second.
  const drive=['sport','tech','tools','auto','outdoor'].includes(theme)
  const weight=drive?1:.68
  const finish=Number.isFinite(cue)?cue:seconds-2.3
  if(seconds>=4){
   for(const t of [0,finish,seconds-.31]){
    drum(t,weight*1.25,58)
    hit(music,t,.69,(x,v)=>weight*dec(-6*x)*(.56*wave(43*x-2*dec(-32*x))+.27*wave(129*x)+.22*random()*dec(-36*x)))
   }
   hit(music,finish-1.24,1.24,(t,v)=>weight*v**3*(.16*random()+.14*wave(110*t+175*t*t)),v=>v-.5)
   for(let j=0;j<6;j++)drum(finish-(6-j)*beat/4,weight*(.28+.11*j),165-j*15)
  }
  for(let i=0;i*beat<seconds-.45;i++){
   const a=i*beat,k=a/seconds,drop=k>.72&&k<.79
   const f=rootHz*2**(pattern[Math.floor(i/4)%10]/12)
   const lift=a>=finish?1:.48+.44*k
   if(i%2===0||k>.54)drum(a+beat*.75,weight*.62*lift,95+i%4*12)
   // Saturated harmonics carry bass on small speakers. Staggered transients
   // leave a gap around the consonants in the centre channel.
   hit(music,a,beat*.78,t=>weight*(.42+.21*lift)*Math.tanh(1.4*wave(f*t)+.55*wave(3*f*t)+.27*wave(5*f*t))*Math.min(1,t*140)*dec(-5*t))
   if(i%2)for(const side of [-1,1])hit(music,a+.012*(1+side),.18,t=>weight*(.49*random()+.37*wave(183*t))*dec(-24*t),side*.72)
   if(theme==='sport'){
    // Alternating low toms and bowed octave pulses that survive phone playback.
    if(i%4===0||i%8===7)drum(a,.46+k*.22,87)
    if(i%8===7)for(let j=1;j<4;j++)drum(a+j*beat/4,.22+j*.08,143-j*16)
    for(let j=0;j<(k>.52?4:2);j++){
     const hz=f*(j%2?6:4)
     hit(music,a+j*beat/(k>.52?4:2),.16,t=>(.11+k*.14)*(wave(t*hz)+.54*wave(t*hz*2.01))*Math.min(1,t*160)*dec(-t*21),j%2?.36:-.36)
    }
   }
   if(drop)drum(a,.54,69)
   if(i%4!==3||k>.4)drum(a,attack+.19,51)
   if(i%4===3)drum(a+beat/2,.72,76)
   if(i%2){
    for(let j=0;j<3;j++)hit(music,a+j*.014,.34,t=>(random()*.75+.5*wave(163*t-dec(-t*55)))*dec(-t*16)/(j+1),j*.34-.28)
   }
   for(let j=0;j<4;j++){
    if(k<.25&&j%2)continue
    let prev=0
    hit(music,a+beat*j/4,.095,t=>{const z=random(),r=z-prev;prev=z;return r*dec(-t*(j===2?34:70))*(j===2?.24:.134)},j%2?.48:-.48)
   }
   for(const j of i%4===2?[0,2,3]:[0,2]){
    hit(music,a+j*beat/4,j===3?.092:.165,t=>{
     const p=t*f
     return .47*Math.tanh(1.65*wave(p)+.58*wave(2*p)+.48*wave(3*p))*(j?1:Math.min(1,t*12))*dec(-t*3)
    })
   }
   // Detuned brass chord with a short attack, then a syncopated octave response.
   if(i%4===0||k>.48&&i%4===2)for(const side of [-1,1]){
    hit(music,a,.78,(t,v)=>{
     const p=t*f*(1+side*.004)
     const chord=wave(2*p)+wave(3*p)+.85*wave(4*p)+.46*wave(6*p)+.22*wave(9*p)
     return brass*(.195+.105*k)*Math.tanh(1.45*chord)*Math.min(1,t*32)*dec(-v*3)
    },side*.68)
   }
   if(k>.22)for(let j=0;j<3;j++){
    const hz=f*2**([24,31,36,31,24,27,31,36][i%8]/12)
    hit(music,a+beat*(.5+j*.75),.36,t=>.23*(wave(hz*t)+.25*wave(2.004*hz*t))*dec(-t*12-j*.85),j%2?.46:-.46)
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
  return {music,fx,bpm}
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
 // A single six-channel render preserves sample alignment and allows metering before mastering.
 function route(ctx,stems){
  const merger=ctx.createChannelMerger(6)
  for(const [id,node] of Object.entries(stems)){
   if(typeof node?.disconnect!=='function')continue
   node.disconnect()
   const bus=ctx.createGain(),split=ctx.createChannelSplitter(2)
   bus.channelCount=2;bus.channelCountMode='explicit'
   node.connect(bus);bus.connect(split)
   const offset=id==='voice'?0:id==='music'?2:4
   split.connect(merger,0,offset);split.connect(merger,1,offset+1)
  }
  merger.connect(ctx.destination)
 }
 function master(buf,sales=false){
  const tracks=Array.from({length:6},(_,i)=>buf.getChannelData(i))
  let v=0,m=0,e=0,samples=0
  for(let i=0;i<buf.length;i+=960){
   let a=0,b=0
   for(let j=i;j<Math.min(i+960,buf.length);j++){
    a+=tracks[0][j]**2+tracks[1][j]**2
    b+=tracks[2][j]**2+tracks[3][j]**2
    e+=tracks[4][j]**2+tracks[5][j]**2
   }
   if(a>2){v+=a;m+=b;samples+=1}
  }
  const factor=v&&m?Math.min(4,Math.max(.15,Math.sqrt(v/m)*10**((sales?-3.35:-4.2)/20))):1
  const out=[new Float32Array(buf.length),new Float32Array(buf.length)]
  for(let c=0;c<2;c++)for(let j=0;j<buf.length;j++){
   tracks[2+c][j]*=factor
   out[c][j]=Math.tanh(tracks[c][j]+tracks[2+c][j]+tracks[4+c][j])
  }
  return {out,stems:{voice:tracks.slice(0,2),music:tracks.slice(2,4),effects:tracks.slice(4)},
    meters:{voiceRms:Math.sqrt(v/(1920*samples)),musicRms:factor*Math.sqrt(m/(1920*samples)),voiceMusicDb:samples&&m?10*Math.log10(v/(m*factor*factor)):null,effectsRms:Math.sqrt(e/(2*buf.length))}}
 }
 root.NexoraScore={score,mix,route,master,styles}
})(globalThis)
