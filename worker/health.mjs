import {readFile,stat} from 'node:fs/promises'
const path=process.env.NX_HEARTBEAT
try {
  const age=Date.now()-(await stat(path)).mtimeMs
  const state=await readFile(path,'utf8')
  // A job can legitimately run until its lease expires.
  const limit=state==='busy'?900000:state==='idle'?90000:0
  process.exitCode=age>=0 && age<limit ? 0 : 1
} catch { process.exitCode=1 }
