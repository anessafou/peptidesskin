import {useState,useEffect} from 'react'
import {api} from './common'
const labels={heading:'Form heading',button:'Save button',subject:'First email subject',intro:'First email message',remind:'Reminder subject',last:'Final reminder subject',first:'First reminder · hours',second:'Final reminder · hours'}
const when=t=>t?new Date(t).toISOString().slice(0,16).replace('T',' '):'—'
const status=x=>x.stopped?'Stopped':x.returned?'Returned':x.states[0]==='Failed'?'Failed':x.confirmed?'Confirmed':x.requested?'Awaiting confirmation':x.states[0]
export default function SavedBags(){
 const [result,set]=useState(),[form,edit]=useState(),[busy,wait]=useState(false),[message,note]=useState(''),[filter,choose]=useState('All'),[q,search]=useState(''),[from,start]=useState(''),[to,end]=useState('')
 async function run(op='list',data={}){
  if(busy)return
  wait(true);note('')
  try{
   const r=await api('savedBags',{op,...data})
   set({...r,rows:data.cursor?[...result.rows,...r.rows]:r.rows})
   if(!form||op==='save')edit(r.settings)
   if(op==='verify')note('Gmail connection verified. No message sent.')
   if(op==='save')note('Settings saved for new requests.')
   if(op==='stop')note('Reminders stopped.')
  }catch(e){note(e.message)}finally{wait(false)}
 }
 useEffect(()=>{run()},[])
 const rows=(result?.rows||[]).filter(x=>{
  const day=when(x.time).slice(0,10)
  return (!from||day>=from)&&(!to||day<=to)&&(filter==='All'||status(x)===filter)&&[x.email,x.source,...x.items.map(i=>i.label+' '+i.name)].join(' ').toLowerCase().includes(q.toLowerCase())
 })
 return <div className="ta"><section>
 <div className="ta-controls"><h2>Saved bags</h2><button disabled={busy} onClick={()=>run()}>Refresh</button></div>
 <div role="status">{busy?'Loading…':message}</div>
 {result&&form&&<>
 <p>{result.connected?'Gmail configured · peptidesskin@gmail.com':'Email capture is hidden. Add PS_GMAIL_APP_PASSWORD for peptidesskin@gmail.com in Vercel Production and redeploy.'}</p>
 {result.connected&&<button disabled={busy} onClick={()=>run('verify')}>Verify Gmail</button>}
 <details><summary>Customize the form, emails and schedule</summary>
 <div className="ta-picks">{['enabled','reminders'].map(k=><label key={k}><input type="checkbox" checked={form[k]} onChange={e=>edit({...form,[k]:e.target.checked})}/>{k==='enabled'?'Enable email saves':'Offer optional reminders'}</label>)}</div>
 {Object.entries(labels).map(([k,title])=><div className="ta-controls" key={k}><label>{title}<input type={typeof form[k]==='number'?'number':'text'} min="1" max="168" maxLength={140} value={form[k]} onChange={e=>edit({...form,[k]:typeof form[k]==='number'?Number(e.target.value):e.target.value})}/></label></div>)}
 <p>Times apply to new bags after confirmation. Disabling reminders skips deliveries due while paused. Links expire after 30 days.</p>
 <button disabled={busy} onClick={()=>run('save',{settings:form})}>Save settings</button></details>
 <div className="ta-controls"><label>Email, product or source<input value={q} onChange={e=>search(e.target.value)}/></label><label>From UTC<input type="date" value={from} onChange={e=>start(e.target.value)}/></label><label>Through UTC<input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
 <label>Status<select value={filter} onChange={e=>choose(e.target.value)}>{['All','Sending','Accepted','Failed','Confirmed','Awaiting confirmation','Returned','Stopped'].map(x=><option key={x}>{x}</option>)}</select></label></div>
 <div className="ta-grid">{Object.entries({'Saved bags':rows.length,'Email accepted':rows.filter(x=>x.states[0]==='Accepted').length,'Reminders confirmed':rows.filter(x=>x.confirmed).length,'Restored bags':rows.filter(x=>x.returned).length}).map(([k,v])=><div key={k}>{k}<strong>{v}</strong></div>)}</div>
 <p>Filtered results from {result.rows.length} loaded bags. Accepted means the mail server took the message. Inbox placement is not reported.</p>
 {result.cursor&&<button disabled={busy} onClick={()=>run('list',{cursor:result.cursor})}>Load more</button>}
 </>}</section>
 {rows.map(x=><section key={x.id}><div className="ta-controls"><h3 style={{overflowWrap:'anywhere'}}>{x.email}</h3><b>{status(x)}</b></div>
 <p>{when(x.time)} UTC · {x.source} · Restored {when(x.returned)}</p>
 {x.items.map(i=><div key={i.id}>{i.label} · {i.name} × {i.qty}</div>)}
 <p>{x.states.map((s,i)=>(i?x.hours[i]+'h':'Initial')+' · '+(i&&s==='Scheduled'&&(x.returned||x.stopped)?'Cancelled':s)).join(' / ')}</p>
 {x.requested&&!x.stopped&&!x.returned&&<button disabled={busy} onClick={()=>run('stop',{id:x.id})}>Stop reminders</button>}
 </section>)}</div>
}
