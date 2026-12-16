// Teste sem tráfego externo. Simula o navegador com o painel dentro do ChatGPT.
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/chromium",args:["--no-sandbox"]});
 try{
  const page=await browser.newPage();
  const preview="https://v14-test.preview.chatgpt.site";
  await page.route("**/*",async route=>{
   const url=new URL(route.request().url());
   if(url.origin===preview){
    const r=await route.fetch({url:"http://127.0.0.1:3000"+url.pathname,headers:{...await route.request().allHeaders(),host:url.host}});
    if(r.headers()["set-cookie"])assert(r.headers()["set-cookie"]?.includes("Partitioned"));return route.fulfill({status:r.status(),headers:r.headers(),body:await r.body()});
   }
   return route.fulfill({contentType:"text/html",body:'<iframe src="'+preview+'/"></iframe>'});
  });
  await page.goto("https://chatgpt.com/local/test");
  const frame=page.frameLocator("iframe");
  await frame.locator("option").first().waitFor({state:"attached",timeout:5000});
  assert.equal(await frame.locator("h1").innerText(),"Importar comercial");
  const cookie=async()=> (await page.context().cookies()).find(x=>x.name==="nx14"&&x.domain===new URL(preview).hostname);
  const first=await cookie();assert(first?.secure&&first.httpOnly&&first.sameSite==="None");
  await page.reload();
  await frame.locator("option").first().waitFor({state:"attached",timeout:5000});
  assert((await cookie()).value===first.value);
  console.log("OK iframe ChatGPT, formulário, destinos e sessão após recarga");
  await page.goto("https://untrusted.invalid/");
  assert(!page.frames().some(f=>f.url().startsWith(preview)));
  console.log("OK origem externa bloqueada");
 }finally{await browser.close()}
})().catch(e=>{console.error(e.name,e.stack.split("\n").find(x=>x.includes("v140-preview.cjs")));process.exitCode=1});
