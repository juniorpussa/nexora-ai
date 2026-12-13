const assert=require('node:assert/strict')
const path=require('node:path')
const {chromium}=require(path.join(process.env.NX_PW,'playwright-core'))
async function main(){
  const browser=await chromium.launch({executablePath:process.env.NX_CHROME})
  try {
    const page=await browser.newPage()
    const sent=[]
    await page.route('**/*',route=>{
      const request=route.request(), url=new URL(request.url())
      if(url.hostname==='localhost'&&url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<script src="/nexora-saas.js"></script>'})
      if(url.hostname==='localhost'&&url.pathname.endsWith('.js'))return route.fulfill({path:path.join(process.cwd(),url.pathname)})
      if(url.pathname==='/auth/v1/logout'||request.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST','access-control-allow-headers':'authorization,apikey,x-client-info,content-type,x-supabase-api-version'}})
      if(url.pathname==='/api/me')return route.fulfill({json:{publicConfig:{supabaseUrl:'https://demo.supabase.co',supabaseAnonKey:'anon'},user:{id:'test',credits:7}}})
      if(url.pathname==='/api/generate'){
        sent.push(request.headers().authorization)
        return route.fulfill({json:{ok:true},headers:{'access-control-allow-origin':'*'}})
      }
      return route.abort()
    })
    await page.goto('http://localhost/')
    await page.evaluate(()=>localStorage.setItem('sb-demo-auth-token',JSON.stringify({
      user:{id:'test',email:'test@example.invalid'},access_token:'test-session',refresh_token:'test-refresh',
      expires_at:Math.floor(Date.now()/1000)+3600,token_type:'bearer'
    })))
    await page.reload()
    await page.waitForFunction(()=>window.NexoraSaas?.userId()==='test')
    await page.evaluate(async()=>{
      await fetch('/api/generate')
      await fetch('https://example.invalid/api/generate')
    })
    assert.deepEqual(sent,['Bearer test-session',undefined])
    await page.evaluate(()=>window.NexoraSaas.client().auth.signOut({scope:'local'}))
    await page.waitForFunction(()=>!window.NexoraSaas.userId())
    console.log('OK · sessão restaurada, token restrito à origem e logout')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
