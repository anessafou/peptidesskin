import {records,merge,envelope} from '../../server/archive'
import {createHash,createDecipheriv,hkdfSync} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference as ref} from 'convex/server'
import manifest from '../../server/shopify-snapshot.json'

const hash=x=>createHash('sha256').update(x).digest('hex')
const reject=res=>res.status(403).json({error:'Store owner access required.'})
export const config={api:{bodyParser:{sizeLimit:'256kb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0')
 res.setHeader('X-Content-Type-Options','nosniff')
 const session=req.cookies.ps_staff
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')||!session||session.startsWith('limited-'))return reject(res)
 const group=req.body?.group
 if(typeof group!=='string'||(group!=='orders'&&!Object.hasOwn(manifest.groups,group)))return reject(res)
 try{
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  const key=process.env.PS_PREVIEW_KEY
  const access=await db.query(ref('store:read'),{key,token:hash(session),action:'dashboard',data:'{}'})
  if(access.error||!Array.isArray(access.orders))return reject(res)
  return await office(db,key,hash(session),access,req.body,res)
 }catch(e){
  if(e instanceof RangeError)return res.status(400).json({error:e.message})
  return res.status(503).json({error:'Unable to access records. Reload and try again.'})
 }
}
import {randomUUID,randomBytes,createCipheriv} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import fs from 'node:fs'
import {openEditor} from '../../editor'

const invalid=m=>{throw new RangeError(m)}
const clean=(v='',max=160)=>typeof v==='string'&&v.length<=max?v.trim():invalid('Check field length.')
function customer(b,old,list){
 const email=clean(b.email,240).toLowerCase(),phone=clean(b.phone,35)
 if(!email&&!phone||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||phone&&!/^[+\d(). x-]{7,35}$/i.test(phone))invalid('Enter a valid email or phone number.')
 if(list.some(x=>x.id!==old?.id&&(email&&email!==old?.defaultEmailAddress?.emailAddress?.toLowerCase()&&x.defaultEmailAddress?.emailAddress?.toLowerCase()===email||phone&&phone!==old?.defaultPhoneNumber?.phoneNumber&&phone.replace(/\D/g,'')===x.defaultPhoneNumber?.phoneNumber?.replace(/\D/g,''))))invalid('This contact already exists.')
 const address={...old?.defaultAddress}
 for(const f of ['address1','address2','city','provinceCode','zip','countryCodeV2'])address[f]=clean(b[f])
 return {firstName:clean(b.firstName),lastName:clean(b.lastName),tags:clean(b.tags,500).split(',').map(t=>t.trim()).filter(Boolean),defaultAddress:address,
 defaultEmailAddress:email?(email===old?.defaultEmailAddress?.emailAddress?.toLowerCase()?old.defaultEmailAddress:{emailAddress:email,marketingState:'NOT_SUBSCRIBED'}):null,
 defaultPhoneNumber:phone?(phone===old?.defaultPhoneNumber?.phoneNumber?old.defaultPhoneNumber:{phoneNumber:phone}):null}
}
function basket(b,customers,catalog,group,old){
 const person=customers.find(x=>x.id===b.customerId)
 if(!person)invalid('Choose a customer.')
 const status=group==='orders'?'Draft':b.status
 if(!['Draft','Abandoned','Contacted','Recovered','Closed'].includes(status)||group==='abandoned'&&status==='Draft')invalid('Invalid status.')
 const result={customer:{id:person.id},status}
 if(group==='abandoned'&&old&&b.keep===true)return result
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>50)invalid('Choose up to 50 items.')
 const used=new Set(),nodes=b.items.map(({id,qty})=>{
  const x=catalog.find(x=>x.id===id)
  if(!x||used.has(id)||!Number.isInteger(qty)||qty<1||qty>99||!Number.isSafeInteger(x.price)||x.price<0)invalid('Check variants and quantities. Combine duplicate lines.')
  used.add(id)
  return {id,quantity:qty,title:x.label,variantTitle:x.name,price:x.price}
 })
 const shipping=group==='orders'?(b.delivery==='Standard'?1899:999):0
 const total=nodes.reduce((s,x)=>s+x.price*x.quantity,shipping)
 return {...result,shipping,delivery:shipping===1899?'Standard':'Economy',lineItems:{nodes},totalPriceSet:{shopMoney:{amount:(total/100).toFixed(2),currencyCode:'USD'}}}
}
async function office(db,key,token,access,body,res){
 const {group,op}=body
 const doc=(await db.query(ref('editor:read'),{key,groups:['ops']}))[0]
 const ops=JSON.parse(doc?.value||'{}'),state=envelope(key,ops.office,true)
 state.faq??={};state.facts??={}
 const counts=Object.fromEntries(Object.entries(manifest.groups).map(([k,x])=>[k,x.count]))
 for(const k of Object.keys(state))counts[k]=(counts[k]||0)+Object.keys(state[k]).filter(id=>id.startsWith('local-')).length
 const commit=async()=>{
  ops.office=envelope(key,state)
  const value=JSON.stringify(ops)
  if(Buffer.byteLength(value)>940000)invalid('Storage limit reached.')
  if(!await db.mutation(ref('editor:commit'),{key,token,changes:[{name:'ops',version:doc?.version||0,value}]}))invalid('Concurrent change. Reload before saving.')
 }

 const revision=doc?.version||0
 if(op&&body.revision!==revision)return res.status(409).json({error:'Changes detected. Refresh before saving.'})
 if(['faq','facts'].includes(group)){
  const rows=merge(await records(db,key,group),state[group])
  if(!op)return res.json({rows,date:manifest.date,counts,revision})
  const old=rows.find(x=>x.id===body.id)
  if(body.id&&!old)invalid('Record not found.')
  const id=old?.id||'local-'+randomUUID()
  if(op==='remove'&&old&&id.startsWith('local-'))delete state[group][id]
  else if(op==='save'){
   const title=clean(body.fields?.title,500),answer=clean(body.fields?.answer,16000)
   if(!title||!answer)invalid('Title and text are required.')
   const fields=group==='faq'?[{key:'question',value:title},{key:'answer',value:answer}]:[{key:'title',value:title},{key:'value_text',value:answer}]
   state[group][id]={id,fields,handle:old?.handle||id,updatedAt:new Date().toISOString(),modified:new Date().toISOString(),privateDraft:true}
  }else invalid('Invalid operation.')
  await commit();return res.json({ok:true,id})
 }

 const customers=merge(await records(db,key,'customers'),state.customers)
 if(group==='customers'&&op==='import'){
  if(!Array.isArray(body.fields)||!body.fields.length||body.fields.length>500)invalid('Choose 1–500 customer rows.')
  for(const b of body.fields){
   const id='local-'+randomUUID(),now=new Date().toISOString()
   const row={id,...customer(b,null,customers),note:clean(b.note,2000),createdAt:now,modified:now,numberOfOrders:0}
   customers.push(row);state.customers[id]=row
  }
  await commit();return res.json({ok:true})
 }
 const rows=group==='customers'?customers:merge(group==='orders'?[]:await records(db,key,group),state[group])
 const link=r=>customers.find(x=>x.id===r.customer?.id)
 if(group!=='customers')for(const r of rows){
  const c=link(r)
  if(c)r.contact={name:[c.firstName,c.lastName].filter(Boolean).join(' '),email:c.defaultEmailAddress?.emailAddress,phone:c.defaultPhoneNumber?.phoneNumber}
  const sale=group==='orders'&&access.orders.find(x=>x.reference===r.reference)
  if(sale){r.status=sale.status;r.code=sale.code}
 }
 if(!op)return res.json({date:manifest.date,rows,counts,revision:doc?.version||0,contacts:group==='customers'?[]:customers.map(c=>({id:c.id,label:[c.firstName,c.lastName,c.defaultEmailAddress?.emailAddress||c.defaultPhoneNumber?.phoneNumber||c.id].filter(Boolean).join(' ')}))})
 if(body.revision!==(doc?.version||0))return res.status(409).json({error:'A record changed. Reload before saving.'})
 const old=rows.find(x=>x.id===body.id),now=new Date().toISOString()
 if(body.id&&!old||old?.code)invalid('Missing or finalized record.')
 const id=old?.id||'local-'+randomUUID(),changes=state[group]
 if(op==='remove'&&old&&id.startsWith('local-')&&!old.locked){
  if(group==='customers'&&[...Object.values(state.orders),...Object.values(state.abandoned)].some(r=>r.customer.id===id))invalid('Contact has linked records.')
  delete changes[id];await commit();return res.json({ok:true})
 }
 if(group==='abandoned'&&op==='reminder'&&old){
  const c=link(old),address=c?.defaultEmailAddress
  if(!address?.emailAddress||address.marketingState!=='SUBSCRIBED'||old.completedAt||['Recovered','Closed'].includes(old.status))invalid('Requires an open checkout and subscribed email.')
  const {service}=await import('../../server/service')
  const s=await service(db,key,token)
  const template=ops.flow||{}
  s.mail(address.emailAddress,template.subject||'You left items in your cart',(template.body||'Your checkout was not completed. Please review your items before continuing.')+'\n\n'+old.lineItems.nodes.map(x=>x.quantity+' × '+x.title).join('\n'),'https://peptidesskin-store.vercel.app/collections/all','cart:'+id)
  await s.save()
  return res.json({ok:true,preview:true})
 }
 const editor=await openEditor(db,key,token,'dashboard',{},false)
 const pages={...JSON.parse(fs.readFileSync(process.cwd()+'/data/pages.json','utf8')),...editor.state().pages}
 const stock=JSON.parse(fs.readFileSync(process.cwd()+'/data/stock.json','utf8'))
 const catalog=Object.values(pages).filter(p=>p.kind==='product').flatMap(p=>p.variants.map(x=>({id:x.id,path:p.path,name:x.name,image:x.image||'',label:p.label,price:Math.round(Number(x.price)*100),initial:stock[x.id]?.initial??x.initial??0})))
 if(op==='submit'&&group==='orders'&&old&&body.confirm===true){
  const c=link(old),a=c?.defaultAddress
  if(!c?.defaultEmailAddress?.emailAddress||!a?.address1||!a.city||!/^\d{5}(-\d{4})?$/.test(a.zip)||!/^US$/i.test(a.countryCodeV2)||!/^\w{2}$/.test(a.provinceCode))invalid('A US address, state, ZIP and email are required.')
  const items=old.lineItems.nodes.map(x=>{
   const v=catalog.find(y=>y.id===x.id)
   if(!v||v.price!==x.price)invalid('Prices changed. Edit and save the draft again.')
   return {...v,qty:x.quantity}
  })
  const total=items.reduce((s,x)=>s+x.price*x.qty,old.shipping)
  changes[id].locked=true
  await commit()
  const result=await db.mutation(ref('store:write'),{key,token,action:'place',data:JSON.stringify({items,total,reference:old.reference,name:[c.firstName,c.lastName].join(' ').trim()||'Guest',email:c.defaultEmailAddress.emailAddress,address:JSON.stringify({street:[a.address1,a.address2].filter(Boolean).join(', '),city:a.city,state:a.provinceCode,zip:a.zip}),shipping:old.shipping,delivery:old.delivery,discount:0,declaration:JSON.stringify({purpose:'Staff preview only',statement:'Manual test order',confirmedAt:Date.now()})})})
  if(result.error){
   changes[id].locked=false
   await db.mutation(ref('editor:commit'),{key,token,changes:[{name:'ops',version:(doc?.version||0)+1,value:JSON.stringify({...ops,office:envelope(key,state)})}]})
   invalid(result.error)
  }
  return res.json(result)
 }
 if(op!=='save'||old?.locked)invalid('Invalid action.')
 const b=body.fields||{}
 const fields=group==='customers'?customer(b,old,customers):basket(b,customers,catalog,group,old)
 changes[id]={...(changes[id]||{}),...fields,id,note:clean(b.note,2000),modified:now,createdAt:old?.createdAt||now}
 if(group==='orders')changes[id].reference=old?.reference||randomUUID()
 if(group==='customers'&&!old)changes[id].numberOfOrders=0
 await commit()
 return res.json({ok:true,id})
}
