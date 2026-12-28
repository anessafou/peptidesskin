import {useState} from 'react'
import {api,date} from './common'
export function Directory({snapshot,mode='Customers'}){
 const [db,set]=useState(null),[q,find]=useState(''),[filter,choose]=useState('All'),[selected,pick]=useState(''),[busy,wait]=useState(false),[error,alert]=useState('')
 async function read(){
  wait(true);alert('')
  try{set(await api('ops',{op:'archive'}))}catch(e){alert(e.message)}finally{wait(false)}
 }
 const people=db?.rows||[],ab=db?.checkouts||[]
 const buyer=people.find(x=>x.id===selected)
 const details=x=><div className="psreceipt" key={x.id}><div className="row"><b>Abandoned checkout · #{x.id}</b><strong>{x.currency} {x.amount}</strong></div><small>{new Date(x.created).toLocaleString()} · Updated {new Date(x.updated).toLocaleString()}</small>{x.lines.map((y,i)=><p key={i}>{y.quantity} × {y.title} · {y.variantTitle||'Default'} <small>SKU {y.sku||'—'}</small></p>)}</div>
 const filtered=people.filter(x=>(filter==='All'||filter==='Has checkouts'&&ab.some(y=>y.customer===x.id)||x.consent===filter)&&(x.name+' '+x.email+' '+x.id+' '+ab.filter(y=>y.customer===x.id).map(y=>y.id).join(' ')).toLowerCase().includes(q.trim().toLowerCase()))
 const orders=mode==='Orders'
 return <section className="panel ops shopArchive"><div className="row"><h2>Shopify · {orders?'Orders':'Customers'}</h2><small>Read-only import</small></div>
 {snapshot&&<><div className="counts">{[['Orders',snapshot.orders],['Customers',snapshot.customers],['Abandoned checkouts',snapshot.abandoned],['Customers with checkouts',snapshot.linked]].map(([title,n])=><div key={title}><strong>{n}</strong><small>{title}</small></div>)}</div><small>peptidesskin.com · {snapshot.start} – {snapshot.end} · All order statuses</small></>}
 {orders&&<p>No orders in the Shopify export. Abandoned checkouts are excluded from sales.</p>}
 {!db?<button className="dark" disabled={busy} onClick={read}>{busy?'Opening…':orders?'View linked checkouts':'Open private directory'}</button>:<><div className="row"><button onClick={()=>{set(null);pick('');find('');choose('All')}}>Hide private data</button>{buyer&&<button onClick={()=>pick('')}>Back to results</button>}</div>
 {buyer?<><h2>{buyer.name||'Customer'} · #{buyer.id}</h2><p>{buyer.email} · {buyer.consent}</p><p>Orders · {buyer.count} &nbsp; Registered · {date(buyer.created)}</p>{ab.filter(x=>x.customer===buyer.id).map(details)}</>:orders?<>{ab.map(x=><div className="psitem" key={x.id}><button onClick={()=>pick(x.customer)}>#{x.id} · {date(x.created)}<small>{people.find(p=>p.id===x.customer)?.name||x.customer} · {x.lines.length} lines</small></button><strong>{x.currency} {x.amount}</strong></div>)}</>:<><div className="psform"><input aria-label="Find Shopify customer" placeholder="Name, email or ID" value={q} onChange={e=>find(e.target.value)}/><select aria-label="Filter Shopify customers" value={filter} onChange={e=>choose(e.target.value)}>{['All','Has checkouts',...new Set(people.map(x=>x.consent))].map(s=><option key={s}>{s}</option>)}</select><b>{filtered.length} contacts</b></div>{filtered.map(x=><div key={x.id} className="psitem"><button onClick={()=>pick(x.id)}>{x.name||'#'+x.id}<small>{x.email}</small></button><small>{x.consent} · {ab.filter(y=>y.customer===x.id).length} checkouts</small></div>)}</>}</>}
 {error&&<p role="alert">{error}</p>}</section>
}
