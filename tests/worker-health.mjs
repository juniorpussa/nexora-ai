import {mkdtemp,writeFile,utimes,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir=await mkdtemp(tmpdir()+'/nx-health-')
const path=dir+'/health'
async function check(state,seconds,expected){
  if(state){
    await writeFile(path,state)
    const time=Date.now()/1000-seconds
    await utimes(path,time,time)
  }
  const {status}=spawnSync(process.execPath,['worker/health.mjs'],{env:{NX_HEARTBEAT:path},timeout:10000})
  assert.equal(status,expected)
}
try{
  await check(null,0,1)
  await check('idle',5,0)
  await check('idle',100,1)
  await check('busy',500,0)
  await check('busy',910,1)
  await check('unknown',0,1)
  console.log('OK 6 verificações de saúde')
}finally{await rm(dir,{recursive:true,force:true})}
