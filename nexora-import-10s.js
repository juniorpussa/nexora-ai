/* Importar Vídeo: montagem exata do material existente, sem gerar voz, imagem ou música; usa biblioteca local. */
(function(root){
  "use strict";
  const SEC=10, FPS=30, FRAMES=300, WIDTH=1080, HEIGHT=1920, SR=48000;
  const isTenSecondSource=duration=>Number.isFinite(duration)&&Math.abs(duration-SEC)<=0.05;
  function frameTime(n){
    if(!Number.isInteger(n)||n<0||n>=FRAMES)throw Error("Quadro inválido.");
    const timestamp=Math.round(n*1e6/FPS);
    return {timestamp,duration:Math.round((n+1)*1e6/FPS)-timestamp,sec:n/FPS};
  }
  function assertInput(duration, voiceDuration, originalRequested, originalDecoded, baseOnly=false){
    if(!isTenSecondSource(duration)||duration<frameTime(FRAMES-1).sec)
      throw Error("O vídeo base deve cobrir os 300 quadros de 10 segundos.");
    if(baseOnly===true){
      if(voiceDuration!=null || !originalRequested || !originalDecoded)throw Error("O teste de base exige o áudio original e não usa narração adicional.");
    }else if(!Number.isFinite(voiceDuration)||voiceDuration<=0||voiceDuration>SEC)
      throw Error("A narração não cabe em 10 segundos. O áudio original não será cortado ou acelerado.");
    if(originalRequested&&!originalDecoded)throw Error("Não foi possível ler o áudio do vídeo. Nenhuma exportação sem a trilha solicitada.");
  }
  function assertResult({videoFrames,audioChunks,duration,width,height}){
    if(videoFrames!==FRAMES||!Number.isInteger(audioChunks)||audioChunks<1||
       !Number.isFinite(duration)||Math.abs(duration-SEC)>1/FPS||
       width!==WIDTH||height!==HEIGHT)throw Error("MP4 não atingiu o padrão técnico de 10 s, Full HD, 300 quadros e áudio.");
  }
  function lockKnownCtaSpelling(chunks,script,norm){
    if(!Array.isArray(chunks))return chunks;
    const words=String(script||"").replace(/[—–]/g," ").trim().split(/\s+/).filter(w=>norm(w));
    if(words.length!==chunks.length)return chunks;
    const normalized=words.map(norm);
    const diffs=normalized.map((w,i)=>w===norm(chunks[i].text)?-1:i).filter(i=>i>=0);
    if(!diffs.length)return chunks;
    // Only known recognition spellings in the validated phrase are corrected.
    // All other mismatches, insertions/deletions and unknown transcription
    // remain subject to the explicit review gate. Never change timestamps.
    const context=(i,before,after)=>normalized.slice(Math.max(0,i-before),i+after+1).join(" ");
    const known=i=>{
      const heard=norm(chunks[i].text);
      if(diffs.length===1&&i>=2&&context(i,2,2)==="CLIQUE NA SACOLINHA AQUI EMBAIXO"&&heard==="SACOLINE")return true;
      if(normalized[i]==="DISENO"&&heard==="DICENO"&&context(i,0,1)==="DISENO LLAMATIVO")return true;
      if(normalized[i]==="COMPRAS"&&heard==="COMPRA"&&i>=4&&context(i,4,2)==="TOCA LA BOLSA DE COMPRAS AQUI ABAJO")return true;
      return false;
    };
    if(!diffs.every(known))return chunks;
    return chunks.map((c,j)=>diffs.includes(j)?{...c,text:words[j]}:c);
  }
  // Review two verified, context-specific Spanish ASR misspellings only on
  // automatically recovered text. The original word timestamps stay immutable.
  function recognizedScript(chunks,language){
    const text=Array.isArray(chunks)?chunks.map(c=>String(c.text||"").trim()).join(" "):"";
    if(language!=="es")return text;
    return text.replace(/\bDiceño(?=\s+llamativo\b)/gi,w=>w[0]==="D"?"Diseño":"diseño")
      .replace(/(\btoca la bolsa de )compra(?= aquí abajo\b)/gi,"$1compras");
  }
  function captions(chunks,script,voiceDuration,ctaWords,norm,duration=SEC){
    // The spelling lock may not fabricate timecodes or silently caption a different script.
    const words=String(script||"").replace(/[—–]/g," ").trim().split(/\s+/).filter(w=>norm(w));
    const spoken=Array.isArray(chunks)?chunks:[];
    if(words.length<2||words.length!==spoken.length||!words.every((w,i)=>norm(w)===norm(spoken[i].text)))
      throw Error("A transcrição local diverge do roteiro. Revise as palavras antes de exportar.");
    let previous=0;
    const blocks=[];
    let current=[];
    function flush(){if(current.length){blocks.push({start:current[0].start,end:Math.max(...current.map(w=>w.end)),words:current});current=[];}}
    for(let i=0;i<words.length;i++){
      const t=spoken[i].timestamp;
      if(!Array.isArray(t)||t.length!==2||!t.every(Number.isFinite)||t[0]<previous||t[0]<0||t[1]<=t[0]||t[1]>Math.min(duration,voiceDuration)+0.0001)
        throw Error("Tempo de legenda fora da narração original.");
      previous=t[0];
      if(current.length>=2||current.length>=1&&(current.map(w=>w.text).join(" ").length+1+words[i].length>20||t[0]-current.at(-1).end>0.10))flush();
      current.push({text:words[i],start:t[0],end:t[1],isCta:ctaWords.has(norm(words[i]))});
      if(/[.!?]$/.test(words[i]))flush();
    }
    flush();
    for(let i=0;i+1<blocks.length;i++)blocks[i].end=Math.min(blocks[i].end,blocks[i+1].start);
    return blocks;
  }
  // Strict, non-fragmented ISO BMFF subset. This is a source-format check,
  // never a replacement for browser metadata/audio decoding or a content audit.
  // Unrecognized layouts are deliberately left to the existing encoder path.
  function inspectExactMp4(input, media){
    try{
      const v=ArrayBuffer.isView(input)?new DataView(input.buffer,input.byteOffset,input.byteLength):new DataView(input);
      const fail=()=>{throw Error("MP4 fora do padrão de cópia direta.");};
      const check=(ok)=>{if(!ok)fail();};
      const bound=(p,n,end=v.byteLength)=>check(Number.isSafeInteger(p)&&p>=0&&n>=0&&p+n<=end&&end<=v.byteLength);
      const u8=p=>v.getUint8(p),u16=p=>v.getUint16(p),u32=p=>v.getUint32(p);
      const u64=p=>{const n=u32(p)*4294967296+u32(p+4);check(Number.isSafeInteger(n));return n;};
      const i64=p=>{const n=v.getInt32(p)*4294967296+u32(p+4);check(Number.isSafeInteger(n));return n;};
      const type=p=>String.fromCharCode(u8(p),u8(p+1),u8(p+2),u8(p+3));
      function boxes(start,end){
        const out=[];
        for(let p=start;p<end;){
          bound(p,8,end);let size=u32(p),head=8;
          const name=type(p+4);
          if(size===1){bound(p,16,end);size=u64(p+8);head=16;}
          if(size===0)size=end-p;
          check(size>=head&&size<=end-p&&out.length<10000);
          out.push({name,start:p,body:p+head,end:p+size});
          p+=size;
        }
        return out;
      }
      const children=b=>boxes(b.body,b.end);
      function one(arr,name,optional=false){
        const found=arr.filter(b=>b.name===name);
        check(found.length===1||(optional&&found.length===0));return found[0];
      }
      function clock(b){
        const p=b.body;bound(p,4,b.end);const ver=u8(p);
        check(ver===0||ver===1);const a=p+(ver?20:12);
        bound(a,ver?12:8,b.end);
        const scale=u32(a),ticks=ver?u64(a+4):u32(a+4);check(scale>0&&ticks>0);
        return {scale,ticks,sec:ticks/scale};
      }
      const near10=s=>Number.isFinite(s)&&Math.abs(s-SEC)<=1/FPS;
      const top=boxes(0,v.byteLength),ftyp=one(top,"ftyp"),moov=one(top,"moov");
      bound(ftyp.body,8,ftyp.end);
      const mdats=top.filter(b=>b.name==="mdat");
      check(mdats.length>0&&!top.some(b=>b.name==="moof")&&mdats.every(b=>b.end>b.body));
      const movie=children(moov),mv=clock(one(movie,"mvhd"));
      check(near10(mv.sec));
      const tracks=movie.filter(b=>b.name==="trak");check(tracks.length===2);
      function trackTime(box,mediaClock,trackChildren){
        const p=box.body;bound(p,4,box.end);const version=u8(p);check(version===0||version===1);
        const d=p+(version?28:20);bound(d,version?8:4,box.end);
        check(near10((version?u64(d):u32(d))/mv.scale));
        const ed=one(trackChildren,"edts",true);if(!ed)return;
        const el=one(children(ed),"elst"),q=el.body;bound(q,8,el.end);const ver=u8(q);
        check((ver===0||ver===1)&&u32(q+4)===1);
        bound(q+8,ver?20:12,el.end);
        const seg=(ver?u64(q+8):u32(q+8))/mv.scale;
        const start=ver?i64(q+16):v.getInt32(q+12), rate=q+(ver?24:16);
        check(near10(seg)&&start>=0&&start<mediaClock.ticks&&u16(rate)===1&&u16(rate+2)===0);
      }
      function sampleTable(stbl,clock,kind){
        const list=children(stbl),stsd=one(list,"stsd"),p=stsd.body;
        bound(p,8,stsd.end);check(u8(p)===0&&u32(p+4)===1);
        const entries=boxes(p+8,stsd.end);check(entries.length===1);
        const entry=entries[0],e=entry.body;
        if(kind==="vide"){
          check(entry.name==="avc1"||entry.name==="avc3");bound(e,78,entry.end);
          check(u16(e+24)===WIDTH&&u16(e+26)===HEIGHT);
          const avc=one(boxes(e+78,entry.end),"avcC");bound(avc.body,7,avc.end);
          check(u8(avc.body)===1);
        }else{
          check(entry.name==="mp4a");bound(e,28,entry.end);
          check(u16(e+8)===0&&u16(e+16)>0&&u32(e+24)>0);
          const esds=one(boxes(e+28,entry.end),"esds");bound(esds.body,4,esds.end);
          function descriptor(at,end,tag){
            bound(at,2,end);check(u8(at++)===tag);let len=0,stop=false;
            for(let i=0;i<4;i++){bound(at,1,end);const a=u8(at++);len=len*128+(a&127);if(!(a&128)){stop=true;break;}}
            check(stop);bound(at,len,end);return {body:at,end:at+len};
          }
          const es=descriptor(esds.body+4,esds.end,3);let pos=es.body;bound(pos,3,es.end);
          const flags=u8(pos+2);pos+=3;
          if(flags&128)pos+=2;
          if(flags&64){bound(pos,1,es.end);pos+=1+u8(pos);}
          if(flags&32)pos+=2;
          const dc=descriptor(pos,es.end,4);bound(dc.body,13,dc.end);
          check(u8(dc.body)===0x40&&((u8(dc.body+1)>>2)&63)===5);
          const asc=descriptor(dc.body+13,dc.end,5);bound(asc.body,2,asc.end);
          const aot=u8(asc.body)>>3;check([1,2,3,4,5,6,17,19,20,23,29].includes(aot));
        }
        const timing=one(list,"stts"),t=timing.body;bound(t,8,timing.end);
        const nr=u32(t+4);check(u8(t)===0&&nr>0&&nr<=10000);bound(t+8,nr*8,timing.end);
        let samples=0,ticks=0;
        for(let i=0;i<nr;i++){
          const count=u32(t+8+i*8),delta=u32(t+12+i*8);
          check(count>0&&delta>0);samples+=count;ticks+=count*delta;
          check(samples<=100000&&Number.isSafeInteger(ticks));
          if(kind==="vide")check(Math.abs(delta-clock.scale/FPS)<=1);
        }
        check(ticks===clock.ticks);
        if(kind==="vide")check(samples===FRAMES&&near10(ticks/clock.scale));
        else check(samples>0&&ticks/clock.scale>=9.95&&ticks/clock.scale<=10.12);
        // Check the non-fragmented sample sizes and each chunk's location in mdat.
        const sz=one(list,"stsz"),z=sz.body;bound(z,12,sz.end);check(u8(z)===0);
        const fixed=u32(z+4),count=u32(z+8);check(count===samples);
        if(!fixed)bound(z+12,count*4,sz.end);
        const sizeAt=i=>fixed||u32(z+12+i*4);
        const stco=one(list,"stco",true),co64=one(list,"co64",true);check(Boolean(stco)!==Boolean(co64));
        const co=stco||co64,o=co.body;bound(o,8,co.end);check(u8(o)===0);
        const nc=u32(o+4),step=co64?8:4;check(nc>0&&nc<=samples);bound(o+8,nc*step,co.end);
        const sc=one(list,"stsc"),s=sc.body;bound(s,8,sc.end);check(u8(s)===0);
        const ns=u32(s+4);check(ns>0&&ns<=nc);bound(s+8,ns*12,sc.end);
        const runs=[];
        for(let j=0;j<ns;j++){
          const a=s+8+j*12,first=u32(a),spc=u32(a+4),desc=u32(a+8);
          check(spc>0&&desc===1&&first<=nc&&(j?first>runs[j-1].first:first===1));
          runs.push({first,spc});
        }
        let run=0,k=0;
        for(let i=1;i<=nc;i++){
          if(run+1<runs.length&&i===runs[run+1].first)run++;
          const n=runs[run].spc;check(k+n<=samples);
          let bytes=0;
          for(let j=0;j<n;j++){const z=sizeAt(k++);check(z>0);bytes+=z;}
          const off=co64?u64(o+8+(i-1)*step):u32(o+8+(i-1)*step);
          check(Number.isSafeInteger(bytes)&&Number.isSafeInteger(off+bytes)&&mdats.some(m=>off>=m.body&&off+bytes<=m.end));
        }
        check(k===samples);return samples;
      }
      let videoFrames=0,audioChunks=0;
      for(const track of tracks){
        const tr=children(track),md=children(one(tr,"mdia")),hd=one(md,"hdlr");
        bound(hd.body,12,hd.end);const kind=type(hd.body+8);
        check(kind==="vide"||kind==="soun");
        const mc=clock(one(md,"mdhd"));trackTime(one(tr,"tkhd"),mc,tr);
        const count=sampleTable(one(children(one(md,"minf")),"stbl"),mc,kind);
        if(kind==="vide"){check(!videoFrames);videoFrames=count;}else{check(!audioChunks);audioChunks=count;}
      }
      const result={duration:media.duration,width:media.width,height:media.height,videoFrames,audioChunks};
      assertResult(result);return result;
    }catch(_){return null;}
  }

  const MUSIC_CHOICES=Object.freeze({
    approved:Object.freeze({file:"./tracks/track-008.mp3",label:"Energética (Hit and Run — aprovada)"}),
    premium:Object.freeze({file:"./assets/nexora-original-premium-10s.mp3",label:"Trilha original — comercial premium 10 s"}),
    tech:Object.freeze({file:"./tracks/track-005.mp3",label:"Tech House (Funky House)"})
  });
  // Revisão do comercial real de 26/12: reduções RELATIVAS à mixagem anterior.
  const WHOOSH_REDUCTION=0.40, MUSIC_REDUCTION=0.60;
  const DEFAULT_ORIGINAL_GAIN=0.525*WHOOSH_REDUCTION;
  const CAPTION_SIZE=Object.freeze({small:40,normal:45,medium:50});
  const CAPTION_SAFE=Object.freeze({left:0.18,right:0.18,centerY:0.67});
  // Draw exactly one audible word at a time. No invisible future word reserves
  // width, no previous word reappears after a newer onset, no CTA end hold.
  function captionFrame(blocks,time,duration=SEC){
    if(!blocks?.length||!Number.isFinite(time)||time<0||time>=duration)return null;
    let latest=null;
    for(const b of blocks)for(const w of b.words){
      if(w.start>time)break;
      if(!latest||w.start>=latest.start)latest=w;
    }
    return latest&&time<latest.end?{start:latest.start,end:latest.end,words:[latest]}:null;
  }
  // V2: short, single-line karaoke groups on the actual word clock.
  // Keep context visible within a phrase, but never show it in silence or after the voice.
  function compactCaptionFrame(blocks,time,duration=SEC){
    const active=captionFrame(blocks,time,duration);
    if(!active)return null;
    const words=blocks.flatMap(b=>b.words),i=words.indexOf(active.words[0]);
    if(i<0)return active;
    const groups=[];let group=[];
    for(const w of words){
      const prev=group.at(-1);
      const phrase=[...group,w].map(x=>x.text).join(" ");
      if(group.length&&(group.length>=4||phrase.length>25||
          w.start-prev.end>.12||w.end-group[0].start>1.35||/[.!?,;:]$/.test(prev.text))){
        groups.push(group);group=[];
      }
      group.push(w);
    }
    if(group.length)groups.push(group);
    const selected=groups.find(g=>g.includes(words[i]))||active.words;
    return {start:active.start,end:active.end,words:selected};
  }
  function drawCaption(ctx,width,height,blocks,time,style,size,duration=SEC,compact=false){
    if(!style||style==="none")return;
    const b=compact&&style!=="tiktok_native"&&style!=="capcut_pill"?compactCaptionFrame(blocks,time,duration):captionFrame(blocks,time,duration);
    if(!b)return;
    const u=width/WIDTH, native=style==="tiktok_native",pill=style==="capcut_pill";
    const words=b.words.map(w=>({...w,label:native?w.text:w.text.toUpperCase()}));
    if(!words.length)return;
    const left=width*CAPTION_SAFE.left,right=width*(1-CAPTION_SAFE.right),cx=(left+right)/2;
    const maxWidth=right-left-32*u; // reserva bordas, caixas, contorno e ícones laterais
    const family=native?'"Poppins", "Montserrat", Arial, sans-serif':'"Montserrat", Inter, Arial, sans-serif';
    let font=(CAPTION_SIZE[size]||CAPTION_SIZE.normal)*u,space,lines;
    ctx.save();
    try{
      function layout(){
        ctx.font=(native?700:800)+" "+font+"px "+family;
        space=font*.25;
        const out=[];let line=[],length=0;
        for(const w of words){
          const item={...w,width:ctx.measureText(w.label).width};
          if(line.length&&length+space+item.width>maxWidth){out.push({items:line,width:length});line=[];length=0;}
          length+=item.width+(line.length?space:0);line.push(item);
        }
        if(line.length)out.push({items:line,width:length});
        return out;
      }
      // Manter a fonte estável por bloco; reduzir apenas em frases/termos muito largos.
      for(let i=0;i<60;i++){
        lines=layout();
        const widest=Math.max(...lines.map(l=>l.width));
        if(lines.length<=(compact?1:2)&&widest<=maxWidth)break;
        font*=Math.min(.95,maxWidth/(compact?lines.reduce((n,l)=>n+l.width,0)+space*(lines.length-1):widest));
      }
      const lineH=font*1.22, centerY=height*CAPTION_SAFE.centerY;
      let active=-1;
      for(let i=0;i<words.length;i++)if(time>=words[i].start&&time<words[i].end)active=i;
      ctx.textBaseline="middle";ctx.textAlign="left";ctx.lineJoin="round";
      ctx.lineWidth=Math.max(3*u,font*.16);ctx.strokeStyle="#000";
      let k=0;
      for(let i=0;i<lines.length;i++){
        const line=lines[i],y=centerY+(i-(lines.length-1)/2)*lineH;
        let x=cx-line.width/2;
        const visible=line.items.filter(w=>time>=w.start);
        if((native||pill)&&visible.length){
          const visibleWidth=visible.reduce((n,w)=>n+w.width,0)+space*(visible.length-1);
          ctx.fillStyle=native?"rgba(255,255,255,.96)":"rgba(7,11,18,.72)";
          ctx.fillRect(x-12*u,y-lineH*.48,visibleWidth+24*u,lineH*.96);
        }
        for(const w of line.items){
          const act=k++===active;
          if(time<w.start&&!compact){x+=w.width+space;continue;}
          if(!native){ctx.strokeText(w.label,x,y);}
          ctx.fillStyle=native?(act?(w.isCta?"#15803D":"#B45309"):"#111827"):(act?(compact&&style==="viral_yellow"?"#FFE600":w.isCta?"#22FF66":"#FFE600"):"#FFFFFF");
          ctx.fillText(w.label,x,y);x+=w.width+space;
        }
      }
    }finally{ctx.restore();}
  }
  function planMusic(buffer,voiceEnd,duration=SEC){
    if(![10,15,20,30].includes(duration))throw Error("Duração de pós-produção não suportada.");
    if(!buffer||!Number.isFinite(buffer.sampleRate)||buffer.sampleRate<=0||
       !Number.isInteger(buffer.numberOfChannels)||buffer.numberOfChannels<1||
       !Number.isFinite(buffer.duration)||buffer.duration<duration)throw Error("A trilha não cobre "+duration+" segundos.");
    const sr=buffer.sampleRate,channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
    const win=Math.round(sr),extent=Math.min(...channels.map(c=>c.length)),windows=Math.min(Math.floor(extent/win),40),stats=[];
    if(windows<duration)throw Error("A trilha não cobre "+duration+" segundos.");
    for(let i=0;i<windows;i++){
      let sum=0,peak=0,n=0;
      for(const c of channels)for(let j=i*win;j<(i+1)*win;j+=4){
        const v=c[j];if(!Number.isFinite(v))throw Error("Trilha inválida.");
        sum+=v*v;peak=Math.max(peak,Math.abs(v));n++;
      }
      stats.push({power:sum/n,peak});
    }
    let best=null;
    for(let i=0;i+duration<=windows;i++){
      const part=stats.slice(i,i+duration),min=Math.min(...part.map(x=>x.power)),rms=Math.sqrt(part.reduce((a,x)=>a+x.power,0)/duration),peak=Math.max(...part.map(x=>x.peak));
      if(min<10**(-42/10)||rms<0.008||peak<0.01)continue;
      best={offset:i,rms,peak};break;
    }
    if(!best)throw Error("A trilha selecionada não tem "+duration+" segundos contínuos de áudio audível. Escolha outra.");
    const fullGain=MUSIC_REDUCTION*Math.min(0.8,10**(-18/20)/best.rms,0.65/best.peak);
    const end=Number.isFinite(voiceEnd)?Math.max(0,Math.min(duration,voiceEnd)):duration;
    return {...best,fullGain,duckGain:fullGain*0.71,voiceEnd:end};
  }
  async function loadMusic(ctx,choice,signal,fetcher=fetch,duration=SEC){
    if(choice==="none")return null;
    if(!Object.prototype.hasOwnProperty.call(MUSIC_CHOICES,choice))throw Error("Trilha não cadastrada.");
    const track=MUSIC_CHOICES[choice];
    const response=await fetcher(track.file,{signal,cache:"force-cache"});
    if(!response.ok||String(response.headers.get("content-type")||"").includes("text/html"))throw Error("Trilha local indisponível. Escolha outra ou desative a trilha adicional.");
    let buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    // Chrome resamples gapless MP3 to the audio context's sample rate.
    // A fractional sample/MP3 decoder trim can otherwise reject a valid 10s master.
    // Only tolerate up to 100ms on the exact approved asset, under its existing
    // 200ms fade-out. Never loop, substitute music or accept a short/silent track.
    if(choice==="premium"&&duration===10&&buffer&&
       Number.isInteger(buffer.sampleRate)&&buffer.sampleRate>0&&
       Number.isInteger(buffer.numberOfChannels)&&buffer.numberOfChannels>0){
      const wanted=buffer.sampleRate*duration;
      const available=Math.min(...Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i).length));
      const missing=wanted-available;
      if(missing>0&&missing<=Math.ceil(buffer.sampleRate*.10)){
        const normalized=ctx.createBuffer(buffer.numberOfChannels,wanted,buffer.sampleRate);
        const fade=Math.min(available,Math.round(buffer.sampleRate*.01));
        for(let ch=0;ch<buffer.numberOfChannels;ch++){
          const out=normalized.getChannelData(ch);
          out.set(buffer.getChannelData(ch).subarray(0,available));
          for(let j=0;j<fade;j++)out[available-fade+j]*=(fade-j-1)/Math.max(1,fade);
        }
        buffer=normalized;
      }
    }
    planMusic(buffer,duration,duration);
    return {buffer,label:track.label,premium:choice==="premium"};
  }
  function scheduleMusic(ctx,dest,music,voiceEnd,duration=SEC){
    if(music.premium){
      if(duration!==10)throw Error("Trilha premium homologada somente para 10 segundos.");
      const p=planMusic(music.buffer,voiceEnd,duration),src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=music.buffer;src.connect(g);g.connect(dest);
      g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(p.voiceEnd>0?.72:.96,.09);
      const tail=duration-.20;
      if(p.voiceEnd>0&&p.voiceEnd<tail){const resume=Math.max(.09,p.voiceEnd);g.gain.setValueAtTime(.72,resume);g.gain.linearRampToValueAtTime(.96,Math.min(tail,resume+.22));}
      g.gain.setValueAtTime(p.voiceEnd<tail?.96:.72,tail);g.gain.linearRampToValueAtTime(0,duration);
      src.start(0,p.offset,duration);return {...p,fullGain:.96,duckGain:.72};
    }
    const p=planMusic(music.buffer,voiceEnd,duration),src=ctx.createBufferSource(),g=ctx.createGain();
    src.buffer=music.buffer;src.connect(g);g.connect(dest);
    const tail=duration-0.40,initial=p.voiceEnd>0?p.duckGain:p.fullGain;
    g.gain.setValueAtTime(0,0);
    g.gain.linearRampToValueAtTime(initial,0.025);
    const hold=p.voiceEnd>=tail?p.duckGain:p.fullGain;
    if(p.voiceEnd>0.025&&p.voiceEnd<tail){
      g.gain.setValueAtTime(p.duckGain,p.voiceEnd);
      g.gain.linearRampToValueAtTime(p.fullGain,Math.min(tail,p.voiceEnd+0.22));
    }
    g.gain.linearRampToValueAtTime(hold,tail);
    g.gain.linearRampToValueAtTime(0,duration);
    src.start(0,p.offset,duration);
    return p;
  }
  const WHOOSH_FILE="./assets/whoosh-capcut-1213.wav";
  const WHOOSH_DURATION=0.417979;
  // New recording from 1213(3).mp4. +30% RMS relative to the previously
  // normalized effect (-30.1 dBFS RMS, -13.6 dBFS peak); ceiling for transient peaks.
  const WHOOSH_RMS=1.30*10**((-30.1+13.6-1.1)/20)*DEFAULT_ORIGINAL_GAIN;
  const WHOOSH_PEAK=0.32;
  function sceneDifference(a,b){
    if(!a||a.length!==b.length||!a.length)return 0;
    let sum=0;
    for(let i=0;i<a.length;i+=4)sum+=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
    return sum/(a.length/4*3*255);
  }
  function selectCuts(scores){
    const picks=[];
    for(let i=1;i<scores.length;i++){
      const score=scores[i];
      if(!Number.isFinite(score)||score<.065)continue;
      const neighbors=scores.slice(Math.max(1,i-3),i+4);
      if(score<Math.max(...neighbors))continue;
      const context=scores.slice(Math.max(1,i-12),Math.max(1,i-2)).concat(scores.slice(i+3,i+13)).filter(Number.isFinite).sort((a,b)=>a-b);
      const median=context.length?context[Math.floor(context.length/2)]:0;
      // Lower-contrast cuts must have substantially stronger local evidence.
      if(score<(score<.10?6:3.5)*Math.max(.008,median))continue;
      picks.push({frame:i,score});
    }
    // Isolated peaks only; short flashes/close peaks cannot stack effects.
    const chosen=[]; // The opening is not a cut.
    for(const p of picks.sort((a,b)=>b.score-a.score||a.frame-b.frame)){
      if(p.frame/FPS+WHOOSH_DURATION>SEC||chosen.some(f=>Math.abs(f-p.frame)<FPS*.50))continue;
      chosen.push(p.frame);
    }
    return chosen.sort((a,b)=>a-b).map(f=>f/FPS);
  }
  async function loadWhoosh(ctx,signal,fetcher=fetch){
    const response=await fetcher(WHOOSH_FILE,{signal,cache:"force-cache"});
    if(!response.ok||String(response.headers.get("content-type")||"").includes("text/html"))throw Error("Whoosh aprovado indisponível. Não será substituído por outro efeito.");
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    if(!Number.isFinite(buffer.duration)||Math.abs(buffer.duration-WHOOSH_DURATION)>.02)throw Error("Arquivo whoosh aprovado inválido.");
    let peak=0,power=0,count=0;
    for(let i=0;i<buffer.numberOfChannels;i++)for(const v of buffer.getChannelData(i)){if(!Number.isFinite(v))throw Error("Whoosh inválido.");peak=Math.max(peak,Math.abs(v));power+=v*v;count++;}
    const rms=Math.sqrt(power/count);
    if(peak<.01||!Number.isFinite(rms)||rms<.001)throw Error("Whoosh aprovado silencioso.");
    return {buffer,gain:Math.min(WHOOSH_RMS/rms,WHOOSH_PEAK/peak),premiumGain:Math.min(.039/rms,.30/peak)};
  }
  function scheduleWhoosh(ctx,dest,whoosh,times,duration=SEC){
    for(const time of times){
      const src=ctx.createBufferSource(),g=ctx.createGain();
      src.buffer=whoosh.buffer;g.gain.value=whoosh.gain;src.connect(g);g.connect(dest);
      src.start(time,0,Math.min(whoosh.buffer.duration,duration-time));
    }
    return times.length;
  }
  // Superprodução: use the very same frame grid as the visual compositor
  // (frame f displays the segment containing f/FPS). Never synthesize variants.
  function timelineWhooshes(segments,duration,offset=0){
    if(![10,15,20,30].includes(duration)||!Array.isArray(segments)||!segments.length)throw Error("Timeline de cortes inválida.");
    const picks=[];
    for(let i=0;i<segments.length;i++){
      const start=Number(segments[i]?.start);
      if(!Number.isFinite(start)||start<0||start>=duration||(i&&start<=segments[i-1].start))throw Error("Cortes fora da timeline.");
      if(i===0)continue; // No invented transition on the first scene.
      const frame=Math.ceil(start*FPS-1e-8);
      const time=Math.max(0,frame/FPS+offset);
      if(time+WHOOSH_DURATION>duration||picks.length&&time-picks.at(-1)<0.50)continue;
      picks.push(time);
    }
    return picks;
  }
  // Local 48 kHz stereo post-master. BS.1770 K-weighting and 400 ms/100 ms
  // gating estimate; peak ceiling deliberately leaves AAC/inter-sample headroom.
  // No synthesis, gain beyond +3 dB or destructive hard clipping.
  function masterAudio(buffer,{target=-16,ceilingDb=-2,maxBoostDb=3}={}){
    if(!buffer||buffer.sampleRate!==SR||buffer.numberOfChannels!==2||
       !Number.isInteger(buffer.length)||buffer.length<SR*.4||
       !Number.isFinite(target)||!Number.isFinite(ceilingDb)||ceilingDb>0||
       !Number.isFinite(maxBoostDb)||maxBoostDb<0)throw Error("Mixagem estéreo inválida.");
    const channels=[buffer.getChannelData(0),buffer.getChannelData(1)];
    const db=p=>10*Math.log10(Math.max(p,1e-20));
    const biquad=(b0,b1,b2,a1,a2)=>{
      let x1=0,x2=0,y1=0,y2=0;
      return x=>{const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y;};
    };
    const hop=SR/10;
    function measure(){
      const energies=new Float64Array(Math.floor(buffer.length/hop));
      let peak=0;
      for(const data of channels){
        if(data.length!==buffer.length)throw Error("Canal de áudio inválido.");
        const shelf=biquad(1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585);
        const highpass=biquad(1,-2,1,-1.99004745483398,.99007225036621);
        for(let i=0;i<data.length;i++){
          const x=data[i];if(!Number.isFinite(x))throw Error("Áudio inválido.");
          peak=Math.max(peak,Math.abs(x));
          if(i<energies.length*hop){const y=highpass(shelf(x));energies[Math.floor(i/hop)]+=y*y/hop;}
        }
      }
      const blocks=[];
      for(let k=0;k+3<energies.length;k++)blocks.push((energies[k]+energies[k+1]+energies[k+2]+energies[k+3])/4);
      const loud=p=>-.691+db(p),mean=a=>a.reduce((n,p)=>n+p,0)/a.length;
      const abs=blocks.filter(p=>loud(p)>=-70);
      const rel=abs.length?abs.filter(p=>loud(p)>=loud(mean(abs))-10):[];
      return {lufs:rel.length?loud(mean(rel)):null,peak};
    }
    const before=measure();
    const boost=before.lufs===null?1:10**(Math.min(maxBoostDb,target-before.lufs)/20);
    const ceiling=10**(ceilingDb/20);
    // Linked stereo, 5 ms look-ahead and 60 ms release, no timing shift.
    // Both ends of each interpolated interval respect that block's peak limit.
    const span=SR/200,limits=[];
    for(let i=0;i<buffer.length;i+=span){
      let peak=0;
      for(let j=i;j<Math.min(i+span,buffer.length);j++)peak=Math.max(peak,Math.abs(channels[0][j]),Math.abs(channels[1][j]));
      limits.push(peak>0?Math.min(boost,ceiling/peak):boost);
    }
    let g=limits[0],minGain=g;
    const release=1-Math.exp(-.005/.060);
    for(let k=0;k<limits.length;k++){
      const start=k*span,end=Math.min(start+span,buffer.length);
      const next=Math.min(limits[k],limits[k+1]??boost,g+(boost-g)*release);
      for(let j=start;j<end;j++){
        const gain=g+(next-g)*(j-start)/Math.max(1,end-start);
        channels[0][j]*=gain;channels[1][j]*=gain;
      }
      minGain=Math.min(minGain,g,next);g=next;
    }
    const after=measure();
    function round(x){return Number.isFinite(x)?Number(x.toFixed(2)):null;}
    return {profile:"nexora-av-v2",integratedLufs:round(after.lufs),inputLufs:round(before.lufs),
      gainDb:before.lufs===null||after.lufs===null?0:round(after.lufs-before.lufs),
      requestedGainDb:round(20*Math.log10(boost)),maxReductionDb:round(20*Math.log10(boost/minGain)),
      samplePeakDb:after.peak?round(20*Math.log10(after.peak)):null,peak:after.peak};
  }
  function captionTimes(chunks,rate,offset,trim,duration){
    if(!Array.isArray(chunks)||!chunks.length||!Number.isFinite(rate)||rate<=0||!Number.isFinite(offset)||offset<0||!Number.isFinite(trim)||trim<0)throw Error("Sincronize a narração antes de montar. Nenhum tempo estimado será usado.");
    return chunks.map(c=>{
      const ts=c?.timestamp;
      if(!Array.isArray(ts)||ts.length!==2||!ts.every(Number.isFinite)||ts[0]<0||ts[1]<=ts[0]||ts[1]<=trim)throw Error("O reconhecimento não contém tempos reais válidos.");
      const start=offset+Math.max(0,ts[0]-trim)/rate,end=offset+(ts[1]-trim)/rate;
      if(end>duration+0.0001)throw Error("A legenda ultrapassa a duração do vídeo. Revise a narração antes de exportar.");
      return {...c,timestamp:[start,end]};
    });
  }
  const api={masterAudio,recognizedScript,lockKnownCtaSpelling,compactCaptionFrame,timelineWhooshes,captionTimes,SEC,FPS,FRAMES,WIDTH,HEIGHT,SR,isTenSecondSource,frameTime,assertInput,assertResult,captions,inspectExactMp4,MUSIC_CHOICES,WHOOSH_REDUCTION,MUSIC_REDUCTION,DEFAULT_ORIGINAL_GAIN,CAPTION_SIZE,CAPTION_SAFE,captionFrame,drawCaption,planMusic,loadMusic,scheduleMusic,WHOOSH_FILE,WHOOSH_DURATION,WHOOSH_RMS,WHOOSH_PEAK,sceneDifference,selectCuts,loadWhoosh,scheduleWhoosh};
  if(typeof module==="object"&&module.exports)module.exports=api;else root.NX_IMPORT_10S=api;
})(typeof window!=="undefined"?window:globalThis);

