import {storeSku} from '../../server/seo.mjs'
import {variantPhoto} from '../../server/product-media.mjs'
import {verifyPayPalConnection,configuration,createCheckout,verifyPayment} from '../../server/payments.mjs'
import {mailState,verifyMail,checkTemplate} from '../../server/mail'
import {service,messages,testEmail} from '../../server/service'
import {openEditor} from '../../editor'
import { ConvexHttpClient } from 'convex/browser'
import { makeFunctionReference } from 'convex/server'
import {createHmac} from 'node:crypto'
import fs from 'node:fs'
import { randomBytes,createHash,scrypt,timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
const read=x=>fs.readFileSync(process.cwd()+'/'+x,'utf8').trim()
const hash=x=>createHash('sha256').update(x).digest('hex')
const salt=()=>randomBytes(20).toString('hex')
const crypt=async(p,s)=>Buffer.from(await promisify(scrypt)(p,s,64,{N:32768,r:8,p:3,maxmem:67108864})).toString('hex')
const equal=(x,y)=>timingSafeEqual(Buffer.from(hash(x)),Buffer.from(hash(y)))
const hits=new Map()
const fail=msg=>{throw new RangeError(msg)}
const text=(s,max=90)=>typeof s==='string'&&s.trim()&&s.length<=max?s.trim():fail('Please check the required fields.')
const emailOf=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(s,240))?s.trim().toLowerCase():fail('Enter a valid email.')
function addressOf(x,requirePhone=false){
 const a=JSON.parse(x||'{}')
 const zip=text(a.zip,10)
 if(!/^\d{5}(-\d{4})?$/.test(zip)||!/^[A-Za-z]{2}$/.test(text(a.state,2)))fail('Enter a US ZIP code and two-letter state.')
 const phone=a.phone==null?'':text(a.phone,25)
 if((requirePhone||phone)&&!/^(?:\+?1[ .-]?)?(?:\([0-9]{3}\)|[0-9]{3})[ .-]?[0-9]{3}[ .-]?[0-9]{4}$/.test(phone))fail('Enter a valid US phone number.')
 return JSON.stringify({...(phone?{phone}:{}),street:text(a.street,140),city:text(a.city),state:a.state.toUpperCase(),zip})
}
export const config={api:{bodyParser:{sizeLimit:'5mb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const host=req.headers.host
 const url=process.env.CONVEX_URL
 if(!url||!process.env.PS_PREVIEW_KEY||!process.env.PS_STAFF_CODE)return res.status(503).json({error:'Storefront preview only. Cloud checkout is not connected.'})
 if(!/^https:\/\/[a-z0-9-]+\.convex\.cloud$/.test(url)||req.method!=='POST'||req.headers.origin!=='https://'+host||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).json({error:'Invalid origin.'})
 try{
 const db=new ConvexHttpClient(url)
 const {action,...body}=req.body
 const staff=['coaInbox','savedBags','traffic','desk','ops','manage','admin','dashboard','status','inventory','adminLogout'].includes(action)
 const key=process.env.PS_PREVIEW_KEY
 const cookie=staff?'ps_staff':'ps_account'
 const token=hash(req.cookies[cookie]||'')
 const setCookie=(value,age)=>res.setHeader('Set-Cookie',cookie+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age)
 async function call(method,act,payload={}){
  const fn=method==='query'?'store:read':'store:write'
  return await db[method](makeFunctionReference(fn),{action:act,key,token,data:JSON.stringify(payload)})
 }
 if(action==='coaInbox'){
  if(req.cookies.ps_staff?.startsWith('limited-'))return res.status(403).json({error:'Admin access required.'})
  if(body.code){
   const out=await db.mutation(makeFunctionReference('coa:shipment'),{key,token,code:body.code,...(body.lines?{lines:body.lines,revision:body.revision}:{})})
   return res.status(out.error?400:200).json(out)
  }
  const result=await db.mutation(makeFunctionReference('coa:inbox'),{key,token,...(body.id?{id:body.id}:{})})
  if(result.error)return res.status(403).json(result)
  return res.json(result)
 }
 if(action==='savedBags'){
  if(req.cookies.ps_staff?.startsWith('limited-'))return res.status(403).json({error:'Admin access required.'})
  const result=await db.mutation(makeFunctionReference('bags:admin'),{key,token,body:JSON.stringify(body)})
  if(result.error)return res.status(400).json(result)
  if(body.op==='verify')await verifyMail()
  return res.json({...result,connected:mailState().configured})
 }
 if(action==='traffic'){
  if(req.cookies.ps_staff?.startsWith('limited-'))return res.status(403).json({error:'Admin access required.'})
  const result=await call('query','traffic',{start:body.start||'',end:body.end||'',detail:!!body.detail,paged:!!body.paged,cursor:body.cursor||null})
  return res.status(result.error?403:200).json(result)
 }
 if(action==='confirmPayment'){
  if(!/^[a-f0-9]{32}$/.test(body.ref||'')||process.env.PS_PAYMENT_ORIGIN!=='https://'+host)fail('Invalid payment reference.')
  const a=await call('query','paymentLookup',{ref:body.ref})
  if(!a)fail('Payment not found.')
  if(a.code)return res.json({code:a.code,total:a.total})
  const transaction=await verifyPayment(a,a.provider==='paypal'&&a.id===body.paypalToken)
  if(!transaction)fail('Payment has not been confirmed. Check your payment account before retrying.')
  const result=await call('mutation','settlePayment',{ref:a.ref,id:a.id,transaction})
  if(!result.code)fail('Payment needs review. Please contact support.')
  return res.json(result)
 }
 const ops=await openEditor(db,key,token,action,body,staff&&req.cookies.ps_staff?.startsWith('limited-'))
 const pages=()=>({...JSON.parse(read('data/pages.json')),...ops.state().pages})
function stockList(){
 const stock=JSON.parse(read('data/stock.json'))
 return Object.values(pages()).filter(p=>p.kind==='product').flatMap(p=>p.variants.map(x=>({id:x.id,path:p.path,name:x.name,image:x.image,label:p.label,price:Math.round(Number(x.price)*100),initial:stock[x.id]?.initial??x.initial,sku:storeSku(p.path,x,stock)})))
}

 const send=async out=>{
  if(!out.error)await ops.flush()
  return res.status(out.error?out.error==='Sign in required.'?401:400:200).json(out)
 }

 if(action==='desk'){
  if(req.cookies.ps_staff?.startsWith('limited-'))return await send({error:'Sign in required.'})
  const r=await call('query','dashboard')
  if(r.error)return await send(r)
  const svc=await service(db,key,token)
  const {box}=svc
  const ready=(await call('query','capabilities')).service===1
  if(body.op==='verifyMail')return await send(await verifyMail())
  if(body.op==='template')return await send(await checkTemplate())
  if(body.op==='moderate'){
   const review=box.reviews.find(x=>x.id===body.id)
   if(!review||!['Pending','Approved','Rejected'].includes(body.status))fail('Review unavailable.')
   review.status=body.status;await svc.save();return await send({ok:true})
  }
  if(body.op==='amend'){
   if(!ready)fail('Order changes require a Convex update.')
   const catalog=stockList(),used=new Set()
   if(!Array.isArray(body.items)||!body.items.length||body.items.length>50)fail('Check items.')
   const items=body.items.map(({id,qty})=>{
    const x=catalog.find(v=>v.id===id)
    if(!x||used.has(id)||!Number.isSafeInteger(qty)||qty<1||qty>99)fail('Check item and quantity.')
    used.add(id)
    const {sku,...item}=x
    return {...item,qty}
   })
   return await send(await call('mutation','amend',{items,version:body.version,name:text(body.name),code:text(body.code),address:addressOf(JSON.stringify(body))}))
  }
  const payments=ops.state().payments
  const mail=[...box.mail.filter(m=>!m.link.includes('#')||m.time>Date.now()-900000),...r.orders.flatMap(o=>messages(o,payments[o.code]))].sort((a,b)=>b.time-a.time)
  const days=Object.entries(box.days).sort().reverse().map(([day,x])=>({day,visit:x.visit.length,checkout:x.checkout.length,purchase:x.purchase.length}))
  return await send({ready,delivery:mailState(),mail,reviews:box.reviews,days})
 }
 if(action==='activity'){
  if(!['visit','checkout'].includes(body.type))fail('Invalid event.')
  return await send(await (await service(db,key,token)).visit(body.type,body.id))
 }
 if(action==='review'){
  const r=await call('query','account')
  return await send(await (await service(db,key,token)).review(r.user,r.orders,body))
 }
 if(action==='changePassword'){
  const {user}=await call('query','account')
  if(!user)return await send({error:'Sign in required.'})
  const {current,password}=body
  if(typeof current!=='string'||current.length>128||typeof password!=='string'||password.length<10||password.length>128)fail('Use 10–128 characters.')
  const previous=await call('query','password',{email:user.email})
  const [oldSalt,digest]=previous.split(':')
  if(!digest||!equal(await crypt(current,oldSalt),digest))fail('Incorrect current password.')
  if(current===password)fail('Choose a different password.')
  const s=salt()
  const out=await call('mutation','credential',{email:user.email,previous,password:s+':'+await crypt(password,s)})
  if(!out.error)setCookie('',0)
  return await send(out)
 }
 if(action==='access'||action==='signup'){
  const email=emailOf(body.email)
  const exists=await call('query','password',{email})
  if((testEmail(email)||mailState().active)&&exists&&!(await call('query','capabilities')).service)fail('Password resets await the store database update. Activation is available.')
  return await send(await (await service(db,key,token)).request(email,exists,action==='signup'?text(body.name):''))
 }
 if(action==='redeem'){
  const p=body.password
  if(typeof p!=='string'||p.length<10||p.length>128)fail('Use 10–128 characters.')
  const s=salt()
  return await send(await (await service(db,key,token)).redeem(text(body.code),s+':'+await crypt(p,s),call))
 }
 if(['admin','register','login'].includes(action)){
   let value=salt(),data={digest:hash(value)}
   const id=staff?'staff':emailOf(body.email)
   let tries=(hits.get(id)||[]).filter(t=>Date.now()-t<60000)
   if(tries.length>=8)return res.status(429).json({error:'Please wait one minute before retrying.'})
   hits.set(id,[...tries,Date.now()])
   const p=body.password
   if(typeof p!=='string'||p.length>128||p.length<10)fail('Use a password of 10 to 128 characters.')
   if(staff){if(!equal(process.env.PS_STAFF_CODE,p)){
     value='limited-'+value;data.digest=hash(value)
     if(!ops.staffLogin(p,data.digest))fail('Incorrect staff access code.')
    }}
   else{
    data.email=id
    if(action==='register'){
     if(!testEmail(id))fail('Use an @example.test email in this protected preview.')
     if(await (await service(db,key,token)).available(id))fail('Use Activate or reset for an existing contact.')
     const s=salt();data.name=text(body.name);data.password=s+':'+await crypt(p,s)
    }else{
     const valueHash=await call('query','password',{email:id});const [s,digest]=valueHash.split(':');data.checked=valueHash
     if(!equal(await crypt(p,s||salt()),digest||''))fail('Incorrect email or password.')
    }
   }
   const out=await call('mutation',action,data)
   if(!out.error){hits.delete(id);setCookie(value,28800)}
   return await send(out)
 }
 if(action==='adminLogout')ops.logout(token)
 if(['adminLogout','logout'].includes(action)){const r=await call('mutation','logout');setCookie('',0);return await send(r)}
 if(action==='account'){
  const r=await call('query',action)
  const payments=ops.state().payments
  r.emailEnabled=mailState().active
  for(const order of r.orders||[])order.ledger=order.receipt?{paid:order.total,refunded:0,history:[]}:payments[order.code]||null
  return await send(r)
 }
 const limited=staff&&req.cookies.ps_staff?.startsWith('limited-')
 const role=limited?ops.role(token):'Owner'
 if(limited&&(!role||!(action==='dashboard'||action==='inventory'&&role==='Inventory')))return await send({error:'Sign in required.'})
 if(action==='ops'){
  const r=await call('query','dashboard')
  if(r.error)return await send(r)
  if(body.op==='archive')return res.status(403).json({error:'Customer archive is offline.'})
  if(body.op==='restore'){
   if(!Object.hasOwn(JSON.parse(read('data/pages.json')),body.id))fail('This item has no original snapshot.')
   return await send(ops.restore(body.id))
  }
  if(body.op==='discardMedia')return await send(await ops.discardMedia(text(body.id)))
  if(body.op==='page'&&body.create&&Object.hasOwn(JSON.parse(read('data/redirects.json')),body.id))fail('This URL already redirects to another page.')
  if(body.op==='read'){
   const page=pages()[body.id]
   if(!page?.kind)fail('Unknown page.')
   return await send({page:{...page,revision:ops.revision(body.id),original:Object.hasOwn(JSON.parse(read("data/pages.json")),body.id)}})
  }
  if(body.op==='upload'){
   const sharp=(await import('sharp')).default
   if(typeof body.data!=='string'||body.data.length>4400000)fail('Select an image smaller than 3 MB.')
   const buf=Buffer.from(body.data,'base64')
   const image=sharp(buf,{limitInputPixels:24000000})
   let result
   try{
    if(!['jpeg','png','webp','heif'].includes((await image.metadata()).format))fail('Invalid format.')
    result=body.article===true
     ?await image.rotate().resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).avif({quality:44,effort:4}).toBuffer()
     :await image.rotate().resize({width:2000,height:2000,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toBuffer()
   }catch{fail('Choose a PNG, JPEG, AVIF or WebP under 24 megapixels.')}
   return await send(await ops.upload(result,body.article===true))
  }
  return await send(ops.update(body,{...r,catalog:stockList()},pages()))
 }
 const settings=ops.settings
 if(action==='manage'){
  const session=await call('query','dashboard')
  if(session.error)return await send(session)
  const config=settings(),kind=body.kind,id=text(body.id,512)
  if(kind==='paypalCheck'||kind==='paypalContact'){
   if(role!=='Owner'||id!=='paypal')fail('Owner access required.')
   if(kind==='paypalCheck')return await send({verified:await verifyPayPalConnection()})
   config.paypalContact=emailOf(body.email)
  }else if(kind==='gateway'){
   const gateway=configuration(config,host).find(x=>x.id===id)
   if(!gateway||role!=='Owner'||typeof body.enabled!=='boolean')fail('Invalid payment settings.')
   if(body.enabled&&(gateway.missing.length||body.approved!==true))fail('Configure credentials and confirm eligibility first.')
   if(id==='paypal'&&body.enabled){
    if(!config.paypalContact)fail('Save your PayPal Business email first.')
    await verifyPayPalConnection()
   }
   config.gateways={...config.gateways,[id]:body.enabled}
  }else if(kind==='codes'){
   if(!/^[A-Z0-9_-]{3,30}$/.test(id)||id==='PREVIEW6')fail('Choose a different code.')
   if(body.remove===true)delete config.codes[id]
   else if(Number.isInteger(body.rate)&&body.rate>0&&body.rate<=100)config.codes[id]=body.rate/100
   else fail('Enter a percentage from 1 to 100.')
  }else if(kind==='seo'&&Object.hasOwn(pages(),id)){
   if(body.remove===true)delete config.seo[id]
   else config.seo[id]={seo:text(body.seo,180),desc:text(body.desc,500)}
  }else if(kind==='notes'&&session.orders.some(x=>x.code===id)){
   if(body.remove===true)delete config.notes[id]
   else config.notes[id]=text(body.note,1000)
  }else fail('Invalid record.')
  ops.write('management',config)
  return await send({ok:true})
 }
 if(action==='dashboard'){
  const r=await call('query',action)
  if(!r.error){
   r.role=role
   if(limited){
    r.catalog=stockList().map(x=>({...x,qty:r.stock.find(s=>s.variant===x.id)?.qty??x.initial}))
    return await send({role,catalog:r.catalog})
   }
   r.ops=ops.summary()
   r.settings=settings()
   r.gateways=configuration(r.settings,host)
   for(const o of r.orders)if(o.receipt)r.ops.payments[o.code]={...r.ops.payments[o.code],paid:o.total,refunded:0,history:[{time:o._creationTime,op:o.receipt.provider,amount:o.total}]}
   r.pages=Object.values(pages()).map(({path,kind,title,seo,desc})=>({path,kind,title,seo,desc,...r.settings.seo[path]}))
   r.catalog=stockList().map(x=>({...x,qty:r.stock.find(s=>s.variant===x.id)?.qty??x.initial}))
  }
  return await send(r)
 }
 if(action==='profile')return await send(await call('mutation',action,{name:text(body.name),address:addressOf(body.address)}))
 if(action==='status'&&body.status==='Cancelled'){
  const p=ops.state().payments[body.code]
  if(p?.paid>p?.refunded)fail('Refund the test balance before cancelling.')
 }
 if(action==='status')return await send(await call('mutation',action,{code:text(body.code),status:text(body.status)}))
 if(action==='inventory'){
  if(!Number.isSafeInteger(body.qty)||body.qty<0||body.qty>100000||!stockList().some(x=>x.id===body.id))fail('Invalid stock level.')
  return await send(await call('mutation',action,{id:body.id,qty:body.qty}))
 }
 if(action==='quote'||action==='place'||action==='declare'){
  if(!Array.isArray(body.items)||!body.items.length||body.items.length>50)fail('Check your bag and try again.')
  const catalog=stockList(),seen=new Set()
  const items=body.items.map(({id,qty})=>{
   const line=catalog.find(x=>x.id===id)
   if(!line||!Number.isInteger(qty)||qty<1||qty>99||seen.has(id))fail('Invalid item or quantity.')
   seen.add(id);const {sku,...rest}=line;return {...rest,qty}
  })
  const policy=JSON.parse(read('data/declaration.json'))
  const proof=(purpose,email,expires)=>createHmac('sha256',key).update(JSON.stringify([purpose,email,expires,policy.statement,items.map(x=>[x.id,x.qty])])).digest('hex')
  if(action==='declare'){
   const email=emailOf(body.email),purpose=body.purpose,expires=Date.now()+1800000
   if(body.agree!==true||!policy.choices.includes(purpose))fail('Complete the research declaration.')
   return await send({purpose,email,expires,proof:proof(purpose,email,expires)})
  }
  const dec=body.declaration||{}
  if(action==='place'&&(!policy.choices.includes(dec.purpose)||!Number.isSafeInteger(dec.expires)||dec.expires<Date.now()||typeof dec.proof!=='string'||!equal(dec.proof,proof(dec.purpose,dec.email,dec.expires))))fail('Return to the bag and confirm the intended use again.')
  const delivery=body.delivery==='Standard'?'Standard':'Economy'
  const shipping=delivery==='Standard'?1899:999
  const subtotal=items.reduce((s,x)=>s+x.price*x.qty,0)
  const code=typeof body.code==='string'?body.code.trim().toUpperCase():''

  const rate=Object.hasOwn(settings().codes,code)?settings().codes[code]:undefined
  if(code&&!(typeof rate==='number'&&rate>0&&rate<=1))fail('Unknown discount code. Try another code or remove it in your bag.')
  const discount=code?Math.round(subtotal*rate):0,total=subtotal-discount+shipping
  if(action==='quote'&&body.cartRef&&typeof body.cartRef==='string')ops.cart(body.cartRef,items,total)
  const gateways=configuration(settings(),host).filter(x=>x.active).map(x=>x.id)
  if(action==='quote'){
   const docs=pages()
   const media=JSON.parse(read('data/product-images.json'))
   return await send({items:items.map(({initial,...x})=>({...x,image:variantPhoto(x.path,x,media)?.small.url||x.image,title:docs[x.path]?.title})),shipping,delivery,total,discount,gateways})
  }
  if(!gateways.includes(body.provider))fail('This payment method is not available.')
  if(!Number.isSafeInteger(total)||total<50||body.expectedTotal!==total)fail('Your total changed. Reload checkout.')
  if(typeof body.reference!=='string'||!/^[a-f0-9-]{36}$/.test(body.reference))fail('Reload checkout.')
  const account=await call('query','account')
  if(account.error)fail('Check your account and try again.')
  const email=account.user?.email||emailOf(body.email)
  const order={cartRef:body.reference,delivery,shipping,total,discount,declaration:JSON.stringify({purpose:dec.purpose,email:dec.email,statement:policy.statement,confirmedAt:dec.expires-1800000}),items,email,name:text(body.name),address:addressOf(body.address,true),save:body.save===true}
  const provider=body.provider
  const ref=createHmac('sha256',key).update(JSON.stringify([body.reference,provider,order,account.user?.email])).digest('hex').slice(0,32)
  const old=await call('query','paymentLookup',{ref})
  if(old?.code)fail('This order is already paid.')
  if(old?.url)return res.json({url:old.url})
  const session=await createCheckout(provider,ref,order)
  const placed=await call('mutation','preparePayment',{ref,provider,order,...session})
  return await send(placed)
 }
 return res.status(400).json({error:'Unknown action.'})
 }catch(e){
 if(e instanceof RangeError)return res.status(400).json({error:e.message})
 return res.status(503).json({error:'Service unavailable. Check the connection and retry.'})
 }
}
