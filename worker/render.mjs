import "./platform.js"
import {inspect} from './visual.mjs'
import {titles,pace} from './editorial.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {writeFile} from 'node:fs/promises'
// Media tools need neither Supabase credentials nor the parent's proxy tokens.
const execute = promisify(execFile)
const run = (tool,args,options) => execute(tool,args,{
  ...options, env:{PATH:process.env.PATH,LANG:'C.UTF-8',HOME:options.cwd}
})

export async function render(cwd, {seconds, scenes, captions=[],broadcast=0,channel}) {
  if (![10,15,20,30].includes(seconds) || !Array.isArray(scenes) || !scenes.length ||
      scenes.length>60 || !Array.isArray(captions) || captions.length>120) throw Error('Plano inválido')
  if([11,12].includes(broadcast) && seconds===15){
    if(scenes.length<19||scenes.length>23)throw Error('Número de planos fora da faixa')
    const windows=new Map()
    for(const [i,s] of scenes.entries()){
      const used=windows.get(s.clip)||[]
      if(s.clip===scenes[i-1]?.clip || s.start>=s.end || used.some(w=>s.start<w.end&&s.end>w.start))throw Error('Repetição de clipe ou trecho')
      windows.set(s.clip,[...used,s])
    }
    if(windows.size<9)throw Error('Fontes insuficientes')
    if(!captions.length)throw Error('Legenda obrigatória')
    captions=captions.map(c=>({...c,strict:true}))
  }
  const opts = {cwd, timeout:480000, killSignal:'SIGKILL'}
  const input = [], filters = []
  const sales=broadcast===12, samples=[]
  const campaign=globalThis.NXPlatform.resolve(sales&&channel?{platform:channel.id,goal:channel.goal,destination:channel.destination,confirmed:true}:{})
  const [width,height]=campaign.size
  const sw=width*16/15,sh=height*16/15
  const bottom=Math.round(sh*(campaign.y/1920-.075))
  if(sales){
    const packs=scenes.flatMap((s,i)=>s.product?[i]:[])
    const hero=scenes.at(-1)
    if(seconds!==15||scenes.length!==19||new Set(scenes.map(s=>s.clip)).size!==19||
       packs.length!==12||!hero.product||!hero.move?.hero||scenes.some(s=>typeof s.action!=='string'||!s.action)||
       !captions.map(c=>c.text).join(' ').endsWith(campaign.cta)||captions.map(c=>c.text).join(' ').split(campaign.cta).length!==2)throw Error('Plano V12 incompleto')
    const {stdout}=await run('ffprobe',['-v','error','-f','png_pipe','-show_streams','-of','json','product.png'],{cwd,timeout:10000})
    const png=JSON.parse(stdout).streams[0]
    if(png.pix_fmt!=='rgba'||png.width*png.height>12000000||Math.min(png.width,png.height)<200)throw Error('Recorte inválido')
    filters.push('[19:v]format=rgba,split=12'+packs.map(i=>'[src'+i+']').join(''))
    captions=captions.map(c=>({...c,y:campaign.y,selective:true}))
  }
  let frames = 0
  for(const [i,{clip,start,end,until,move={}}] of scenes.entries()){
    const count = Math.round(until*30)-frames
    if(!Number.isInteger(clip)||clip<0||clip>=60||![start,end,until].every(Number.isFinite)||
       Math.min(start,end)<0||Math.max(start,end)>1||start===end||count<1||until>seconds) throw Error('Cena inválida')
    frames+=count
    const file = clip+'.mp4'
    const {stdout} = await run('ffprobe',['-v','error','-protocol_whitelist','file','-f','mov','-select_streams','v:0','-show_entries','stream=duration,width,height','-of','json',file],{cwd,timeout:5000})
    const v = JSON.parse(stdout).streams[0]
    const duration = Number(v.duration)
    if(!(duration>0 && duration<=60 && v.width*v.height<=9000000)) throw Error('Fonte inválida')
    input.push('-threads','1','-protocol_whitelist','file','-f','mov','-i',file)
    const span = duration*Math.abs(end-start)
    let layer=''
    if(sales){
      if(i===18?count<60||count>75:count<12||count>36)throw Error('Cadência inválida')
      const {stdout:pixels}=await run('ffmpeg',['-v','error','-threads','1','-protocol_whitelist','file','-ss',String(duration*start),'-t',String(span),'-f','mov','-i',file,'-vf','fps='+3/span+',scale=24:40,format=gray','-frames:v','3','-f','rawvideo','pipe:1'],{cwd,timeout:15000,encoding:'buffer'})
      if(pixels.length!==2880)throw Error('Amostras insuficientes')
      const frames=[0,960,1920].map(k=>pixels.subarray(k,k+960))
      if(!scenes[i].product&&frames[0].reduce((a,p,j)=>a+Math.abs(p-frames[2][j]),0)<1920)throw Error('Ação estática')
      samples.push({id:file,start,end,action:scenes[i].action,samples:frames})
      if(scenes[i].product){
        const size=[Math.round(sw*(scenes[i].macro?1.27:move.hero?.85:.78)),Math.round(bottom*(scenes[i].macro?1.1:move.hero?.88:.79))].join(':')
        const x='(W-w)/2+'+(move.hero?0:i%2?48:-48)
        layer=`setsar=1[bg${i}];[src${i}]scale=${size}:force_original_aspect_ratio=decrease,format=rgba,split[pack${i}][mask${i}];[mask${i}]colorchannelmixer=rr=0:gg=0:bb=0:aa=0.48,gblur=sigma=12[shade${i}];[bg${i}][shade${i}]overlay=x='${x}+10':y=${bottom+18}-h:eof_action=repeat[lit${i}];[lit${i}][pack${i}]overlay=x='${x}':y=${bottom}-h:eof_action=repeat,`
      }
    }
    const speed = count/30/span
    const pts=move.ramp&&!move.hero
      ? '(PTS-STARTPTS)*'+speed+'*(1+0.18*sin(PI*(PTS-STARTPTS)*TB/'+span+'))'
      : '(PTS-STARTPTS)*'+speed
    const reverse = end<start ? ',reverse':''
    // Reconstrói o movimento do diretor com parâmetros numéricos limitados.
    const bounded=(x,a,b,f)=>Number.isFinite(x)?Math.max(a,Math.min(b,x)):f
    const from=bounded(move.z0,1,1.6,1.03), to=bounded(move.z1,1,1.6,1.06)
    const pan=bounded(move.pan,-100,100,i%2?-18:18)
    const anchor=bounded(move.anchorY,0,1,0.5)
    const t='on/'+Math.max(1,count-1)
    const ease=move.settle||move.hero ? '(1-pow(1-'+t+',2.2))' : move.ramp ? 'pow('+t+',1.8)' : t
    const zoom=from+'+('+to+'-'+from+')*'+ease+(sales&&!move.hero?'+0.012*sin(PI*'+t+')':'')
    const x='(iw-iw/zoom)*0.5-('+pan+')*(2*'+ease+'-1)*iw/1080/zoom'
    filters.push(`[${i}:v]trim=start=${duration*Math.min(start,end)}:duration=${span}${reverse},setpts=${pts},fps=30:round=up,tpad=stop_mode=clone:stop_duration=1,trim=end_frame=${count},scale=${sw}:${sh}:force_original_aspect_ratio=increase,crop=${sw}:${sh},${layer}zoompan=z='${zoom}':x='${x}':y='(ih-ih/zoom)*${anchor}':d=1:s=${width}x${height}:fps=30,setsar=1,format=yuv420p[v${i}]`)
  }
  if(frames!==seconds*30) throw Error('Duração divergente')
  if(sales){
    const exposure=scenes.reduce((sum,s,i)=>sum+(s.product?s.until-(scenes[i-1]?.until||0):0),0)
    if(exposure<seconds*.75||exposure>seconds*.85)throw Error('Tempo de produto fora da faixa')
    const issues=inspect(samples)
    if(issues.length)throw Error(issues.join(', '))
    input.push('-threads','1','-protocol_whitelist','file','-f','png_pipe','-i','product.png')
  }
  let chain = scenes.map((_,i)=>`[v${i}]`).join('')+`concat=n=${scenes.length}:v=1:a=0`
  if(captions.length){
    await writeFile(cwd+'/words.ass',titles(captions,seconds,width,height))
    chain+=',ass=words.ass'
  }
  filters.push(chain+'[out]')
  await run('ffmpeg',['-nostdin','-v','error',...input,'-f','f32le','-ar','48000','-ac','2','-i','mix.raw','-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[out]','-map',(scenes.length+Number(sales))+':a','-t',String(seconds),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-maxrate','12M','-bufsize','18M','-c:a','aac','-b:a','192k','-movflags','+faststart','out.mp4'],opts)
  const {stdout}=await run('ffprobe',['-v','error','-show_streams','-of','json','out.mp4'],{cwd,timeout:10000})
  const [v,a]=JSON.parse(stdout).streams
  if(v.codec_name!=='h264'||v.width!==width||v.height!==height||v.avg_frame_rate!=='30/1'||+v.nb_frames!==frames||
     a.codec_name!=='aac'||!(Math.abs(+a.duration-seconds)<0.05)) throw Error('Falha de validação FFprobe')
  if(sales){
    const {stderr}=await run('ffmpeg',['-nostats','-i','out.mp4','-vn','-af','ebur128=peak=true','-f','null','-'],opts)
    const summary=stderr.split('Summary:').at(-1)
    const lufs=Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1])
    const peak=Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])
    if(!(lufs>=-12&&lufs<=-10&&peak<=-1))throw Error('Master AAC fora do alvo '+lufs+' LUFS, '+peak+' dBTP')
    return {lufs,peak,frames}
  }
}
