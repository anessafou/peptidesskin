import {useEffect,useState} from 'react'
import {api} from './common'
import {fields,dimensions,offset,dates,merge,group,total} from './trafficStats'
const now=()=>new Date().toISOString().slice(0,10)
const sections={acquisition:'Traffic by source',trend:'Traffic over time',...dimensions,pages:'Pages viewed & products added',table:'Detailed breakdown'}
const presets=['Today','Yesterday','7 days','14 days','30 days','90 days','This month','Custom']
const initial=()=>({period:'7 days',compare:'Previous period',start:offset(now(),-6),end:now(),from:offset(now(),-13),to:offset(now(),-7),unit:'Day',metric:'visits',split:'source',limit:'10',chart:'Columns',sort:'Highest first',filters:{},panels:['trend','acquisition','pages','entry','country'],metrics:['visits','views','product','adds','addRate'],auto:'Off',query:''})
const cache='ps-report-layout-v2'
function read(){try{return JSON.parse(localStorage.getItem(cache)||'{}')}catch{return {}}}
function label(k,x){
 if(k==='country'&&x!=='ZZ'){try{return new Intl.DisplayNames(['en'],{type:'region'}).of(x)}catch{}}
 return x==='ZZ'?'Unknown':x
}
const fmt=(n,k)=>n==null?'—':n.toLocaleString('en-US',{maximumFractionDigits:2})+(['addRate','rate'].includes(k)?'%':'')
function Select({title,value,list,on}){
 return <label>{title}<select value={value} onChange={e=>on(e.target.value)}>{(Array.isArray(list)?list.map(x=>[x,x]):Object.entries(list)).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
}
function download(rows){
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}))
 a.download='traffic-'+now()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
async function load(start,end,detail,active){
 let cursor=null,rows=[],first=''
 do{
  const result=await api('traffic',{paged:true,detail,start,end,cursor})
  if(!active())return
  rows.push(...result.rows);first=result.first;cursor=result.cursor
 }while(cursor)
 return {rows,first}
}
export default function Traffic(){
 const [saved,save]=useState({}),[p,set]=useState(initial),[name,rename]=useState(''),[msg,note]=useState('')
 const [data,put]=useState(null),[error,fail]=useState(false),[busy,wait]=useState(true),[tick,refresh]=useState(0)
 useEffect(()=>{const v=read();save(v.views||{});if(v.current?.version===4)set(v.current)},[])
 const update=patch=>{const next={...p,...patch,version:4};set(next);persist(next,saved)}
 function persist(current,views){try{localStorage.setItem(cache,JSON.stringify({current,views}))}catch{note('Browser storage unavailable.')}}
 function manage(remove){
  const key=name.trim()
  if(!key)return note('Give this view a name.')
  const next={...saved,[key]:p}
  if(remove)delete next[key]
  save(next);persist(p,next);note(remove?'View removed.':'View saved on this browser.')
 }
 const today=now(),r=dates(p,today)
 const start=r.enabled&&r.from<r.start?r.from:r.start,end=r.enabled&&r.to>r.end?r.to:r.end
 useEffect(()=>{
  if(!r.valid)return
  let active=true
  wait(true);fail(false)
  Promise.all([false,true].map(d=>load(start,end,d,()=>active))).then(([a,b])=>{
   if(active)put({rows:merge(a.rows,b.rows),first:a.first,detail:b.first,time:new Date().toISOString().slice(11,19),start,end})
  }).catch(()=>{if(active)fail(true)}).finally(()=>{if(active)wait(false)})
  return ()=>{active=false}
 },[start,end,r.valid,tick])
 useEffect(()=>{
  if(p.auto==='Off')return
  const id=setInterval(()=>{if(!document.hidden)refresh(x=>x+1)},Number(p.auto)*60000)
  return ()=>clearInterval(id)
 },[p.auto])
 const select=(key,title,list)=><Select key={key} title={title} value={p[key]} list={list} on={v=>update({[key]:v})}/>
 const date=(key,title)=><label>{title}<input type="date" max={today} value={p[key]} onChange={e=>update({[key]:e.target.value})}/></label>
 const filters=Object.keys(dimensions).filter(k=>k!=='country')
 const rows=data?.rows||[]
 const filtered=rows.filter(row=>filters.every(k=>!p.filters[k]||p.filters[k]===row[k]))
 const current=filtered.filter(x=>x.day>=r.start&&x.day<=r.end),previous=filtered.filter(x=>x.day>=r.from&&x.day<=r.to)
 const t=total(current),prev=total(previous),metric=p.metric
 function covered(k,day){const first=k==='visits'?data?.first:data?.detail;return first&&first<=day}
 function delta(k){
  if(!r.enabled)return ''
  if(!covered(k,r.from)||!covered(k,r.start)||prev[k]==null||t[k]==null)return 'No comparable data'
  if(!prev[k])return 'Previous 0'
  const pct=(t[k]/prev[k]-1)*100
  return (pct>0?'+':'')+fmt(pct,'rate')+' vs '+fmt(prev[k],k)
 }
 const byHour=r.start===r.end&&p.unit==='Day'&&current.some(x=>!x.legacy)
 const series=group(current,byHour?'hour':p.unit).sort((a,b)=>a.name.localeCompare(b.name))
 const pages=new Map(),added=new Map()
 for(const x of current)for(const [path,n] of Object.entries(x.saved||{}))added.set(path,(added.get(path)||0)+n)
 const channelRows=group(current,'source').sort((a,b)=>b.visits-a.visits)
 const earlier=new Map(group(previous,'source').map(x=>[x.name,x.visits]))
 const sourceLabel=x=>({google:'Google',facebook:'Facebook',instagram:'Instagram',youtube:'YouTube',tiktok:'TikTok',chatgpt:'ChatGPT','direct / unknown':'Direct / unknown'})[x]||x
 const chooseSource=x=>update({filters:{...p.filters,source:p.filters.source===x?'':x}})
 for(const x of current)for(const [path,n] of Object.entries(x.pages))pages.set(path,(pages.get(path)||0)+n)
 const pageRows=Array.from(new Set([...pages.keys(),...added.keys()])).map(name=>({name,views:pages.get(name)||0,adds:current.some(x=>x.trackedPages?.[name])?added.get(name)||0:null})).filter(x=>x.name.toLowerCase().includes(p.query.toLowerCase()))
 const order=k=>(a,b)=>p.sort==='Name'?a.name.localeCompare(b.name):(p.sort==='Highest first'?1:-1)*((b[k]||0)-(a[k]||0))
 const table=group(current,p.split).sort(order(metric))
 const limit=x=>p.limit==='All'?x:x.slice(0,+p.limit)
 function bars(items,k,dim){
  const max=Math.max(1,...items.map(x=>x[k]||0))
  if(!items.length)return <p>No recorded data for these filters.</p>
  return <div className="ta-scroll">{items.map(x=><div className="ta-bar" key={x.name}>
   <span>{label(dim,x.name)}</span><div><i style={{width:(x[k]||0)/max*100+'%'}}/></div><b>{fmt(x[k],k)}</b>
   </div>)}</div>
 }
 const headings=[dimensions[p.split]||p.split,...p.metrics.map(k=>fields[k])]
 const values=table.map(x=>[label(p.split,x.name),...p.metrics.map(k=>x[k])])
 function panel(id){
  if(id==='table')return <><div className="ta-controls">{select('split','Group by',{Day:'Day',Week:'Week',Month:'Month',...dimensions})}<button onClick={()=>download([headings,...values])}>Export table CSV</button></div><div className="ta-scroll"><table><thead><tr>{headings.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{limit(values).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{j?fmt(v,p.metrics[j-1]):v}</td>)}</tr>)}</tbody></table></div></>
  if(id==='acquisition')return <><p>Choose a source to see its landing pages, page views and saved products below.</p>
  <div className="ta-scroll"><table><thead><tr><th>Source</th><th>Visits</th><th>Share</th>{r.enabled&&<th>Previous visits</th>}<th>Product visits</th><th>Add to bag</th><th>Visits with saves</th><th>Add rate</th></tr></thead>
  <tbody>{limit(channelRows).map(x=><tr key={x.name}><td><button onClick={()=>chooseSource(x.name)}>{sourceLabel(x.name)}</button></td><td>{x.visits}</td><td>{fmt(t.visits?100*x.visits/t.visits:null,'rate')}</td>{r.enabled&&<td>{covered('visits',r.from)?earlier.get(x.name)||0:'—'}</td>}<td>{fmt(x.product)}</td><td>{fmt(x.adds)}</td><td>{fmt(x.addVisits)}</td><td>{fmt(x.addRate,'addRate')}</td></tr>)}</tbody></table></div></>
  if(id==='pages')return <><label>Find a page or product<input placeholder="/products/ or /blogs/" value={p.query} onChange={e=>update({query:e.target.value})}/></label>
  <div className="ta-scroll"><table><thead><tr><th>Page</th><th>Views</th><th>Add to bag</th></tr></thead>
  <tbody>{limit(pageRows.sort(order(metric==='adds'?'adds':'views'))).map(x=><tr key={x.name}><td style={{whiteSpace:'normal',overflowWrap:'anywhere'}}>{x.name}</td><td>{x.views}</td><td>{x.name.startsWith('/products/')?fmt(x.adds):'—'}</td></tr>)}</tbody></table></div>
  <small>Add to bag counts successful saves, including repeat additions. Opening the bag alone does not count. A save is not an order.</small></>
  if(id==='trend'){
   const max=Math.max(1,...series.map(x=>x[metric]||0))
   if(!series.some(x=>x[metric]!=null))return <p>No measured data for this metric yet.</p>
   return <>{p.chart==='Columns'&&series.length>0?<div className="ta-cols">{series.map(x=><div key={x.name}><b>{fmt(x[metric],metric)}</b><i style={{height:Math.max(1,110*(x[metric]||0)/max)}}/><span>{x.name}</span></div>)}</div>:bars(series,metric,id)}<small>{byHour?'By hour UTC · Unrecorded includes earlier visits': 'Recorded dates only · Weeks start Monday'} · {fields[metric]}</small></>
  }
  return bars(limit(group(current,id).sort(order(metric))),metric,id)
 }
 function toggles(key,items){
  const list=p[key]
  return <div className="ta-picks">{[...list,...Object.keys(items).filter(x=>!list.includes(x))].map((id,i)=><span key={id}><label><input type="checkbox" checked={list.includes(id)} onChange={e=>update({[key]:e.target.checked?[...list,id]:list.filter(x=>x!==id)})}/>{items[id]}</label>{i>0&&list.includes(id)&&<button aria-label={'Move '+items[id]+' up'} onClick={()=>{const next=[...list];next.splice(i,1);next.splice(i-1,0,id);update({[key]:next})}}>↑</button>}</span>)}</div>
 }

 return <div className="ta">
 <section><div className="ta-controls"><h2>Traffic overview</h2><button onClick={()=>refresh(x=>x+1)}>Refresh</button><button onClick={()=>{update(initial());rename('');note('')}}>Reset</button></div>
 <div className="ta-controls">{select('period','Date range',presets)}{p.period==='Custom'&&<>{date('start','Start date')}{date('end','End date')}</>}
 {select('compare','Compare with',['Off','Previous period','Custom'])}{p.compare==='Custom'&&<>{date('from','Compare from')}{date('to','Compare through')}</>}
 </div>
 {r.valid&&<p>{r.start} — {r.end} {r.enabled&&(' vs '+r.from+' — '+r.to)} · UTC {r.end===today&&'· Today is in progress'}</p>}
 <details><summary>More filters {filters.some(k=>p.filters[k])?'· Active':''}</summary><div className="ta-controls">{filters.map(k=><Select key={k} title={dimensions[k]} value={p.filters[k]||''} list={Object.fromEntries([['','All'],...[...new Set([...rows.map(x=>x[k]),p.filters[k]].filter(Boolean))].sort().map(v=>[v,label(k,v)])])} on={v=>update({filters:{...p.filters,[k]:v}})}/>)}<button onClick={()=>update({filters:{}})}>Clear filters</button></div></details>{p.filters.source&&<button onClick={()=>chooseSource(p.filters.source)}>Source · {sourceLabel(p.filters.source)} ×</button>}
 <details><summary>Customize report & saved views</summary>
 <div className="ta-controls">{select('unit','Interval',['Day','Week','Month'])}{select('metric','Chart metric',fields)}{select('chart','Trend style',['Bars','Columns'])}{select('limit','Rows per list',['5','10','25','50','All'])}{select('sort','Sort',['Highest first','Lowest first','Name'])}{select('auto','Refresh minutes',['Off','1','5','15'])}</div>
 <h3>Metrics & table columns</h3>{toggles('metrics',fields)}
 <h3>Sections</h3>{toggles('panels',sections)}
 <div className="ta-controls"><label>View name<input maxLength={50} value={name} onChange={e=>rename(e.target.value)}/></label><button onClick={()=>manage(false)}>Save view</button>
 {Object.keys(saved).map(x=><button key={x} onClick={()=>{update(saved[x]);rename(x);note('Loaded '+x)}}>{x}</button>)}
 {Object.hasOwn(saved,name.trim())&&<button onClick={()=>manage(true)}>Remove saved view</button>}</div><small>{msg||'Settings stay in this browser. Use ↑ to reorder.'}</small></details>
 </section>
 {!r.valid?<section role="alert">Choose valid start and end dates through today.</section>:error?<section role="alert">Traffic could not load. Refresh or sign in again.</section>:busy||!data||data.start!==start||data.end!==end?<section>Loading traffic…</section>:<>
 <section><div className="ta-controls"><h3>Overview · {data.time} UTC</h3><details><summary>Export CSV</summary><button onClick={()=>download([['Date UTC',...Object.values(dimensions),...Object.values(fields)],...current.map(x=>[x.day,...Object.keys(dimensions).map(k=>label(k,x[k])),...Object.keys(fields).map(k=>x.legacy&&k!=='visits'?null:total([x])[k])])])}>Export filtered CSV</button><button onClick={()=>download([['Date UTC','Source','Landing page','Page','Views','Add to bag'],...current.flatMap(x=>[...new Set([...Object.keys(x.pages),...Object.keys(x.saved||{})])].filter(path=>path.toLowerCase().includes(p.query.toLowerCase())).map(path=>[x.day,x.source,x.entry,path,x.pages[path]||0,!x.trackedPages?.[path]?null:x.saved?.[path]||0]))])}>Export pages</button></details></div>
 <small>Visits since {data.first||'—'} · Page views since {data.detail||'—'} · {t.eligible} visits eligible for add rate</small>
 {!current.length?<p>No recorded data for this selection.</p>:<><div className="ta-grid">{p.metrics.map(k=><button key={k} type="button" aria-pressed={p.metric===k} onClick={()=>update({metric:k,panels:p.panels.includes('trend')?p.panels:['trend',...p.panels]})}><span>{fields[k]}</span><strong>{k!=='visits'&&!current.some(x=>!x.legacy)?'—':fmt(t[k],k)}</strong><small>{delta(k)}</small></button>)}</div>
 {current.some(x=>x.legacy)&&<p>Older visits have source and country only. Detailed metrics exclude these visits.</p>}</>}
 <details><summary>How to read these numbers</summary><p>A visit is one tab per UTC day. Add-to-bag rate counts visits with at least one successful save divided by visits starting with save tracking enabled. Repeated additions count once for this rate. Saves use the visit start hour. A dash indicates unavailable data. The first tracked day can be partial. Views include reloads. Multi-page visits reached a second distinct page. Product, bag, search, contact and documentation visits count the first opening of each section per visit. These actions do not confirm an order or message.</p><p>Source comes from campaign tags or the referring site. Channels are inferred. Country is approximate. Screen size is measured at entry. Hour groups events by their UTC time. Views per visit and multi-page rate use tracked starts, so hourly ratios can include activity from earlier starts. Missing dates are not estimated. Percentage changes compare totals, even if custom periods differ in length.</p></details></section>
 {current.length>0&&<div className="ta-sections">{p.panels.map(id=><section key={id} className={['acquisition','trend','pages','table','entry'].includes(id)?'ta-wide':''}><h3>{sections[id]} {id==='trend'&&' · '+fields[metric]} {dimensions[id]&&' · '+fields[metric]}</h3>{panel(id)}</section>)}</div>}
 </>}
 </div>
}

