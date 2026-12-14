// Normalized source intervals for nine roles. No asset or brand identifiers.
export function sportsCut(roles){
 const order=['macro','bag','push','profile','track','sprint','water','macro','stage','profile','powder','powder','water','sprint','track','macro','stage','stage']
 const beats=[12,36,54,72,96,114,144,168,204,222,252,288,312,336,360,384,408,450]
 const trims=[
 [0,.14,1.15,1.01],[.02,.25,1.02,1.18],[.43,.71,1.04,1.15],[.04,.29,1.18,1.03],
 [.02,.34,1.04,1.14],[.03,.32,1.03,1.12],[.03,.38,1.34,1.04],[.19,.48,1.03,1.24],
 [0,.3,1.49,1.23],[.53,.86,1.05,1.21],[.01,.43,1.07,1.02],[.45,.79,1.37,1.09],
 [.5,.86,1.05,1.12],[.51,.92,1.24,1.4],[.48,.83,1.04,1.11],[.57,.9,1.36,1.05],
 [.32,.54,1.37,1.18],[.55,.93,1.01,1.04]]
 return trims.map(([start,end,z0,z1],i)=>{
  const clip=roles[order[i]]
  if(!Number.isInteger(clip))throw Error('Missing role '+order[i])
  return {clip,start,end,until:beats[i]/30,move:{z0,z1,pan:0,anchorY:i===13?.24:.48,settle:i%2===0}}
 })
}

// Split long holds at a phrase onset, with a second focal length and continuous source time.
export function pace(scenes,seconds,caps){
 const out=scenes.slice()
 const goal=Math.round(seconds*1.13)
 while(out.length<goal){
  let best=-1,span=1.18
  out.forEach((s,i)=>{const len=s.until-(out[i-1]?.until||0);if(len>span){span=len;best=i}})
  if(best<0)break
  const b=out[best],t0=out[best-1]?.until||0
  const mid=t0+span/2
  const split=Math.round((caps.find(c=>Math.abs(c.start-mid)<.14)?.start??mid)*30)/30
  const pivot=b.start+(b.end-b.start)*(split-t0)/span
  out.splice(best,1,{...b,end:pivot,until:split,move:{...b.move,z0:1.31,z1:1.12,settle:true}},{...b,start:pivot})
 }
 return out
}
const clock=t=>new Date(Math.round(t*100)*10).toISOString().slice(12,22)
export function titles(caps,seconds,width=1080,height=1920){
 let ass='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: TV,DejaVu Sans,36,&H00FFFFFF,&H00FFFFFF,&H00101015,&H90000000,-1,0,0,0,100,100,0,0,1,1.5,2,2,80,80,420,1\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
 ass=ass.replace('PlayResX: 1080','PlayResX: '+width).replace('PlayResY: 1920','PlayResY: '+height)
 const center=Math.round(width*(width>=height?.5:.472))
 let cursor=0
 for(const c of caps){
  const end=Math.min(seconds,c.end),start=Math.max(cursor,c.start)
  if(c.selective&&(!(end>start)||start!==c.start||end!==c.end||typeof c.text!=='string'||!/^\S+(?: \S+){1,3}$/.test(c.text)))throw Error('Bloco de legenda inválido')
  if(!(end>start)||typeof c.text!=='string')continue
  const words=c.text.toUpperCase().replace(/[{}\\\x00-\x1f]/g,' ').trim().split(/\s+/).filter(Boolean)
  if(!words.length)continue
  const shade=/^[0-9a-f]{6}$/i.test(c.accent)?c.accent.match(/../g).reverse().join(''):'63DAFF'
  const times=c.times||[]
  const timed=times.length===words.length&&times.every((t,i)=>Number.isFinite(t)&&t>=start-.01&&t<end&&(!i||t>times[i-1]))
  if(c.strict&&!timed)throw Error('Legenda sem tempo real')
  const t=i=>i===words.length?end:timed?Math.max(start,times[i]):start+(end-start)*i/words.length
  for(let i=0;i<words.length;){
   const left=words.length-i
   let n=left===5?3:Math.min(4,left)
   while(n>2&&words.slice(i,i+n).join(' ').length>29)n--
   const group=words.slice(i,i+n),len=group.join(' ').length
   const size=c.selective?Math.min(48,Math.round(width*.041)):36
   const scale=Math.min(100,Math.floor(width*76/(len*size+6)))
   const y=Math.round(height/1920*Math.min(1510,Math.max(1370,Number(c.y)||1460)))
   for(let j=0;j<n;j++){
    const a=t(i+j),b=t(i+j+1)
    if(b-a<.01)throw Error('Tempo de legenda insuficiente')
    const label=group.map((w,k)=>k===j&&(!c.selective||/\d|^CLIQUE|^SACOLINHA|^EMBAIXO/.test(w)||w.length>=6)?'{\\fs'+(size+6)+'\\c&H'+shade+'&}'+w+'{\\fs'+size+'\\c&HFFFFFF&}':w).join(' ')
    const motion=j===0?'\\move('+center+','+(y+8)+','+center+','+y+',0,70)\\fad(24,0)':'\\pos('+center+','+y+')'
    ass+='Dialogue: 0,'+clock(a)+','+clock(b)+',TV,,0,0,0,,{\\fs'+size+'\\fscx'+scale+motion+'}'+label+'\n'
   }
   i+=n
  }
  cursor=end
 }
 return ass
}
