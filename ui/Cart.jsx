import {useState,useEffect} from 'react'
import {SaveBag,RestoreBag} from './SaveBag'
import {Minus,Plus,Trash2,Truck,LockKeyhole,FileCheck2,Tag} from 'lucide-react'
import {api,money,Notice} from './common'

export function Discount({code,apply,busy}){
 const [value,set]=useState(code)
 useEffect(()=>set(code),[code])
 return <form className="voucher" onSubmit={e=>{e.preventDefault();apply(value.trim().toUpperCase())}}>
 <input aria-label="Discount code" placeholder="Discount code" value={value} maxLength={60} onChange={e=>set(e.target.value)}/>
 <button disabled={busy||!value.trim()}>Apply</button>
 {code&&<button type="button" disabled={busy} className="redeemed" onClick={()=>{set('');apply('')}}><Tag size={14}/> {code} ×</button>}
 </form>
}

export default function Cart({bag,update,products,catalogOnly}){
 const [quote,set]=useState(null),[code,setCode]=useState(''),[error,err]=useState(''),[busy,wait]=useState(true)
 const [attempt,request]=useState(null)
 useEffect(()=>{
  if(catalogOnly)return
  let active=true
  const coupon=attempt?.code??sessionStorage.getItem('ps_applied_discount')??''
  const items=bag.map(({id,qty})=>({id,qty}))
  if(!items.length){set(null);wait(false);return}
  wait(true);err('')
  api('quote',{items,code:coupon}).then(q=>{
   if(!active)return
   set(q);setCode(coupon);sessionStorage.setItem('ps_applied_discount',coupon)
  }).catch(e=>{
   if(!active)return
   err(e.message)
   if(coupon)setCode(coupon)
  }).finally(()=>{if(active)wait(false)})
  return ()=>{active=false}
 },[bag,attempt,catalogOnly])
 function change(id,n){
  set(null);sessionStorage.removeItem('ps-declaration')
  const next=bag.map(x=>x.id===id?{...x,qty:n}:x).filter(x=>x.qty)
  if(!next.length){sessionStorage.removeItem('ps_applied_discount');sessionStorage.removeItem('ps-ref')}
  update(next)
 }
 const title=x=>x.title||products.find(p=>p.path===x.path)?.title||x.label
 const count=bag.reduce((n,x)=>n+x.qty,0)
 const rows=quote?.items||bag.map(x=>({...x,price:Math.round(Number(x.price)*100)}))
 const related=products.filter(x=>!bag.some(y=>y.path===x.path)).sort((a,b)=>a.title.localeCompare(b.title)).slice(0,4)
 return <section className="basket"><div className="basket-inner wrap">
 {catalogOnly&&<RestoreBag bag={bag} update={update}/>}
 {!count?<div className="basket-empty"><h1>Your cart is empty</h1><a className="pd-gold" href="/collections/all">Continue shopping</a></div>:
 <div className="basket-grid"><div><div className="eyebrow"><b/>Research catalog</div><h1>Cart <sup>{count}</sup></h1>
 {rows.map(x=>{
 const href=x.path+'?variant='+x.id
 return <div className="basket-line" key={x.id}><a href={href}><img src={x.image} alt={title(x)}/></a>
 <div><a href={href}>{title(x)}</a><small>{x.name.replace(' / ',', ')}</small><small>{money(x.price)}</small></div>
 <div className="basket-buttons"><div className="pd-step">
 <button aria-label="Decrease quantity" disabled={x.qty<=1} onClick={()=>change(x.id,x.qty-1)}><Minus size={15}/></button>
 <input type="number" aria-label="Quantity" min="1" max="99" key={x.qty} defaultValue={x.qty} onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}} onBlur={e=>{const n=Math.max(1,Math.min(99,Math.floor(+e.target.value)||1));e.target.value=n;if(n!==x.qty)change(x.id,n)}}/>
 <button aria-label="Increase quantity" disabled={x.qty>=99} onClick={()=>change(x.id,x.qty+1)}><Plus size={15}/></button></div>
 <button aria-label="Remove" onClick={()=>change(x.id,0)}><Trash2 size={17}/></button></div>
 <strong>{money(x.price*x.qty)} USD</strong></div>})}
 <a className="basket-back" href="/collections/all">← Continue shopping</a></div>
 <aside><div className="basket-card"><div className="pair"><b>Subtotal</b><span>{money(rows.reduce((n,x)=>n+x.price*x.qty,0))}</span></div>
 {!!quote?.discount&&<div className="pair"><span>Discount</span><span>−{money(quote.discount)}</span></div>}
 {catalogOnly?<><p>Your cart is saved on this device. Confirm your research use to review payment availability.</p><a className="pd-gold" href="/pages/laboratory-portal">Continue to research declaration</a><SaveBag bag={bag}/><a className="pd-gold" href="/pages/contact">Documentation support</a></>:<><div className="pair basket-total" aria-live="polite"><b>Estimated total</b><strong>{quote?money(quote.total-quote.shipping)+' USD':'—'}</strong></div>
 <small>Taxes and <a href="/policies/shipping-policy">shipping</a> calculated at checkout.</small>
 <p><Tag size={15}/> Promo / Discount Code</p><Discount code={code} busy={busy} apply={code=>request({code})}/>
 <Notice message={error}/>
 <button className="pd-gold" disabled={busy||!quote||!!error} onClick={()=>location.href='/pages/laboratory-portal'}>Check out</button>
 <div className="basket-details"><p><LockKeyhole/>Secure hosted checkout</p><p><Truck/>USA shipping options at checkout</p><p><FileCheck2/>Product details and manual COA request information</p></div></>}
 </div></aside></div>}
 <div className="basket-more"><h2>Explore the catalog</h2><div>{related.map(x=><a key={x.path} href={x.path}><img src={x.cover} alt="" loading="lazy"/>{x.title}</a>)}</div></div></div></section>
}