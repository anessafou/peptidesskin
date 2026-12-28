import {makeFunctionReference} from 'convex/server'
import {randomUUID,createHash,randomBytes} from 'node:crypto'
import sanitize from './server-sanitize.cjs'

export async function openEditor(db,key,token,action,body,limited){
 const ref=n=>makeFunctionReference('editor:'+n)
 const groups=new Set()
 if(!limited&&(action==='dashboard'||(action==='ops'&&['page','editArticleDraft'].includes(body.op))))groups.add('articleDrafts')
 if(limited||action==='admin'||action==='adminLogout'||action==='dashboard'||action==='ops')groups.add('team')
 if(['desk','dashboard','ops','manage','quote','place','declare','inventory'].includes(action))groups.add('catalog')
 if(['desk','dashboard','ops','status','account'].includes(action))groups.add('ops')
 if(['dashboard','manage','quote','place'].includes(action))groups.add('management')
 if(['dashboard','place'].includes(action)||action==='quote'&&body.cartRef)groups.add('carts')
 const docs=groups.size?await db.query(ref('read'),{key,groups:[...groups]}):[]
 const data={},versions={},dirty=new Map()
 const pages={}
 for(const {name,value,version} of docs){
  versions[name]=version
  if(name.startsWith('page:'))pages[name.slice(5)]=JSON.parse(value)
  else data[name]=JSON.parse(value)
 }
 const read=(name,init={})=>data[name]??init
 const write=(name,obj)=>{
  if(name==='ops'){
   const {pages:updated,...rest}=obj
   if(body.op==='page')dirty.set('page:'+body.id,updated[body.id])
   obj=rest
  }
  data[name]=obj
  dirty.set(name,obj)
 }
 const settings=()=>read('management',{codes:{},seo:{},notes:{}})
 async function flush(){
  if(!dirty.size)return
  const changes=Array.from(dirty,([name,x])=>({name,value:x===null?null:JSON.stringify(x),version:versions[name]||0}))
  if(changes.some(c=>c.value&&Buffer.byteLength(c.value)>950000))throw new RangeError('Record too large. Reduce its size before saving.')
  const ok=await db.mutation(ref('commit'),{key,token,changes})
  if(!ok)throw new RangeError('Another change was saved first. Refresh and try again.')
  dirty.clear()
 }
 async function upload(result,article){
  const url=await db.mutation(ref('upload'),{key,token})
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':article?'image/avif':'image/webp'},body:result})
  if(!r.ok)throw new RangeError('Image upload failed.')
  const {storageId}=await r.json()
  return {src:'/api/media?id='+storageId}
 }
 async function discardMedia(id){
  if(!await db.mutation(ref('discardMedia'),{key,token,id}))throw new RangeError('Image still in use.')
  return {ok:true}
 }
 function restore(path){
  if(!Object.hasOwn(pages,path))throw new RangeError('No saved edits.')
  dirty.set('page:'+path,null)
  return {ok:true}
 }
 const state=()=>({drafts:{},theme:{},payments:{},campaigns:[],flow:{},...read('ops'),pages})


const digest=x=>createHash('sha256').update(x).digest('hex')
function role(token){
 const s=read('team').sessions?.[token]
 return s&&s.until>Date.now()?read('team').people[s.id]?.role:null
}
function staffLogin(pass,token){
 const t=read('team')
 const id=Object.keys(t.people||{}).find(k=>t.people[k].digest===digest(pass))
 if(!id)return false
 for(const [k,v] of Object.entries(t.sessions))if(v.until<=Date.now())delete t.sessions[k]
 t.sessions[token]={id,until:Date.now()+28800000}
 write('team',t)
 return true
}
function logout(token){
 const t=read('team')
 if(t.sessions?.[token]){delete t.sessions[token];write('team',t)}
}
function summary(){
 const {people}=read('team',{people:{}})
 const {pages,office,...other}=state()
 return {...other,articleDrafts:read('articleDrafts'),snapshot:null,people:Object.entries(people).map(([id,{name,role}])=>({id,name,role})),carts:Object.values(read('carts')).filter(x=>!x.completed).map(({ref,...x})=>({...x,abandoned:Date.now()-x.time>900000})),legacy:[]}
}
function cart(ref,items,total,completed=false){
 if(!/^[a-f0-9-]{36}$/.test(ref))return
 const c=read('carts')
 if(c[ref]?.completed)return
 c[ref]={ref,time:Date.now(),total,completed,items:items.map(x=>({id:x.id,qty:x.qty,label:x.label+' · '+x.name}))}
 write('carts',Object.fromEntries(Object.entries(c).filter(([,x])=>!x.completed).slice(-80)))
}
const reject=m=>{throw new RangeError(m)}
const field=(x,n=150)=>typeof x==='string'&&x.trim()&&x.length<=n?x.trim():reject('Check the required fields and their length.')
const cents=x=>Number.isSafeInteger(x)&&x>0&&x<=10000000?x:reject('Check the amount.')
function update(b,records,all){
 const s=state(),{op,id}=b
 if(op==='editArticleDraft'){
  const drafts=read('articleDrafts')
  if(!Object.hasOwn(drafts,id)||drafts[id].revision!==b.revision)reject('Refresh to review the latest draft.')
  const d=drafts[id]
  drafts[id]={...d,title:field(b.title,190),seo:field(b.seo,160),desc:field(b.desc,500),excerpt:field(b.excerpt,500),body:field(b.body,180000),updated:Date.now(),revision:d.revision+1}
  write('articleDrafts',drafts)
  return {ok:true}
 }
 if(op==='invite'||op==='revoke'){
  const t=read('team',{people:{},sessions:{}})
  if(op==='invite'){
   if(!['Inventory','Viewer'].includes(b.role))reject('Choose a role.')
   const code=randomBytes(18).toString('hex')
   t.people[randomUUID()]={name:field(b.name),digest:digest(code),role:b.role}
   write('team',t)
   return {code}
  }
  if(!Object.hasOwn(t.people,id))reject('Unknown staff member.')
  delete t.people[id];write('team',t);return {ok:true}
 }
 if(op==='theme'){
  if(b.reset)s.theme={}
  else{
   if(!/^#[a-f0-9]{6}$/i.test(b.color))reject('Choose a color.')
   s.theme={color:b.color,banner:b.banner?.trim()?field(b.banner,140):'',headline:field(b.headline,100),intro:b.intro?field(b.intro,350):'',button:b.button?field(b.button,45):''}
  }
 }else if(op==='draft'){
  if(!Array.isArray(b.items)||!b.items.length||b.items.length>50)reject('Add at least one item.')
  const items=b.items.map(({id,qty})=>{
   const x=records.catalog.find(y=>y.id===id)
   if(!x||!Number.isInteger(qty)||qty<1||qty>99)reject('Check variant and quantity.')
   return {id,qty,label:x.label+' · '+x.name,price:x.price}
  })
  const key=randomUUID()
  s.drafts[key]={id:key,items,name:field(b.name),time:Date.now(),total:items.reduce((a,x)=>a+x.price*x.qty,0)}
 }else if(op==='discard'){
  delete s.drafts[id]
 }else if(op==='campaign'||op==='flow'){
  const message={subject:field(b.subject),body:field(b.body,3000)}
  if(op==='campaign')s.campaigns.unshift({...message,id:randomUUID(),time:Date.now()})
  else s.flow={...message,enabled:!!b.enabled}
 }else if(op==='removeCampaign'){
  s.campaigns=s.campaigns.filter(x=>x.id!==id)
 }else if(['capture','refund','tracking'].includes(op)){
  const o=records.orders.find(x=>x.code===id)
  if(!o)reject('Order not found.')
  if(o.receipt&&op!=='tracking')reject('Manage this payment directly with the provider.')
  const p=s.payments[id]??={paid:0,refunded:0,history:[]}
  if(op==='capture'){
   if(p.paid||o.status==='Cancelled')reject('This order cannot be charged.')
   p.paid=o.total
  }
  if(op==='refund'){
   if(cents(b.amount)>p.paid-p.refunded)reject('Refund exceeds the remaining balance.')
   p.refunded+=b.amount
  }
  if(op==='tracking'){
   if(o.status==='Cancelled')reject('Order cancelled.')
   p.tracking=field(b.tracking,80);p.carrier=field(b.carrier,50)
  }
  p.history.push({op,time:Date.now(),amount:op==='capture'?o.total:op==='refund'?b.amount:0})
 }else if(op==='page'){
  const old=Object.hasOwn(all,id)?all[id]:null
  if(typeof id!=='string'||(!old&&!b.create))reject('Select an existing page or create a new one.')
  if(old&&b.revision!==undefined&&b.revision!==(versions['page:'+id]||0))reject('This page changed. Reopen it before saving.')

  if(!old&&(!/^\/(products|blogs\/news|pages|collections)\/[a-z0-9-]{1,90}$/.test(id)||id.endsWith('/-')))reject('Use a valid URL handle.')
  if(b.create&&old)reject('That URL already exists.')
  const kind=old?.kind||({products:'product',blogs:'article',collections:'collection',pages:'page'})[id.split('/')[1]]
  if(!['product','article','collection','page'].includes(kind))reject('This page is managed in the theme.')
  const title=field(b.title)
  const cover=x=>typeof x==='string'&&/^\/(?:cdn\/|api\/media\?id=)/.test(x)&&!x.includes('..')&&!x.includes('\\')&&x.length<500?x:reject('Choose a catalog image.')
  const page={...old,path:id,kind,title,seo:old?.seo||title+' | Peptides Skin',desc:kind==='collection'&&!b.desc?.trim()?title:field(b.desc,500),canonical:'https://peptidesskin.com'+id,body:sanitize(b.body===''?'':field(b.body,180000),{allowedTags:[...sanitize.defaults.allowedTags,'img','summary','details','figure','figcaption','sub','sup'],allowedAttributes:{'*':['id'],a:['href','title'],img:['src','alt','loading'],td:['colspan','rowspan']},allowedSchemes:['https','http','mailto','tel'],allowProtocolRelative:false})}
  if(kind==='product'||kind==='article'&&b.cover){
   page.cover=cover(b.cover);page.coverAlt=title
   if(kind==='article')page.date=old?.date||new Date().toISOString()
   else{
    page.label=field(b.label,90)
    if(!Array.isArray(b.variants)||!b.variants.length||b.variants.length>100)reject('Enter 1 to 100 variants.')
    page.variants=b.variants.map(v=>{
     const prior=old?.variants.find(x=>x.id===v.id)
     if(!prior&&(!Number.isInteger(v.initial)||v.initial<0||v.initial>100000))reject('Check initial inventory.')
     return {id:prior?.id||randomUUID(),name:field(v.name),image:cover(v.image||page.cover),price:(cents(v.price)/100).toFixed(2),...(prior?prior.initial!=null?{initial:prior.initial}:{}:{initial:v.initial})}
    })
    if(old?.variants.some(v=>!page.variants.some(x=>x.id===v.id))||new Set(page.variants.map(x=>x.id)).size!==page.variants.length)reject('Keep all existing variants.')
    page.fromPrice=Math.min(...page.variants.map(x=>+x.price))
   }
  }
  if(kind==='article')page.date=old?.date||new Date().toISOString()
  if(kind==='collection'&&!(id==='/collections/all'&&!b.items.length))page.items=Object.values(all).filter(p=>p.kind==='product'&&b.items.includes(p.path)).map(p=>p.path)
  if(kind==='article'&&b.create){
   const drafts=read('articleDrafts')
   if(drafts[id]){
    if(b.draftRevision!==drafts[id].revision)reject('Check the latest editorial draft before publishing.')
    delete drafts[id]
    write('articleDrafts',drafts)
   }
   if(b.seo)page.seo=field(b.seo,160)
   if(b.excerpt)page.excerpt=field(b.excerpt,500)
   if(b.coverAlt)page.coverAlt=field(b.coverAlt,240)
  }
  s.pages[id]=page
 }else reject('Unknown operation.')
 write('ops',s)
 return {ok:true}
}

 return {settings,state,write,flush,upload,discardMedia,restore,summary,role,staffLogin,logout,cart,update,
  revision:id=>versions['page:'+id]||0}
}
