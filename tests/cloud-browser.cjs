// Supabase simulado em memória. A página real é fechada ANTES da execução FFmpeg.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {chromium}=require(path.join(process.env.NX_PW,'playwright-core'))
const {execFileSync}=require('node:child_process')
async function main(){
  const {render}=await import('../worker/render.mjs')
  const dir=fs.mkdtempSync('/tmp/nx-cloud-')
  const file=dir+'/source.mp4'
  execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=s=360x640:r=24:d=5','-c:v','libx264','-preset','ultrafast',file],{timeout:30000})
  const browser=await chromium.launch({executablePath:process.env.NX_CHROME,headless:true})
  const page=await browser.newPage()
  const calls=[],steps=[]
  page.on('pageerror',e=>console.error(e.message))
  page.on('dialog',async d=>{console.log(d.message());await d.dismiss()})
  await page.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url())
    if(u.hostname.endsWith('.fal.media')) return route.fulfill({path:file,headers:{'access-control-allow-origin':'*'}})
    if(u.hostname!=='localhost')return route.abort()
    if(u.pathname.startsWith('/upload/')){
      fs.writeFileSync(dir+'/'+path.basename(u.pathname),req.postDataBuffer())
      return route.fulfill({body:'ok'})
    }
    if(u.pathname.startsWith('/api/')){
      const {task}=JSON.parse(req.postData()||'{}')
      if(task)calls.push(task)
      const run='10|sport|testing'
      return route.fulfill({json:{ok:true,token:'tk',enabled:false,runs:[{clientRun:run,clips:steps.length,updatedAt:new Date().toISOString()}],
        jobs:steps.map((step,i)=>({step,state:'done',video_url:'https://v3.fal.media/c'+i+'.mp4'})),
        manifest:{layout:2,sec:10,nome:'Teste',theme:'sport',plano:steps}}})
    }
    const fp=path.join(process.cwd(),u.pathname)
    if(fs.existsSync(fp)&&fs.statSync(fp).isFile())return route.fulfill({path:fp})
    return route.abort()
  })
  try{
    await page.goto('http://localhost/index.html')
    await page.waitForTimeout(2000)
    steps.push(...await page.evaluate(()=>NX_V5.blocks(10).map(b=>'video_'+b.kind+(['b1','b3'].includes(b.kind)?'':':'+b.variant))))
    console.log('Custo estimado',await page.evaluate(()=>NX_V5.fullCost(15)))
    await page.evaluate(()=>{
      window.testStore=new Map()
      window.lists=0
      const store={
        list:async()=>{lists++;return {data:[...testStore.keys()].map(name=>({name}))}},
        upload:async(k,data)=>{
          if(k.includes('/products/'))testStore.set(k.split('/').pop(),data)
          else await fetch('/upload/'+k.split('/').pop(),{method:'POST',body:data})
          return {}
        },
        download:async k=>({data:testStore.get(k.split('/').pop())})
      }
      window.NexoraSaas.client=()=>({auth:{getUser:async()=>({data:{user:{id:'u'}}})},storage:{from:()=>store},
        from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:null})})}),insert:async()=>{window.queued=true;return {}}})})
      const png=document.createElement('canvas').toDataURL()
      window.__nxHookSkip=true
      window.setUploadedProduct(png,png.split(',')[1],'image/png',true)
      window.__nxHookSkip=false
      window.__nxHeroPngDataUrl=png
      window.__nxHeroCleanOk=true
      document.querySelector('#inlineProductName').value='Teste'
    })
    assert.equal(await page.evaluate(()=>lists),0)
    await page.click('#nxLibrary')
    await page.getByText('Salvar produto atual',{exact:true}).click()
    await page.locator('#nxCloudList button').last().waitFor()
    await page.locator('#nxCloudList button').filter({hasText:/^Teste$/}).click({timeout:10000})
    await page.waitForTimeout(1000)
    assert.equal(await page.evaluate(()=>window.__nxHeroCleanOk),true)
    assert.equal(await page.locator('#nxCloudList').innerText(),'Produto carregado.')
    console.log('OK · biblioteca sob demanda e restauração do Hero')
    await page.click('#nxV82BtnResume')
    await page.click('#nxV82Msg button[data-run]')
    await page.check('#nxServerRender')
    await page.evaluate(()=>{window.VideoEncoder=undefined;window.AudioEncoder=undefined})
    await page.click('#nxV83BtnFinalize')
    await page.waitForFunction(()=>window.queued,null,{timeout:120000}).catch(async e=>{
      console.error((await page.locator('#stage').innerText()).slice(0,500));throw e
    })
    assert(!calls.some(t=>/^(v5_step|submit_|generate_angle|remove_bg)/.test(t)))
  }finally{await browser.close()}
  console.log('Chromium fechado. Nenhum pedido pago. Iniciando FFmpeg',dir)
  console.time('Montagem')
  await render(dir,JSON.parse(fs.readFileSync(dir+'/plan.json')))
  console.timeEnd('Montagem')
  console.log('OK · FFprobe',dir+'/out.mp4')
}
main().catch(e=>{console.error(e);process.exitCode=1})
