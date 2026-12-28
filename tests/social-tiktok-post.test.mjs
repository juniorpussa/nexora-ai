import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost as social,serveTiktokMedia} from '../functions/api/social.js';
const uid='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',id='cccccccc-3333-4333-8333-cccccccccccc';
const ref='nx-social:social/'+uid+'/'+id+'.mp4',path=ref.slice('nx-social:'.length);
const env={SUPABASE_URL:'https://db.example.test',SUPABASE_ANON_KEY:'fake-anon',SUPABASE_SERVICE_ROLE_KEY:'fake-service',TIKTOK_CLIENT_KEY:'fake-key',TIKTOK_CLIENT_SECRET:'fake-secret',SOCIAL_BASE_URL:'https://site.example.test'};
const J=(obj,status=200)=>new Response(JSON.stringify(obj),{status});
const T=data=>J({data,error:{code:'ok'}});
const opts={mode:'direct',accountId:'account',duration:10,consent:true,title:'Relógio #teste',privacy:'SELF_ONLY',allowComment:false,allowDuet:false,allowStitch:false,commercial:true,ownBrand:true,branded:false,aigc:true};
const postBody=(options=opts,more={})=>({action:'publish-or-schedule',platforms:['tiktok'],mediaType:'video',socialRef:ref,caption:'Teste',scheduledFor:'now',tiktokOptions:options,...more});
function req(body,auth=true,customEnv=env){return {env:customEnv,request:new Request('https://site.example.test/api/social',{method:'POST',headers:auth?{Authorization:'Bearer user'}:{},body:JSON.stringify(body)})};}
async function scenario(cfg,run){
 const original=globalThis.fetch;let row=cfg.row||null,initCount=0,checkCount=0,creatorCount=0,postInfo=null,mediaUrl=null,patches=[],downloads=0;
 const creator={creator_username:'realhandle',creator_nickname:'Real Name',privacy_level_options:cfg.privacy||['FOLLOWER_OF_CREATOR','MUTUAL_FOLLOW_FRIENDS','SELF_ONLY'],max_video_post_duration_sec:cfg.maxDuration||300,comment_disabled:false,duet_disabled:true,stitch_disabled:true};
 const current=()=>({row,initCount,checkCount,creatorCount,postInfo,mediaUrl,patches,downloads});
 try{
  globalThis.fetch=async(url,p={})=>{
   const u=new URL(url),method=p.method||'GET',body=typeof p.body==='string'?JSON.parse(p.body):null;
   if(u.pathname==='/auth/v1/user')return J({id:uid});
   if(u.pathname==='/rest/v1/social_connections')return J([{status:'connected',platform:'tiktok',account_id:cfg.accountId||'account',access_token:'fake-token'}]);
   if(u.pathname==='/storage/v1/object/sign/nexora-private-media'){assert.deepEqual(body.paths,[path]);return J([{path,signedURL:'/object/sign/nexora-private-media/'+path+'?token=fake-signed'}]);}
   if(u.pathname==='/storage/v1/object/sign/nexora-private-media/'+path){downloads++;assert.equal(p.redirect,'manual');return new Response(new Uint8Array([1,2,3]),{status:200,headers:{'Content-Type':'video/mp4','Content-Length':'3'}});}
   if(u.pathname==='/rest/v1/scheduled_posts'){
    if(method==='POST'){assert.equal(row,null);row={...body,id};return J([row]);}
    if(method==='GET'){assert.equal(u.searchParams.get('user_id'),'eq.'+uid);return J(row?[row]:[]);}
    if(method==='PATCH'){
     assert.equal(u.searchParams.get('user_id'),'eq.'+uid);patches.push(body);
     if(cfg.failCheckpoint===true&&!body.status&&!body.claimed_at)return J({},503);
     row={...row,...body};return J([row]);
    }
   }
   if(u.hostname==='open.tiktokapis.com'){
    if(u.pathname.endsWith('/creator_info/query/')){creatorCount++;return cfg.creatorError?J({error:{code:'spam_risk_too_many_posts'}},200):T(creator);}
    if(u.pathname.endsWith('/video/init/')){
      initCount++;assert.equal(row.external_post_id,'tt-init:'+id);assert.equal(body.source_info.source,'PULL_FROM_URL');mediaUrl=body.source_info.video_url;postInfo=body.post_info;
      assert.match(mediaUrl,/^https:\/\/site\.example\.test\/api\/tiktok-media\/[-_\w]+\.[-_\w]+$/);
      if(cfg.lostInit)throw new Error('lost response');
      return T({publish_id: u.pathname.includes('/inbox/')?'v_inbox_url~v2.123':'v_pub_url~v2.123'});
    }
    if(u.pathname.endsWith('/status/fetch/')){
      checkCount++;assert.match(body.publish_id,/^v_(pub|inbox)_/);return T((cfg.states||[{status:'PROCESSING_DOWNLOAD'}])[Math.min(checkCount-1,(cfg.states||[0]).length-1)]);
    }
   }
   assert.fail('unexpected request '+u.pathname);
  };
  await run(async(body,auth=true,customEnv=env)=>{const r=await social(req(body,auth,customEnv));return {status:r.status,...await r.json()};},current);
 }finally{globalThis.fetch=original;}
}
test('TikTok creator returns actual options, not credentials',()=>scenario({},async(run,s)=>{
 const d=await run({action:'tiktok-creator'});assert.equal(d.status,200);assert.equal(d.creator.nickname,'Real Name');assert.deepEqual(d.creator.privacy,['FOLLOWER_OF_CREATOR','MUTUAL_FOLLOW_FRIENDS','SELF_ONLY']);assert.equal(d.creator.audited,false);assert.ok(!JSON.stringify(d).includes('fake-token'));assert.equal(s().initCount,0);
}));
for(const [name,options,cfg] of [
 ['missing consent',{...opts,consent:false},{}],['missing explicit privacy',{...opts,privacy:''},{}],['public on unaudited account',{...opts,privacy:'PUBLIC_TO_EVERYONE'},{privacy:['PUBLIC_TO_EVERYONE','SELF_ONLY']}],
 ['private post on public account before audit',opts,{privacy:['PUBLIC_TO_EVERYONE','SELF_ONLY']}],['stale identity',{...opts,accountId:'wrong'},{}],
 ['long video',{...opts,duration:301},{}],['disabled duet',{...opts,allowDuet:true},{}],['paid partnership private',{...opts,branded:true},{}],
 ['commercial switch without selection',{...opts,ownBrand:false},{}],['creator rejected',opts,{creatorError:true}]
])test('TikTok rejects '+name+' without posting',()=>scenario(cfg,async(run,s)=>{
 const d=await run(postBody(options));assert.ok(d.status>=400);assert.equal(s().initCount,0);assert.equal(s().row,null);
}));
test('Direct Post uses exact selected metadata and tracks status without duplicate upload',()=>scenario({states:[{status:'PROCESSING_DOWNLOAD'},{status:'PUBLISH_COMPLETE',publicaly_available_post_id:[123]}]},async(run,s)=>{
 const d=await run(postBody());assert.equal(d.status,200);assert.equal(d.results[0].status,'pending');assert.equal(s().row.external_post_id,'tt-post:v_pub_url~v2.123');
 assert.deepEqual(s().postInfo,{title:opts.title,privacy_level:'SELF_ONLY',disable_comment:true,disable_duet:true,disable_stitch:true,brand_organic_toggle:true,brand_content_toggle:false,is_aigc:true});
 const consult=await run({action:'tiktok-post-status',postId:id});
 assert.equal(consult.result.status,'published');assert.match(consult.result.error_message,/pública confirmada/);assert.equal(s().initCount,1);assert.equal(s().checkCount,2);
}));
test('draft uses inbox endpoint and is not marked published when merely delivered',()=>scenario({privacy:['PUBLIC_TO_EVERYONE','SELF_ONLY'],states:[{status:'SEND_TO_USER_INBOX'},{status:'PUBLISH_COMPLETE'}]},async(run,s)=>{
 const d=await run(postBody({...opts,mode:'draft'}));assert.equal(d.results[0].status,'pending');assert.match(d.results[0].message,/Rascunho enviado/);assert.equal(s().postInfo,undefined);
 const d2=await run({action:'tiktok-post-status',postId:id});assert.equal(d2.result.status,'published');assert.match(d2.result.error_message,/visibilidade pública ainda não confirmada/);assert.equal(s().initCount,1);
}));
test('legacy publish receipt can be reconciled without reinitializing',()=>scenario({row:{id,user_id:uid,platform:'tiktok',status:'published',external_post_id:'v_pub_file~v2-1.123'},states:[{status:'PUBLISH_COMPLETE'}]},async(run,s)=>{
 const d=await run({action:'tiktok-post-status',postId:id});assert.equal(d.result.status,'published');assert.match(d.result.error_message,/não confirmada/);assert.equal(s().initCount,0);
}));
test('checkpoint failure prevents provider initiation',()=>scenario({failCheckpoint:true},async(run,s)=>{
 const d=await run(postBody());assert.equal(d.results[0].status,'failed');assert.equal(s().initCount,0);
}));
test('lost init response records uncertainty and no automatic duplicate',()=>scenario({lostInit:true},async(run,s)=>{
 const d=await run(postBody());assert.equal(d.results[0].status,'failed');assert.match(s().row.external_post_id,/^tt-init:/);assert.equal(s().initCount,1);
 const consult=await run({action:'tiktok-post-status',postId:id});assert.equal(consult.status,409);assert.equal(s().initCount,1);
}));
test('signed media streams only for bound post; altered ticket is denied',()=>scenario({},async(run,s)=>{
 await run(postBody());const url=s().mediaUrl,ticket=url.split('/').at(-1);
 const r=await serveTiktokMedia({env,request:new Request(url),params:{ticket}});assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.deepEqual([...new Uint8Array(await r.arrayBuffer())],[1,2,3]);
 const invalid=(ticket[0]==='A'?'B':'A')+ticket.slice(1);
 const bad=await serveTiktokMedia({env,request:new Request(url),params:{ticket:invalid}});assert.equal(bad.status,404);assert.equal(s().downloads,1);
}));
test('status polling reports provider failure, not a second upload',()=>scenario({states:[{status:'FAILED',fail_reason:'video_format_check_failed'}]},async(run,s)=>{
 const d=await run(postBody());assert.equal(d.results[0].status,'failed');assert.match(d.results[0].message,/video_format_check_failed/);assert.equal(s().initCount,1);
}));
