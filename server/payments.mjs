import {createHmac,timingSafeEqual} from 'node:crypto'
const env=process.env
const pp='https://api-m.paypal.com'
const stripe='https://api.stripe.com/v1/checkout/sessions'
const names={stripe:['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET'],paypal:['PAYPAL_CLIENT_ID','PAYPAL_CLIENT_SECRET','PAYPAL_WEBHOOK_ID']}
export function configuration(settings={},host){
 const origin=env.PS_PAYMENT_ORIGIN
 return Object.entries(names).map(([id,keys])=>{
  const missing=keys.filter(k=>!env[k]?.trim())
  if(!/^https:\/\/[a-z0-9.-]+$/i.test(origin||'')||origin!=='https://'+host)missing.push('PS_PAYMENT_ORIGIN')
  if(id==='stripe'&&env.STRIPE_SECRET_KEY&&!/^sk_live_/.test(env.STRIPE_SECRET_KEY))missing.push('Live Stripe key')
  if(id==='stripe'&&env.STRIPE_WEBHOOK_SECRET&&!env.STRIPE_WEBHOOK_SECRET.startsWith('whsec_'))missing.push('Stripe signing secret')
  const enabled=settings.gateways?.[id]===true
  return {id,keys,missing,enabled,active:enabled&&!missing.length}
 })
}
async function request(url,options){
 const r=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error('Provider request failed')
 return r.json()
}
async function paypal(){
 const basic=Buffer.from(env.PAYPAL_CLIENT_ID+':'+env.PAYPAL_CLIENT_SECRET).toString('base64')
 const {access_token}=await request(pp+'/v1/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+basic,'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials'})
 if(!access_token)throw Error('Missing access token')
 return (path,body,key)=>request(pp+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json',...(key?{'PayPal-Request-Id':key}:{})},body:body&&JSON.stringify(body)})
}
const stripeAuth=()=>({Authorization:'Bearer '+env.STRIPE_SECRET_KEY})
export async function createCheckout(provider,ref,order){
 const back=env.PS_PAYMENT_ORIGIN+'/checkout?payment='+ref
 const cancel=env.PS_PAYMENT_ORIGIN+'/checkout?cancelled=1'
 const address=JSON.parse(order.address)
 const title='Peptides Skin · '+order.items.map(i=>i.qty+' × '+i.label+' '+i.name).join(', ').slice(0,98)
 let id,url
 if(provider==='stripe'){
  const body=new URLSearchParams({mode:'payment',success_url:back,cancel_url:cancel,client_reference_id:ref,customer_email:order.email,
   'payment_method_types[0]':'card','line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd',
   'line_items[0][price_data][unit_amount]':String(order.total),'line_items[0][price_data][product_data][name]':title})
  const s=await request(stripe,{method:'POST',headers:{...stripeAuth(),'Idempotency-Key':ref},body})
  if(!s.livemode)throw Error('Non-live session')
  id=s.id;url=s.url
 }else{
  const call=await paypal()
  const o=await call('/v2/checkout/orders',{intent:'CAPTURE',purchase_units:[{custom_id:ref,description:title,shipping:{name:{full_name:order.name},address:{address_line_1:address.street,admin_area_2:address.city,admin_area_1:address.state,postal_code:address.zip,country_code:'US'}},amount:{currency_code:'USD',value:(order.total/100).toFixed(2)}}],
   payment_source:{paypal:{experience_context:{user_action:'PAY_NOW',shipping_preference:'SET_PROVIDED_ADDRESS',return_url:back,cancel_url:cancel}}}},ref)
  id=o.id;url=o.links?.find(x=>x.rel==='payer-action'||x.rel==='approve')?.href
 }
 if(!id||new URL(url).origin!==(provider==='stripe'?'https://checkout.stripe.com':'https://www.paypal.com'))throw Error('Unexpected checkout')
 return {id,url}
}
export async function verifyPayment(attempt,capture=false){
 const {provider,id,ref,total}=attempt
 if(provider==='stripe'){
  const s=await request(stripe+'/'+encodeURIComponent(id),{headers:stripeAuth()})
  if(s.id===id&&s.client_reference_id===ref&&s.livemode&&s.mode==='payment'&&s.status==='complete'&&s.payment_status==='paid'&&s.amount_total===total&&s.currency==='usd'&&typeof s.payment_intent==='string')return s.payment_intent
 }else{
  const call=await paypal(),path='/v2/checkout/orders/'+encodeURIComponent(id)
  let o=await call(path)
  const matches=o=>o.id===id&&o.purchase_units?.length===1&&o.purchase_units[0].custom_id===ref&&o.purchase_units[0].amount?.currency_code==='USD'&&o.purchase_units[0].amount.value===(total/100).toFixed(2)
  if(capture&&matches(o)&&o.status==='APPROVED'){
   await call(path+'/capture',{},'c-'+ref)
   o=await call(path)
  }
  if(matches(o)&&o.status==='COMPLETED'){
   const list=o.purchase_units[0].payments?.captures,c=list?.[0]
   if(list?.length===1&&c.status==='COMPLETED'&&c.amount?.currency_code==='USD'&&c.amount.value===(total/100).toFixed(2))return c.id
  }
 }
 return null
}
export async function eventId(provider,raw,h){
 if(provider==='stripe'){
  if(!env.STRIPE_WEBHOOK_SECRET)return false
  const parts=(h['stripe-signature']||'').split(','),t=parts.find(x=>x.startsWith('t='))?.slice(2)
  if(!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return false
  const mac=createHmac('sha256',env.STRIPE_WEBHOOK_SECRET).update(t+'.').update(raw).digest()
  if(!parts.some(x=>/^v1=[a-f0-9]{64}$/.test(x)&&timingSafeEqual(mac,Buffer.from(x.slice(3),'hex'))))return false
  const e=JSON.parse(raw)
  return e.livemode&&e.type==='checkout.session.completed'?e.data.object.id:null
 }
 if(!env.PAYPAL_WEBHOOK_ID||!h['paypal-transmission-sig'])return false
 const e=JSON.parse(raw),call=await paypal()
 const v=await call('/v1/notifications/verify-webhook-signature',{auth_algo:h['paypal-auth-algo'],cert_url:h['paypal-cert-url'],transmission_id:h['paypal-transmission-id'],transmission_sig:h['paypal-transmission-sig'],transmission_time:h['paypal-transmission-time'],webhook_id:env.PAYPAL_WEBHOOK_ID,webhook_event:e})
 if(v.verification_status!=='SUCCESS')return false
 return e.event_type==='PAYMENT.CAPTURE.COMPLETED'?e.resource.supplementary_data?.related_ids?.order_id:null
}

export async function verifyPayPalConnection(){
 const id=env.PAYPAL_WEBHOOK_ID
 if(!id||!env.PAYPAL_CLIENT_ID||!env.PAYPAL_CLIENT_SECRET||env.PS_PAYMENT_ORIGIN!=='https://peptidesskin.com')throw new RangeError('Complete live PayPal settings for peptidesskin.com first.')
 try{
  const call=await paypal()
  const hook=await call('/v1/notifications/webhooks/'+encodeURIComponent(id))
  if(hook.id!==id||hook.url!==env.PS_PAYMENT_ORIGIN+'/api/payment-events?provider=paypal'||!hook.event_types?.some(e=>e.name==='PAYMENT.CAPTURE.COMPLETED'||e.name==='*'))throw Error()
 }catch{throw new RangeError('Could not verify the live PayPal app, webhook URL and capture event. Check your configuration.')}
 return true
}
