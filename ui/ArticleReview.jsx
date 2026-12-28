import {useState} from 'react'
import {api} from './common'

export default function ArticleReview({d,path,refresh}){
 const [busy,setBusy]=useState(false),[message,say]=useState('')
 const [form,set]=useState({title:d.title,seo:d.seo||d.title,desc:d.desc||'',excerpt:d.excerpt||'',body:d.body})
 const hero=d.images?.[0]
 const src=hero?'/api/media?id='+hero.id:''
 async function submit(publish){
  if(publish&&!window.confirm('Publish this article publicly on peptidesskin.com now?'))return
  setBusy(true)
  try{
   await api('ops',{...form,id:path,...(publish?
    {op:'page',create:true,cover:src,coverAlt:hero.alt,draftRevision:d.revision}:
    {op:'editArticleDraft',revision:d.revision})})
   say(publish?'Published':'Private changes saved')
   await refresh()
  }catch(e){say(e.message)}finally{setBusy(false)}
 }
 const policy="default-src 'none'; img-src 'self' https://peptidesskin.com https://peptidesskin-store.vercel.app; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"
 return <div>
  <h2>{form.title}</h2>
  {hero&&<img src={src} alt={hero.alt} loading="lazy" style={{width:'100%',maxWidth:780}}/>}
  <iframe title="Private article preview" sandbox="" loading="lazy" style={{width:'100%',height:570,border:'1px solid #ddd'}}
    srcDoc={'<meta http-equiv="Content-Security-Policy" content="'+policy+'"><style>body{max-width:740px;margin:auto;padding:16px;font:17px/1.65 system-ui;color:#132d3b}img{width:100%}figure{margin:16px 0}td,th{padding:6px;border:1px solid #ddd}table{border-collapse:collapse}</style>'+form.body}/>
  <details><summary>Edit draft and search listing</summary>
   {Object.entries(form).map(([name,value])=><label key={name} style={{display:'block'}}>{name==='body'?'Article HTML':name}
    <textarea style={{width:'100%'}} rows={name==='body'?16:2} value={value} onChange={e=>set({...form,[name]:e.target.value})}/></label>)}
  </details>
  <button type="button" disabled={busy} onClick={()=>submit(false)}>Save private draft</button>
  <button type="button" disabled={busy||!hero} onClick={()=>submit(true)}>Publish article…</button>
  <p role="status">{message}</p>
 </div>
}
