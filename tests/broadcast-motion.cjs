// Offline optical flow diagnostics for pre-existing action clips.
const {chromium}=require('playwright-core')
;(async()=>{
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true})
try{
 const page=await browser.newPage()
 await page.route('**/*',route=>route.abort())
 for(const path of ['nexora-broadcast.js','nexora-director.js','nexora-v5-commercial.js'])await page.addScriptTag({path})
 const paths=process.argv.slice(2)
 if(!paths.length)throw Error('Informe os clipes locais de ação.')
 await page.setContent('<input type=file multiple>')
 await page.locator('input').setInputFiles(paths)
 const results=await page.evaluate(async()=>{
   const out=[]
   for(const file of document.querySelector('input').files)out.push(await NX_V5.motionAudit(file))
   return out
 })
 console.table(results)
 if(results.some(x=>!x.ok||x.skipped))process.exitCode=1
}finally{await browser.close()}
})()
