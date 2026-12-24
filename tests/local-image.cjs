#!/usr/bin/env node
/* Offline browser test, no external requests. Optional real input paths. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.NX_PW?path.join(process.env.NX_PW,'playwright-core'):'playwright-core');
const root=path.resolve(__dirname,'..'),engine=require('../nexora-local-image.js');
let passed=0;const check=(label,condition)=>{assert.ok(condition,label);passed++;console.log('OK '+label);};
(async()=>{
 let browser,server;
 try{
  check('dimensões proporcionais',engine.dimensions(1089,1920,2).width===2178);
  assert.throws(()=>engine.dimensions(2000,2200,2));passed++;
  assert.throws(()=>engine.dimensions(5000,2,1));passed++;
  assert.throws(()=>engine.dimensions(200,100,3));passed++;
  const source=new Uint8ClampedArray(5*5*4);for(let i=0;i<source.length;i+=4){source.set([80,100,130,255],i);}source.set([160,180,210,255],12*4);source[3]=0;
  const saved=source.slice(),out=engine.sharpen(source,5,5);
  check('original intacto',source.every((v,i)=>v===saved[i]));
  check('alfa original intacto',source.every((v,i)=>i%4!==3||out[i]===v));
  check('mudança limitada a 7 níveis',source.every((v,i)=>Math.abs(v-out[i])<=7));
  check('não aplica nitidez em região transparente',out.slice(0,4).every((v,i)=>v===source[i]));
  check('nitidez realmente altera centro',out[48]>source[48]);
  check('diferenças entre canais preservadas',out[49]-out[48]===source[49]-source[48]&&out[50]-out[48]===source[50]-source[48]);
  const allowed={'/pilot-enhance.html':'text/html','/nexora-local-image.js':'application/javascript','/pilot-enhance.js':'application/javascript'};
  server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(!allowed[u.pathname]){res.writeHead(404);res.end();return;}res.setHeader('Content-Type',allowed[u.pathname]);res.end(fs.readFileSync(root+u.pathname));});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({executablePath:process.env.NX_CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  const ctx=await browser.newContext({acceptDownloads:true}),page=await ctx.newPage();let external=[],errors=[];
  await ctx.route('**/*',r=>{if(r.request().url().startsWith(origin+'/'))return r.continue();external.push(r.request().url());return r.abort();});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/pilot-enhance.html');check('botão inicia desabilitado',await page.locator('#run').isDisabled());
  const b64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=128;c.height=96;const g=c.getContext('2d');g.fillStyle='#cafe12';g.fillRect(12,12,100,72);g.fillStyle='#223344';g.fillRect(31,22,60,50);return c.toDataURL('image/png').split(',')[1];});
  await page.locator('#source').setInputFiles({name:'control.png',mimeType:'image/png',buffer:Buffer.from(b64,'base64')});await page.locator('#run').waitFor();await page.waitForFunction(()=>!document.querySelector('#run').disabled);check('arquivo carregado',await page.locator('#originalMeta').textContent()==='128 × 96 px');
  await page.locator('#scale').selectOption('2');await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible'});check('exportação ampliada 256 × 192',(await page.locator('#resultMeta').textContent()).startsWith('256 × 192'));
  const pixels=await page.evaluate(async()=>{let img=document.querySelector('#result');await img.decode();const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const g=c.getContext('2d');g.drawImage(img,0,0);return [c.width,c.height,g.getImageData(0,0,1,1).data[3],g.getImageData(80,80,1,1).data[3]];});check('PNG transparente permanece transparente',pixels[2]===0&&pixels[3]===255);
  await page.locator('#method').selectOption('resize');check('mudança de opção invalida download antigo',await page.locator('#download').isHidden());
  await page.locator('#source').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('not an image')});await page.waitForFunction(()=>document.querySelector('#state').textContent.includes('Selecione'));check('arquivo inválido bloqueado',await page.locator('#run').isDisabled());
  for(const realPath of process.argv.slice(2)){
   await page.locator('#source').setInputFiles(realPath);await page.waitForFunction(()=>!document.querySelector('#run').disabled);await page.locator('#method').selectOption('sharp');await page.locator('#scale').selectOption('2');await page.locator('#run').click();await page.locator('#download').waitFor({state:'visible',timeout:60000});
   const info=await page.locator('#resultMeta').textContent();console.log('REAL '+path.basename(realPath)+' | '+info);
   if(process.env.NX_OUTPUT){const d=page.waitForEvent('download');await page.locator('#download').click();const dl=await d;await dl.saveAs(path.join(process.env.NX_OUTPUT,path.basename(realPath,'.webp')+'-2x-local.png'));}
   check('resultado de arquivo real disponível',info.includes('px'));
  }
  check('nenhuma requisição externa',external.length===0);check('nenhum erro JavaScript',errors.length===0);console.log(`${passed}/${passed} testes passaram`);
 }finally{if(browser)await browser.close();if(server)server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
