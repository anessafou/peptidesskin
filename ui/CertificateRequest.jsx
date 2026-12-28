import {useState} from 'react'

export default function CertificateRequest({d,v}){
 const [state,set]=useState('idle')
 async function submit(e){
  e.preventDefault()
  if(state==='pending'||state==='sent')return
  const form=e.currentTarget
  const fields=Object.fromEntries(new FormData(form))
  set('pending')
  try{
   const res=await fetch('/api/coa-request',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,path:d.path,variant:String(v.id)})})
   if(res.ok&&(await res.json()).accepted){form.reset();set('sent')}
   else set(res.status===429?'limit':res.status===400?'invalid':'error')
  }catch{set('error')}
 }
 return <section id="request-coa" className="coa-panel" aria-labelledby="coa-heading">
 <h2 id="coa-heading">Request a certificate of analysis</h2>
 <p><strong>{d.label} · {v.name}</strong></p>
 <p>Enter your email to request a <a href="/pages/how-to-read-a-coa">COA</a> for this product. No purchase is required. If you have an order or lot number, it helps us identify the batch.</p>
 {state!=='sent'&&<form className="coa-fields" onSubmit={submit}>
 <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={240} placeholder="you@example.com"/></label>
 <label>Order number (optional)<input name="order" maxLength={64} pattern="#?([Pp][Ss]-)?[0-9]{4,16}" title="Use the number from your order confirmation, for example PS-1001 or #1001" placeholder="e.g. PS-1001"/></label>
 <label>Lot number (optional)<input name="lot" maxLength={64} placeholder="From the vial label"/></label>
 <button className="pd-gold" type="submit" disabled={state==='pending'}>{state==='pending'?'Sending…':'Request a COA'}</button>
 </form>}
 <div role="status" aria-live="polite">{state==='sent'?<p><strong>Request received.</strong> We’ll review your request and email you if we need more details to identify the batch.</p>:state==='invalid'?'Check your email and any optional numbers you entered.':state==='limit'?'Too many requests. Please try again later.':state==='error'?'Delivery could not be confirmed. Please email us with the product name.':''}</div>
 <p>Need help? <a href="mailto:peptidesskin@gmail.com">peptidesskin@gmail.com</a></p>
 </section>
}
