import {useEffect,useState} from 'react'
import {ShieldCheck} from 'lucide-react'
import {api,Notice,Field,useTask} from './common'
import options from '../data/declaration.json'
export const readBag=()=>JSON.parse(localStorage.getItem('ps-preview')||'[]').map(({id,qty})=>({id,qty}))
export function Portal({catalogOnly}){
 const [data,set]=useState(null),{busy,error,run}=useTask()
 useEffect(()=>{run(async()=>{const items=readBag();if(!items.length){set({empty:true});return}const acc=await api('account');set({email:acc.user?.email||''})})},[])
 function next(e){e.preventDefault();const form=new FormData(e.currentTarget)
 run(async()=>{const declaration=await api('declare',{items:readBag(),purpose:form.get('purpose'),email:form.get('email'),agree:form.has('agree')});sessionStorage.setItem('ps-declaration',JSON.stringify(declaration));location.href='/checkout'})}
 return <div className="verification"><div className="verify-card"><div className="eyebrow"><b/>Research use only</div><h1>Research Use Confirmation</h1><p>Confirm the intended use of the items in your cart. Use your contact email for checkout.</p><Notice message={error}/>
 {!data?<p>Checking bag…</p>:data.empty?<p>Your cart is empty. Add an item before continuing to checkout.</p>:
 <form onSubmit={next}><label className="field">Intended Use<select name="purpose" defaultValue="" required><option disabled value="">Select intended use</option>{options.choices.map(x=><option key={x}>{x}</option>)}</select></label>
 <Field name="email" type="email" label="Research / Contact Email" initial={data.email} placeholder="name@laboratory.com"/>
 <label className="check"><input type="checkbox" name="agree" required/>{options.statement}</label><p className="muted"><ShieldCheck size={15}/> The information provided here is self-declared and does not constitute institutional verification.</p>
 <button type="submit" className="pd-gold" disabled={busy}>Continue to Checkout</button></form>}
 <a className="switch" href="/cart">Return to Cart</a>
 {catalogOnly&&<aside style={{marginTop:22,paddingTop:16,borderTop:'1px solid #abc'}}><strong>Need a certificate of analysis?</strong><p>Open the product page and select “Request a COA”. Only your email is required. Order and lot numbers are optional.</p><a href="/collections/all">Find your product</a> · <a href="/pages/how-to-read-a-coa">Read the COA guide</a></aside>}</div></div>
}
