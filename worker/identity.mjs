import {verifySku} from './visual.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {readFile,writeFile} from 'node:fs/promises'
const run=promisify(execFile)
const token=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]/g,'')
export async function identity(cwd,plan,original,title){
 const opts={cwd,env:{PATH:process.env.PATH,HOME:cwd,OMP_THREAD_LIMIT:'1'},timeout:20000}
 const ff=args=>run('ffmpeg',['-v','error','-threads','1','-y','-protocol_whitelist','file',...args],opts)
 await writeFile(cwd+'/ref.img',original)
 async function sample(time,mark){
  await ff([...(time==null?['-i','ref.img']:['-ss',String(time),'-i','out.mp4']),'-vf','scale=1100:-2,format=gray','-frames:v','1','check.pgm'])
  const {stdout}=await run('tesseract',['check.pgm','stdout','-l','eng','--psm','11','tsv'],opts)
  const rows=stdout.trim().split('\n').slice(1).map(x=>x.split('\t')).filter(x=>x[0]==='5'&&x[11])
  const text=rows.map(x=>x[11]).join(' ')
  const candidates=rows.filter(x=>token(x[11]).length>=4&&token(title).includes(token(x[11])))
  const label=mark?candidates.find(x=>token(x[11])===mark):candidates.sort((a,b)=>token(b[11]).length-token(a[11]).length)[0]
  const confidence=Math.min(...[...candidates,...rows.filter(x=>/\d/.test(x[11]))].map(x=>+x[10]),100)
  if(!label)return {text,confidence:0}
  const [x,y,w,h]=label.slice(6,10).map(Number)
  await ff(['-i','check.pgm','-vf','crop='+[w,h,x,y].join(':')+',scale=96:32,format=gray','-f','rawvideo','mark.raw'])
  const data=await readFile(cwd+'/mark.raw')
  const mean=data.reduce((n,v)=>n+v,0)/data.length
  const norm=Math.sqrt(data.reduce((n,v)=>n+(v-mean)**2,0))
  return {text,confidence,mark:token(label[11]),pixels:Array.from(data,v=>(v-mean)/(norm||1))}
 }
 const ref=await sample(null)
 const results=[]
 for(const [i,scene] of plan.scenes.entries()){
  if(!scene.product)continue
  const hero=i===plan.scenes.length-1,n=hero?7:5,frames=[],start=plan.scenes[i-1]?.until||0
  for(let j=0;j<n;j++){
   const time=start+(scene.until-start)*(.14+.8*j/(n-1))
   const {text,confidence,pixels}=await sample(time,ref.mark)
   const logo=ref.pixels&&pixels?pixels.reduce((s,x,k)=>s+x*ref.pixels[k],0):0
   frames.push({time,text,confidence,logo})
  }
  results.push({i,hero,frames,...verifySku(title,ref,frames,hero)})
 }
 return {ok:results.length>0&&results.at(-1).hero&&results.every(r=>r.ok),reference:ref.text,results}
}
