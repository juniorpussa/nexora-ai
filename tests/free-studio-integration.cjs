/* Targeted tests of new integration, not repeat of approved voice/audio/image tests. No real network or media generation. */
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html"),ui=read("nexora-cinema-ui.js"),server=read("functions/api/generate.js");
const section=(s,a,b)=>{const x=s.indexOf(a);assert.ok(x>=0,a);const y=s.indexOf(b,x+a.length);assert.ok(y>x,b);return s.slice(x,y);};
(async()=>{
  // Real handler, no provider transport; every alias must stop before auth or debit.
  let network=0; global.fetch=async()=>{network++;throw Error("Network must never be reached for local-only actions");};
  const {onRequestPost}=await import(path.join(root,"functions/api/generate.js"));
  for(const body of [
    {task:"submit_music"}, {action:"music"}, {mode:"transcribe"}, {action:"subtitles"},
    {task:"transcribe_words"}, {action:"submit_music",task:"get_options"},
    {action:"",mode:"transcribe_words",task:"get_options"}
  ]) {
    const r=await onRequestPost({request:new Request("https://staging.invalid/api/generate",{method:"POST",headers:{"Content-Type":"application/json","x-nx-intent":"user",Authorization:"Bearer fixture"},body:JSON.stringify(body)}),env:{}});
    assert.equal(r.status,423);
    assert.equal((await r.json()).code,"NX_LOCAL_RESOURCE_ONLY");
  }
  assert.equal(network,0);console.log("7 aliases do handler real bloqueados antes de rede/débito.");
  // Exercise actual new preflight with source identity, script and user preference.
  const buf=new ArrayBuffer(8),other=new ArrayBuffer(8),chunks=[{text:"teste",timestamp:[0,1]}],msg={};
  const c={mainCaptionBinding:null,enableVideoVoiceover:{checked:true},inlineSubtitleStyle:{value:"modern"},
    inlineVoiceScript:{value:"texto original"},savedVoiceBuf:buf,stage:{textContent:""},
    window:{},document:{getElementById:()=>msg}};
  vm.createContext(c);
  vm.runInContext(section(html,"    function preparedMainCaptions(","    function encodeMonoWavBuffer("),c);
  assert.equal(c.mainCaptionPreflight(),false);
  c.mainCaptionBinding={buf,text:"texto original",chunks};
  assert.equal(c.mainCaptionPreflight(),true);
  assert.equal(c.preparedMainCaptions(buf,"texto original"),chunks);
  assert.equal(c.preparedMainCaptions(other,"texto original"),null);
  c.inlineVoiceScript.value="editado";
  assert.equal(c.mainCaptionPreflight(),false);
  c.inlineSubtitleStyle.value="none";assert.equal(c.mainCaptionPreflight(),true);
  console.log("6 guardas de associação/preflight executados.");
  // Run the newly exposed existing procedural path with an already-returned buffer fixture; no synthesis.
  let proc=0,files=0,used="";
  const u={window:{NEXORA_GET_NICHE_PROFILE:()=>({id:"relogios"})},
    document:{getElementById:id=>id==="nxSelectFonteTrilha"?{value:"instant"}:null},
    getProductInfoFromDOM:()=>({nome:"Relógio",detalhes:""}),getActiveTrilhaPreferida:()=>"",
    state:{trilhas:[],ultimaCategoria:"relogios"},catalogTracks:()=>[],localTrackCandidates:()=>[],
    pickTvPreset:()=>"lux",TV_PRESETS:{lux:{}},
    renderTvTrack:async()=>{proc++;return {buffer:buf,name:"Trilha existente",bpm:124,peaks:[]};},
    tvBufferToWavUrl:b=>{assert.equal(b,buf);return "blob:fixture";},
    pushUsedItem:(k,v)=>{used=v;},STORAGE_USED_TRACKS:"tracks",origFetch:async()=>{files++;throw Error("unexpected");},
    Response,console:{info(){},warn(){}},Set,String,Math};
  vm.createContext(u);vm.runInContext(section(ui,"    window.NX_LOCAL_MUSIC = async function(","    window.fetch = async function (input, init)"),u);
  const local=await u.window.NX_LOCAL_MUSIC({duration:10});
  assert.equal(local.status,200);assert.equal((await local.json()).audioUrl,"blob:fixture");
  assert.equal(proc,1);assert.equal(files,0);assert.equal(used,"nxproc:lux");
  // A declared manual track with missing/unapproved file fails, not paid/synthetic fallback.
  u.document.getElementById=id=>id==="nxSelectFonteTrilha"?{value:"tracks/not-approved.mp3"}:null;
  u.localTrackCandidates=()=>["tracks/not-approved.mp3","https://external.invalid/file.mp3"];
  const absent=await u.window.NX_LOCAL_MUSIC({duration:10});
  assert.equal(absent.status,404);assert.equal(files,0);assert.equal(proc,1);
  console.log("Ponte procedural preservada; faixa não declarada é recusada (nenhuma rede).");
  const gen=section(html,"    async function generateMusicWithTripleFallback(","    async function generateVoiceWithTripleFallback(");
  assert.doesNotMatch(gen,/callApi\(|pollFalJob\(/);assert.match(gen,/NX_LOCAL_MUSIC\(/);
  assert.match(html,/btnBuild\.addEventListener\("click", async \(\) => \{\s*if \(!mainCaptionPreflight\(\)\) return/);
  assert.match(html,/async function remixLastSession\(\) \{\s*if \(!mainCaptionPreflight\(\)\) return/);
  assert.doesNotMatch(html,/transcribeWordsWithWhisper\(/);
  console.log("Integração de montagem e remix sem transcrição remota e sem fallback musical pago.");
})().catch(e=>{console.error(e);process.exitCode=1;});
