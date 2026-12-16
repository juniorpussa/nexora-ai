"use strict";
// O processo lê o proxy gerenciado a cada inicialização. Nunca registra a URL.
const http=require("node:http");
if(process.env.HTTPS_PROXY||process.env.https_proxy||process.env.HTTP_PROXY||process.env.http_proxy){
 if(typeof http.setGlobalProxyFromEnv!=="function")throw Error("NODE_24_5_OU_SUPERIOR");
 http.setGlobalProxyFromEnv();
}
