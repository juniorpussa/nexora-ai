// Local only. Never submits a job. Run from repository root.
const {chromium}=require(require('path').join(process.env.NX_PW||'playwright-core',process.env.NX_PW?'playwright-core':''))
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({executablePath:process.env.NX_CHROME,headless:true})
 try{
  const page=await browser.newPage({serviceWorkers:'block'})
  await page.route('**/*',r=>{
    const {hostname,pathname}=new URL(r.request().url())
    if(hostname!=='localhost'||!/^\/(index\.html|nexora-[\w-]+\.js|tracks\/catalog\.js)$/.test(pathname))return r.abort()
    return r.fulfill({path:'.'+pathname})
  })
  await page.goto('http://localhost/index.html')
  const plan=await page.evaluate(()=>{
    const v=window.NX_V5
    const clips=v.blocks(15)
    const shots=v.planoCinematografico(15).planos
    const items=v.items(15,clips.map((_,i)=>'plan:'+i),[])
    let t=0
    const cues=v.cueTimeline(items.map(x=>{const start=t;t+=x.nxDur;return {...x,start,dur:x.nxDur}}))
    const productFrames=shots.reduce((n,s)=>n+(s.produtoReconhecivel?s.quadros[1]-s.quadros[0]+1:0),0)
    return {mode:'preflight-only',seconds:15,fps:30,width:1080,height:1920,productFrames,clips,shots,cues,budget:v.fullCost(15)}
  })
  assert.equal(plan.clips.length,9)
  assert(plan.shots.length>=12&&plan.shots.length<=16)
  assert(plan.productFrames>=338&&plan.productFrames<=382,'Produto fora de 75 a 85%: '+plan.productFrames)
  let frame=0
  for(const shot of plan.shots){
    assert.equal(shot.quadros[0],frame)
    frame=shot.quadros[1]+1
    assert(shot.camera.escalaInicial!==shot.camera.escalaFinal||shot.camera.deslocamentoPx1080)
  }
  assert.equal(frame,450)
  assert(plan.cues.some(c=>c.whoosh))
  assert(plan.shots.at(-1).produtoReconhecivel)
  process.stdout.write(JSON.stringify(plan,null,2)+'\n')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
