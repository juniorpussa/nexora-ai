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
  // Original cues: antiphonal strings and stadium drums, syncopated synth,
  // plucked chamber ensemble or breakbeat. No samples from the rejected score.
  const finish=Number.isFinite(cue)?cue:seconds-2.3
  const family=['sport','outdoor','auto'].includes(theme)?0:['tech','tools','fashion'].includes(theme)?1:
   ['beauty','luxury','home','kids'].includes(theme)?2:3
  const rhythm=[[0,3,6,8,11,14],[0,4,7,10,12,15],[0,6,10,12],[0,3,7,8,12,14]][family]
  const progression=[[0,-4,-2,3,0],[0,5,3,-2,0],[0,7,5,2,0],[0,3,5,7,0]][family]
  const pulse=beat/4
  for(let i=0;i*pulse<seconds;i++){
   const t=i*pulse,j=i%16,bar=Math.floor(i/16),rise=Math.min(1,t/Math.max(1,finish))
   const f=rootHz*2**((t>=finish?0:progression[bar%5])/12)
   const loud=(drive?1:.78)*(.75+rise*.36)
   if(rhythm.includes(j)){
    drum(t,loud*(j%8?.69:1.22),family===0?53:64)
    hit(music,t,beat*.89,(x,v)=>.52*loud*(wave(x*f)+.32*wave(2*x*f))*Math.sin(Math.PI*Math.sqrt(v)))
    if(family===0)for(const side of [-1,1])hit(music,t+.019,.45,(x,v)=>
      (.6*wave((86+side*4)*x-1.6*dec(-28*x))+.31*random()*dec(-42*x))*dec(-8*x),side*.58)
   }
   if(j===4||j===12)for(const side of [-1,1])hit(music,t+.009*(side+1),.23,x=>
    loud*(.38*wave(188*x)+.48*random())*dec(-20*x),side*.68)
   if(i%2===0||rise>.65){
    let prev=0
    hit(music,t,.08,x=>{const n=random(),hp=n-prev;prev=n;return hp*dec(-58*x)*(.07+.09*rise)},j%4?.55:-.55)
   }
   if(j%2===0&&(rise>.35||j%4===0)){
    const degree=[0,7,family===2?4:3,12,7,15,12,7][(i/2+hash%8)%8]
    const hz=f*4*2**(degree/12)
    hit(music,t,beat*(family===2?1.5:.52),(x,v)=>{
     const cycle=hz*x+.009*wave(x*5)
     const tone=wave(cycle)+.38*wave(2.003*cycle)+brass*.23*wave(3*cycle)
     return .29*tone*(family===2?dec(-6*v):Math.sin(Math.PI*v)**.65)
    },j%4?.43:-.43)
   }
   if(!j||j===8&&rise>.5)for(const side of [-1,1]){
    hit(music,t,beat*2.4,(x,v)=>{
     const y=2*f*x*(1+side*.004)
     return .23*(wave(y)+wave(1.5*y)+brass*wave(3*y))*Math.sin(Math.PI*v)**.65
    },side*.78)
   }
  }
  for(const at of [finish,seconds-.32]){
   drum(at,1.48,49)
   hit(music,at,.62,x=>(.44*random()+.58*wave(2*rootHz*x))*dec(-6*x))
  }
  hit(music,finish-1.18,1.18,(x,v)=>v*v*(.26*random()+.18*wave(x*(110+240*v))))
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
  // Carve space for articulation without suppressing the bass or transients.
  if(sales)for(const track of tracks.slice(2,4)){
   let lo=0,mid=0
   for(let j=0;j<track.length;j++){
    lo+=.095*(track[j]-lo);mid+=.43*(track[j]-mid)
    track[j]=Math.tanh((track[j]-.3*(mid-lo))*1.12)
   }
  }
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
