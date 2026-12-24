/* Browser-level synthetic fixture, no model, remote requests or user media. */
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:["--no-sandbox"]});
 try{
  const page=await browser.newPage({viewport:{width:920,height:900}});
  const errors=[],requests=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.setContent('<main id="stage"></main>');
  await page.addScriptTag({path:path.join(__dirname,"../nexora-local-flux.js")});
  await page.evaluate(async()=>{
   const make=(w,h,paint)=>{const c=document.createElement("canvas");c.width=w;c.height=h;paint(c.getContext("2d"));return c;};
   const product=make(500,900,g=>{g.fillStyle="#292d32";g.fillRect(100,100,300,700);g.fillStyle="#c4c7ce";g.fillRect(190,340,120,40);});
   const scene=make(576,1024,g=>{g.fillStyle="#303030";g.fillRect(0,0,576,1024);g.fillStyle="#999";g.fillRect(0,620,576,404);});
   const bg=await new Promise(r=>scene.toBlob(r,"image/png"));
   window.fixture={valid:true,downloads:[],exports:0};
   await NX_LOCAL_FLUX.edit(product.toDataURL("image/png"),bg,document.getElementById("stage"),{
    valid:()=>fixture.valid,filename:"fixture.png",download:async(blob,name)=>{fixture.downloads.push({blob,name});},
    onExport:()=>fixture.exports++
   });
  });
  await page.getByText("Ajustes avançados",{exact:true}).click();
  const slider=page.getByRole("slider",{name:"Altura do apoio"});
  const initial=Number(await slider.inputValue());
  assert(initial>=56&&initial<=62);
  await page.getByRole("button",{name:"Marcar apoio no cenário"}).click();
  const canvas=page.locator("#stage canvas");
  const box=await canvas.boundingBox();
  await canvas.click({position:{x:Math.round(box.width*.41),y:Math.round(box.height*.56)}});
  assert(Math.abs(Number(await slider.inputValue())-56)<1);
  assert(Math.abs(Number(await page.getByRole("slider",{name:"Posição horizontal"}).inputValue())-41)<=1);
  await page.getByRole("slider",{name:"Tamanho (limitado ao original)"}).fill("70");
  await page.getByRole("slider",{name:"Luz do cenário"}).fill("130");
  await page.getByRole("slider",{name:"Luz de separação"}).fill("60");
  assert.equal(await page.evaluate(()=>fixture.exports),0);
  await page.getByRole("button",{name:"Baixar cenário (reutilizar)"}).click();
  await page.getByRole("button",{name:"Baixar PNG 9:16"}).click();
  await page.waitForFunction(()=>fixture.downloads.length===2);
  const sizes=await page.evaluate(async()=>Promise.all(fixture.downloads.map(async({blob,name})=>{const b=await createImageBitmap(blob);let result=[name,b.width,b.height];b.close();return result;})));
  assert.deepEqual(sizes,[["nexora-cenario.png",576,1024],["fixture.png",1080,1920]]);
  assert.equal(await page.evaluate(()=>fixture.exports),1);
  await page.getByRole("button",{name:"Restaurar sugestão"}).click();
  assert.equal(Number(await slider.inputValue()),initial);
  await page.evaluate(()=>fixture.valid=false);
  await page.waitForFunction(()=>document.getElementById("stage").textContent.includes("Referência ou sessão alterada"));
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log("OK: Chromium real — apoio marcado, sliders, cenário salvo, PNG 1080×1920, exportação explícita, invalidação de sessão e nenhuma rede HTTP.");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
