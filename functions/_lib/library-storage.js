// Authorization is performed against the library row before issuing a capability URL.
export const PRIVATE_BUCKET = "nexora-private-media";
export const LEGACY_BUCKET = "nexora-social-media";
export const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const headers = env => ({apikey:env.SUPABASE_SERVICE_ROLE_KEY, Authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"Content-Type":"application/json"});
const base = env => new URL(env.SUPABASE_URL).origin;
export function ownedPath(uid,path) {
  const prefix = "library/"+uid+"/";
  return UUID_RX.test(uid) && typeof path === "string" && path.startsWith(prefix) && /^[a-f0-9]{64}\.(png|jpg|webp|mp4)$/.test(path.slice(prefix.length));
}
export function locator(env,bucket,path,mode="authenticated") {
  return base(env)+"/storage/v1/object/"+mode+"/"+bucket+"/"+path;
}
export function libraryRef(id) { return "nx-library:"+id; }
export function parseLibraryRef(ref) {
  const id = typeof ref==="string" && ref.startsWith("nx-library:") ? ref.slice(11) : "";
  return UUID_RX.test(id) ? id : null;
}
export function privateSignedInput(env, raw) {
  try { const u=new URL(raw); return u.origin===base(env) && (u.pathname.includes("/"+PRIVATE_BUCKET+"/") || u.pathname.includes("/"+LEGACY_BUCKET+"/library/")); } catch (_) { return false; }
}
function verifiedSigned(env,path,raw) {
  if (typeof raw!=="string") return null;
  try {
    const u=new URL(raw.startsWith("/object/sign/")?"/storage/v1"+raw:raw,base(env));
    if(u.origin!==base(env)||u.pathname!=="/storage/v1/object/sign/"+PRIVATE_BUCKET+"/"+path||!u.searchParams.get("token")) return null;
    return u.href;
  } catch (_) {return null;}
}
export async function signItems(env,uid,items,expiresIn=900) {
  const paths=[...new Set(items.filter(it=>it.storage_bucket===PRIVATE_BUCKET && ownedPath(uid,it.storage_path)).map(it=>it.storage_path))];
  const signed=new Map();
  if(paths.length) {
    const r=await fetch(base(env)+"/storage/v1/object/sign/"+PRIVATE_BUCKET,{method:"POST",headers:headers(env),body:JSON.stringify({paths,expiresIn})}).catch(()=>null);
    if(!r?.ok) throw new Error("Não foi possível liberar os arquivos privados.");
    const list=await r.json().catch(()=>null);
    if(!Array.isArray(list)) throw new Error("Resposta de armazenamento inválida.");
    for(const x of list) {
      if(!x || !paths.includes(x.path) || x.error) continue;
      const url=verifiedSigned(env,x.path,x.signedURL);
      if(url) signed.set(x.path,url);
    }
  }
  return items.map(it=>{
    // No externally supplied path can be signed. Legacy rows are not converted here.
    if(it.storage_bucket===PRIVATE_BUCKET) return {...it,file_url:signed.get(it.storage_path)||null};
    if(it.storage_bucket===LEGACY_BUCKET && ownedPath(uid,it.storage_path)) return {...it,file_url:locator(env,LEGACY_BUCKET,it.storage_path,"public")};
    return {...it,file_url:null};
  });
}
export async function getOwnedLibraryItem(env,uid,id) {
  if(!UUID_RX.test(uid)||!UUID_RX.test(id)) return null;
  const q="id=eq."+id+"&user_id=eq."+uid+"&select=id,media_type,storage_path,storage_bucket&limit=1";
  const r=await fetch(base(env)+"/rest/v1/user_media_library?"+q,{headers:headers(env)}).catch(()=>null);
  if(!r?.ok) throw new Error("Não foi possível consultar a biblioteca.");
  const rows=await r.json();
  const item=Array.isArray(rows)?rows[0]:null;
  if(!item||item.id!==id||!ownedPath(uid,item.storage_path)||![PRIVATE_BUCKET,LEGACY_BUCKET].includes(item.storage_bucket)) return null;
  return item;
}
