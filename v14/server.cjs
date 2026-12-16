"use strict";
const fs=require("node:fs"),http=require("node:http"),path=require("node:path"),crypto=require("node:crypto");
const {quote}=require("./budget.cjs");
const {open}=require("./store.cjs"),M=require("./media.cjs"),F=require("./flow.cjs"),{providers}=require("./providers.cjs");
const {need}=require("../gates-134.cjs"),C=require("../commercial-134"),P=require("../tools/post-132.cjs");
function session(root){
 const key=path.join(root,"session.key");
 if(!fs.existsSync(key))fs.writeFileSync(key,crypto.randomBytes(32),{mode:0o600,flag:"wx"});
 const secret=fs.readFileSync(key),sign=id=>crypto.createHmac("sha256",secret).update(id).digest("hex");
 return (req,res)=>{
  const m=req.headers.cookie?.match(/(?:^|; )nx14=([a-f0-9-]{36})\.([a-f0-9]{64})(?:;|$)/);
  if(m&&sign(m[1])===m[2])return m[1];
  const id=crypto.randomUUID();
  res.setHeader("Set-Cookie","nx14="+id+"."+sign(id)+"; HttpOnly; Path=/; Max-Age=2592000; Secure; SameSite=None; Partitioned");
  return id;
 };
}
async function body(req,max){
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;need(size<=max,"LIMITE_UPLOAD");chunks.push(chunk)}
 return Buffer.concat(chunks);
}
async function upload(req,dir,id){
 const buf=await body(req,200<<20);
 const form=await new Response(buf,{headers:{"Content-Type":req.headers["content-type"]}}).formData();
 const val=k=>String(form.get(k)||"").trim();
 const title=val("title"),listing=val("listing"),[platform,destination]=val("target").split("/");
 const photos=form.getAll("images"),baseFile=form.get("base"),capture=JSON.parse(val("capture")||"[]");
 need(Array.isArray(capture)&&capture.length<=10&&JSON.stringify(capture).length<=60000&&capture.every(x=>x.fields&&Object.values(x.fields).every(a=>Array.isArray(a)&&a.every(v=>typeof v==="string"&&!/data:image|bearer /i.test(v)))),"CAPTURA_INVÁLIDA");
 need(title.length>=3&&title.length<=180&&listing.length<=12000&&typeof C.actions[platform]?.[destination]==="string"&&(platform!=="tiktok"||destination==="sacolinha")&&val("approved")==="on","CONFIRME_ANÚNCIO_E_BASE");
 need(photos.length&&photos.length<=8&&photos.every(f=>f.size&&f.size<=12<<20)&&baseFile?.size,"ENVIE_BASE_E_IMAGENS");
 const images=[];
 for(const f of photos)images.push(await M.image(dir,Buffer.from(await f.arrayBuffer())));
 const base=M.inspectBase(dir,Buffer.from(await baseFile.arrayBuffer()));
 return {id,url:val("url"),title,listing,platform,destination,capture,base,images,stage:"importado"};
}
function stream(req,res,dir,s,url){
 const name=url.searchParams.get("file"),download=url.pathname==="/download";
 need([s.file,s.base.file,...s.base.frames.map(x=>x.file),...s.images.map(x=>x.file),...(s.samples||[]).map(x=>x.file)].includes(name)&&name,"ACESSO");
 if(s.file&&name===s.file)require("./policy.cjs").verify(s);
 if(download){
  need(s.stage==="liberado"&&s.file===name&&F.pass(s.review,F.final)&&F.pass(s.comparison,F.comparison)&&(!s.p.offerUntil||Date.parse(s.p.offerUntil)>Date.now()),"DOWNLOAD_BLOQUEADO");
  res.setHeader("Content-Disposition",'attachment; filename="Nexora.mp4"');
 }
 const file=path.join(dir,name),size=fs.statSync(file).size;
 need(P.hash(file)===name.split(".")[0],"INTEGRIDADE");
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range),start=range?+range[1]:0,end=range?.[2]?Math.min(size-1,+range[2]):size-1;
 if(start>end){res.writeHead(416);return res.end()}
 if(range)res.setHeader("Content-Range","bytes "+start+"-"+end+"/"+size);
 res.writeHead(range?206:200,{"Content-Type":name.endsWith(".mp4")?"video/mp4":name.endsWith(".jpg")?"image/jpeg":name.endsWith(".wav")?"audio/wav":"audio/mpeg","Content-Length":end-start+1,"Accept-Ranges":"bytes"});
 fs.createReadStream(file,{start,end}).on("error",()=>res.destroy()).pipe(res);
}
async function start(root){
 M.protect();fs.mkdirSync(root,{recursive:true,mode:0o700});
 const store=await open(path.join(root,"db")),identify=session(root),busy=new Set();
 const server=http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Security-Policy","default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors https://chatgpt.com");
  const json=(data,code=200)=>{res.writeHead(code,{"Content-Type":"application/json"});res.end(JSON.stringify(data))};
  try{
   const url=new URL(req.url,"http://localhost"),route=url.pathname;
   if(route==="/v14/health")return json({version:14,cinema:M.protect()});
   if(route==="/teste-15s.mp4"&&req.method==="GET"){
    const file="62249bdf2d2515215797587a5ede8db8c44e4cedb84c592b2e28383cf0cd7f2d.mp4";
    url.searchParams.set("file",file);
    if(url.searchParams.has("download"))res.setHeader("Content-Disposition","attachment; filename=Nexora-teste-15s.mp4");
    return stream(req,res,path.join(root,"demo"),{base:{file,frames:[]},images:[]},url);
   }
   const assets=new Map([["/",["index.html","text/html"]],["/v14/",["index.html","text/html"]],["/app.js",["app.js","text/javascript"]],["/style.css",["style.css","text/css"]]]);
   if(assets.has(route)){
    const [file,type]=assets.get(route);
    res.writeHead(200,{"Content-Type":type+"; charset=utf-8"});
    return res.end(fs.readFileSync(path.join(__dirname,"public",file)));
   }
   const owner=identify(req,res),id=url.searchParams.get("id"),dir=path.join(root,owner);
   fs.mkdirSync(dir,{recursive:true,mode:0o700});
   if(route==="/projects")return json({list:await store.list(owner),actions:{...C.actions,tiktok:{sacolinha:require("./policy.cjs").cta("tiktok")}},vocal:F.vocal,final:F.final,comparison:F.comparison});
   const row=id&&await store.load(owner,id);
   const ai=providers(store,owner,id,dir);
   if(route==="/project"&&row)return json({...row.state,revision:row.revision,enabled:ai.enabled,estimate:quote(row.state.base.sec,row.state.images.length,row.state.base.frames.length),ledger:await store.ledger(owner,id)});
   if(row&&["/media","/download"].includes(route))return stream(req,res,dir,row.state,url);
   need(req.method==="POST"&&req.headers["x-nx14"]==="1"&&(!req.headers.origin||new URL(req.headers.origin).host===req.headers.host),"ACESSO");
   need(!busy.has(owner),"EM_ANDAMENTO");busy.add(owner);
   try{
    M.protect();
    if(route==="/import"){
     const key=crypto.randomUUID(),s=await upload(req,dir,key);
     M.protect();await store.save(owner,key,0,s);return json({id:key});
    }
    need(row&&route==="/advance","ACESSO");
    const b=JSON.parse(await body(req,65536));
    need(row.revision===b.revision,"REVISÃO_DESATUALIZADA");
    const next=await F.advance({...row.state,revision:row.revision},b,ai,dir);
    M.protect();await store.save(owner,id,row.revision,next);return json({id});
   }finally{busy.delete(owner)}
  }catch(e){console.warn("V14",/^[A-ZÀ-Ú_0-9]{2,80}$/.test(e.message)?e.message:"ETAPA_INTERROMPIDA");json({error:/^[A-ZÀ-Ú_0-9 ,a-z]{1,90}$/.test(e.message)?e.message:"Verifique o arquivo, a etapa e a conexão."},400)}
 });
 return {server,store};
}
module.exports={start};
if(require.main===module)start(process.env.NX14_ROOT||path.resolve(__dirname,"../../work/v14/runtime")).then(({server,store})=>{process.once("SIGTERM",()=>server.close(()=>store.db.close()));server.listen(3000,"0.0.0.0",()=>console.log("V14 pronta"))});
