import {mutationGeneric as mutation,queryGeneric as query} from 'convex/server'
import {v} from 'convex/values'
export const ready=query({args:{key:v.string()},handler:async(ctx,{key})=>{
 if(!key||key!==process.env.PS_PREVIEW_KEY)throw Error('Server required')
 await ctx.db.query('coaRequests').first()
 return true
}})
const bySale=(ctx,sale)=>ctx.db.query('shipmentLots').withIndex('sale',q=>q.eq('sale',sale)).unique()
async function admin(ctx,token){
 const user=await ctx.db.query('sessions').withIndex('token',q=>q.eq('digest',token)).unique()
 return user?.owner==='admin'&&user.expires>Date.now()
}
async function identify(ctx,r){
 const m=/^#?(?:PS-)?([0-9]{4,16})$/i.exec(r.order.trim())
 if(!m)return null
 const sale=await ctx.db.query('sales').withIndex('code',q=>q.eq('code','PS-'+m[1])).unique()
 if(!sale||sale.email.trim().toLowerCase()!==r.email.trim().toLowerCase()||
    !sale.items.some(i=>i.id===r.variant)||r.sale&&r.sale!==sale._id)return null
 return sale
}
async function match(ctx,r){
 if(!r.order.trim())return {reason:'General inquiry. Confirm product and lot before sharing a report. Do not disclose order details.'}
 const sale=await identify(ctx,r)
 if(!sale)return {reason:'Order, email or selected format not matched. Check original records.'}
 if(sale.status!=='Fulfilled')return {reason:'Order not fulfilled. Do not release a report.'}
 const record=await bySale(ctx,sale._id)
 const lots=record?.lines.find(x=>x.variant===r.variant)?.lots||[]
 if(!lots.length)return {reason:'Record the shipped lot in the order first.'}
 const reported=r.lot.trim().toUpperCase()
 if(reported&&!lots.includes(reported))return {reason:'Reported lot does not match the shipment.'}
 if(!reported&&lots.length!==1)return {reason:'Multiple lots shipped. Confirm the vial lot first.'}
 return {code:sale.code,email:sale.email,lot:reported||lots[0]}
}
export const shipment=mutation({args:{key:v.string(),token:v.string(),code:v.string(),revision:v.optional(v.number()),lines:v.optional(v.array(v.object({variant:v.string(),lots:v.array(v.string())})))},handler:async(ctx,{key,token,code,lines,revision})=>{
 if(!key||key!==process.env.PS_PREVIEW_KEY||!await admin(ctx,token))return {error:'Admin sign-in required.'}
 const sale=await ctx.db.query('sales').withIndex('code',q=>q.eq('code',code)).unique()
 if(!sale||sale.status!=='Fulfilled')return {error:'Only fulfilled orders have shipped lots.'}
 const old=await bySale(ctx,sale._id)
 if(!lines)return {lines:old?.lines||[],revision:old?.revision||0}
 if(revision!==(old?.revision||0))return {error:'Shipment changed. Reopen the order.'}
 const ids=new Set(sale.items.map(i=>i.id))
 if(lines.length!==ids.size)return {error:'Check all order lines.'}
 const clean=[]
 for(const line of lines){
  const lots=[...new Set(line.lots.map(l=>l.trim().toUpperCase()))]
  if(!ids.delete(line.variant)||!lots.length||lots.length>100||lots.some(l=>!/^[A-Z0-9][A-Z0-9._\/-]{0,63}$/.test(l)))return {error:'Enter the actual lot codes for every item, separated by commas.'}
  clean.push({variant:line.variant,lots})
 }
 const record={sale:sale._id,lines:clean,revision:revision+1}
 if(old)await ctx.db.patch(old._id,record)
 else await ctx.db.insert('shipmentLots',record)
 return {lines:clean,revision:revision+1}
}})
export const enqueue=mutation({args:{key:v.string(),network:v.string(),address:v.string(),request:v.object({email:v.string(),order:v.string(),lot:v.string(),product:v.string(),format:v.string(),variant:v.string()})},handler:async(ctx,{key,network,address,request})=>{
 if(!key||key!==process.env.PS_PREVIEW_KEY)throw Error('Server required')
 const now=Date.now(),hour=3600000
 const row=await ctx.db.query('coaLimits').first()
 const recent=(row?.hits||[]).filter(h=>h.at>now-hour)
 if(recent.length>=100||recent.filter(h=>h.network===network).length>=10||recent.filter(h=>h.address===address).length>=4)return false
 const hits=[...recent,{network,address,at:now}]
 if(row)await ctx.db.patch(row._id,{hits})
 else await ctx.db.insert('coaLimits',{hits})
 const sale=await identify(ctx,request)
 await ctx.db.insert('coaRequests',{...request,...(sale?{sale:sale._id}:{}),done:false})
 return true
}})
export const inbox=mutation({args:{key:v.string(),token:v.string(),id:v.optional(v.id('coaRequests'))},handler:async(ctx,{key,token,id})=>{
 if(!key||key!==process.env.PS_PREVIEW_KEY)throw Error('Server required')
 const user=await ctx.db.query('sessions').withIndex('token',q=>q.eq('digest',token)).unique()
 if(user?.owner!=='admin'||user.expires<=Date.now())return {error:'Admin sign-in required.'}
 if(id)await ctx.db.patch(id,{done:true})
 const rows=await ctx.db.query('coaRequests').withIndex('status',q=>q.eq('done',false)).take(51)
 return {rows:await Promise.all(rows.slice(0,50).map(async r=>({...r,match:await match(ctx,r)}))),more:rows.length>50}
}})
