import assert from 'node:assert/strict'
import {models,prices} from '../ops/prices.mjs'
let calls=0
global.fetch=async(url,opts)=>{
 assert.equal(new URL(url).origin,'https://api.fal.ai')
 assert.equal(new URL(url).pathname,'/v1/models/pricing')
 assert.equal(opts.method,'GET')
 assert.equal(opts.redirect,'manual')
 assert.equal(opts.headers.Authorization,calls++?'Key fixture':undefined)
 if(calls===1)return new Response(null,{status:401})
 return Response.json({prices:[{endpoint_id:new URL(url).searchParams.get('endpoint_id'),unit:'image',unit_price:0.1,currency:'USD',debug:'private'}]})
}
assert.deepEqual(await prices(''),{configured:false})
assert.deepEqual(await prices('fixture'),{pilot:null,control:401,status:models.map(()=>200),rates:models.map(id=>({id,unit:'image',price:.1}))})
assert.equal(calls,models.length+1)
console.log('OK catalog-only requests and response allowlist')
import {quote} from '../ops/pilot-quote.mjs'
const catalog=models.map((id,i)=>({id,unit:['processed megapixels','compute seconds','images','megapixels','seconds','seconds','1000 characters'][i],price:[.012,.000575,.15,.04,.14,.07,.1][i]}))
assert.equal(quote(catalog).usd,7.89)
assert.throws(()=>quote(catalog.slice(1)))
assert.throws(()=>quote(catalog.map(r=>({...r,unit:'unknown'}))))
console.log('OK premium plan, missing and incompatible rates')
