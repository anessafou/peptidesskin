import {useState,useEffect} from 'react'
import {Shell,Notice,Field,Address,payload,api,useTask,Orders,money} from '../ui/common'
import {ArrowRight,LogOut} from 'lucide-react'
export default function Account(){
 const [me,set]=useState(null),[register,mode]=useState(false),[saved,note]=useState(''),{busy,error,run,err}=useTask()
 const [recover,start]=useState(false),[code,access]=useState('')
 useEffect(()=>{const k=location.hash.match(/^#access=([a-f0-9]{64})$/)?.[1];if(k){access(k);start(true);history.replaceState(null,'',location.pathname)}},[])
 const load=async()=>set(await api('account'))
 useEffect(()=>{run(load)},[])
 const u=me?.user
 function submit(e){e.preventDefault();const values=Object.fromEntries(new FormData(e.currentTarget));run(async()=>{if(register){await api('signup',values);mode(false);note(me.emailEnabled?'Check your inbox for a one-time link to set your password.':'Check the private test inbox for your verification link.');return}
 await api('login',values);note('');await load();if(new URLSearchParams(location.search).get('next')==='checkout')location.href='/checkout'})}
 function edit(e){e.preventDefault();const data=payload(e.currentTarget);run(async()=>{await api('profile',data);await load();note('Address saved.')})}
 return <Shell title="My account"><Notice message={error}/>{!me? <p>Loading account…</p>:recover?<Recovery enabled={me.emailEnabled} code={code} cancel={()=>{access('');start(false);run(load)}}/>:!u?
 <form className="panel auth" onSubmit={submit}><div className="eyebrow"><b/>Customer account</div><h1>{register?'Create account':'Welcome back'}</h1><p className="muted">{me.emailEnabled?'Use your customer email. Existing customers can activate their account below.':'Private preview · Use an @example.test email. No external email is sent.'}</p>
 {register&&<Field name="name" label="Full name"/>}<Field label="Email" name="email" type="email"/>{saved&&<p role="status">{saved}</p>}{!register&&<Field label="Password" name="password" type="password" minLength={10} placeholder="At least 10 characters" autoComplete="current-password"/>}
 <button disabled={busy} className="primary">{register?'Request verification link':'Sign in'} <ArrowRight size={17}/></button>
 <button className="switch" type="button" onClick={()=>{mode(!register);note('');err('')}}>{register?'Already registered? Sign in':'New here? Create an account'}</button><button type="button" className="switch" onClick={()=>{start(true);err('')}}>Forgot password or activate account</button></form>:
 <><div className="row titlebar"><h1>Hi, {u.name.split(' ')[0]}</h1><button className="lightbtn" onClick={()=>run(async()=>{await api('logout');set({...me,user:null,orders:[]});mode(false);note('')})}>Sign out <LogOut size={16}/></button></div>
 <div className="columns"><section className="panel"><div className="row"><h2>Order history</h2><small>{me.orders.length} {me.orders.length===1?'order':'orders'}</small></div><Orders orders={me.orders}/><Reviews orders={me.orders}/></section><form className="panel" onSubmit={edit} onChange={()=>note('')}><h2>Account details</h2><p className="muted">{u.email}</p><Address user={u}/><button disabled={busy} className="primary">Save address</button><p role="status">{saved}</p></form></div><ChangePassword done={()=>{set({...me,user:null,orders:[]});mode(false);note('Password updated. Sign in again on each device.')}}/></>}</Shell>
}
function ChangePassword({done}){
 const {busy,error,run}=useTask()
 function submit(e){
  e.preventDefault()
  const {current,password,confirm}=Object.fromEntries(new FormData(e.currentTarget))
  run(async()=>{
   if(password!==confirm)throw Error('The new passwords do not match.')
   await api('changePassword',{current,password})
   done()
  })
 }
 return <details className="panel"><summary>Change password</summary>
  <form className="record-form" onSubmit={submit}>
   <Notice message={error}/>
   <Field label="Current password" name="current" type="password" autoComplete="current-password"/>
   <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={10} maxLength={128}/>
   <Field label="Confirm new password" name="confirm" type="password" autoComplete="new-password" minLength={10} maxLength={128}/>
   <button className="primary" disabled={busy}>Save and sign out everywhere</button>
  </form></details>
}
function Recovery({cancel,code,enabled}){
 const {busy,error,run}=useTask()
 const [message,set]=useState('')
 function submit(e){
  e.preventDefault();const data=Object.fromEntries(new FormData(e.currentTarget))
  run(async()=>{
   if(code){await api('redeem',{code,password:data.password});set('Password saved. Sign in with your new password.')}
   else {await api('access',data);set(enabled?'If your email is eligible, check your inbox for a link valid for 15 minutes.':'If your test address is eligible, a link is available in the private test inbox for 15 minutes.')}
  })
 }
 return <form className="panel auth" onSubmit={submit}><h1>{code?'Choose password':'Activate or reset'}</h1><Notice message={error}/>
 {message?<p role="status">{message}</p>:<>
 <p>{enabled?'Use your existing customer email.':'Private preview · Only @example.test addresses can receive test links. No external email is sent.'}</p>
 {code?<Field name="password" type="password" label="New password" minLength={10} autoComplete="new-password"/>:<Field name="email" type="email" label="Email"/>}
 <button className="primary" disabled={busy}>{code?'Save password':enabled?'Request link':'Request test link'}</button></>}
 <button type="button" className="switch" onClick={cancel}>Back to sign in</button></form>
}
function Reviews({orders}){
 const {busy,error,run}=useTask()
 const [note,set]=useState('')
 return <><Notice message={error}/><p>{note}</p>{orders.filter(x=>x.status==='Fulfilled').flatMap(o=>o.items.map(x=><details key={o.code+x.id} className="ps-mail"><summary>Review {x.label} · {o.code}</summary>
 <form className="record-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(async()=>{await api('review',{code:o.code,id:x.id,rating:Number(f.get('rating')),text:f.get('text')});set('Thank you. Your review is pending moderation.')})}}>
 <label>Rating<select name="rating">{[5,4,3,2,1].map(n=><option key={n}>{n}</option>)}</select></label><label>Review<textarea name="text" required maxLength={1500}/></label><button type="submit" disabled={busy}>Submit review</button></form></details>))}</>
}
