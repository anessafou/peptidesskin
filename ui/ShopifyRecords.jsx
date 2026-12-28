import {useState,useEffect} from 'react'
import {Search,ChevronLeft,ChevronRight,LockKeyhole} from 'lucide-react'
const names={customers:'Customers',orders:'Manual orders',abandoned:'Abandoned checkouts',faq:'FAQs',facts:'Knowledge base'}
function rich(x){
 if(Array.isArray(x))return x.map(rich).join(' ')
 if(!x||typeof x!=='object')return String(x??'')
 return x.value??rich(x.children||[])
}
function field(v){
 if(!v)return ''
 try{return rich(JSON.parse(v))}catch{return v}
}
function address(a){return a?[a.company,a.address1,a.address2,a.city,a.provinceCode,a.zip,a.countryCodeV2].filter(Boolean).join(', '):''}
function entry(r,group){
 const f=Object.fromEntries((r.fields||[]).map(x=>[x.key,field(x.value)]))
 const id=r.id.split('/').pop(),date=(r.createdAt||r.updatedAt||'').slice(0,10)
 let title,summary,status,details={}
 if(group==='customers'){
  const email=r.defaultEmailAddress,phone=r.defaultPhoneNumber
  summary=email?.emailAddress||phone?.phoneNumber||'No contact'
  title=[r.firstName,r.lastName].filter(Boolean).join(' ')||'Customer #'+id
  status=email?.marketingState||'NO EMAIL'
  details={'Email':email?.emailAddress,'Phone':phone?.phoneNumber,'Email consent':status,'SMS consent':phone?.smsMarketingConsent?.state,'Created':r.createdAt,'Customer status':r.state,'Shopify orders':String(r.numberOfOrders),'Address':address(r.defaultAddress),'Tags':r.tags?.join(', '),'Notes':r.note}
 }else if(group==='abandoned'||group==='orders'){
  const m=r.totalPriceSet?.shopMoney
  title=r.contact?.name||r.contact?.email||'Checkout #'+id
  summary=r.contact?.email||r.contact?.phone||'No contact'
  status=r.status||(r.completedAt?'Completed':'Abandoned');if(group==='orders')title=(r.code||'Draft')+' · '+title
  details={Shipping:group==='orders'?r.delivery:'','Customer ID':r.customer?.id?.split('/').pop(),'Contact':summary,'Created':r.createdAt,'Items':r.lineItems.nodes.map(x=>[x.quantity+' × '+x.title,x.variantTitle,x.sku].filter(Boolean).join(' · ')).join('\n'),'Total':m?.amount+' '+m?.currencyCode,'Ship to':address(r.shippingAddress),'Notes':r.note}
 }else if(group==='faq'){
  title=f.question||r.handle;summary=f.answer||'No answer';status=r.capabilities?.publishable?.status||'Imported'
  details={Answer:f.answer,Handle:r.handle,Updated:r.updatedAt}
 }else{
  title=f.title||r.handle;status=f.published==='true'?'Published':'Not published'
  details=Object.fromEntries(Object.entries(f).filter(([,v])=>v).map(([k,v])=>[k.replaceAll('_',' '),v]))
  summary=Object.entries(f).find(([k,v])=>k.startsWith('value_')&&v)?.[1]||Object.entries(f).find(([k,v])=>k.startsWith('suggested_value')&&v)?.[1]||f.category||r.handle
 }
 if(r.privateDraft)status='Private draft'
 return {raw:r,id,title,summary,status,date,details}
}

export function ShopifyRecords({catalog,refresh}){
 const [editing,edit]=useState(null),[busy,lock]=useState(false),[notice,message]=useState('')
 async function save(op,id,fields){
  if(busy)return
  if(op==='remove'&&!confirm('Delete this local record?'))return
  if(op==='submit'&&!confirm('Create a test order and reserve preview stock? No payment or email.'))return
  lock(true);message('')
  try{
   const r=await fetch('/api/shopify-records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id,fields,group,revision:data.revision,confirm:op==='submit'})})
   const out=await r.json()
   if(!r.ok)throw Error(out.error||'Save failed.')
   edit(null);message(out.preview?'Draft ready in Service desk. No email sent.':out.code?'Test order '+out.code+' created. Open Orders to manage it.':op==='remove'?'Removed.':'Saved.')
   repeat(v=>v+1)
   if(out.code)refresh()
  }catch(e){message(e.message)}finally{lock(false)}
 }
 const [group,select]=useState(()=>{const g=new URLSearchParams(location.search).get('shopify');return Object.hasOwn(names,g)?g:'customers'})
 const [data,set]=useState(),[q,search]=useState(''),[status,filter]=useState(''),[page,turn]=useState(0),[open,expand]=useState(''),[error,fail]=useState(''),[retry,repeat]=useState(0)
 useEffect(()=>{
  const abort=new AbortController()
  set(null);fail('');search('');filter('');turn(0);expand('')
  fetch('/api/shopify-records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({group}),signal:abort.signal,cache:'no-store'}).then(async r=>{
   if(!r.ok)throw Error(r.status===403?'Sign in as the store owner to continue.':'Snapshot unavailable. Please retry.')
   const v=await r.json()
   if(!abort.signal.aborted)set({...v,group,rows:v.rows.map(row=>entry(row,group))})
  }).catch(e=>{if(!abort.signal.aborted)fail(e.message)})
  return ()=>abort.abort()
 },[group,retry])
 const rows=data?.group===group?data.rows:[]
 const found=rows.filter(x=>(!status||x.status===status)&&(!q||JSON.stringify(x).toLowerCase().includes(q.trim().toLowerCase())))
 const pages=Math.max(1,Math.ceil(found.length/20))
 return <section className="snapshot panel"><div className="snapshot-top"><LockKeyhole size={15}/>Owner only · Shopify import {data?.date} · {singular[group]?'Private changes in Convex':'Read only'}</div>
 <div className="snapshot-groups">{Object.entries(names).map(([k,n])=><button key={k} aria-pressed={group===k} disabled={busy} onClick={()=>{edit(null);message('');select(k);const u=new URL(location.href);u.searchParams.set('shopify',k);history.replaceState(history.state,'',u)}}>{n} <b>{data?.counts[k]}</b></button>)}</div>
 <p>{group==='customers'?'Original marketing preferences are preserved. These contacts do not have automatic sign-in access.':group==='orders'?'Edit drafts before submitting. Test orders reserve preview stock only. No payments or emails.':group==='abandoned'?'Follow-up records only. No messages or recovery links are sent.':'Imported content is separate from the public site. Drafts and suggestions stay private.'}</p>
 {error?<div role="alert">{error} <button onClick={()=>repeat(retry+1)}>Retry</button></div>:!data||data.group!==group?<p>Loading records…</p>:<>
 {!editing&&<RecordsCSV {...{group,rows:found,save,busy,message}}/>}
 {singular[group]&&!editing&&<button className="snapshot-launch" disabled={busy} onClick={()=>{edit({});message('')}}>Create {singular[group]}</button>}
 {notice&&<p role="status" className="record-notice">{notice}</p>}
 {editing?<RecordForm {...{catalog,group,busy,save}} contacts={data.contacts} row={editing} close={()=>{edit(null);message('')}}/>:<>
 <div className="snapshot-controls"><label><Search size={15}/><input aria-label="Search Shopify records" value={q} onChange={e=>{search(e.target.value);turn(0)}} placeholder="Search records" /></label>
 <select aria-label="Filter by status" value={status} onChange={e=>{filter(e.target.value);turn(0)}}><option value="">All statuses</option>{[...new Set(rows.map(x=>x.status))].map(s=><option key={s} value={s}>{s} ({rows.filter(x=>x.status===s).length})</option>)}</select>
 <span role="status">{found.length} records</span></div>
 {found.slice(20*page,20*page+20).map(x=><div className="snapshot-item" key={x.id}>
 <button onClick={()=>expand(open===x.id?'':x.id)} aria-expanded={open===x.id}><span><b>{x.title}</b><small>{x.summary}</small></span><span>{x.status}</span><time>{x.date}</time><ChevronRight size={16}/></button>
 {open===x.id&&<><div className="record-actions">
 {singular[group]&&!x.raw.code&&!x.raw.locked&&<button disabled={busy} onClick={()=>{edit(x.raw);message('');document.querySelector('.snapshot').scrollIntoView()}}>Edit {singular[group]}</button>}
 {group==='abandoned'&&<button disabled={busy} onClick={()=>save('reminder',x.raw.id)}>Preview reminder</button>}
 {group==='orders'&&!x.raw.code&&<button disabled={busy} onClick={()=>save('submit',x.raw.id)}>Create test order</button>}
 {x.raw.id.startsWith('local-')&&!x.raw.locked&&<button disabled={busy} onClick={()=>save('remove',x.raw.id)}>Delete local record</button>}
 </div><dl>{Object.entries({'Record ID':x.id,...x.details}).filter(([,v])=>v).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></>}</div>)}
 <div className="snapshot-pager"><button disabled={!page} aria-label="Previous records" onClick={()=>turn(page-1)}><ChevronLeft size={17}/></button>{page+1} / {pages}<button disabled={page+1>=pages} aria-label="Next records" onClick={()=>turn(page+1)}><ChevronRight size={17}/></button></div></>}</>}
 </section>
}function RecordForm(props){
 return ['facts','faq'].includes(props.group)?<Knowledge {...props}/>:<CommerceForm {...props}/>
}
function CommerceForm({group,row={},contacts,catalog,save,close,busy}){

 const customer=group==='customers',order=group==='orders',a=row.defaultAddress||{}
 const [keep,preserve]=useState(!!row.id&&!order&&!customer)
 const [items,change]=useState(()=>order&&row.id?row.lineItems.nodes.map(x=>({id:x.id,qty:x.quantity})):[{id:'',qty:1}])
 const [delivery,ship]=useState(row.delivery||'Economy')
 const [who,choose]=useState(row.customer?.id||'')
 const [query,find]=useState('')
 const field=(key,label,v,type='text')=><label>{label}<input name={key} type={type} defaultValue={v||''}/></label>
 const subtotal=items.reduce((s,x)=>s+(catalog.find(y=>y.id===x.id)?.price||0)*x.qty,0)
 return <form className="record-form" onSubmit={e=>{e.preventDefault();save('save',row.id,{...Object.fromEntries(new FormData(e.currentTarget)),items,keep,delivery,customerId:who})}}>
 <strong>{row.id?'Edit':'New'} {singular[group]}</strong>
 {customer?<div className="record-grid">{field('firstName','First name',row.firstName)}{field('lastName','Last name',row.lastName)}{field('email','Email',row.defaultEmailAddress?.emailAddress,'email')}{field('phone','Phone',row.defaultPhoneNumber?.phoneNumber,'tel')}{field('address1','Street',a.address1)}{field('address2','Apt / suite',a.address2)}{field('city','City',a.city)}{field('provinceCode','State code',a.provinceCode)}{field('zip','ZIP',a.zip)}{field('countryCodeV2','Country code',a.countryCodeV2||(!row.id?'US':''))}{field('tags','Tags (comma separated)',row.tags?.join(', '))}</div>:<>
 <label>Find customer<input value={query} onChange={e=>find(e.target.value)} placeholder="Search by name, email or phone"/></label>
 <label>Customer<select required value={who} onChange={e=>choose(e.target.value)}><option value="">Select customer</option>{contacts.filter(c=>c.id===who||c.label.toLowerCase().includes(query.trim().toLowerCase())).map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
 {order?<label>Shipping<select value={delivery} onChange={e=>ship(e.target.value)}><option value="Economy">Economy · $9.99</option><option value="Standard">Standard · $18.99</option></select></label>:<label>Follow-up status<select name="status" defaultValue={row.status||(row.completedAt?'Recovered':'Abandoned')}>{['Abandoned','Contacted','Recovered','Closed'].map(s=><option key={s}>{s}</option>)}</select></label>}
 {!order&&row.id&&<label><input type="checkbox" checked={keep} onChange={e=>preserve(e.target.checked)}/> Keep existing items and total</label>}
 {!keep&&<>{items.map((x,i)=><div className="record-line" key={i}>
 <select required aria-label="Variant" value={x.id} onChange={e=>change(items.map((y,j)=>j===i?{...x,id:e.target.value}:y))}><option value="">Choose variant</option>{catalog.map(v=><option key={v.id} value={v.id}>{v.label} · {v.name} · ${(v.price/100).toFixed(2)}</option>)}</select>
 <input required aria-label="Quantity" type="number" min="1" max="99" value={x.qty||''} onChange={e=>change(items.map((y,j)=>i===j?{...x,qty:Number(e.target.value)}:y))}/>
 <button type="button" disabled={items.length===1} onClick={()=>change(items.filter((_,j)=>j!==i))}>Remove</button></div>)}
 <button type="button" onClick={()=>change([...items,{id:'',qty:1}])}>Add item</button> <b>{order?'Total':'Subtotal'} ${((subtotal+(order?delivery==='Standard'?1899:999:0))/100).toFixed(2)}</b></>}
 </>}
 <label>Internal notes<textarea name="note" maxLength={2000} defaultValue={row.note||''}/></label>
 <button disabled={busy} type="submit">Save {singular[group]}</button> <button disabled={busy} type="button" onClick={close}>Cancel</button>
 </form>
}
const singular={faq:'FAQ',facts:'fact',orders:'draft order',customers:'customer',abandoned:'checkout'}

function Knowledge({row,group,save,close,busy}){
 const current=row.id?entry(row,group):{}
 return <form className="record-form" onSubmit={e=>{e.preventDefault();save('save',row.id,Object.fromEntries(new FormData(e.currentTarget)))}}>
 <b>Private draft · original preserved in the backup</b>
 <label>{group==='faq'?'Question':'Title'}<input name="title" required maxLength={500} defaultValue={current.title}/></label>
 <label>{group==='faq'?'Answer':'Fact'}<textarea name="answer" rows={8} required maxLength={16000} defaultValue={current.summary}/></label>
 <button type="submit" disabled={busy}>Save draft</button> <button type="button" onClick={close}>Cancel</button></form>
}
const keys=['firstName','lastName','email','phone','address1','address2','city','provinceCode','zip','countryCodeV2','tags','note']
function parseCsv(s){
 const rows=[];let row=[],v='',q=false
 for(let i=0;i<=s.length;i++){
  const c=s[i]??'\n'
  if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q}
  else if(!q&&(c===','||c==='\n')){row.push(v.trim());v='';if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}}
  else v+=c
 }
 const h=rows.shift()||[]
 if(q||!h.some(k=>['email','phone'].includes(k))||new Set(h).size!==h.length||h.some(k=>!keys.includes(k))||!rows.length||rows.some(r=>r.length!==h.length))throw Error()
 return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i].replace(/^'(?=[=+@-])/,'')])))
}
function RecordsCSV({group,rows,save,busy,message}){
 function download(){
  const customers=group==='customers'
  const data=[customers?keys:['id','title','summary','status','date'],...rows.map(({raw:r,...x})=>customers?keys.map(k=>({email:r.defaultEmailAddress?.emailAddress,phone:r.defaultPhoneNumber?.phoneNumber,tags:r.tags?.join(', '),...r.defaultAddress}[k]??r[k])):[x.id,x.title,x.summary,x.status,x.date])]
  const csv=data.map(row=>row.map(v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(',')).join('\r\n')
  const link=document.createElement('a');link.download=group+'.csv';link.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 return <div className="record-actions"><button onClick={download}>Export CSV ({rows.length})</button>
 {group==='customers'&&<label className="snapshot-launch">Import customer CSV<input type="file" accept=".csv" hidden disabled={busy} onChange={async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return
  try{if(file.size>190000)throw Error();const rows=parseCsv((await file.text()).replace(/^\uFEFF/,''));if(confirm('Add '+rows.length+' contacts without marketing consent? Duplicate contacts will cancel this batch.'))save('import',null,rows)}
  catch{message('Use the export headers, with email or phone. Limit 190 KB.')}
 }}/></label>}</div>
}
