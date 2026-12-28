import {ShipmentLots} from '../ui/CoaInbox'
import {Ledger,Restricted} from '../ui/Operations'
import {Console} from '../ui/Console'
import {useState,useEffect} from 'react'
import {Brand,Meta,Notice,Field,api,useTask,OrderDetail,Orders,Status,date,money} from '../ui/common'
import {LayoutDashboard,ShoppingBag,Users,Boxes,ArrowUpRight,LogOut,RefreshCw,ArrowRight,Search,X,ChevronRight,Store,PackageCheck,ClipboardList,Wallet,UserRound} from 'lucide-react'

const counts=arr=>arr.reduce((sum,item)=>sum+item.total,0)
function OrdersTable({list,select}){
 return <div className="scrollTable"><table><thead><tr>{['Order','Customer','Date','Status','Total',''].map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>
 {list.map(o=><tr key={o.code} onClick={()=>select(o.code)}><td><button>#{o.code}</button></td><td>{o.name}</td><td>{date(o._creationTime)}</td><td><Status value={o.status}/></td><td>{money(o.total)}</td><td><ChevronRight size={15}/></td></tr>)}</tbody></table>{!list.length&&<p className="muted pad">No matching orders.</p>}</div>
}
export default function Dashboard(){
 const [data,set]=useState(),[tab,choose]=useState('Overview'),[search,find]=useState(''),[filter,change]=useState('All'),[selected,select]=useState(''),[customer,view]=useState(''),[note,say]=useState(''),{error,busy,run,err}=useTask()
 async function refresh(){try{set(await api('dashboard'))}catch(e){if(e.message==='Sign in required.')set(null);else throw e}}
 useEffect(()=>{run(refresh)},[])
 function signin(e){e.preventDefault();let password=new FormData(e.currentTarget).get('password');run(async()=>{await api('admin',{password});await refresh()})}
 function go(t){choose(t);select('');find('');change('All');view('');err('');say('')}
 function status(status){run(async()=>{await api('status',{code:selected,status});await refresh();say(selected+' · '+status);select('')})}
 function edit(e,id){e.preventDefault();const qty=Number(new FormData(e.currentTarget).get('qty'));run(async()=>{await api('inventory',{id,qty});await refresh();say('Inventory saved.')})}
 if(!data)return <div className="commerce"><Meta title="Staff access"/><header><div className="bar wrap"><Brand/></div></header><form className="panel auth" onSubmit={signin}><div className="eyebrow"><b/>Store administration</div><h1>Staff sign in</h1><p className="muted">Enter the cloud preview staff code.</p><Field name="password" label="Staff access code" type="password"/><Notice message={error}/><button className="primary" disabled={busy}>Open dashboard <ArrowRight size={17}/></button></form></div>
 if(data.role!=='Owner')return <Restricted {...{edit,error,note,busy,data}} logout={()=>run(async()=>{await api('adminLogout');set(null)})}/>
 const {orders,customers,catalog}=data
 const match=s=>s.toLowerCase().includes(search.trim().toLowerCase())
 const active=orders.filter(o=>o.status!=='Cancelled')
 const pending=orders.filter(o=>o.status==='Unfulfilled')
 const order=orders.find(o=>o.code===selected)
 const member=customers.find(c=>c.email===customer)
 const top={}
 for(const o of active)for(const l of o.items){top[l.label]??={...l,sold:0,sum:0};top[l.label].sum+=l.price*l.qty;top[l.label].sold+=l.qty}
 const best=Object.values(top).sort((a,b)=>b.sum-a.sum).slice(0,5)
 const products=new Set(catalog.map(x=>x.path)).size
 function save(body){run(async()=>{await api('manage',body);await refresh();say('Saved to Convex.')})}
 return <><Meta title="Store admin"/><Console {...{data,tab,go,select,view,find,busy,save}} refresh={()=>run(refresh)} logout={()=>run(async()=>{await api('adminLogout');go('Overview');set(null)})} notice={<><Notice message={error}/>{note&&<p role="status" className="success">{note}</p>}</>} drawer={<> {(order||member)&&<div className="veil" onClick={()=>{select('');view('')}}><aside className="drawer" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="row"><h2>{order?'#'+order.code:member.name}</h2><button aria-label="Close" onClick={()=>{select('');view('')}}><X/></button></div><Notice message={error}/>{order?<><Status value={order.status}/><OrderDetail order={order}/><Ledger key={order.code} {...{data,order,refresh}}/><form className="pseditor" onSubmit={e=>{e.preventDefault();const note=new FormData(e.currentTarget).get('note').trim();save({kind:'notes',id:order.code,note,remove:!note})}}><label>Staff note<textarea name="note" maxLength="1000" defaultValue={data.settings.notes[order.code]}/></label><button disabled={busy}>Save note</button></form><Notice message={note}/>{order.status==='Fulfilled'&&<ShipmentLots key={order.code} order={order}/>}{order.status==='Unfulfilled'&&<><button disabled={busy} className="primary" onClick={()=>status('Fulfilled')}><PackageCheck size={17}/>Mark fulfilled</button>{!order.receipt&&<button disabled={busy} className="switch" onClick={()=>status('Cancelled')}>Cancel test order and restock</button>}</>}</>:<><p>{member.email}</p><Orders orders={orders.filter(o=>o.owner===member.email)}/></>}</aside></div>}
</>}>
 {tab==='Overview'||tab==='Analytics'?<><small>Recent activity · All dates</small>
  <section className="panel list"><div className="row pad"><h2>Recent orders</h2><button onClick={()=>go('Orders')}>View all →</button></div><OrdersTable list={orders.slice(0,5)} select={select}/></section>
 <div className="duo"><section className="panel"><h2>Top products</h2>{!best.length&&<p className="muted">Place a test order to see product totals.</p>}{best.map(x=><div className="line" key={x.label}><img src={x.image} alt={x.label}/><div>{x.label}<small>{x.sold} ordered</small></div><b>{money(x.sum)}</b></div>)}</section>
 <section className="panel"><h2>Order status</h2>{['Unfulfilled','Fulfilled','Cancelled'].map(s=>{const n=orders.filter(o=>o.status===s).length;return <div className="progress" key={s}><div className="row"><span>{s}</span><b>{n}</b></div><div><i style={{width:n*100/(orders.length||1)+'%'}}/></div></div>})}<small>Payment details are available on each order.</small></section></div></>:
 <section className="panel list"><div className="pad row filters"><label><Search size={17}/><input aria-label="Search records" placeholder={'Search '+tab.toLowerCase()} value={search} onChange={e=>find(e.target.value)}/></label>{tab==='Orders'&&<select aria-label="Filter orders" value={filter} onChange={e=>change(e.target.value)}>{['All','Unfulfilled','Fulfilled','Cancelled'].map(x=><option key={x}>{x}</option>)}</select>}</div>
 {tab==='Orders'?<OrdersTable list={orders.filter(o=>(filter==='All'||o.status===filter)&&match([o.name,o.email,o.code].join(' ')))} select={select}/>:tab==='Customers'?<div className="scrollTable"><table><thead><tr><th>Customer</th><th>Email</th><th>Registered</th><th>Orders</th><th>Test value</th></tr></thead><tbody>{customers.filter(x=>match(x.name+' '+x.email)).map(x=><tr key={x.email} onClick={()=>view(x.email)}><td><button>{x.name}</button></td><td>{x.email}</td><td>{date(x.created)}</td><td>{orders.filter(o=>o.owner===x.email).length}</td><td>{money(counts(active.filter(o=>o.owner===x.email)))}</td></tr>)}</tbody></table></div>:
 <div className="scrollTable"><table><thead><tr><th>Product</th><th>Variant</th><th>SKU</th><th>Price</th><th>Available</th></tr></thead><tbody>{catalog.slice().sort((a,b)=>tab==="Inventory"?a.qty-b.qty:0).filter(x=>match([x.label,x.name,x.sku].join(' '))).map(x=><tr key={x.id}><td><img width="32" height="32" style={{objectFit:"contain",verticalAlign:"middle"}} src={x.image} alt=""/><a href={x.path+'?variant='+x.id}>{x.label} ↗</a></td><td>{x.name}</td><td>{x.sku}</td><td>{money(x.price)}</td><td><form onSubmit={e=>edit(e,x.id)}><input aria-label={x.id} type="number" min="0" max="100000" key={x.qty} defaultValue={x.qty} required/><button disabled={busy}>Save</button></form></td></tr>)}</tbody></table></div>}</section>}
</Console></>
}
