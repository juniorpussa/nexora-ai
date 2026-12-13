import {titles,pace} from './editorial.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {writeFile} from 'node:fs/promises'
// Media tools need neither Supabase credentials nor the parent's proxy tokens.
const execute = promisify(execFile)
const run = (tool,args,options) => execute(tool,args,{
  ...options, env:{PATH:process.env.PATH,LANG:'C.UTF-8',HOME:options.cwd}
})

export async function render(cwd, {seconds, scenes, captions=[],broadcast=0}) {
  if (![10,15,20,30].includes(seconds) || !Array.isArray(scenes) || !scenes.length ||
      scenes.length>60 || !Array.isArray(captions) || captions.length>120) throw Error('Plano inválido')
  if(broadcast===11 && seconds===15){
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
    const zoom=from+'+('+to+'-'+from+')*'+ease
    const x='(iw-iw/zoom)*0.5-('+pan+')*(2*'+ease+'-1)*iw/1080/zoom'
    filters.push(`[${i}:v]trim=start=${duration*Math.min(start,end)}:duration=${span}${reverse},setpts=${pts},fps=30:round=up,tpad=stop_mode=clone:stop_duration=1,trim=end_frame=${count},scale=1152:2048:force_original_aspect_ratio=increase,crop=1152:2048,zoompan=z='${zoom}':x='${x}':y='(ih-ih/zoom)*${anchor}':d=1:s=1080x1920:fps=30,setsar=1,format=yuv420p[v${i}]`)
  }
  if(frames!==seconds*30) throw Error('Duração divergente')
  let chain = scenes.map((_,i)=>`[v${i}]`).join('')+`concat=n=${scenes.length}:v=1:a=0`
  if(captions.length){
    await writeFile(cwd+'/words.ass',titles(captions,seconds))
    chain+=',ass=words.ass'
  }
  filters.push(chain+'[out]')
  await run('ffmpeg',['-nostdin','-v','error',...input,'-f','f32le','-ar','48000','-ac','2','-i','mix.raw','-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[out]','-map',scenes.length+':a','-t',String(seconds),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-maxrate','12M','-bufsize','18M','-c:a','aac','-b:a','192k','-movflags','+faststart','out.mp4'],opts)
  const {stdout}=await run('ffprobe',['-v','error','-show_streams','-of','json','out.mp4'],{cwd,timeout:10000})
  const [v,a]=JSON.parse(stdout).streams
  if(v.codec_name!=='h264'||v.width!==1080||v.height!==1920||v.avg_frame_rate!=='30/1'||+v.nb_frames!==frames||
     a.codec_name!=='aac'||!(Math.abs(+a.duration-seconds)<0.05)) throw Error('Falha de validação FFprobe')
}
