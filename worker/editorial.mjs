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
export function titles(caps,seconds){
 let ass='[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: TV,DejaVu Sans,74,&H00FFFFFF,&H00FFFFFF,&H00101015,&H90000000,-1,0,0,0,100,100,0,0,1,4,4,2,80,80,420,1\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'
 let cursor=0
 for(const c of caps){
  const end=Math.min(seconds,c.end),start=Math.max(cursor,c.start)
  if(!(end>start)||typeof c.text!=='string')continue
  const words=c.text.toUpperCase().replace(/[{}\\\x00-\x1f]/g,' ').trim().split(/\s+/).filter(Boolean)
  if(!words.length)continue
  const groups=[]
  for(const word of words){
   let g=groups.at(-1)
   if(!g||g.length>=3||g.join(' ').length+word.length>=17)groups.push(g=[])
   g.push(word)
  }
  let n=0
  for(const g of groups){
   const wordTime=i=>Number.isFinite(c.times?.[i])?Math.min(end,Math.max(start,c.times[i])):start+(end-start)*i/words.length
   const a=Math.max(cursor,wordTime(n))
   n+=g.length
   const b=n===words.length?end:wordTime(n)
   if(b-a<.02)continue
   const size=Math.min(78,Math.floor(1100/g.join(' ').length))
   const label=g.map((w,i)=>i===g.length-1?'{\\c&H56DCFF&}'+w:w).join(' ')
   ass+='Dialogue: 0,'+clock(a)+','+clock(b)+',TV,,0,0,0,,{\\fs'+size+'\\move(510,1525,510,1504,0,95)\\fad(38,45)\\fscx94\\fscy94\\t(0,100,\\fscx100\\fscy100)}'+label+'\n'
   cursor=b
  }
 }
 return ass
}
