import {useState} from 'react'
import {api} from './common'

export default function PayPalBusiness({data,busy,save}){
 const gateway=data.gateways?.find(x=>x.id==='paypal')
 const stored=data.settings.paypalContact||''
 const [email,setEmail]=useState(stored),[check,setCheck]=useState(''),[testing,test]=useState(false)
 if(!gateway)return <p>Payment settings unavailable.</p>
 const ready=!gateway.missing.length
 async function verify(){
  test(true);setCheck('')
  try{await api('manage',{kind:'paypalCheck',id:'paypal'});setCheck('Verified')}
  catch(e){setCheck(e.message)}finally{test(false)}
 }
 return <section className="panel" style={{maxWidth:730,padding:'clamp(16px,4vw,36px)',overflowWrap:'anywhere'}}>
 <div className="pair"><h2 style={{color:'#003087'}}>PayPal Business</h2><strong>{gateway.active?'Enabled':ready?'Off':'Setup required'}</strong></div>
 <p>Accept payments in USD through PayPal Checkout.</p>
 <form className="pseditor" onSubmit={e=>{e.preventDefault();save({kind:'paypalContact',id:'paypal',email:email.trim()});setCheck('')}}>
 <label>Business email<input type="email" autoComplete="email" required maxLength={240} value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email on your PayPal Business account"/></label>
 <small>For your records. The live PayPal credentials determine which account receives payments.</small>
 <button disabled={busy||testing||email.trim()===stored}>{stored&&stored===email.trim()?'Email saved':'Save email'}</button>
 </form>
 <h3>Connect your live account</h3>
 <p><a style={{color:'#005ea6',textDecoration:'underline'}} target="_blank" rel="noreferrer" href="https://developer.paypal.com/dashboard/applications/live">Open PayPal Apps &amp; Credentials ↗</a></p>
 <p>Use a live app owned by your business. Keep credentials in Vercel production environment variables.</p>
 {!ready&&<p role="status">Missing or invalid: {gateway.missing.join(', ')}</p>}
 <details><summary>Setup details</summary>
 <p>Set PS_PAYMENT_ORIGIN to https://peptidesskin.com and configure PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_WEBHOOK_ID. Redeploy after changes.</p>
 <p>Subscribe to PAYMENT.CAPTURE.COMPLETED at <code>https://peptidesskin.com/api/payment-events?provider=paypal</code></p></details>
 <form className="pseditor" onSubmit={e=>{e.preventDefault();save({kind:'gateway',id:'paypal',enabled:!gateway.enabled,approved:new FormData(e.currentTarget).has('approved')})}}>
 <button type="button" onClick={verify} disabled={!ready||busy||testing}>{testing?'Checking…':'Test connection'}</button>
 <p role="status">{check==='Verified'?'Live API and webhook verified. No payment was made.':check}</p>
 {!gateway.enabled&&<label><input style={{width:'auto'}} type="checkbox" name="approved" required/> I verified the receiving business account and confirmed product eligibility with PayPal.</label>}
 <button disabled={busy||testing||(!gateway.enabled&&(!ready||check!=='Verified'||!stored||email.trim()!==stored))}>{gateway.enabled?'Disable PayPal':'Enable PayPal'}</button>
 </form></section>
}
