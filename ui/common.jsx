import {useState,useEffect} from 'react'
import Head from 'next/head'
import {Search,Menu,X,FlaskConical,UserRound,ShoppingBag,ArrowLeft} from 'lucide-react'
export const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100)
export const date=n=>new Date(n).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
export async function api(action,data={}){
 const guest=location.hostname==='peptidesskin.com'&&['/checkout','/pages/laboratory-portal'].includes(location.pathname)
 const r=await fetch(guest?'/api/checkout':'/api/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action})})
 if(!r.headers.get('content-type')?.includes('application/json')){
  throw new Error(r.status===401?'Preview access expired. Reload this page and sign in again.':'Unexpected server response. Reload and try again.')
 }
 const result=await r.json()
 if(!r.ok)throw new Error(result.error||'Try again.')
 return result
}
export function useTask(){
 const [busy,set]=useState(false),[error,err]=useState('')
 const run=async f=>{if(busy)return;set(true);err('');try{await f()}catch(e){err(e.message)}finally{set(false)}}
 return {run,busy,error,err}
}
export function Notice({message}){return message?<div className="notice" role="alert">{message}</div>:null}
export function Brand(){return <a className="logo" href="/"><img className="psmark" width="128" height="128" src="/product-media/peptidesskin-peptide-logo-1-128-fd59dd227378.avif" alt="PS monogram"/><span className="psword"><span>Peptides</span> Skin</span></a>}
export function Meta({title}){return <Head><title>{title} | Peptides Skin</title><meta name="robots" content="noindex,nofollow"/></Head>}
const links=[['Catalog','/collections/all'],['Best sellers','/collections/best-sellers'],['Journal','/blogs/news'],['Learn','/pages/learn'],['Quality & Testing','/pages/how-to-read-a-coa']]
export function ShopHeader({theme,bag:current,catalogOnly}){
 const [menu,toggle]=useState(false),[saved,set]=useState([])
 useEffect(()=>{
  if(current)return
  const sync=()=>{try{set(JSON.parse(localStorage.getItem('ps-preview')||'[]'))}catch{}}
  sync(); window.addEventListener('storage',sync)
  return ()=>window.removeEventListener('storage',sync)
 },[!!current])
 const bag=current||saved
 return <header className="shop-header" style={{background:theme?.color}}><div className="wrap bar"><Brand/><nav className={menu?'open':''}>{links.map(([name,url])=><a href={url} key={url}>{name}</a>)}</nav><div className="tools"><a aria-label="Search" href="/search"><Search size={21}/></a><a aria-label={catalogOnly?'Contact support':'Customer account'} href={catalogOnly?'/pages/contact':'/account'}><UserRound size={21}/></a><a aria-label={catalogOnly?'Cart':'Shopping bag'} href="/cart"><ShoppingBag size={21}/>{bag.length>0&&<sup>{bag.reduce((n,x)=>n+x.qty,0)}</sup>}</a><button aria-expanded={menu} aria-label="Menu" onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div></div></header>
}
export function ShopFooter(){
 const groups=[
 ['Documentation',[['Research library','/pages/research-library'],['Learn','/pages/learn'],['Quality & Testing','/pages/how-to-read-a-coa'],['Batch report requests','/pages/laboratory-portal'],['Journal','/blogs/news']]],
 ['Support',[['About us','/pages/about-us'],['Contact us','/pages/contact'],['FAQs','/pages/faq'],['Contact information','/policies/contact-information']]],
 ['Policies',[['Shipping policy','/policies/shipping-policy'],['Refund policy','/policies/refund-policy'],['Privacy policy','/policies/privacy-policy'],['Terms of service','/policies/terms-of-service'],['Privacy choices','/pages/data-sharing-opt-out']]]]
 return <footer className="ps-end"><div className="wrap ps-links"><div><Brand/><p>For laboratory research only. Not for human consumption.</p></div>
 {groups.map(([title,links])=><section key={title}><h2>{title}</h2>{links.map(([text,url])=><a key={url} href={url}>{text}</a>)}</section>)}</div></footer>
}
export function Shell({title,children}){return <><Meta title={title}/><ShopHeader/><div className="commerce customer"><div className="cwrap"><div className="row topline"><a href="/collections/all"><ArrowLeft size={15}/> Catalog</a><span className="pill">Private preview · Test data only</span></div>{children}</div></div><ShopFooter/></>}
export function Field({name,label,initial='',...props}){return <label className="field">{label}<input required name={name} defaultValue={initial} maxLength={90} {...props}/></label>}
export function Address({user}){
 const a=JSON.parse(user?.address||'{}')
 return <><Field name="name" label="Full name" initial={user?.name} autoComplete="off"/><Field name="street" label="Street address" initial={a.street} autoComplete="off"/><div className="triple"><Field name="city" label="City" initial={a.city}/><Field name="state" label="State" initial={a.state} minLength={2} maxLength={2} pattern="[A-Za-z]{2}" placeholder="CA"/><Field name="zip" label="ZIP code" initial={a.zip} pattern="[0-9]{5}(-[0-9]{4})?" placeholder="90210"/></div></>
}
export function payload(form){const d=Object.fromEntries(new FormData(form));return {...d,address:JSON.stringify({street:d.street,city:d.city,state:d.state,zip:d.zip})}}
export function Lines({order}){
 return <div className="lines">{order.items.map(x=><div className="line" key={x.id}><img src={x.image} alt={x.label}/><div><a href={x.path+'?variant='+x.id}>{x.label}</a><small>{x.name} · Qty {x.qty}</small></div><b>{money(x.qty*x.price)}</b></div>)}<div className="row"><span>Subtotal</span>{money(order.total-order.shipping+(order.discount||0))}</div>{order.discount>0&&<div className="row"><span>Discount</span>−{money(order.discount)}</div>}<div className="row"><span>{order.delivery} delivery</span>{money(order.shipping)}</div><div className="row amount"><b>Total · USD</b><b>{money(order.total)}</b></div></div>
}
export function Status({value}){return <span className={'pill '+value}>{value}</span>}
export function OrderDetail({order}){
 const a=JSON.parse(order.address)
 return <><Lines order={order}/>{order.ledger&&<p>Test payment {money(order.ledger.paid)} · Refunded {money(order.ledger.refunded)}<br/>{order.ledger.carrier} {order.ledger.tracking}</p>}{order.declaration&&<details className="declare"><summary>Research declaration</summary><p>{JSON.parse(order.declaration).purpose} · {JSON.parse(order.declaration).email}</p><small>{JSON.parse(order.declaration).statement}</small></details>}<p className="muted">{order.name} · {order.email}<br/>{a.street}, {a.city}, {a.state} {a.zip}, US{a.phone&&<><br/>Phone: {a.phone}</>}</p></>
}
export function Orders({orders}){
 return orders.length?orders.map(o=><details className="sale" key={o.code}><summary><b>#{o.code}</b><small>{date(o._creationTime)}</small><Status value={o.status}/><b>{money(o.total)}</b></summary><OrderDetail order={o}/></details>):<p className="muted">No account orders yet. <a href="/collections/all">Browse catalog →</a></p>
}
