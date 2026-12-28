import {useState,useEffect} from 'react'
async function request(body){
 const r=await fetch('/api/saved-bag',{method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'origin',credentials:'omit',body:JSON.stringify(body)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Please try again later.')
 return result
}
export function SaveBag({bag}){
 const [cfg,set]=useState(),[busy,wait]=useState(false),[status,note]=useState('')
 useEffect(()=>{request({op:'config'}).then(set).catch(()=>set(null))},[])
 if(!cfg?.enabled)return null
 async function submit(e){
  e.preventDefault()
  const f=new FormData(e.currentTarget)
  wait(true);note('')
  try{
   let source
   try{source=JSON.parse(sessionStorage.getItem('ps-traffic-'+new Date().toISOString().slice(0,10)))?.source}catch{}
   const result=await request({op:'create',email:String(f.get('email')).trim(),requested:f.has('reminders'),source,items:bag.map(({id,qty})=>({id,qty}))})
   note('Check your email for the private link.'+(result.requested?' Confirm reminders in the message if you want them.':''))
  }catch(e){note(e.message)}finally{wait(false)}
 }
 return <form className="ps-save" onSubmit={submit}><h2>{cfg.heading}</h2>
 <label>Email address<input type="email" name="email" autoComplete="email" maxLength={240} required placeholder="you@example.com"/></label>
 {cfg.reminders&&<label className="ps-opt"><input type="checkbox" name="reminders"/>Send two optional reminders {cfg.first} and {cfg.second} hours after I confirm. I can unsubscribe anytime.</label>}
 <button disabled={busy}>{busy?'Sending…':cfg.button}</button>
 <small>We keep your email and saved items for 30 days. <a href="/policies/privacy-policy">Privacy policy</a></small>
 <div role="status">{status}</div></form>
}
export function RestoreBag({bag,update}){
 const [link,set]=useState(),[busy,wait]=useState(false),[status,note]=useState('')
 useEffect(()=>{
  const m=location.hash.match(/^#bag-(open|confirm|stop)=([a-f0-9]{48}\.[a-f0-9]{64})$/)
  if(m)set({op:m[1],token:m[2]})
  else if(location.hash==='#bag-sample')set({op:'sample'})
 },[])
 if(!link&&!status)return null
 async function run(){
  wait(true)
  try{
   const result=await request(link)
   if(link.op==='open'||link.op==='sample'){
    const items=new Map(bag.map(x=>[x.id,x]))
    for(const item of result.items)items.set(item.id,{...item,qty:Math.max(item.qty,Number(items.get(item.id)?.qty||0))})
    update([...items.values()])
   }
   note({sample:'Test item restored. No order was placed.',open:'Bag restored. Reminders for this bag have stopped.',confirm:'Your two reminders are confirmed.',stop:'You have unsubscribed from saved bag reminders.'}[link.op])
   history.replaceState(history.state,'','/cart');set(null)
  }catch(e){note(e.message)}finally{wait(false)}
 }
 return <aside className="ps-save ps-restore">{link&&<><h2>{({sample:'Saved bag test · one sample item',open:'Your saved selection',confirm:'Confirm email reminders',stop:'Email preferences'})[link.op]}</h2>
 {link.op==='open'&&<p>Restore your saved items without removing items already here.</p>}
 <button disabled={busy} onClick={run}>{({sample:'Add test item to this browser',open:'Restore my bag',confirm:'Confirm my two reminders',stop:'Unsubscribe from reminders'})[link.op]}</button></>}
 <div role="status">{status}</div></aside>
}
