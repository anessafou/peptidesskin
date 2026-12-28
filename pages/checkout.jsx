import {useState,useEffect,useRef} from 'react'
import {ShopHeader,ShopFooter,Meta,Notice,api,useTask,money} from '../ui/common'
import {Discount} from '../ui/Cart'
import {readBag} from '../ui/portal'
import {ShoppingBag,CheckCircle2,ChevronDown} from 'lucide-react'

const states='AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP FM MH PW'.split(' ')
function Input({name,label,initial,optional,...props}){
 const autoComplete={email:'email',first:'given-name',last:'family-name',street:'address-line1',unit:'address-line2',city:'address-level2',zip:'postal-code',phone:'tel'}[name]
 return <input autoComplete={autoComplete} name={name} aria-label={label} placeholder={label} defaultValue={initial} required={!optional} maxLength={80} {...props}/>
}
export default function Checkout(){
 const [me,set]=useState(null),[quote,show]=useState(null),[result,done]=useState(null),{run,busy,error,err}=useTask()
 const [ready,deliver]=useState(false),[code,applied]=useState(''),[open,toggle]=useState(false)
 const items=useRef([]),ref=useRef(''),form=useRef(null)
 function addressReady(){
  const f=form.current?.elements
  deliver(!!f&&['last','street','city','state','zip'].every(k=>f[k].value.trim()&&f[k].validity.valid))
 }
 useEffect(()=>{addressReady()},[me,quote])
 useEffect(()=>{
  let active=true
  const params=new URLSearchParams(location.search)
  const payment=params.get('payment')
  if(payment){
   run(async()=>{
    const receipt=await api('confirmPayment',{ref:payment,paypalToken:params.get('token')})
    if(!active)return
    if(sessionStorage.getItem('ps-ref')&&sessionStorage.getItem('ps-ref')===sessionStorage.getItem('ps-paying')){
     localStorage.removeItem('ps-preview')
     for(const k of ['ps-ref','ps-paying','ps-declaration','ps_applied_discount'])sessionStorage.removeItem(k)
    }
    history.replaceState(null,'','/checkout')
    done(receipt)
   })
   return ()=>{active=false}
  }
  if(params.has('cancelled')){
   sessionStorage.removeItem('ps-ref')
   history.replaceState(null,'','/checkout')
  }
  const declaration=JSON.parse(sessionStorage.getItem('ps-declaration')||'null')
  items.current=readBag()
  if(!items.current.length){set({empty:true});return}
  if(!declaration||declaration.expires<=Date.now()){location.replace('/pages/laboratory-portal');return}
  ref.current=sessionStorage.getItem('ps-ref')||crypto.randomUUID()
  sessionStorage.setItem('ps-ref',ref.current)
  const coupon=sessionStorage.getItem('ps_applied_discount')||''
  run(async()=>{
   const a=await api('account');a.guestCatalog=location.hostname==='peptidesskin.com'
   if(!active)return
   const q=await api('quote',{cartRef:ref.current,items:items.current,code:coupon})
   if(!active)return
   set({...a,declaration});show(q);applied(coupon)
  })
  return ()=>{active=false}
 },[])
 function refresh(delivery,coupon){
  run(async()=>{
   const q=await api('quote',{items:items.current,cartRef:ref.current,delivery,code:coupon})
   sessionStorage.setItem('ps_applied_discount',coupon);applied(coupon);show(q)
  })
 }
 function place(e){
  e.preventDefault()
  if(busy||!ready||!quote?.gateways?.length)return
  const v=Object.fromEntries(new FormData(e.currentTarget))
  run(async()=>{
   if(JSON.stringify(readBag())!==JSON.stringify(items.current)||me.declaration.expires<=Date.now())throw Error('Your cart or confirmation changed. Return to the cart to confirm again.')
   const name=[v.first.trim(),v.last.trim()].filter(Boolean).join(' ')
   const address=JSON.stringify({street:[v.street.trim(),v.unit.trim()].filter(Boolean).join(', '),city:v.city,state:v.state,zip:v.zip,phone:v.phone.trim()})
   const order=await api('place',{provider:v.provider,name,address,email:v.email,declaration:me.declaration,items:items.current,code,reference:ref.current,save:v.save==='on',delivery:quote.delivery,expectedTotal:quote.total})
   if(!order.url)throw Error('Payment unavailable.')
   sessionStorage.setItem('ps-paying',ref.current)
   location.assign(order.url)

  })
 }
 const u=me?.user,a=JSON.parse(u?.address||'{}'),names=(u?.name||'').split(' ')
 const total=quote?money(quote.total-(ready?0:quote.shipping)):''
 return <><Meta title="Checkout"/><ShopHeader catalogOnly={me?.guestCatalog} bag={result?[]:undefined}/><div className="pay">
  {result?<section className="pay-note"><CheckCircle2 size={40}/><h1>Payment confirmed</h1><h2>#{result.code} · {money(result.total)}</h2><p>Thank you. Keep your order number for your records.</p><a href={u?'/account':'/collections/all'}>{u?'View my orders':'Back to catalog'}</a></section>:
 !quote?<section className="pay-note"><Notice message={error||(me?.empty?'Your cart is empty.':'Loading checkout…')}/><a href="/cart">Return to cart</a></section>:
 <main className="pay-main"><form className="pay-fields" ref={form} onSubmit={place} onChange={addressReady}>
 <div className="eyebrow"><b/>Checkout</div><div className="pair"><h1>Contact</h1>{!u&&!me.guestCatalog&&<a href="/account?next=checkout">Sign in</a>}</div>
 {me.guestCatalog&&<a href="/pages/laboratory-portal">Change contact email</a>}
 <Input name="email" type="email" label="Email" initial={u?.email||me.declaration.email} readOnly={!!u||me.guestCatalog}/>
 {!quote.gateways?.length&&<p className="checkout-info">Payment is currently unavailable. You can enter your delivery details to check shipping costs. No order will be placed.</p>}
 <h2>Delivery</h2>
 <div className="pay-row"><Input name="first" label="First name (optional)" optional initial={names.slice(0,-1).join(' ')} maxLength={44}/><Input name="last" label="Last name" initial={names.at(-1)} maxLength={45}/></div>
 <Input name="street" label="Address" initial={a.street} maxLength={100}/><Input name="unit" label="Apartment, suite, etc. (optional)" optional maxLength={38}/>
 <div className="pay-row"><Input name="city" label="City" initial={a.city}/><select name="state" autoComplete="address-level1" aria-label="State" defaultValue={a.state||''} required><option value="" disabled>State</option>{states.map(x=><option key={x}>{x}</option>)}</select><Input name="zip" inputMode="numeric" label="ZIP code" initial={a.zip} pattern="[0-9]{5}(-[0-9]{4})?" maxLength={10}/></div>
 <Input name="phone" type="tel" label="Phone number" initial={a.phone} maxLength={25} pattern="(?:\+?1[ .\-]?)?(?:\([0-9]{3}\)|[0-9]{3})[ .\-]?[0-9]{3}[ .\-]?[0-9]{4}" title="Enter a US phone number, for example (202) 555-0123"/>
 {u&&<label><input type="checkbox" name="save"/> Save this information for next time</label>}
 <h3>Shipping method</h3>
 {!ready?<div className="pay-grey">Enter your shipping address to view available shipping methods.</div>:
 ['Economy','Standard'].map(x=><label className="pay-ship" key={x}><input type="radio" name="method" value={x} disabled={busy} checked={quote.delivery===x} onChange={()=>refresh(x,code)}/>{x}<b>{x==='Standard'?'$18.99':'$9.99'}</b></label>)}
 <h2>Payment</h2>
 {['stripe','paypal'].map(id=>{
  const available=quote.gateways?.includes(id)
  return <label className="pay-ship" key={id}><input type="radio" required name="provider" value={id} disabled={busy||!available} defaultChecked={available&&quote.gateways[0]===id}/>{id==='stripe'?'Credit or debit card · Stripe':'PayPal'}{!available&&<small>Unavailable</small>}</label>
 })}
 {!quote.gateways?.length?<p role="status">Your cart is saved on this device. Payment details are entered only on the payment provider’s website.</p>:<p>You'll complete payment on your provider's secure website.</p>}
 <Notice message={error}/><button type="submit" disabled={busy||!ready||!quote.gateways?.length}>{quote.gateways?.length?'Continue to payment · '+total:'Payment unavailable'}</button>
 <div className="pair"><a href="/cart">Return to cart</a><a href="/pages/laboratory-portal">Review declaration</a></div>
 </form>
 <aside><button className="pay-toggle" aria-expanded={open} onClick={()=>toggle(!open)}>Order summary <ChevronDown size={16}/><strong>{total}</strong></button>
 <div className={'pay-summary'+(open?' expanded':'')}>
 <h2>Order summary</h2>{quote.items.map(x=><div className="pay-line" key={x.id}><div><img src={x.image} alt=""/><span>{x.qty}</span></div><a href={x.path+'?variant='+x.id}>{x.title||x.label}<small>{x.name}</small></a><span>{money(x.price*x.qty)}</span></div>)}
 <Discount code={code} busy={busy} apply={v=>refresh(quote.delivery,v)}/>
 {error&&<Notice message={error}/>}
 <div className="pair">Subtotal<span>{money(quote.total-quote.shipping+quote.discount)}</span></div>
 {quote.discount>0&&<div className="pair">Discount<span>−{money(quote.discount)}</span></div>}
 <div className="pair">Shipping<span>{ready?money(quote.shipping):'Enter shipping address'}</span></div>
 <div className="pair pay-total" aria-live="polite">Total<span><small>USD</small> {total}</span></div>
 </div></aside></main>}</div><ShopFooter/></>
}