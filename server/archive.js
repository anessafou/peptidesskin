import {createHash,createCipheriv,createDecipheriv,hkdfSync,randomBytes} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {makeFunctionReference as ref} from 'convex/server'
import manifest from './shopify-snapshot.json'
const hash=x=>createHash('sha256').update(x).digest('hex')
export async function records(db,key,group){
 const meta=manifest.groups[group]
 const url=await db.query(ref('editor:media'),{key,id:meta.id})
 if(!url||!url.startsWith(process.env.CONVEX_URL+'/'))throw Error('Storage unavailable')
 const response=await fetch(url,{cache:'no-store',redirect:'error'})
 if(!response.ok)throw Error('Snapshot unavailable')
 const data=Buffer.from(await response.arrayBuffer())
 if(hash(data)!==meta.digest)throw Error('Snapshot mismatch')
 const aad=Buffer.from('shopify:v1:'+manifest.source+':'+manifest.date+':'+group)
 const derived=hkdfSync('sha256',Buffer.from(key),Buffer.from('ps-owner-archive'),aad,32)
 const cipher=createDecipheriv('aes-256-gcm',derived,data.subarray(0,12))
 cipher.setAAD(aad);cipher.setAuthTag(data.subarray(-16))
 const plain=gunzipSync(Buffer.concat([cipher.update(data.subarray(12,-16)),cipher.final()]))
 const rows=JSON.parse(plain.toString('utf8'))
 if(rows.length!==meta.count)throw Error('Incomplete snapshot')
 return rows
}
export function envelope(key,value,read=false){
 const k=hkdfSync('sha256',Buffer.from(key),Buffer.from('ps-office'),'changes:v1',32)
 if(read){
  if(!value)return {customers:{},orders:{},abandoned:{}}
  const b=Buffer.from(value,'base64'),c=createDecipheriv('aes-256-gcm',k,b.subarray(0,12))
  c.setAuthTag(b.subarray(-16))
  return JSON.parse(gunzipSync(Buffer.concat([c.update(b.subarray(12,-16)),c.final()])))
 }
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv)
 return Buffer.concat([iv,c.update(gzipSync(JSON.stringify(value))),c.final(),c.getAuthTag()]).toString('base64')
}
export function merge(base,updates){
 const byId=new Map(base.map(x=>[x.id,x]))
 for(const [id,row] of Object.entries(updates))byId.set(id,{...byId.get(id),...row})
 return [...byId.values()].sort((a,b)=>(b.modified||'').localeCompare(a.modified||''))
}
