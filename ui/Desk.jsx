import {useState,useEffect} from 'react'
import {api,money} from './common'
export default function Desk({data,refresh}){
 const [view,select]=useState('Email previews'),[state,set]=useState(),[message,note]=useState(''),[busy,lock]=useState(false)
 async function load(){try{set(await api('desk'))}catch(e){note(e.message)}}
 useEffect(()=>{load()},[])
 async function save(fields){
  lock(true);note('')
  try{await api('desk',fields);await refresh();await load();note(fields.op==='verifyMail'?'Gmail connection verified. No mail sent.':fields.op==='template'?'HTML and plain text verified. No mail sent.':'Saved.')}catch(e){note(e.message)}finally{lock(false)}
 }
 return <section className="snapshot panel">
 <div className="snapshot-groups">{['Email previews','Reviews','Conversion','Edit orders'].map(v=><button key={v} aria-pressed={v===view} onClick={()=>{select(v);note('')}}>{v}</button>)}</div>
 <p role="status">{message}</p>
 {!state?'Loading…':view==='Email previews'?<>
 <div className="record-form"><b>Gmail · {state.delivery.active?'Account emails enabled':state.delivery.configured?'Configured · sending disabled':'Not connected'}</b>
 <p>{state.delivery.active?'Account links are sent directly.':'Only @example.test links appear here.'} Orders, shipping updates and reminders are previews only.</p>
 <button disabled={busy} onClick={()=>save({op:'template'})}>Check email format</button>{' '}
 <button disabled={busy} onClick={()=>save({op:'verifyMail'})}>Check Gmail connection</button></div>
 {state.mail.map((m,i)=><details key={i} className="ps-mail"><summary><b>{m.subject}</b> · {m.email} · {new Date(m.time).toLocaleDateString()}</summary>
 <article><small>PEPTIDES SKIN · PREVIEW</small><h2>{m.subject}</h2><p style={{whiteSpace:'pre-line'}}>{m.text}</p>{m.link&&<a className="snapshot-launch" href={m.link} target="_blank" rel="noreferrer">{m.link.includes('#')?'Choose password':m.link.includes('/collections/')?'View catalog':'Open account'} ↗</a>}</article></details>)}
 </>:view==='Reviews'?<>
 <p>One review per fulfilled order item. Moderation is private during testing.</p>
 {!state.reviews.length?'No reviews yet.':state.reviews.map(r=><div className="ps-mail" key={r.id}><b>{r.title} · {r.code} · {r.rating}/5 · {r.status}</b><p>{r.text}</p><div className="record-actions">{['Approved','Rejected','Pending'].map(status=><button key={status} disabled={busy||r.status===status} onClick={()=>save({op:'moderate',id:r.id,status})}>{status}</button>)}</div></div>)}
 </>:view==='Conversion'?<>
 <p>Preview sessions by UTC day · last 30 recorded days · up to 500 sessions per step per day. Includes test visits.</p>
 {state.days.map(d=><div className="ps-mail" key={d.day}><b>{d.day}</b><p>{d.visit} sessions · {d.checkout} reached checkout · {d.purchase} ordered · {d.visit?(100*d.purchase/d.visit).toFixed(1):0}% converted</p></div>)}
 </>:<>
 <p>{state.ready?'Edit unfulfilled orders without discounts or captured payments. Prices and stock are checked on save.':'Direct changes await the database update. Use Orders for notes, tracking and cancellations.'}</p>
 {data.orders.filter(o=>o.status==='Unfulfilled').length===0&&<p>No open orders.</p>}
 {state.ready&&data.orders.filter(o=>o.status==='Unfulfilled').map(o=><OrderForm key={o.code+o.total} {...{o,save,busy,data}}/>)}
 </>}
 </section>
}
function OrderForm({o,save,busy,data}){
 const [items,set]=useState(o.items.map(x=>({id:x.id,qty:x.qty})))
 const a=JSON.parse(o.address)
 return <details className="ps-mail"><summary>{o.code} · {o.name} · {money(o.total)}</summary><form className="record-form" onSubmit={e=>{e.preventDefault();save({op:'amend',code:o.code,version:o.updated||0,items,...Object.fromEntries(new FormData(e.currentTarget))})}}>
 {Object.entries({name:o.name,...a}).map(([k,v])=><label key={k}>{k}<input name={k} defaultValue={v} required/></label>)}
 {items.map((x,i)=><div className="record-line" key={i}><select aria-label="Variant" value={x.id} required onChange={e=>set(items.map((r,j)=>j===i?{...r,id:e.target.value}:r))}><option value="">Variant</option>{data.catalog.map(v=><option value={v.id} key={v.id}>{v.label} · {v.name} · {money(v.price)}</option>)}</select><input aria-label="Quantity" type="number" required min={1} max={99} value={x.qty} onChange={e=>set(items.map((r,j)=>j===i?{...r,qty:Number(e.target.value)}:r))}/><button type="button" disabled={items.length===1} onClick={()=>set(items.filter((_,j)=>i!==j))}>Remove</button></div>)}
 <button type="button" onClick={()=>set([...items,{id:'',qty:1}])}>Add item</button> <button disabled={busy} type="submit">Save changes</button></form></details>
}