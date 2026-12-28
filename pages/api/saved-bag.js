import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
import {randomBytes,createHmac} from 'node:crypto'
import fs from 'node:fs'
import {publicCatalog} from '../../server/catalog-host.mjs'
import {mailState,deliverSaved} from '../../server/mail'
import {bagMessage} from '../../server/bag-template'
import {channels} from '../../ui/traffic'
export const config={api:{bodyParser:{sizeLimit:'8kb'}}}
const origin='https://peptidesskin.com'
const random=()=>randomBytes(24).toString('hex')
function catalog(items){
 if(!Array.isArray(items)||!items.length||items.length>50)return null
 const pages=JSON.parse(fs.readFileSync('data/pages.json','utf8'))
 const variants=new Map()
 for(const p of Object.values(pages))if(p.kind==='product')for(const v of p.variants)variants.set(v.id,{id:v.id,name:v.name,price:v.price,image:v.image,path:p.path,label:p.label})
 const out=[]
 for(const item of items){
  const v=variants.get(item?.id)
  if(!v||!Number.isInteger(item.qty)||item.qty<1||item.qty>99)return null
  variants.delete(item.id)
  out.push({...v,qty:item.qty})
 }
 return out
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const {op,job,email,requested,source,token}=req.body||{}
 const key=process.env.PS_PREVIEW_KEY
 const reject=(error='Invalid request.',code=400)=>res.status(code).json({error})
 if(!key||!publicCatalog(req.headers.host)||req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||op!=='due'&&req.headers.origin!==origin)return reject('Unavailable',403)
 const active=mailState().configured
 const sign=x=>createHmac('sha256',key).update('saved-bag:'+x).digest('hex')
 try{
  if(op==='sample')return res.json({items:catalog([{id:'47076921049309',qty:1}])})
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  const call=d=>db.mutation(makeFunctionReference('bags:processBag'),{key,body:JSON.stringify(d)})
  if(op==='config')return res.json(active?await call({op}):{enabled:false})
  if(['open','confirm','stop'].includes(op)){
   const [ref,sig]=String(token).split('.')
   if(!/^[a-f0-9]{48}$/.test(ref)||sig!==sign(ref+op))return reject('Invalid link.')
   const out=await call({op,ref})
   if(out.error)return reject(out.error)
   if(op==='open'){
    const items=catalog(out.items)
    if(!items)return reject('These options are no longer available.')
    return res.json({items})
   }
   return res.json({ok:true})
  }
  let ref,step=0,result,to
  if(op==='create'){
   if(!active)return reject('Email is currently unavailable.',503)
   const items=catalog(req.body.items)
   if(!items||typeof email!=='string'||email.length>240||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email))return reject('Check your email address and bag.')
   ref=random();to=email.toLowerCase()
   const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0]
   result=await call({op,ref,email:to,items,source:channels.includes(source)?source:'Unknown',network:sign(ip+new Date().toISOString().slice(0,10)),requested:requested===true,jobs:[random(),random()]})
  }else if(op==='due'){
   if(typeof job!=='string'||!/^[a-f0-9]{48}\.[12]\.[a-f0-9]{48}$/.test(job))return reject()
   const parts=job.split('.')
   ref=parts[0];step=Number(parts[1])
   result=await call({op,ref,step,nonce:parts[2],active})
   if(result.skip||result.error)return res.status(204).end()
   to=result.email
  }else return reject()
  if(result.error)return reject(result.error,429)
  const link=action=>origin+'/cart?utm_source=email&utm_medium=email#bag-'+action+'='+ref+'.'+sign(ref+action)
  const message=bagMessage({...result,email:to,step,open:link('open'),confirm:link('confirm'),stop:link('stop')})
  const ok=await deliverSaved(message).catch(()=>false)
  await call({op:'finish',ref,step,ok})
  if(!ok)return reject('Email was not sent. Please try later.',503)
  return res.json({ok:true,requested:!!result.requested})
 }catch{return reject('Service unavailable. Try again later.',503)}
}
