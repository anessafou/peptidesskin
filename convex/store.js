import {mutationGeneric as mutation,queryGeneric as query} from 'convex/server'
import {v} from 'convex/values'
const args={key:v.string(),token:v.string(),action:v.string(),data:v.string()}
const by=(ctx,table,index,field,value)=>ctx.db.query(table).withIndex(index,q=>q.eq(field,value)).unique()
const member=(ctx,email)=>by(ctx,'members','email','email',email)
const stock=(ctx,id)=>by(ctx,'stock','variant','variant',id)
async function auth(ctx,a){
 if(!process.env.PS_PREVIEW_KEY||a.key!==process.env.PS_PREVIEW_KEY)throw Error('Local server required')
 const session=await by(ctx,'sessions','token','digest',a.token)
 const owner=session&&session.expires>Date.now()?session.owner:''
 return {session,owner,admin:owner==='admin',user:owner&&owner!=='admin'?await member(ctx,owner):null,d:JSON.parse(a.data)}
}
const account=x=>({email:x.email,name:x.name,address:x.address,created:x._creationTime})
const deny={error:'Sign in required.'}
export const read=query({args,handler:async(ctx,a)=>{
 const {admin,user,owner,d}=await auth(ctx,a)
 if(a.action==='traffic'){
  if(!admin)return deny
  const today=new Date(Date.now()).toISOString().slice(0,10)
  const valid=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)
  const since=valid(d.start)?d.start:new Date(Date.now()-29*86400000).toISOString().slice(0,10)
  const end=valid(d.end)?d.end:today
  const source=d.detail?'trafficSegments':'traffic'
  const base=ctx.db.query(source).withIndex('day',q=>q.gte('day',since).lte('day',end))
  if(!d.paged){
   const rows=await base.take(30)
   return {today,days:rows.map(r=>({day:r.day,counts:JSON.parse(r.counts)}))}
  }
  const first=await ctx.db.query(source).withIndex('day').first()
  const result=await base.paginate({numItems:150,cursor:d.cursor||null})
  return {today,first:first?.day||'',cursor:result.isDone?null:result.continueCursor,rows:result.page.map(r=>d.detail?[r.day,r.segment,JSON.parse(r.stats)]:[r.day,JSON.parse(r.counts)])}
 }
 if(a.action==='paymentLookup'){
  const x=d.ref?await by(ctx,'paymentAttempts','ref','ref',d.ref):await ctx.db.query('paymentAttempts').withIndex('external',q=>q.eq('provider',d.provider).eq('id',d.id)).unique()
  return x?{ref:x.ref,provider:x.provider,id:x.id,total:x.total,url:x.url,code:x.code||''}:null
 }
 if(a.action==='capabilities')return {service:1}
 if(a.action==='password')return (await member(ctx,d.email))?.password||''
 if(a.action==='account')return user?{user:account(user),orders:await ctx.db.query('sales').withIndex('owner',q=>q.eq('owner',owner)).order('desc').take(200)}:{user:null,orders:[]}
 if(a.action==='dashboard'&&admin)return {orders:await ctx.db.query('sales').order('desc').take(500),customers:(await ctx.db.query('members').order('desc').take(500)).map(account),stock:await ctx.db.query('stock').take(200)}
 return deny
}})
async function change(ctx,id,qty){
 const rec=await stock(ctx,id)
 if(rec)await ctx.db.patch(rec._id,{qty});else await ctx.db.insert('stock',{variant:id,qty})
}
export const write=mutation({args,handler:async(ctx,a)=>{
 const {user,owner,session,admin,d}=await auth(ctx,a)
 if(['register','login','admin'].includes(a.action)){
  if(a.action==='login'&&d.checked&&(await member(ctx,d.email))?.password!==d.checked)return {error:'Sign in again.'}
  if(a.action==='register'){
   if(await member(ctx,d.email))return {error:'An account already exists. Sign in instead.'}
   await ctx.db.insert('members',{email:d.email,name:d.name,password:d.password,address:''})
   if(d.activation)return {ok:true}
  }
  if(session)await ctx.db.delete(session._id)
  await ctx.db.insert('sessions',{owner:a.action==='admin'?'admin':d.email,digest:d.digest,expires:Date.now()+8*3600000})
  return {ok:true}
 }
 if(a.action==='logout'){if(session)await ctx.db.delete(session._id);return {ok:true}}
 if(a.action==='profile'&&user){await ctx.db.patch(user._id,{name:d.name,address:d.address});return {ok:true}}
 if(a.action==='amend'&&admin){
  const o=await by(ctx,'sales','code','code',d.code)
  const ops=await by(ctx,'edits','name','name','ops')
  const ledger=JSON.parse(ops?.value||'{}').payments?.[d.code]
  if(!o||o.receipt||o.status!=='Unfulfilled'||(o.updated||0)!==d.version||ledger?.paid||o.discount)return {error:'Only current, uncaptured orders without discounts can be changed.'}
  const next=new Map(d.items.map(x=>[x.id,x]))
  const prev=new Map(o.items.map(x=>[x.id,x.qty]))
  const updates=[]
  for(const id of new Set([...next.keys(),...prev.keys()])){
   const qty=((await stock(ctx,id))?.qty??next.get(id)?.initial??0)+(prev.get(id)||0)-(next.get(id)?.qty||0)
   if(!Number.isSafeInteger(qty)||qty<0)return {error:'Not enough inventory.'}
   updates.push([id,qty])
  }
  for(const [id,qty] of updates)await change(ctx,id,qty)
  const total=d.items.reduce((s,x)=>s+x.price*x.qty,o.shipping)
  await ctx.db.patch(o._id,{name:d.name,address:d.address,items:d.items.map(({initial,...x})=>x),total,updated:Date.now()})
  return {ok:true}
 }
 if(a.action==='credential'){
  const u=await member(ctx,d.email)
  if(!u||u.password!==d.previous)return {error:'Request a new link.'}
  await ctx.db.patch(u._id,{password:d.password})
  for(const sess of await ctx.db.query('sessions').withIndex('owner',q=>q.eq('owner',d.email)).collect())await ctx.db.delete(sess._id)
  return {ok:true}
 }
 if(a.action==='inventory'&&admin){await change(ctx,d.id,d.qty);return {ok:true}}
 if(a.action==='preparePayment'){
  const previous=await by(ctx,'paymentAttempts','ref','ref',d.ref)
  if(previous)return previous.code?{error:'This payment was already processed.'}:{url:previous.url}
  for(const x of d.order.items){
   if(x.qty>((await stock(ctx,x.id))?.qty??x.initial))return {error:'Insufficient inventory. Review your cart.'}
  }
  await ctx.db.insert('paymentAttempts',{ref:d.ref,provider:d.provider,id:d.id,url:d.url,owner:user?owner:'',total:d.order.total,payload:JSON.stringify(d.order)})
  return {url:d.url}
 }
 if(a.action==='settlePayment'){
  const attempt=await by(ctx,'paymentAttempts','ref','ref',d.ref)
  if(!attempt||attempt.id!==d.id||!d.transaction)return deny
  if(attempt.code)return {code:attempt.code,total:attempt.total}
  const order=JSON.parse(attempt.payload)
  let hold=false
  for(const x of order.items){
   const remaining=(await stock(ctx,x.id))?.qty??x.initial
   if(x.qty>remaining)hold=true
   await change(ctx,x.id,Math.max(0,remaining-x.qty))
  }
  const last=await ctx.db.query('sales').order('desc').first()
  const code='PS-'+(last?Number(last.code.slice(3))+1:1001)
  const {save,items,cartRef,...sale}=order
  const carts=await by(ctx,'edits','name','name','carts')
  if(carts&&cartRef){
   const bag=JSON.parse(carts.value)
   if(bag[cartRef]){
    delete bag[cartRef]
    await ctx.db.patch(carts._id,{value:JSON.stringify(bag),version:carts.version+1})
   }
  }
  if(save&&attempt.owner){
   const m=await member(ctx,attempt.owner)
   if(m)await ctx.db.patch(m._id,{name:sale.name,address:sale.address})
  }
  await ctx.db.insert('sales',{...sale,owner:attempt.owner,reference:d.ref,code,status:hold?'Stock review':'Unfulfilled',receipt:{provider:attempt.provider,transaction:d.transaction},items:items.map(({initial,...line})=>line)})
  await ctx.db.patch(attempt._id,{code,payload:'',url:''})
  return {code,total:attempt.total}
 }
 if(a.action==='place'){
  const previous=await by(ctx,'sales','reference','reference',d.reference)
  if(previous)return previous.owner===(user?owner:'')&&previous.email===(user?.email||d.email)?{code:previous.code,total:previous.total}:deny
  const resolved=[]
  for(const x of d.items){
   const remaining=(await stock(ctx,x.id))?.qty??x.initial
   if(x.qty>remaining)return {error:x.label+' Â· Only '+remaining+' available for this variant.'}
   resolved.push([x.id,remaining-x.qty])
  }
  for(const [id,qty] of resolved)await change(ctx,id,qty)
  if(user&&d.save)await ctx.db.patch(user._id,{name:d.name,address:d.address})
  const last=await ctx.db.query('sales').order('desc').first()
  const code='PS-'+(last?Number(last.code.slice(3))+1:1001)
  await ctx.db.insert('sales',{code,declaration:d.declaration,discount:d.discount,owner:user?owner:'',name:d.name,email:user?.email||d.email,reference:d.reference,address:d.address,shipping:d.shipping,delivery:d.delivery,status:'Unfulfilled',total:d.total,items:d.items.map(({initial,...line})=>line)})
  return {code,total:d.total}
 }
 if(a.action==='status'&&admin){
  const sale=await by(ctx,'sales','code','code',d.code)
  if(!sale||(sale.receipt&&d.status==='Cancelled')||sale.status!=='Unfulfilled'||!['Fulfilled','Cancelled'].includes(d.status))return {error:'Order status has changed. Refresh first.'}
  if(d.status==='Cancelled')for(const x of sale.items)await change(ctx,x.id,(await stock(ctx,x.id)).qty+x.qty)
  await ctx.db.patch(sale._id,{status:d.status});return {ok:true}
 }
 return deny
}})
export const countTraffic=mutation({args:{key:v.string(),source:v.string(),country:v.string(),detail:v.optional(v.string())},handler:async(ctx,a)=>{
 if(!process.env.PS_PREVIEW_KEY||a.key!==process.env.PS_PREVIEW_KEY)throw Error('Server required')
 const day=new Date(Date.now()).toISOString().slice(0,10)
 if(a.detail){
  const {medium,device,page,entry,visit,more,stage,units,firstAdd,eligible,startHour}=JSON.parse(a.detail)
  const hour=units&&Number.isInteger(startHour)&&startHour>=0&&startHour<24?startHour:new Date(Date.now()).getUTCHours()
  const segment=JSON.stringify([a.source,a.country,medium,device,entry,hour])
  const prev=await ctx.db.query('trafficSegments').withIndex('day',q=>q.eq('day',day).eq('segment',segment)).unique()
  const data=JSON.parse(prev?.stats||'{"visits":0,"more":0,"pages":{}}')
  data.trackedPages=data.trackedPages||{}
  data.trackedPages[page]=true
  data.eligible=(data.eligible||0)+(visit?1:0)
  data.addVisits=(data.addVisits||0)+(units&&firstAdd&&eligible?1:0)
  data.adds=data.adds||0
  data.units=data.units||0
  if(units){
   data.saved=data.saved||{}
   data.saved[page]=(data.saved[page]||0)+1
   data.adds++
   data.units+=units
  }else data.pages[page]=(data.pages[page]||0)+1
  if(visit)data.visits++
  if(more)data.more++
  if(stage)data[stage]=(data[stage]||0)+1
  const stats=JSON.stringify(data)
  if(prev)await ctx.db.patch(prev._id,{stats})
  else await ctx.db.insert('trafficSegments',{day,segment,stats})
  if(!visit)return
 }
 const row=await by(ctx,'traffic','day','day',day)
 const totals=JSON.parse(row?.counts||'{}')
 const pair=a.source+'|'+a.country
 totals[pair]=(totals[pair]||0)+1
 const counts=JSON.stringify(totals)
 if(row)await ctx.db.patch(row._id,{counts})
 else await ctx.db.insert('traffic',{day,counts})
}})
