// Contrato local. Provedores simulados apenas neste teste. Sem mídia comercial.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),run=require("node:child_process").execFileSync;
const F=require("../v14/flow.cjs"),M=require("../v14/media.cjs"),{start}=require("../v14/server.cjs"),N=require("../hidden-narration-engine"),{sql}=require("../v14/store.cjs");
const scores=keys=>Object.fromEntries(keys.map(k=>[k,8]));
const root=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"nx14-"));
let app,browser;
async function stop(){
 app.server.closeAllConnections();await new Promise(r=>app.server.close(r));await app.store.db.close();app=null;
}
(async()=>{
 const file=path.join(root,"base.mp4"),tone=path.join(root,"tone.wav"),img=path.join(root,"sample.png");
 const ff=(...args)=>run("ffmpeg",["-v","error","-f","lavfi","-i",...args]);
 const still=path.join(root,"freeze.mp4");
 ff("color=c=gray:s=180x320:r=24:d=10","-f","lavfi","-i","sine=f=220:r=48000:d=10","-c:v","libx264","-c:a","aac",still);
 assert.throws(()=>M.inspectBase(root,fs.readFileSync(still)),/CONGELADA/);
 ff("color=c=gray:s=360x640:r=24000/1001:d=10,drawgrid=w=80:h=80:t=4:c=blue,scroll=horizontal=0.01","-f","lavfi","-i","sine=f=220:r=48000:d=10.01","-c:v","libx264","-c:a","aac",file);
 ff("sine=f=880:r=48000:d=9.36",tone);
 ff("color=c=gray:s=180x320","-frames:v","1",img);
 app=await start(root);
 await new Promise(r=>app.server.listen(0,"127.0.0.1",r));
 const port=app.server.address().port,url="http://127.0.0.1:"+port;
 browser=await require("playwright-core").chromium.launch({executablePath:"/usr/bin/chromium",args:["--no-sandbox"]});
 const page=await browser.newPage();page.setDefaultTimeout(45000);page.on("pageerror",e=>console.error(e.message));
 await page.goto(url);await page.waitForSelector("option",{state:"attached"});
 await page.fill("[name=title]","Controle de posição");await page.fill("textarea","Origem sintética de teste");
 await page.setInputFiles("[name=images]",img);await page.setInputFiles("[name=base]",file);await page.check("[name=approved]");
 await page.click("button");await page.waitForURL("**/?id=*");await page.waitForSelector("video");
 assert(await page.isDisabled("button"));
 const id=new URL(page.url()).searchParams.get("id"),owner=(await page.context().cookies()).find(c=>c.name==="nx14").value.split(".")[0];
 const dir=path.join(root,owner);
 let row=await app.store.load(owner,id);assert.equal(row.state.base.count,240);
 assert.equal((await fetch(url+"/project?id="+id)).status,400);
 assert.equal((await page.request.post(url+"/advance?id="+id,{headers:{"X-NX14":"1"},data:{revision:1,confirm:true}})).status(),400);
 assert.equal(await app.store.spent(),0);
 await stop();app=await start(root);await new Promise(r=>app.server.listen(port,"127.0.0.1",r));
 const db=app.store.db,store=app.store;
 assert.equal((await store.load(owner,id)).state.base.hash,row.state.base.hash);
 await assert.rejects(store.save(owner,id,99,{}),/DESATUALIZADA/);
 const op={owner,id,fingerprint:"a",kind:"test",reserve:.25,limit:.5,allow:true};
 let calls=0;
 const call=async()=>({result:{n:++calls},actual:.2});
 await Promise.allSettled([store.once(op,call),store.once(op,call)]);
 assert.equal((await store.once(op,call)).n,1);assert.equal(calls,1);
 await assert.rejects(store.once({...op,fingerprint:"b"},async()=>{throw Error("interrompida")}));
 await assert.rejects(store.once({...op,fingerprint:"b"},call),/PENDENTE/);
 await assert.rejects(store.once({...op,fingerprint:"c"},call),/ORÇAMENTO/);
 assert.equal(await store.spent(),.45);
 console.log("OK sessão, isolamento, bloqueio financeiro, CAS, persistência, concorrência e incerteza");
 const bytes=fs.readFileSync(tone),inputs=[];
 const decoded=M.decodeVoice(dir,bytes);assert.equal(decoded.duration,9.36);
 const ai={chat:async(model,task,input,files)=>{
  if(task.startsWith("Leia"))return {observations:["cinza"],facts:[{key:"features",value:"sinal de teste",origin:0,evidence:"fixture"},{key:"benefits",value:"conferir o sincronismo",origin:0,evidence:"fixture"}]};
  if(task.startsWith("Analise"))return {hasCommercialCaptions:false,matches:true,ctaMoment:"fim",frames:files.map(()=>({description:"cinza",boxes:[[200,1150,800,1400]]}))};
  if(task.startsWith("Crie")){inputs.push(JSON.stringify(input));return {pattern:input.patterns[0].id,hook:"Controle de posição",interest:"e de sincronismo com palavras simuladas",desire:"sobre um sinal de teste sem imagem comercial.",cta:"Clica agora na sacolinha!",refs:["F1","F2"],strategy:"P05"}}
  return {grounded:true,scores:scores(F.criteria),reasons:Object.fromEntries(F.criteria.map(k=>[k,"fixture"]))};
 },speak:async(model,text)=>({model,...decoded,words:N.estimateWords(text,9.36,0),source:"whisper"})};
 async function step(b={}){
  const s=await F.advance({...row.state,revision:row.revision},{confirm:true,...b},ai,dir);
  row=await store.save(owner,id,row.revision,s);
 }
 await step();await assert.rejects(step({selected:[]}),/FONTES/);await step({selected:[0,1]});await step();
 assert.equal(inputs.length,3);assert.equal(new Set(inputs).size,1);
 await step({index:0});await assert.rejects(step({index:0,scores:{}}),/VOCAL/);
 await step({index:0,scores:scores(F.vocal)});
 const s=row.state;
 assert.equal(s.audit.report.frames,240);assert.equal(s.audit.report.fps,"24000/1001");assert.equal(s.audit.outputHash,s.file.split(".")[0]);
 assert.equal((await page.request.get(url+"/download?id="+id+"&file="+s.file)).status(),400);
 for(const k of F.final)await assert.rejects(step({scores:{...scores(F.final),[k]:7.9}}),/INDIVIDUAL/);
 for(const k of F.comparison)await assert.rejects(step({scores:scores(F.final),comparison:{...scores(F.comparison),[k]:7.9}}),/COMPARAÇÃO/);
 await page.reload();await page.waitForSelector("video");
 for(const el of await page.locator("input[type=number]").all())await el.fill("8");
 assert.equal(await page.locator("video").count(),2);await page.check("[name=confirm]");await page.getByText("Liberar download",{exact:true}).click();await page.waitForSelector("a[download],a[href^='/download']");
 const download=page.waitForEvent("download");await page.click("a[href^='/download']");
 assert.equal(M.hash(fs.readFileSync(await (await download).path())),s.audit.outputHash);
 console.log("OK MP4",s.audit.outputHash,JSON.stringify(s.audit.report),JSON.stringify(s.audit.mix));
 await db.exec("set role authenticated");await assert.rejects(db.query("select * from nx14_project"),/permission denied/);await db.exec("reset role");
 await db.exec(sql("nx_commercial_140_rollback"));assert.equal((await db.query("select count(*) as n from nx14_project_suspended")).rows[0].n,1);
 assert.equal(M.protect(),319);
 console.log("OK rollback, isolamento, 14 notas e 11 comparações reprovadas, base congelada bloqueada, 3 contextos iguais, download e 319 hashes");
})().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{if(browser)await browser.close();if(app)await stop();fs.rmSync(root,{recursive:true,force:true})});
