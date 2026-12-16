// Chromium local isolado. As respostas de importação, autenticação e IA são fixtures.
const {chromium}=require("playwright-core"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,".."),tmp=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"nx134-ui-"));
const file=path.join(tmp,"fixture.mp4");
(async()=>{
 let browser;
 try{
  require("node:child_process").execFileSync("ffmpeg",["-v","error","-f","lavfi","-i","color=c=blue:s=90x160:r=24:d=10","-c:v","libx264",file]);
  const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  const panel=html.match(/<details id="nxReview">[\s\S]*?src="\/nexora-132.js"><\/script>/)[0];
  browser=await chromium.launch({executablePath:process.env.CHROME||"/usr/bin/chromium",args:["--no-sandbox"]});
  const page=await browser.newPage(),errors=[],sent=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",async r=>{
   const u=new URL(r.request().url());
   if(u.origin!=="https://local.invalid")return r.abort();
   if(u.pathname==="/")return r.fulfill({contentType:"text/html",body:'<meta charset="utf-8"><input id="inlineProductName" value="Fone Azul"><input id="productDetailHint"><select id="selAdPlatformInline"><option value="tiktok">TikTok</option></select><button id="btnAutoInlineScript">Gerar</button>'+panel});
   if(u.pathname==="/api/generate")return r.fulfill({json:{specsSummary:"Microfone integrado",restrictions:["Não molhar"],imagesRead:1}});
   if(u.pathname==="/api/commercial-134"){
    const body=r.request().postDataJSON();sent.push(body);
    try{return r.fulfill({json:{ok:true,...await require("../gates-134.cjs").prepare(body.input)}})}
    catch(e){return r.fulfill({status:409,json:{error:e.message}})}
   }
   if(["/commercial-134.js","/nexora-132.js","/capture-134.js"].includes(u.pathname))return r.fulfill({path:root+u.pathname});
   return r.abort();
  });
  await page.goto("https://local.invalid/");
  await page.evaluate(()=>{
   localStorage.setItem("mock-auth-token",JSON.stringify({access_token:"test"}));
   const a=NXCapture134.gallery({t:"Fone Azul",d:"Fone sem fio",i:["https://invalid.test/image?private=1"]});
   NXCapture134.finish(a,{brand:"Azul"});NXCapture134.queuePrint();
  });
  await page.click("#btnAutoInlineScript");
  assert.equal(sent.length,0);
  await page.evaluate(()=>fetch("/api/generate",{method:"POST",body:JSON.stringify({action:"extract_prints"})}));
  await page.fill("#nxSource","ficha de teste");await page.fill("#nxScene","Close no microfone");
  await page.setInputFiles("#nxApproved",file);
  await page.check("#nxFacts input");await page.check("#nxPolicy");await page.check("#nxBaseReview");await page.check("#nxVerified");
  await page.click("#nxPlan");await page.waitForTimeout(350);
  console.log(await page.textContent("#nxStatus"),errors);
  assert.equal(sent.length,1);assert.equal(sent[0].input.review.accepted[0],"Microfone integrado");
  assert.equal(JSON.stringify(sent).includes("private="),false);
  assert.match(await page.textContent("#nxResult"),/Microfone integrado/);
  await page.fill("#inlineProductName","Produto novo");
  assert.equal(await page.textContent("#nxResult"),"");assert.equal(await page.isChecked("#nxVerified"),false);
  assert.equal(await page.evaluate(()=>NXCapture134.snapshot().sources.some(x=>x.kind==="prints")),false);
  assert.deepEqual(errors,[]);console.log("OK captura → prints → análise → troca de produto");
 }finally{await browser?.close();fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
