"use strict";
require("./network.cjs");
const {need}=require("../gates-134.cjs");
const hosts=new Set(["v3.fal.media","fal.media"]);
async function download(url,send=fetch){
 const u=new URL(url);
 need(u.protocol==="https:"&&hosts.has(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname.startsWith("/files/"),"ORIGEM_ÁUDIO");
 const r=await send(u,{method:"GET",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(30000)});
 const max=10000000;
 need(r.status===200&&Number(r.headers.get("content-length"))<max&&r.body,"DOWNLOAD_VOZ");
 const chunks=[];let size=0;
 for await(const part of r.body){
  size+=part.length;
  need(size<max,"LIMITE_VOZ");
  chunks.push(part);
 }
 const bytes=Buffer.concat(chunks);
 need(/^(ID3|RIFF)|^\xff/.test(bytes.toString("latin1",0,4)),"FORMATO_VOZ");
 return bytes;
}
module.exports={download};
