import {Directory} from './Directory'
import {useState,useEffect,useRef} from 'react'
import {api,money,date,Meta} from './common'
import {FilePenLine,ShoppingCart,Mail,Palette,ShieldCheck,Contact,ClipboardList,Send,Plus,ArrowUpRight} from 'lucide-react'
export const extra=[['Draft orders',ClipboardList],['Abandoned checkouts',ShoppingCart],['Catalog editor',FilePenLine],['Customer archive',Contact],['Marketing',Mail],['Automations',Send],['Theme editor',Palette],['Staff',ShieldCheck]]
function Form({children,submit,label='Save',busy}){
 return <form className="opform" onSubmit={e=>{e.preventDefault();submit(Object.fromEntries(new FormData(e.currentTarget)))}}>{children}<button className="dark" disabled={busy}>{label}</button></form>
}
function Input({label,name,value,area,...props}){
 const Tag=area?'textarea':'input'
 return <label>{label}<Tag name={name} defaultValue={value} required {...props}/></label>
}
function useOp(refresh){
 const [msg,say]=useState(''),[busy,set]=useState(false)
 async function act(data,then){
  if(busy)return
  set(true);say('')
  try{const x=await api('ops',data);if(!['read','upload'].includes(data.op)){await refresh();say('Saved to Convex.')}then?.(x)}
  catch(e){say(e.message)}finally{set(false)}
 }
 return {act,busy,msg:<div role="status" className="opmsg">{busy?'Working…':msg}</div>}
}
export function Restricted({data,logout,edit,error,note,busy}){
 const [q,search]=useState('')
 return <div className="psadmin commerce" style={{padding:0}}><Meta title="Inventory"/><main className="psbody"><div className="row"><h1>Peptides Skin · {data.role}</h1><button onClick={logout}>Sign out</button></div><section className="panel"><input placeholder="Search inventory" onChange={e=>search(e.target.value)}/><p>{error||note}</p>{data.catalog.filter(x=>(x.label+x.name).toLowerCase().includes(q.toLowerCase())).map(x=><div className="psitem" key={x.id}>{x.label} · {x.name} {data.role==='Inventory'?<form className="psform" onSubmit={e=>edit(e,x.id)}><input name="qty" defaultValue={x.qty} type="number" min="0" max="100000" required/><button disabled={busy}>Save</button></form>:<b>{x.qty} available</b>}</div>)}</section></main></div>
}
export function Ledger({order,data,refresh}){
 const {act,msg,busy}=useOp(refresh),id=order.code,p=data.ops.payments[id]||{paid:0,refunded:0,history:[]}
 const left=p.paid-p.refunded
 return <div className="ops"><h2>{order.receipt?'Payment & shipping':'Test payment & shipping'}</h2>{order.receipt&&<p>{order.receipt.provider} · {order.receipt.transaction} · Manage refunds in your provider dashboard.</p>}<p>Captured {money(p.paid)} · Refunded {money(p.refunded)}</p>
 {order.status!=='Cancelled'&&<>{!p.paid&&<button className="dark" disabled={busy} onClick={()=>act({op:'capture',id})}>Simulate payment · {money(order.total)}</button>}
 {!order.receipt&&left>0&&<Form busy={busy} label="Simulate refund" submit={f=>act({op:'refund',id,amount:Math.round(+f.amount*100)})}><Input label="Refund in USD" type="number" name="amount" step=".01" min=".01" max={left/100}/></Form>}
 <Form busy={busy} label="Save tracking" submit={f=>act({op:'tracking',id,...f})}><Input name="carrier" label="Carrier" value={p.carrier}/><Input name="tracking" label="Tracking number" value={p.tracking}/></Form></>}
 {msg}{p.history.map((x,i)=><small key={i}>{date(x.time)} · {x.op} {x.amount?money(x.amount):''}<br/></small>)}</div>
}
function Art({src,onChange,act,article=false}){
 return <div className="opart">{src&&<img width="58" height="58" style={{objectFit:'contain'}} src={src} alt="Selected cover"/>}<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={e=>{
 const file=e.target.files[0];if(!file)return
 if(file.size>3100000){alert('Choose an image under 3 MB.');return}
 const r=new FileReader();r.onload=()=>act({op:'upload',article,data:r.result.split(',')[1]},x=>onChange(x.src));r.readAsDataURL(file)
 }}/></div>
}
function ContentField({original}){
 const [html,set]=useState(original||''),[preview,show]=useState(false)
 const ref=useRef(null)
 function wrap(tag){
  const el=ref.current,from=el.selectionStart,to=el.selectionEnd
  const open='<'+tag+'>',end='</'+tag+'>'
  set(html.slice(0,from)+open+html.slice(from,to)+end+html.slice(to))
  requestAnimationFrame(()=>{el.focus();el.setSelectionRange(from+open.length,to+open.length)})
 }
 return <div><div className="psform"><b>Page content</b>{!preview&&['p','h2','h3','strong','em'].map(tag=><button type="button" onClick={()=>wrap(tag)} key={tag}>{tag}</button>)}<button type="button" onClick={()=>show(!preview)}>{preview?'Edit HTML':'Preview content'}</button></div>
 <textarea aria-label="Page content" ref={ref} name="body" rows="12" value={html} hidden={preview} onChange={e=>set(e.target.value)}/>
 {preview&&<iframe sandbox="" title="Content preview" style={{width:'100%',height:340,border:'1px solid #ddd'}} srcDoc={'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\' data:; style-src \'unsafe-inline\'"><style>body{font:16px/1.6 system-ui}img{max-width:100%}</style>'+html}/>}</div>
}


function Editor({data,act,busy,editorType}){
 const [kind,kindOf]=useState(editorType||'product'),[q,find]=useState(''),[p,set]=useState(null)
 const list=data.pages.filter(x=>x.kind===kind&&(x.title+x.path).toLowerCase().includes(q.toLowerCase()))
 const variant=()=>({name:'',price:'',initial:0,image:''})
 const base={product:'/products/',article:'/blogs/news/',page:'/pages/',collection:'/collections/'}[kind]
 function patch(change){set(prev=>({...prev,...change}))}
 function change(i,x){patch({variants:p.variants.map((v,j)=>i===j?{...v,...x}:v)})}
 const [saved,show]=useState('')
 if(!p)return <><div className="row"><div className="psform"><select aria-label="Content type" value={kind} onChange={e=>{kindOf(e.target.value);find('')}}>{['product','article','page','collection'].map(k=><option key={k}>{k}</option>)}</select><input value={q} onChange={e=>find(e.target.value)} placeholder="Search titles"/></div><button className="dark" onClick={()=>set({kind,variants:[variant()]})}>Add {kind}</button></div>{saved&&<a href={saved} target="_blank">View saved page ↗</a>}{list.map(x=><div className="psitem" key={x.path}><button disabled={busy} onClick={()=>act({op:'read',id:x.path},x=>set(x.page))}>{x.title}<small>{x.path}</small></button><a href={x.path} target="_blank">View ↗</a></div>)}</>
 return <><button onClick={()=>set(null)}>← Back to list</button> {p.original&&p.revision>0&&<button type="button" disabled={busy} onClick={()=>{if(confirm('Discard saved content edits and restore the imported version?'))act({op:'restore',id:p.path},()=>set(null))}}>Restore imported content</button>}<Form busy={busy} label={'Save '+kind} submit={f=>{
 const id=p.path||base+f.slug
 act({op:'page',id,revision:p.revision,create:!p.path,...f,cover:p.cover,items:p.items||[],variants:p.variants?.map(v=>({...v,price:Math.round(+v.price*100)}))},()=>{show(id);set(null);find('');window.scrollTo(0,0)})
 }}>
 {!p.path&&<Input label={'URL handle · '+base} name="slug" pattern="[a-z0-9\-]+"/>}
 <Input label="Title" name="title" value={p.title}/>
 {kind==='product'&&<Input label="Product label" name="label" value={p.label}/>}
 <Input label="Description" area name="desc" value={p.desc} maxLength={500} required={kind!=='collection'}/>
 {['article','product'].includes(kind)&&<><b>Cover image</b><small>JPG, PNG, AVIF or WebP · Up to 3 MB. Article covers are saved as AVIF. Product cards use the cover. Variant images appear on the product page.</small><Art article={kind==='article'} src={p.cover} act={act} onChange={cover=>patch({cover})}/></>}
 <ContentField original={p.body}/>
 {kind==='collection'&&data.pages.filter(x=>x.kind==='product').map(x=><label key={x.path}><input type="checkbox" checked={!!p.items?.includes(x.path)} onChange={e=>patch({items:e.target.checked?[...(p.items||[]),x.path]:p.items.filter(y=>y!==x.path)})}/> {x.title}</label>)}
 {kind==='product'&&<><h2>Variants</h2>{p.variants.map((v,i)=><div className="opvariant" key={i}><label>Option<input required value={v.name} onChange={e=>change(i,{name:e.target.value})}/></label><label>USD<input type="number" min=".01" step=".01" required value={v.price} onChange={e=>change(i,{price:e.target.value})}/></label>{!v.id&&<label>Stock<input type="number" required min="0" value={v.initial} onChange={e=>change(i,{initial:+e.target.value})}/></label>}<Art act={act} src={v.image||p.cover} onChange={image=>change(i,{image})}/>{!v.id&&p.variants.length>1&&<button type="button" onClick={()=>patch({variants:p.variants.filter((_,j)=>i!==j)})}>Remove</button>}</div>)}<button type="button" onClick={()=>patch({variants:[...p.variants,variant()]})}>+ Add variant</button></>}
 </Form></>
}
function draftsToCart(items,catalog){
 const bag=items.map(x=>{const {id,price,name,image,label,path}=catalog.find(v=>v.id===x.id);return {id,name,image,label,path,price:(price/100).toFixed(2),qty:x.qty}})
 if(JSON.parse(localStorage.getItem('ps-preview')||'[]').length&&!confirm('Replace the current preview bag?'))return
 localStorage.setItem('ps-preview',JSON.stringify(bag));sessionStorage.removeItem('ps-declaration');sessionStorage.removeItem('ps_applied_discount');location.assign('/cart')
}
export function Operations({tab,data,refresh,editorType}){
 const {act,busy,msg}=useOp(refresh),[key,reveal]=useState(''),[items,lines]=useState([])
 const {theme,people,drafts,carts,campaigns,flow,legacy}=data.ops
 const defaults={headline:'Peptides for laboratory research.',intro:'Explore research compounds, compare vial sizes and find the documentation behind each product.',button:'Explore catalog',color:'#0a2031',banner:''}
 const [demo,preview]=useState({...defaults,...theme})
 const auto=tab==='Automations'
 return <section className="panel ops">{msg}
 {tab==='Catalog editor'&&<Editor {...{act,busy,data,editorType}}/>}
 {tab==='Customer archive'&&<Directory snapshot={data.ops.snapshot}/>}
 {tab==='Draft orders'&&<><h2>New draft</h2><div className="psform"><select aria-label="Add variant" value="" onChange={e=>lines([...items,{id:e.target.value,qty:1}])}><option disabled value="">Add a product</option>{data.catalog.map(x=><option disabled={items.some(y=>y.id===x.id)} key={x.id} value={x.id}>{x.label} · {x.name} · {money(x.price)}</option>)}</select></div>
 {items.map((x,i)=><div className="psitem" key={x.id}>{data.catalog.find(y=>y.id===x.id).name}<input aria-label="Quantity" type="number" min="1" max="99" value={x.qty} onChange={e=>lines(items.map((y,j)=>i===j?{...x,qty:+e.target.value}:y))}/><button onClick={()=>lines(items.filter(y=>y!==x))}>Remove</button></div>)}
 <Form busy={busy||!items.length} label="Save draft" submit={f=>act({op:'draft',items,...f},()=>lines([]))}><Input label="Draft reference" name="name"/></Form><h2>Drafts · No stock reserved</h2>
 {Object.values(drafts).map(d=><div className="psitem" key={d.id}><div>{d.name} · {money(d.total)}<small>{d.items.map(x=>x.label+' × '+x.qty).join(', ')}</small></div><button onClick={()=>draftsToCart(d.items,data.catalog)}>Open bag</button><button onClick={()=>act({op:'discard',id:d.id})}>Discard</button></div>)}</>}
 {tab==='Abandoned checkouts'&&<><h2>Test checkouts</h2><p>Checkouts inactive for 15 minutes appear as abandoned. No customer details are collected here.</p>{!carts.length&&<small>No open test checkouts</small>}{carts.map((c,i)=><div className="psitem" key={i}><div>{c.abandoned?'Abandoned':'Open'} · {money(c.total)}<small>{c.items.map(x=>x.label+' × '+x.qty).join(', ')}</small></div><button onClick={()=>draftsToCart(c.items,data.catalog)}>Recover bag</button></div>)}{legacy.map((x,i)=><div className="psitem" key={i}>{date(x.time)} · {x.count} lines {x.complete?'Completed':'Abandoned'}<b>{x.currency} {x.amount}</b></div>)}</>}
 {tab==='Staff'&&<><h2>Staff access</h2><p>Viewer can read stock. Inventory can also adjust quantities. Only the owner can manage orders, contacts and settings.</p><Form label="Create staff code" busy={busy} submit={f=>act({op:'invite',...f},x=>reveal(x.code))}><Input label="Staff name" name="name"/><select name="role"><option>Viewer</option><option>Inventory</option></select></Form>{key&&<div>Save this code now <code>{key}</code> <button onClick={()=>reveal('')}>Hide</button></div>}{people.map(x=><div key={x.id} className="psitem">{x.name} · {x.role}<button onClick={()=>act({op:'revoke',id:x.id},()=>reveal(''))}>Revoke</button></div>)}</>}
 {tab==='Theme editor'&&<><div className="row"><h2>Homepage preview</h2><a href="/" target="_blank" rel="noreferrer">View store ↗</a></div><div className="optheme" style={{background:demo.color||'#0a2031'}}>{demo.banner||'Peptides Skin'}<h3>{demo.headline||'Peptides for laboratory research.'}</h3><p>{demo.intro}</p><b>{demo.button}</b></div>
 <Form key={JSON.stringify(theme)} label="Save theme" busy={busy} submit={f=>act({op:'theme',...f})}>{['headline','intro','button','banner','color'].map(x=><Input key={x} label={x==='color'?'Header color':x==='banner'?'Announcement (optional)':x==='intro'?'Hero description':x==='button'?'Catalog button':'Hero headline'} area={x==='intro'} type={x==='color'?'color':'text'} required={x==='headline'||x==='color'} maxLength={{headline:100,banner:140,intro:350,button:45}[x]} name={x} value={theme[x]||defaults[x]} onChange={e=>preview({...demo,[x]:e.target.value})}/>)}</Form><button onClick={()=>{if(confirm('Restore the original homepage settings?'))act({op:'theme',reset:true},()=>preview(defaults))}}>Restore original theme</button></>}
 {(auto||tab==='Marketing')&&<><h2>{auto?'Abandoned checkout reminder':'Email campaigns'}</h2><p>Preview only · No recipients or delivery. Use {'{{total}}'} for the checkout amount.</p><Form busy={busy} label={auto?'Save automation':'Save campaign'} submit={f=>act({...f,op:auto?'flow':'campaign',enabled:f.enabled==='on'})}><Input label="Subject" name="subject" value={auto?flow.subject:''}/><Input label="Message" area name="body" rows={5} value={auto?flow.body:''}/>{auto&&<label><input type="checkbox" name="enabled" defaultChecked={flow.enabled}/> Generate previews after 15 minutes</label>}</Form>
 {auto?<><h2>Preview queue · {flow.enabled?'On':'Off'}</h2>{flow.enabled&&carts.filter(x=>x.abandoned).map((c,i)=><div key={i} className="psitem"><div>{flow.subject}<small>{flow.body.replaceAll('{{total}}',money(c.total))}</small></div></div>)}</>:campaigns.map(c=><div className="psitem" key={c.id}><div>{c.subject}<small>{c.body}</small></div><button onClick={()=>act({op:'removeCampaign',id:c.id})}>Remove</button></div>)}</>}
 {msg}</section>
}
