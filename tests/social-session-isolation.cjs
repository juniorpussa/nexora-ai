const {test}=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm"), path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const source=read("social-publisher.js").replace(/\}\)\(\);\s*$/, "window.__test={state,session,current,syncIdentity,setMedia,lastCreative,useCreative,useVideo,api,uploadLocal,loadStatus,refresh};})();");
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
const response=d=>new Response(JSON.stringify({ok:true,...d}));
const tick=()=>new Promise(r=>setImmediate(r));
function harness(){
  let auth={owner:"a",epoch:1,token:"official-a"},records=[],video="",context=null;
  const calls=[],waiting=[],revoked=[],elements={};
  const window={NexoraSaas:{librarySession:()=>({...auth})},NX_ML_CONTEXT_FOR:()=>context};
  const document={readyState:"loading",addEventListener(){},getElementById(id){return id==="outPlayer"?{getAttribute:()=>video}:elements[id]||null}};
  const indexedDB={open(){
    const req={}, snapshot=records.slice();
    queueMicrotask(()=>{req.result={close(){},transaction(){return{objectStore(){return{openCursor(){
      const cur={};let i=0;
      const next=()=>queueMicrotask(()=>{const row=snapshot[i++];cur.result=row?{key:row.key,value:row.value,continue:next}:null;cur.onsuccess()});next();return cur;
    }}}}}};req.onsuccess()});return req;
  }};
  const ctx={window,document,indexedDB,URL:{revokeObjectURL:s=>revoked.push(s)},Promise,Date,Intl,Set,
    localStorage:{getItem(){throw Error("token lookup forbidden")}},
    fetch(url,opts){calls.push({url,opts});const d=deferred();waiting.push(d);return d.promise;}};
  vm.runInNewContext(source,ctx);const api=window.__test;api.syncIdentity();
  return {api,calls,waiting,revoked,elements,auth:()=>({...auth}),swap(owner,epoch,token){auth={owner,epoch,token};api.syncIdentity()},setRecords(r){records=r},video(src,c){video=src;context=c}};
}
const media=(src="blob:a")=>({type:"video",src,source:"test",context:{name:"A"},ownedObjectUrl:true});
const row=(key,owner,ts,data)=>({key,value:{owner,ts,data,name:data}});
test("Atualizar usa somente status e o token oficial",async()=>{
  const h=harness(),p=h.api.refresh();assert.equal(h.calls.length,1);assert.deepEqual(JSON.parse(h.calls[0].opts.body),{action:"status"});assert.equal(h.calls[0].opts.headers.Authorization,"Bearer official-a");
  h.waiting[0].resolve(response({queue:[{id:"a"}],cronConfigured:false}));await p;assert.equal(h.api.state.queue[0].id,"a");
});
test("logout e troca de conta limpam mídias, rascunhos, fila e conexões, revogando URL local",()=>{
  const h=harness();for(const id of ["spFile","spUrl","spProduct","spTitle","spCaption","spKeywords","spTags"])h.elements[id]={value:"privado",removeAttribute(){},getAttribute(){return "1"}};
  assert(h.api.setMedia(media(),h.auth()));h.api.state.queue=[{id:"a"}];h.api.state.conns={youtube:{account_name:"A"}};h.api.state.busy=true;
  h.swap("b",2,"official-b");assert.equal(h.api.state.media,null);assert.equal(h.api.state.queue.length,0);assert.equal(Object.keys(h.api.state.conns).length,0);assert.equal(h.api.state.busy,false);assert.deepEqual(h.revoked,["blob:a"]);for(const k of Object.keys(h.elements))assert.equal(h.elements[k].value,"");
});
test("mesmo usuário, token renovado: preserva mídia; novo login invalida vínculo antigo",()=>{
  const h=harness(),binding=h.auth();assert(h.api.setMedia(media(),binding));h.swap("a",1,"renewed");assert(h.api.state.media);
  h.swap("",2,"");h.swap("a",3,"new-a");assert.equal(h.api.setMedia(media("blob:old"),binding),false);assert.equal(h.api.state.media,null);
});
test("status tardio de A não sobrescreve B",async()=>{
  const h=harness(),a=h.api.loadStatus();h.swap("b",2,"official-b");const b=h.api.loadStatus();
  h.waiting[1].resolve(response({queue:[{id:"b"}]}));await b;h.waiting[0].resolve(response({queue:[{id:"a"}]}));await a;assert.equal(h.api.state.queue[0].id,"b");
});
test("apenas consulta mais recente da mesma sessão prevalece",async()=>{
  const h=harness(),a=h.api.loadStatus(),b=h.api.loadStatus();h.waiting[1].resolve(response({queue:[{id:"latest"}]}));await b;
  h.waiting[0].resolve(response({queue:[{id:"old"}]}));await a;assert.equal(h.api.state.queue[0].id,"latest");
});
test("sem sessão ou com binding antigo não envia nenhuma ação",async()=>{
  const h=harness(),a=h.auth();h.swap("b",2,"official-b");await assert.rejects(h.api.api({action:"publish-or-schedule"},a),/Sessão alterada/);
  h.swap("",3,"");await h.api.refresh();await assert.rejects(h.api.api({action:"status"}),/Entre na sua conta/);assert.equal(h.calls.length,0);
});
test("cache de criativos filtra dono do valor e chave; ignora registro legado e outro usuário",async()=>{
  const h=harness();h.setRecords([row("a|0|916","a",1,"old"),row("a|1|916","a",2,"correct"),row("b|1|916","b",12,"other"),row("a|2|916","b",20,"mismatch"),row("b|2|916","a",30,"mismatch2"),row("old","",33,"legacy")]);
  assert.equal((await h.api.lastCreative(h.auth())).data,"correct");h.swap("b",2,"official-b");assert.equal((await h.api.lastCreative(h.auth())).data,"other");
});
test("cache tardio não adota resultado de sessão anterior nem substitui seleção posterior",async()=>{
  const h=harness();h.setRecords([row("a|1|916","a",1,"old")]);const a=h.api.lastCreative(h.auth());h.swap("b",2,"official-b");assert.equal(await a,null);
  h.setRecords([row("b|1|916","b",1,"creative")]);h.api.useCreative();h.api.setMedia(media("blob:selected"),h.auth());await tick();assert.equal(h.api.state.media.src,"blob:selected");
});
test("vídeo do DOM sem proveniência não entra no painel; vinculado entra",()=>{
  const h=harness();h.video("blob:old",null);h.api.useVideo();assert.equal(h.api.state.media,null);
  h.video("blob:verified",{name:"Atual"});h.api.useVideo();assert.equal(h.api.state.media.src,"blob:verified");assert.equal(h.api.state.media.owner,"a");
});
test("leitura local em andamento não envia upload depois de mudança de conta",async()=>{
  const h=harness();h.api.setMedia(media(),h.auth());const p=h.api.uploadLocal(h.api.state.media);h.swap("b",2,"official-b");
  h.waiting[0].resolve(new Response(new Blob(["test"],{type:"video/mp4"})));await assert.rejects(p,/Sessão ou mídia alterada/);assert.equal(h.calls.length,1);
});
test("handoff da biblioteca exige vínculo e identidade é propagada no logout",()=>{
  assert.match(read("media-library.js"),/binding:\{owner:auth\.owner,epoch:auth\.epoch\}, context:row\.product_context/);
  assert.match(source,/current\(m\.binding\)/);assert.match(read("nexora-saas.js"),/window\.__nxSocialPublisher\?\.onSessionChanged\(\)/);
});
