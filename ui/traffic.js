const channels=['google','facebook','instagram','bing','youtube','tiktok','linkedin','x','pinterest','duckduckgo','yahoo','reddit','whatsapp','chatgpt','email','other campaign','other referral','direct / unknown']
export function channel(query,ref){
 const q=new URLSearchParams(query)
 const tag=q.get('utm_source')?.trim().toLowerCase()
 if(tag){
  const name=({fb:'facebook',ig:'instagram',twitter:'x',newsletter:'email',googleads:'google'})[tag]||tag
  return channels.includes(name)?name:'other campaign'
 }
 if(q.has('gclid'))return 'google'
 if(q.has('fbclid'))return 'facebook'
 let host
 try{host=new URL(ref).hostname.toLowerCase()}catch{return 'direct / unknown'}
 if(/(^|\.)peptidesskin\.com$/.test(host))return 'direct / unknown'
 if(/(^|\.)google\.(com|[a-z]{2}|(?:com|co)\.[a-z]{2})$/.test(host))return 'google'
 const alias={'t.co':'x','twitter.com':'x','fb.com':'facebook','youtu.be':'youtube','wa.me':'whatsapp','lnkd.in':'linkedin','l.instagram.com':'instagram'}
 return alias[host]||channels.find(x=>host===x+'.com'||host.endsWith('.'+x+'.com'))||'other referral'
}
export {channels}
export const mediums=['organic','social','paid','email','referral','direct','other']
function medium(q,source){
 const tag=(q.get('utm_medium')||'').toLowerCase()
 if(/^(cpc|ppc|cpm|paid|paid_social|paidsocial|display|paidsearch)$/.test(tag)||q.has('gclid'))return 'paid'
 if(mediums.includes(tag))return tag
 if(tag)return 'other'
 if(source==='direct / unknown')return 'direct'
 if(source==='email')return 'email'
 if(['bing','google','duckduckgo','yahoo'].includes(source))return 'organic'
 if(['instagram','facebook','tiktok','linkedin','x','youtube','pinterest','reddit','whatsapp'].includes(source))return 'social'
 return 'referral'
}
export function reportAdd(page,units){
 try{
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||navigator.webdriver)return
  const key='ps-traffic-'+new Date().toISOString().slice(0,10)
  const state=JSON.parse(sessionStorage.getItem(key)||'null')
  if(!state)return
  const {source,medium,device,entry}=state
  const firstAdd=!state.added
  state.added=true
  sessionStorage.setItem(key,JSON.stringify(state))
  const body=JSON.stringify({source,medium,device,entry,page,units,event:'add',visit:false,firstAdd,eligible:!!state.eligible,startHour:state.startHour})
  fetch('/api/traffic',{method:'POST',credentials:'omit',referrerPolicy:'origin',keepalive:true,headers:{'Content-Type':'application/json'},body}).catch(()=>{})
 }catch{}
}
let last=''
export async function publicVisit(){
 try{
  if(navigator.globalPrivacyControl||navigator.doNotTrack==='1'||navigator.webdriver||last===location.href)return
  last=location.href
  const date=new Date().toISOString().slice(0,10),key='ps-traffic-'+date
  const page=location.pathname.replace(/\/$/,'')||'/'
  const saved=JSON.parse(sessionStorage.getItem(key)||'null')
  const source=channel(location.search,document.referrer)
  const state=saved||{eligible:!sessionStorage.getItem('ps-public-'+date),startHour:new Date().getUTCHours(),source,medium:medium(new URLSearchParams(location.search),source),entry:page,seen:[],device:innerWidth<768?'Mobile':innerWidth<1024?'Tablet':'Desktop'}
  const stage=page.startsWith('/products/')?'product':page==='/cart'?'bag':page==='/pages/contact'?'contact':['/pages/learn','/pages/laboratory-portal'].includes(page)?'docs':page==='/search'?'search':''
  const visit=!saved&&!sessionStorage.getItem('ps-public-'+date)
  const more=!!saved&&page!==state.entry&&!state.seen.includes('more')
  const first=!!stage&&!state.seen.includes(stage)
  const old=JSON.stringify(saved)
  if(more)state.seen.push('more')
  if(first)state.seen.push(stage)
  const {seen,...fields}=state
  const next=JSON.stringify(state)
  sessionStorage.setItem(key,next)
  try{
   const r=await fetch('/api/traffic',{method:'POST',credentials:'omit',referrerPolicy:'origin',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,page,visit,more,first})})
   if(!r.ok)throw Error()
  }catch{if(sessionStorage.getItem(key)===next)sessionStorage.setItem(key,old);last=''}
 }catch{}
}
