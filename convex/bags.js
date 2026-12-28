import {mutationGeneric as mutation,internalMutationGeneric as internalMutation,internalActionGeneric as internalAction,makeFunctionReference as ref} from 'convex/server'
import {v} from 'convex/values'
const H=3600000
const defaults={enabled:true,reminders:true,first:24,second:72,heading:'Save your bag for later',button:'Email me my saved bag',subject:'Your saved bag at Peptides Skin',remind:'A reminder about your saved bag',last:'Your final saved bag reminder',intro:'Use the private link below to review your saved items.'}
function guard(key){if(!process.env.PS_PREVIEW_KEY||key!==process.env.PS_PREVIEW_KEY)throw Error('Server required')}
async function options(ctx){const row=await ctx.db.query('bagOptions').first();return {...defaults,...JSON.parse(row?.settings||'{}')}}
const byRef=(ctx,id)=>ctx.db.query('savedBags').withIndex('ref',q=>q.eq('ref',id)).unique()
const patch=(ctx,row,p)=>ctx.db.patch(row._id,{payload:JSON.stringify(p)})
export const admin=mutation({args:{key:v.string(),token:v.string(),body:v.string()},handler:async(ctx,{key,token,body})=>{
 guard(key)
 const user=await ctx.db.query('sessions').withIndex('token',q=>q.eq('digest',token)).unique()
 if(user?.owner!=='admin'||user.expires<=Date.now())return {error:'Sign in required.'}
 const d=JSON.parse(body)
 if(d.op==='save'){
  const out={}
  for(const [k,v] of Object.entries(defaults)){
   const val=d.settings?.[k]
   if(typeof v!==typeof val||typeof v==='string'&&(!val.trim()||val.length>140||/[<>\r\n]|https?:|www\./i.test(val)))return {error:'Check your text. Use plain text with no links, up to 140 characters.'}
   out[k]=val
  }
  if(!Number.isInteger(out.first)||!Number.isInteger(out.second)||out.first<1||out.first>=out.second||out.second>168)return {error:'Choose increasing whole hours from 1 to 168.'}
  const row=await ctx.db.query('bagOptions').first(),settings=JSON.stringify(out)
  if(row)await ctx.db.patch(row._id,{settings})
  else await ctx.db.insert('bagOptions',{settings})
 }
 if(d.op==='stop'){
  const id=ctx.db.normalizeId('savedBags',d.id)
  const row=id?await ctx.db.get(id):null
  if(row&&row.ref&&row.network)await patch(ctx,row,{...JSON.parse(row.payload),stopped:Date.now()})
 }
 const page=await ctx.db.query('savedBags').order('desc').paginate({numItems:50,cursor:d.cursor||null})
 return {settings:await options(ctx),cursor:page.isDone?null:page.continueCursor,rows:page.page.map(row=>{
  const {items,source,returned,requested,confirmed,stopped,states,hours}=JSON.parse(row.payload)
  return {id:row._id,email:row.email,time:row._creationTime,items,source,returned,requested,confirmed,stopped,states,hours}
 })}
}})
export const expire=internalMutation({args:{id:v.id('savedBags')},handler:async(ctx,{id})=>{if(await ctx.db.get(id))await ctx.db.delete(id)}})
export const dispatch=internalAction({args:{job:v.string()},handler:async(ctx,{job})=>{
 const r=await fetch('https://peptidesskin.com/api/saved-bag',{method:'POST',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({op:'due',job})})
 if(!r.ok)throw Error('Saved bag dispatch unavailable')
}})
export const processBag=mutation({args:{key:v.string(),body:v.string()},handler:async(ctx,{key,body})=>{
 guard(key)
 const d=JSON.parse(body),cfg=await options(ctx),now=Date.now()
 if(d.op==='config')return {enabled:cfg.enabled,reminders:cfg.reminders,heading:cfg.heading,button:cfg.button,first:cfg.first,second:cfg.second}
 if(d.op==='create'){
  if(!cfg.enabled)return {error:'Paused'}
  const recent=await ctx.db.query('savedBags').withIndex('email',q=>q.eq('email',d.email).gt('_creationTime',now-24*H)).order('desc').take(4)
  const net=await ctx.db.query('savedBags').withIndex('network',q=>q.eq('network',d.network).gt('_creationTime',now-H)).take(8)
  if(recent.length>=3||recent[0]?._creationTime>now-300000||net.length>=8)return {error:'Wait before requesting another link.'}
  const p={items:d.items,source:d.source,requested:!!d.requested&&cfg.reminders,hours:[0,cfg.first,cfg.second],states:['Sending','—','—'],jobs:d.jobs}
  const id=await ctx.db.insert('savedBags',{ref:d.ref,email:d.email,network:d.network,payload:JSON.stringify(p)})
  await ctx.scheduler.runAfter(30*24*H,ref('bags:expire'),{id})
  return {cfg,requested:p.requested,hours:p.hours}
 }
 const row=await byRef(ctx,d.ref)
 if(!row||now-row._creationTime>30*24*H)return {error:'Link expired or invalid.'}
 const p=JSON.parse(row.payload)
 if(d.op==='finish'){
  if(p.states[d.step]==='Sending')p.states[d.step]=d.ok?'Accepted':'Failed'
 }else if(d.op==='stop'){
  p.stopped=now
  const others=await ctx.db.query('savedBags').withIndex('email',q=>q.eq('email',row.email)).take(100)
  for(const other of others)if(other._id!==row._id)await patch(ctx,other,{...JSON.parse(other.payload),stopped:now})
 }else if(d.op==='open'){
  p.returned=p.returned||now
  await patch(ctx,row,p)
  return {items:p.items}
 }else if(d.op==='confirm'){
  if(!cfg.enabled||!cfg.reminders||p.stopped||p.returned||!p.requested)return {error:'Reminders are unavailable or already stopped.'}
  if(!p.confirmed){
   p.confirmed=now
   for(const i of [1,2]){
    p.states[i]='Scheduled'
    await ctx.scheduler.runAfter(p.hours[i]*H,ref('bags:dispatch'),{job:d.ref+'.'+i+'.'+p.jobs[i-1]})
   }
  }
 }else if(d.op==='due'){
  const i=d.step
  if(![1,2].includes(i)||!p.confirmed||p.jobs[i-1]!==d.nonce||p.states[i]!=='Scheduled'||now<p.confirmed+p.hours[i]*H)return {skip:true}
  if(!cfg.enabled||!cfg.reminders||p.returned||p.stopped||!d.active){
   p.states[i]='Skipped'
   await patch(ctx,row,p);return {skip:true}
  }
  p.states[i]='Sending'
  await patch(ctx,row,p)
  return {cfg,email:row.email,hours:p.hours}
 }else return {error:'Invalid request.'}
 await patch(ctx,row,p)
 return {ok:true}
}})
