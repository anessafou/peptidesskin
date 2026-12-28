import {deliver,mailState} from './mail'
import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {makeFunctionReference as ref} from 'convex/server'
import {envelope,records,merge} from './archive'
const hash=s=>createHash('sha256').update(s).digest('hex')
const fail=s=>{throw new RangeError(s)}
const addr='https://peptidesskin-store.vercel.app'
export const testEmail=s=>/^[a-z0-9._+-]+@example\.test$/i.test(s)
const day=()=>new Date().toISOString().slice(0,10)
export async function service(db,key,token){
 const read=async groups=>db.query(ref('editor:read'),{key,groups})
 const doc=(await read(['team']))[0]
 const team=JSON.parse(doc?.value||'{"people":{},"sessions":{}}')
 const box=team.service?envelope(key,team.service,true):{mail:[],reviews:[],accounts:{},days:{}}
 const save=async()=>{
  team.service=envelope(key,box)
  const value=JSON.stringify(team)
  if(Buffer.byteLength(value)>880000)fail('Preview storage is full.')
  if(!await db.mutation(ref('editor:commit'),{key,token,changes:[{name:'team',value,version:doc?.version||0}]}))fail('Another update arrived. Please retry.')
 }
 const identity=email=>box.accounts[hash(email)]
 const available=async email=>{
  const ops=JSON.parse((await read(['ops']))[0]?.value||'{}')
  const people=merge(await records(db,key,'customers'),envelope(key,ops.office,true).customers)
  return people.find(c=>c.defaultEmailAddress?.emailAddress?.toLowerCase()===email)
 }
 const mail=(email,subject,text,link='',event=randomUUID())=>{
  if(box.mail.some(m=>m.event===event))return
  box.mail.unshift({email,subject,text,link,event,time:Date.now()})
  box.mail=box.mail.slice(0,100)
 }
 async function request(email,existing,signupName){
  const demo=testEmail(email)
  if(!demo&&!mailState().active)fail('Private preview: use an @example.test address.')
  const contact=existing?null:await available(email)
  if(!existing&&!contact&&!signupName)return {ok:true}
  for(const [id,v] of Object.entries(box.accounts)){
   if(v.time&&v.time<=Date.now()-900000){
    if(!v.linked&&!v.generation)delete box.accounts[id]
    else {delete v.digest;delete v.time;delete v.signupName}
   }
  }
  const user=box.accounts[hash(email)]??={}
  if(user.time>Date.now()-45000)return {ok:true}
  const code=randomBytes(32).toString('hex')
  Object.assign(user,{time:Date.now(),digest:hash(code),credential:existing?hash(existing):null,mode:existing?'reset':contact?'activate':'signup',signupName:contact||existing?'':signupName,email})
  const subject=existing?'Reset your password':contact?'Activate your account':'Confirm your email address'
  const text='Choose a new password. This private link expires in 15 minutes and can only be used once. If you did not request it, you can ignore this message.'
  const link=addr+'/account#access='+code
  if(demo)mail(email,subject,text,link)
  await save()
  if(!demo){
   try{if(!await deliver({email,subject,text,link}))fail('Email unavailable.')}
   catch{delete user.digest;delete user.time;await save();fail('Email unavailable. Please retry later.')}
  }
  return {ok:true}
 }
 async function redeem(code,password,call){
  if(!/^[0-9a-f]{64}$/.test(code))fail('Invalid link.')
  const u=Object.values(box.accounts).find(v=>v.digest===hash(code)&&v.time>Date.now()-900000)
  if(!u)fail('This link expired or has already been used.')
  if(!testEmail(u.email)&&!mailState().active)fail('Email activation is currently disabled.')
  const email=u.email,existing=await call('query','password',{email})
  const person=await available(email)
  if(u.mode==='reset'&&u.credential!==hash(existing))fail('Request a new link.')
  if(u.mode==='signup'&&(existing||person||!u.signupName))fail('Request a new link.')
  if(u.mode==='activate'&&(!person||existing)||u.mode==='reset'&&!existing)fail('Request a new link.')
  const signupName=u.signupName
  delete u.credential;delete u.signupName;delete u.digest;delete u.time;box.mail=box.mail.filter(m=>!m.link.endsWith('#access='+code))
  u.generation=randomUUID()
  const previous=existing
  u.linked=person?.id
  await save()
  if(existing){
   const out=await call('mutation','credential',{email,password,previous})
   if(out.error)fail(out.error)
  }else{
   const name=signupName||[person?.firstName,person?.lastName].filter(Boolean).join(' ')||'Customer'
   const out=await call('mutation','register',{email,name,password,activation:true})
   if(out.error)fail(out.error)
  }
  return {ok:true}
 }
 async function review(user,orders,b){
  const order=orders.find(x=>x.code===b.code&&x.status==='Fulfilled')
  const item=order?.items.find(x=>x.id===b.id)
  const text=typeof b.text==='string'?b.text.trim():''
  if(!user||!item||!Number.isInteger(b.rating)||b.rating<1||b.rating>5||!text||text.length>1500)fail('Check your fulfilled order and review.')
  if(box.reviews.some(r=>r.code===order.code&&r.variant===b.id))fail('Already reviewed.')
  if(box.reviews.length>=300)fail('Review limit reached.')
  box.reviews.unshift({id:randomUUID(),variant:b.id,code:b.code,title:item.label,rating:b.rating,text,status:'Pending',time:Date.now()})
  await save();return {ok:true}
 }
 async function visit(type,id){
  if(!['visit','checkout','purchase'].includes(type)||!/^[0-9a-f-]{36}$/.test(id))return {ok:true}
  const d=box.days[day()]??={visit:[],checkout:[],purchase:[]}
  const marker=hash(id).slice(0,20)
  if(type!=='visit'&&!d.visit.includes(marker)&&d.visit.length<500)d.visit.push(marker)
  if(d[type].includes(marker)||d[type].length>=500)return {ok:true}
  d[type].push(marker)
  for(const k of Object.keys(box.days).sort().slice(0,-30))delete box.days[k]
  await save();return {ok:true}
 }
 return {identity,available,request,redeem,review,visit,save,mail,box}
}
export function messages(o,p){
 const summary=o.items.map(x=>x.qty+' × '+x.label+' · '+x.name).join('\n')
 const base={email:o.email,time:o._creationTime,link:addr+'/account'}
 const rows=[{...base,subject:'Order confirmation · '+o.code,text:summary+'\nTotal $'+(o.total/100).toFixed(2)+' · '+o.delivery+'\nPreview order only. No payment collected.'}]
 if(p?.tracking)rows.push({...base,subject:'Shipping update · '+o.code,text:p.carrier+' · '+p.tracking,time:p.history?.filter(x=>x.op==='tracking').at(-1)?.time||base.time})
 if(o.status!=='Unfulfilled')rows.push({...base,subject:o.status+' · '+o.code,text:'Order status: '+o.status+'. No real fulfillment or payment.'})
 return rows
}