import {createHmac} from 'node:crypto'
import fs from 'node:fs'
import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
import {publicCatalog} from '../../server/catalog-host.mjs'
import {deliverSaved,mailState} from '../../server/mail'

export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const reject=status=>res.status(status).json({accepted:false})
 if(req.method!=='POST'||!publicCatalog(req.headers.host)||req.headers.origin!=='https://peptidesskin.com'||!req.headers['content-type']?.startsWith('application/json'))return reject(403)
 const key=process.env.PS_PREVIEW_KEY
 if(!key||!process.env.CONVEX_URL)return reject(503)
 if(req.body?.check===true){
  try{
   const db=new ConvexHttpClient(process.env.CONVEX_URL)
   return res.json({available:await db.query(makeFunctionReference('coa:ready'),{key})})
  }catch{return reject(503)}
 }
 const {email,order='',lot='',path,variant}=req.body||{}
 if(typeof email!=='string'||email.length>240||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email)||
 typeof order!=='string'||(order.trim()!==''&&!/^#?(?:PS-)?[0-9]{4,16}$/i.test(order.trim()))||![order,lot].every(x=>typeof x==='string'&&/^[a-zA-Z0-9# ._/-]{0,64}$/.test(x))||
 typeof path!=='string'||!/^\/products\/[a-z0-9-]+$/.test(path)||typeof variant!=='string')return reject(400)
 try{
  const product=JSON.parse(fs.readFileSync('data/pages.json','utf8'))[path]
  const format=product?.variants?.find(x=>String(x.id)===variant)
  if(!format)return reject(400)
  const ip=String(req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress||'unknown').split(',')[0]
  const hash=x=>createHmac('sha256',key).update('coa:'+x).digest('hex')
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  if(!await db.mutation(makeFunctionReference('coa:enqueue'),{key,network:hash(ip),address:hash(email.toLowerCase()),request:{email,order:order.trim(),lot:lot.trim(),product:product.title,format:format.name,variant}}))return reject(429)
  // The submitted address is unverified. Only the store receives this request.
  const text=[order.trim()?'Verify order, original email, product and shipped lot before release. Send only to the verified order email.':'General COA inquiry. Confirm the product and batch before sharing a report. Do not disclose customer or order details.','Order: '+(order.trim()||'Not provided'),'Submitted email: '+email,'Product: '+product.title,'Format: '+format.name,'Variant: '+variant,'Reported lot: '+(lot.trim()||'Not provided')].join('\n')
  if(mailState().configured)await deliverSaved({to:'peptidesskin@gmail.com',subject:'COA review request · '+product.title,text}).catch(()=>false)
  return res.json({accepted:true})
 }catch{return reject(503)}
}
export const config={api:{bodyParser:{sizeLimit:'3kb'}}}
