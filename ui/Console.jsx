import ArticleReview from './ArticleReview'
import PayPalBusiness from './PayPalBusiness'
import CoaInbox from './CoaInbox'
import SavedBags from './SavedBags'
import Traffic from './TrafficReport'
import Desk from './Desk'
import {ShopifyRecords} from './ShopifyRecords'
import {Directory} from './Directory'
import {Operations,extra} from './Operations'
import {useState,useEffect} from 'react'
import {money,date} from './common'
import {Contact,House,ShoppingBag,Tag,Boxes,Users,ChartColumn,TicketPercent,FileText,Store,Settings,Wallet,Search,Menu,X,LogOut,RefreshCw,Download,ChevronRight,CalendarDays,ArrowUpRight,Library,Images,BookOpen,Package,SlidersHorizontal} from 'lucide-react'
const menu=[['Overview',House],['Orders',ShoppingBag],...extra.slice(0,2),['Products',Tag],extra[2],['Inventory',Boxes],['Collections',Library],['Customers',Users],['Shopify records',Contact],['Service desk',FileText],...extra.slice(3,6),['Discounts',TicketPercent],['Content',FileText],['Files',Images],['Finances',Wallet],['Analytics',ChartColumn],['Saved bags',ShoppingBag],['Online Store',Store],['Blog posts',BookOpen],...extra.slice(6),['PayPal Business',Wallet],['Settings',Settings]].filter(([key])=>key!=='Customer archive')
const sum=(a,k='total')=>a.reduce((s,o)=>s+(o[k]||0),0)
const key=d=>new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'})
function csv(name,arr){
 const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([arr.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv'}))
 a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function Trend({orders,days}){
 const [metric,pick]=useState(0)
 const bins=Array.from({length:days},(_,i)=>{let d=new Date();d.setDate(d.getDate()+1-days+i);return {day:key(d),rows:orders.filter(x=>key(x._creationTime)===key(d))}})
 function values(a){return [sum(a),a.length,Math.round(sum(a)/(a.length||1)),a.filter(o=>o.status==='Fulfilled').length]}
 const fmt=(x,i)=>i%2?String(x):money(x)
 const nums=bins.map(b=>values(b.rows)[metric]),peak=Math.max(1,...nums)
 const points=nums.map((n,i)=>[i*900/(days-1),135-125*n/peak])
 return <section className="panel trend"><div className="stats">{['Total sales','Orders','Average order value','Orders fulfilled'].map((s,i)=><button key={s} className={metric===i?'chosen':''} onClick={()=>pick(i)}><span>{s}</span><strong>{fmt(values(orders)[i],i)}</strong></button>)}</div>
 <div className="plot"><div>{[1,.5,0].map(n=><small key={n}>{fmt(Math.round(peak*n),metric)}</small>)}</div><svg viewBox="0 0 900 150" preserveAspectRatio="none" role="img" aria-label="Daily totals"><defs><linearGradient id="sky" x2="0" y2="1"><stop stopColor="#27afff" stopOpacity=".25"/><stop offset="1" stopColor="#27afff" stopOpacity=".01"/></linearGradient></defs>{[10,72.5,135].map(y=><path key={y} d={'M0 '+y+'h900'} stroke="#ddd" strokeDasharray="4 4"/>)}<polygon points={'0,135 '+points.join(' ')+' 900,135'} fill="url(#sky)"/><polyline points={points.join(' ')} fill="none" stroke="#1197ed" strokeWidth="3"/>{points.map(([x,y],i)=><circle key={x} cx={x} cy={y} r={nums[i]?4:2} fill="#1197ed"><title>{bins[i].day+' · '+fmt(nums[i],metric)}</title></circle>)}</svg></div>
 <div className="axis">{bins.filter((b,i)=>i===days-1||i%Math.ceil(days/6)===0&&i<days-2).map(b=><small key={b.day}>{b.day}</small>)}</div></section>
}
export function Console({data,go,tab,select,view,refresh,logout,busy,save,children,notice,drawer,find}){
 const [editorType,selectType]=useState('product')
 const [open,toggle]=useState(false),[q,query]=useState(''),[term,type]=useState(''),[days,period]=useState(7),[page,edit]=useState('')
 const {catalog,customers,orders,pages,settings}=data
 const home=tab==='Overview',summary=home
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()+1-days)
 const recent=orders.filter(o=>o._creationTime>=+start&&o.status!=='Cancelled')
 const pending=orders.filter(o=>o.status==='Unfulfilled').length
 const low=catalog.filter(x=>x.qty<=5)
 const products=catalog.filter((p,i)=>catalog.findIndex(x=>x.path===p.path)===i)
 useEffect(()=>{
  if(new URLSearchParams(window.location.search).has('desk')){go('Service desk');return}
  if(new URLSearchParams(window.location.search).has('shopify')){go('Shopify records');return}
  const target=new URLSearchParams(window.location.search).get('edit')
  if(['product','article','collection','page'].includes(target)){
   selectType(target)
   go('Catalog editor')
  }else if(target==='theme')go('Theme editor')
 },[])
 function jump(t,group){const url=new URL(location.href);url.searchParams.delete('shopify');url.searchParams.delete('desk');if(t==='Service desk')url.searchParams.set('desk','1');if(t==='Shopify records'){url.searchParams.set('shopify',group||'customers');url.searchParams.delete('edit')}history.replaceState(history.state,'',url);if(t==='Catalog editor')selectType(({'Blog posts':'article','Collections':'collection','Content':'page','Online Store':'page'})[tab]||'product');go(t);toggle(false);query('');type('');edit('')}
 useEffect(()=>{function onKey(e){if(e.key==='Escape'){query('');toggle(false);edit('');select('');view('')}if((e.ctrlKey||e.metaKey)&&e.key==='k'){e.preventDefault();document.getElementById('pssearch').focus()}}window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[])
 const match=(s,v=term)=>s.toLowerCase().includes(v.trim().toLowerCase())
 const hits=[...menu.map(([t])=>[t,()=>jump(t)]),...orders.map(o=>['#'+o.code+' · '+o.name,()=>{jump('Orders');select(o.code)}]),...customers.map(c=>[c.email,()=>{jump('Customers');view(c.email)}]),...products.map(p=>[p.label,()=>{jump('Products');find(p.label)}]),...pages.map(p=>[p.path,()=>{jump('Content');edit(p.path)}])].filter(([s])=>match(s,q)).slice(0,8)
 const selected=pages.find(p=>p.path===page)
 const rows=pages.filter(p=>({'Collections':['collection'],'Online Store':['page','home','blog'],'Blog posts':['article']}[tab]||[p.kind]).includes(p.kind)&&match([p.path,p.title,p.seo].join(' ')))
 const exportsByTab={Customers:[['Customer','Email','Registered'],...customers.map(c=>[c.name,c.email,date(c.created)])],Products:[['Product','Variant','SKU','Price USD','Quantity'],...catalog.map(p=>[p.label,p.name,p.sku,p.price/100,p.qty])],Orders:[['Order','Date','Status','Total USD'],...orders.map(o=>[o.code,date(o._creationTime),o.status,o.total/100])]}
 const report=exportsByTab[tab==='Inventory'?'Products':tab]||(tab==='Finances'?[['Date','Total USD','Shipping USD','Discounts USD'],...recent.map(o=>[key(o._creationTime),o.total/100,o.shipping/100,o.discount/100])]:null)
 const search=<input placeholder={'Search '+tab.toLowerCase()} value={term} onChange={e=>type(e.target.value)}/>
 return <div className="commerce psadmin">
 <div className="psbar"><button className="burger" aria-label="Menu" onClick={()=>toggle(!open)}><Menu/></button><button className="psbrand" onClick={()=>jump('Overview')}><img src="/cdn/shop/files/peptidesskin-peptide-logo_1.webp" alt=""/>Peptides Skin</button>
 <div className="pssearch"><Search size={16}/><input id="pssearch" placeholder="Search" aria-label="Search admin" value={q} onChange={e=>query(e.target.value)}/><kbd>Ctrl K</kbd>{q&&<div>{hits.map(([s,f],i)=><button key={i} onClick={f}>{s}</button>)}{!hits.length&&'No matches'}<button onClick={()=>query('')}>Close search</button></div>}</div>
 <button onClick={refresh} aria-label="Refresh" disabled={busy}><RefreshCw size={16}/></button><button onClick={()=>jump('Settings')}><b>PS</b><span>Private preview</span></button></div>
 {open&&<button className="shade" aria-label="Close navigation" onClick={()=>toggle(false)}/>}
 <aside className={'psnav '+(open?'shown':'')}>{menu.map(([t,I])=><div key={t}>{t==='Online Store'&&<small>Sales channels</small>}<button className={t===tab?'current':''} onClick={()=>jump(t)}><I size={17}/>{t==='Overview'?'Home':t}{t==='Orders'&&<em>{pending}</em>}</button></div>)}<a href="/" target="_blank"><ArrowUpRight size={17}/>View store</a><button onClick={logout}><LogOut size={17}/>Sign out</button></aside>
 <main className="psbody"><div className="row psh"><h1>{home?'Home':tab}</h1><div>{['Products','Blog posts','Content','Collections','Online Store'].includes(tab)&&<button onClick={()=>jump('Catalog editor')}>Open editor ↗</button>}{report&&<button onClick={()=>csv(tab,report)}><Download size={15}/>Export test CSV</button>}{(summary||tab==='Finances')&&<label><CalendarDays size={15}/><select aria-label="Date range" value={days} onChange={e=>period(+e.target.value)}>{[7,14,30].map(n=><option key={n} value={n}>Last {n} days</option>)}</select></label>}</div></div>
 {notice}
 {tab==='Blog posts'&&Object.keys(data.ops?.articleDrafts||{}).length>0&&
  <section className="pscard" style={{padding:20,marginBottom:20}}>
   <h2>Private drafts ({Object.keys(data.ops.articleDrafts).length})</h2>
   {Object.entries(data.ops.articleDrafts).map(([path,d])=>
    <details key={path} style={{padding:'12px 0',borderBottom:'1px solid #ddd'}}>
     <summary style={{cursor:'pointer'}}>{d.title} · {d.body.trim()? 'Draft':'Research brief'}</summary>
     <p><strong>{d.keyword}</strong> · {d.intent}</p>
     <p>{d.notes}</p>
     <small>{path} · Revision {d.revision} · <a href={d.source} target="_blank" rel="noopener noreferrer">Topic source</a></small>
     {d.body&&<ArticleReview key={d.revision} {...{d,path,refresh}}/>}
    </details>)}
  </section>}
 {tab==='Analytics'&&<Traffic/>}
 {tab==='Orders'&&<CoaInbox/>}
 {summary&&<small>Order history · Shopify history is under Shopify records</small>}
 {summary&&<Trend orders={recent} days={days}/>}
 {home&&<div className="psshort"><button onClick={()=>jump('Orders')}><Package size={17}/>{pending} to fulfill <ChevronRight size={15}/></button><button onClick={()=>jump('Inventory')}><Boxes size={17}/>{low.length} low stock <ChevronRight size={15}/></button><button onClick={()=>jump('Products')}><Tag size={17}/>{products.length} products <ChevronRight size={15}/></button></div>}
 {['Orders','Customers','Abandoned checkouts','Content','Overview'].includes(tab)&&<button className="snapshot-launch" onClick={()=>jump('Shopify records',tab==='Orders'?'orders':tab==='Abandoned checkouts'?'abandoned':tab==='Content'?'faq':'customers')}>{tab==='Orders'?'Create or edit manual orders':tab==='Customers'?'Manage customer records':tab==='Abandoned checkouts'?'Manage checkout records':'Shopify records'} ↗</button>}
 {tab==='PayPal Business'?<PayPalBusiness {...{data,busy,save}}/>:tab==='Saved bags'?<SavedBags/>:tab==='Service desk'?<Desk {...{refresh,data}}/>:tab==='Shopify records'?<ShopifyRecords catalog={catalog} refresh={refresh}/>:extra.some(([k])=>k===tab)?<Operations editorType={editorType} key={tab} {...{tab,data,refresh}}/>:tab==='Analytics'?null:['Overview','Orders','Products','Customers','Inventory'].includes(tab)?children:
 tab==='Discounts'?<section className="panel"><h2>Percentage off orders</h2><form className="psform" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);save({kind:'codes',id:f.get('code').trim().toUpperCase(),rate:+f.get('rate')})}}><input placeholder="Discount code" required name="code" pattern="[a-zA-Z0-9_\-]{3,30}"/><input name="rate" type="number" min="1" max="100" required placeholder="Percent"/><button disabled={busy}>Save discount</button></form>
 {Object.entries(settings.codes).map(([id,r])=><div key={id} className="psitem"><b>{id}</b>{Math.round(r*100)}% off {id!=='PREVIEW6'&&<button disabled={busy} onClick={()=>save({kind:'codes',id,remove:true})}>Deactivate</button>}</div>)}<small>Applies at checkout.</small></section>:
 tab==='Finances'?<section className="panel"><h2>Sales breakdown</h2>{Object.entries({'Gross product sales':sum(recent)+sum(recent,'discount')-sum(recent,'shipping'),Discounts:-sum(recent,'discount'),Shipping:sum(recent,'shipping'),'Total sales':sum(recent)}).map(([s,n])=><div className="psitem" key={s}>{s}<strong>{money(n)}</strong></div>)}<small>Simulated orders, excluding cancellations. No payouts or taxes.</small></section>:
 tab==='Settings'?<section className="panel"><h2>Store settings</h2>
 <h3>Payments · Hosted checkout</h3>
 <p>Set PS_PAYMENT_ORIGIN to the exact HTTPS storefront origin in Vercel Production, without a trailing slash. Add credentials there and redeploy. Never paste secrets here.</p>
 <button onClick={()=>jump('PayPal Business')}>Manage PayPal Business</button>
 {(data.gateways||[]).filter(g=>g.id!=='paypal').map(g=><form className="pseditor" key={g.id+g.enabled} onSubmit={e=>{
  e.preventDefault()
  save({kind:'gateway',id:g.id,enabled:!g.enabled,approved:new FormData(e.currentTarget).has('approved')})
 }}>
 <h3>{g.id==='stripe'?'Stripe':'PayPal'} · {g.active?'Enabled':'Off'}</h3>
 <small style={{overflowWrap:'anywhere'}}>{g.keys.join(' · ')}</small>
 <p style={{overflowWrap:'anywhere'}}>Webhook · /api/payment-events?provider={g.id}<br/>{g.id==='stripe'?'checkout.session.completed':'PAYMENT.CAPTURE.COMPLETED'}</p>
 {g.missing.length>0&&<p>Missing or invalid · {g.missing.join(', ')}</p>}
 {!g.enabled&&<label><input type="checkbox" required name="approved" style={{width:'auto'}}/> I confirmed product eligibility and configured the live webhook.</label>}
 <button type="submit" disabled={busy||(!g.enabled&&g.missing.length>0)}>{g.enabled?'Disable':'Enable'} {g.id==='stripe'?'Stripe':'PayPal'}</button>
 </form>)}
 {['Peptides Skin · United States · USD','Economy $9.99 · Standard $18.99','Hosted checkout · USD','Reports include up to 500 recent orders and 500 accounts'].map(s=><div key={s} className="psitem">{s}</div>)}<button onClick={logout}>Sign out</button></section>:
 tab==='Files'?<section className="panel"><h2>Product images</h2>{search}<div className="psfiles">{catalog.filter((p,i)=>p.image&&catalog.findIndex(x=>x.image===p.image)===i&&match(p.label+' '+p.image)).map(x=><a key={x.image} href={x.image} target="_blank"><img loading="lazy" src={x.image} alt={x.label}/>{x.label}</a>)}</div></section>:
 <section className="panel">{search}<small> {rows.length} entries</small>{rows.map(p=><div key={p.path} className="psitem"><button onClick={()=>edit(p.path)}>{p.title||p.path}<small>{p.path}</small></button><a target="_blank" href={p.path}>View ↗</a></div>)}</section>}
<small className="psfoot">Cloud test data · Up to 500 recent orders · No payments or emails</small>
 {selected&&<div className="veil"><aside className="drawer" role="dialog"><div className="row"><h2>Search engine listing</h2><button onClick={()=>edit('')} aria-label="Close"><X/></button></div>{notice}<p>{selected.path}</p><form className="pseditor" key={page+selected.seo+selected.desc} onSubmit={e=>{e.preventDefault();save({kind:'seo',id:page,...Object.fromEntries(new FormData(e.currentTarget))})}}><label>Page title<input name="seo" required maxLength="180" defaultValue={selected.seo}/></label><label>Meta description<textarea name="desc" required maxLength="500" defaultValue={selected.desc}/></label><button disabled={busy}>Save SEO</button></form>{settings.seo[page]&&<button disabled={busy} onClick={()=>save({kind:'seo',id:page,remove:true})}>Restore original</button>}</aside></div>}
 {drawer}</main></div>
}