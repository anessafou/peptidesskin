import {useEffect,useState} from 'react'
import {api,date} from './common'
export default function CoaInbox(){
 const [data,set]=useState(null),[busy,wait]=useState(false),[error,note]=useState('')
 async function load(id){
  wait(true);note('')
  try{set(await api('coaInbox',id?{id}:{}))}catch{note('Could not load requests. Check admin access.')}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <section className="pscard" style={{padding:16,overflowWrap:'anywhere'}}>
 <h2>COA requests {data&&'('+data.rows.length+(data.more?'+':'')+')'}</h2>
 <button disabled={busy} onClick={()=>load()}>Refresh</button>
 <p role="status">{error||(!data?'Loading…':data.rows.length?'Verify order, email and shipped batch before emailing the matching report to the original order address. Marking reviewed does not send email.':'No pending requests.')}</p>
 {data?.rows.map(r=><div key={r._id} style={{borderTop:'1px solid #ddd',paddingBlock:12}}>
 <strong>{r.order} · {r.product} · {r.format}</strong>
 <p>Submitted email: {r.email} · Reported lot: {r.lot||'Not provided'} · {date(r._creationTime)}</p>
 {r.match?.email?<p><strong>Shipment match: {r.match.code} · {r.match.lot}</strong><br/>Verified order address: {r.match.email}. Check the report against this lot before sending.</p>:<p role="status"><strong>Hold</strong> · {r.match?.reason||'Review required'}</p>}
 <button disabled={busy} onClick={()=>load(r._id)}>{r.match?.email?'Mark reviewed':'Dismiss without sending'}</button></div>)}
 </section>
}

export function ShipmentLots({order}){
 const [data,set]=useState(null),[busy,wait]=useState(false),[message,note]=useState('')
 async function update(fields){
  wait(true);note('')
  try{
   const out=await api('coaInbox',{code:order.code,...fields})
   set(out);if(fields)note('Shipped lots saved. Refresh COA requests to see matches.')
  }catch(e){note(e.message)}finally{wait(false)}
 }
 useEffect(()=>{update()},[])
 const items=[...new Map(order.items.map(i=>[i.id,i])).values()]
 return <section><h3>Shipped lots for COA review</h3>
 <p>Use the shipping record. Separate multiple lot codes with commas.</p>
 {data&&<form key={data.revision} onSubmit={e=>{
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  update({revision:data.revision,lines:items.map(i=>({variant:i.id,lots:String(f.get(i.id)).split(',')}))})
 }}>
 {items.map(i=><label key={i.id}>{i.label} · {i.name}<input required name={i.id} defaultValue={data.lines.find(x=>x.variant===i.id)?.lots.join(', ')||''}/></label>)}
 <button disabled={busy}>Save shipped lots</button></form>}
 <p role="status">{message}</p></section>
}
