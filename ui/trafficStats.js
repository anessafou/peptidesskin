export const fields={visits:'Visits',views:'Page views',more:'Multi-page visits',product:'Product visits',addVisits:'Visits with saves',addRate:'Add-to-bag rate',adds:'Add to bag',units:'Units added',bag:'Bag page visits',contact:'Contact visits',docs:'Documentation visits',search:'Search visits',depth:'Views / visit',rate:'Multi-page rate'}
export const dimensions={source:'Source',country:'Country',device:'Screen size',medium:'Channel',entry:'Landing page',hour:'Hour UTC'}
export const offset=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10)
export function dates(p,today){
 let end=p.period==='Yesterday'?offset(today,-1):today
 let start=p.period==='Custom'?p.start:p.period==='This month'?today.slice(0,7)+'-01':offset(end,1-(parseInt(p.period)||1))
 if(p.period==='Custom')end=p.end
 const days=1+(Date.parse(end)-Date.parse(start))/86400000
 const from=p.compare==='Custom'?p.from:days>0?offset(start,-days):''
 const to=p.compare==='Custom'?p.to:start?offset(start,-1):''
 const enabled=p.compare!=='Off'
 return {start,end,from,to,enabled,valid:!!(start&&end&&start<=end&&end<=today&&(!enabled||from&&to&&from<=to&&to<=today))}
}
export function merge(daily,detail){
 const residual=new Map(),out=[]
 for(const [day,counts] of daily)for(const [pair,n] of Object.entries(counts))residual.set(day+'|'+pair,n)
 for(const [day,key,data] of detail){
  const [source,country,medium,device,entry,h]=JSON.parse(key)
  const id=[day,source,country].join('|')
  residual.set(id,(residual.get(id)||0)-data.visits)
  out.push({...data,day,source,country,medium,device,entry,hour:String(h).padStart(2,'0')+':00',views:Object.values(data.pages).reduce((a,b)=>a+b,0)})
 }
 for(const [id,visits] of residual)if(visits>0){
  const [day,source,country]=id.split('|')
  out.push({day,source,country,visits,legacy:true,pages:{},medium:'Unrecorded',device:'Unrecorded',entry:'Unrecorded',hour:'Unrecorded'})
 }
 return out
}
export function total(rows){
 const t={eligible:0,tracked:0,hasAdds:rows.some(x=>x.adds!=null),hasDetails:rows.some(x=>!x.legacy)}
 for(const k of Object.keys(fields))t[k]=0
 for(const r of rows){
  t.eligible+=r.eligible||0
  if(!r.legacy)t.tracked+=r.visits
  for(const k of Object.keys(fields))t[k]+=r[k]||0
 }
 t.addRate=t.eligible?100*t.addVisits/t.eligible:null
 if(!t.eligible)t.addVisits=null
 t.rate=t.tracked?100*t.more/t.tracked:null
 t.depth=t.tracked?t.views/t.tracked:null
 if(!t.hasDetails)for(const k of Object.keys(fields))if(k!=='visits')t[k]=null
 if(!t.hasAdds)t.adds=t.units=null
 return t
}
export function group(rows,field){
 const map=new Map()
 for(const r of rows){
  let key=r[field]
  if(field==='Week')key=offset(r.day,-((new Date(r.day).getUTCDay()+6)%7))
  if(field==='Month')key=r.day.slice(0,7)
  if(field==='Day')key=r.day
  if(!map.has(key))map.set(key,[])
  map.get(key).push(r)
 }
 return Array.from(map,([name,items])=>({name,...total(items)}))
}
