import assert from 'node:assert/strict'
import {configuration,verifyPayment,eventId,createCheckout} from './server/payments.mjs'
import {write} from './convex/store.js'
import {createHmac} from 'node:crypto'
const host='store.example',config={gateways:{paypal:true,stripe:true}}
for(const key of ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','PAYPAL_CLIENT_ID','PAYPAL_CLIENT_SECRET','PAYPAL_WEBHOOK_ID','PS_PAYMENT_ORIGIN'])delete process.env[key]
assert.ok(configuration(config,host).every(x=>!x.active))
Object.assign(process.env,{PS_PAYMENT_ORIGIN:'https://'+host,STRIPE_SECRET_KEY:'sk_live_fixture',STRIPE_WEBHOOK_SECRET:'whsec_fixture',PAYPAL_CLIENT_ID:'fake',PAYPAL_CLIENT_SECRET:'fake',PAYPAL_WEBHOOK_ID:'fake',PS_PREVIEW_KEY:'fixture'})
assert.ok(configuration(config,host).every(x=>x.active))
assert.ok(configuration(config,'wrong.example').every(x=>!x.active))
assert.ok(configuration({},host).every(x=>!x.active))
const ref='a'.repeat(32),total=1234,id='external',order={items:[{id:'x',qty:1,initial:2,name:'item',label:'sample'}],address:'{}',total}
const s={id,url:'https://checkout.stripe.com/c/pay',client_reference_id:ref,livemode:true,mode:'payment',status:'complete',payment_status:'paid',amount_total:total,currency:'usd',payment_intent:'pi_1'}
const amount={currency_code:'USD',value:'12.34'},pp={id,status:'APPROVED',links:[{rel:'payer-action',href:'https://www.paypal.com/checkoutnow'}],purchase_units:[{custom_id:ref,amount,payments:{captures:[{id:'cap',status:'COMPLETED',amount}]}}]}
global.fetch=async(url,opt)=>{
 if(url.endsWith('/capture'))pp.status='COMPLETED'
 return {ok:true,json:async()=>url.includes('stripe.com')?s:url.endsWith('/token')?{access_token:'fake'}:pp}
}
for(const provider of ['stripe','paypal'])assert.equal((await createCheckout(provider,ref,order)).id,id)
const a={provider:'stripe',ref,id,total}
assert.equal(await verifyPayment(a),'pi_1')
assert.equal(await verifyPayment({...a,total:1}),null)
assert.equal(await verifyPayment({...a,ref:'other'}),null)
s.payment_status='unpaid'
assert.equal(await verifyPayment(a),null)
const p={...a,provider:'paypal'}
assert.equal(await verifyPayment(p),null)
assert.equal(await verifyPayment(p,true),'cap')
assert.equal(await verifyPayment({...p,total:1}),null)
pp.purchase_units[0].payments.captures[0].status='PENDING'
assert.equal(await verifyPayment(p),null)
const t=Math.floor(Date.now()/1000),raw=Buffer.from(JSON.stringify({livemode:true,type:'checkout.session.completed',data:{object:{id}}}))
const sig=createHmac('sha256','whsec_fixture').update(t+'.').update(raw).digest('hex')
const h={'stripe-signature':'t='+t+',v1='+sig}
assert.equal(await eventId('stripe',raw,h),id)
assert.equal(await eventId('stripe',Buffer.from('{}'),h),false)
assert.equal(await eventId('paypal',raw,{}),false)
const tables={paymentAttempts:[],sales:[],stock:[],sessions:[],edits:[]}
const db={query(k){return {withIndex(i,f){let field,val;f({eq(x,y){field=x;val=y}});return {unique:()=>tables[k].find(r=>r[field]===val)}},order(){return {first:()=>tables[k][0]}}}},insert(k,x){tables[k].push({...x,_id:k})},patch(k,x){Object.assign(tables[k][0],x)}}
const invoke=(action,d)=>write._handler({db},{key:'fixture',token:'',action,data:JSON.stringify(d)})
await invoke('preparePayment',{...a,order,url:s.url})
assert.equal(tables.sales.length+tables.stock.length,0)
for(let i=0;i<2;i++)assert.equal((await invoke('settlePayment',{ref,id,transaction:'pi_1'})).code,'PS-1001')
assert.equal(tables.sales.length,1);assert.equal(tables.stock[0].qty,1)
console.log('PASS disabled gates, wrong host, checkout links, pending, mismatch, verified capture, signatures, duplicate receipt and stock')