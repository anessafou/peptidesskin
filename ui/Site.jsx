import {reportAdd} from './traffic'
import Product,{ResearchNotice} from '../ui/Product'
import Cart from '../ui/Cart'
import {Portal} from '../ui/portal'
import {ShopHeader,ShopFooter} from '../ui/common'
import {useState,useEffect} from 'react'
import {UserRound,ArrowUpRight,ArrowRight,ArrowLeft,ChevronDown,Search,ShoppingBag,Menu,X,Bookmark,FlaskConical,BookOpen,FileCheck2,Trash2,Plus,Minus} from 'lucide-react'
const money=n=>'$'+Number(n).toFixed(2)

function Hero({products,theme}){
 const [i,set]=useState(0),setups=[[1,0,2],[2,1,3],[0,4,1]],trio=setups[i].map(j=>products[j])
 return <section className="hero"><div className="wrap heroIn"><div className="intro"><div className="eyebrow"><b/>Research use only</div><h1>{theme?.headline||<>Peptides for<br/><em>laboratory research.</em></>}</h1><p>{theme?.intro||'Explore research compounds, compare vial sizes and find the documentation behind each product.'}</p><div className="actions"><a className="primary" href="/collections/all">{theme?.button||'Explore catalog'} <ArrowRight size={18}/></a><a className="under" href="/pages/how-to-read-a-coa">How to read a COA <ArrowUpRight size={16}/></a></div></div>
 <div className="scene"><div className="orbit"/><div className="stage" key={i}>{trio.map((p,j)=><a className={'vial v'+j} key={p.path} href={p.path}><img decoding="async" width={p.photoW||540} height={p.photoH||540} style={{height:'auto'}} src={p.cover} srcSet={p.heroImage?p.heroImage:undefined} sizes={p.heroImage?'(max-width: 720px) 48vw, 330px':undefined} alt={p.label+' research vial'} fetchPriority={j===1?"high":"auto"}/></a>)}</div><div className="slide"><button aria-label="Previous feature" onClick={()=>set((i+2)%3)}><ArrowLeft size={16}/></button><span>0{i+1} <i/> 03</span><button aria-label="Next feature" onClick={()=>set((i+1)%3)}><ArrowRight size={16}/></button></div></div></div></section>
}
function Catalog({index,d,home}){
 const cats=index.filter(p=>p.kind==='collection'&&p.items&&!p.path.includes('best-'))
 const [cat,choose]=useState('All compounds')
 const section=cats.find(x=>x.title===cat)
 let items=index.filter(p=>p.kind==='product'&&(!d.items||d.items.includes(p.path))&&(!section||section.items.includes(p.path)))
 return <section className={home?"wrap catalog home-catalog":"wrap catalog"} id="catalog">{!home&&<div className="eyebrow"><b/>Research catalog</div>}<div className="row">{home?<h2>Research catalog</h2>:<h1>{d.title}</h1>}{home?<a href="/collections/all">View all {index.filter(x=>x.kind==="product").length} <ArrowUpRight size={16}/></a>:<small>{items.length} compounds</small>}</div>
 {!d.items&&<div className="tabs">{['All compounds',...cats.map(x=>x.title)].map(name=><button key={name} onClick={()=>choose(name)} aria-pressed={name===cat}>{name.replace(/ Research$/i,'')}</button>)}</div>}
 <div className="grid">{items.map((p,i)=><a key={p.path} href={p.choice||p.path} className="card"><div className="photo" style={{overflow:"hidden"}}><span>{cats.find(x=>x.items.includes(p.path))?.title.replace(/ Research$/i,'')||'Research'}</span><ArrowUpRight size={19}/><img loading={home?'lazy':i<4?'eager':'lazy'} fetchPriority={home?'low':undefined} width={p.photoW||540} height={p.photoH||540} style={{height:'auto'}} src={p.cover} srcSet={p.photoSet|| (p.thumb?p.thumb+' 340w, '+p.cover+' 540w':undefined)} sizes={p.thumb||p.photoSet?'(max-width: 720px) 41vw, 240px':undefined} decoding="async" alt={p.photoAlt||p.label+' vial'}/></div><div className="row"><strong>{p.label}{p.format&&<span style={{display:"block",fontSize:13,fontWeight:400,marginTop:5}}>{p.format}</span>}</strong><small>From {money(p.fromPrice)}</small></div></a>)}</div></section>
}
function Body({d}){return <div className="prose" dangerouslySetInnerHTML={{__html:d.body||''}}/>}
function Listing({index,d,pg,q}){
 let blog=d.kind==='blog',items=blog?index.filter(x=>x.path.startsWith(d.path+'/')||d.relatedArticles?.includes(x.path)).sort((a,b)=>b.date.localeCompare(a.date)):index.filter(x=>['product','page','article'].includes(x.kind)&&(x.title+' '+(x.label||'')+' '+x.desc).toLowerCase().includes(q.toLowerCase()))
 let n=blog?12:items.length
 return <section className="wrap listing"><div className="eyebrow"><b/>{blog?'Research library':'Peptides Skin'}</div><h1>{blog?(d.path==='/blogs/news'?'Research journal':d.title):'Search'}{blog&&pg>1?' · Page '+pg:''}</h1>{!blog&&<form action="/search"><input name="q" defaultValue={q} placeholder="Search the catalog and journal" aria-label="Search"/><button><Search/></button></form>}
 <div className={blog?"results journal-grid":"results"}>{items.slice((pg-1)*n,pg*n).map((x,i)=><a href={x.path} key={x.path}><div>{x.cover?<img src={x.cover} alt={x.title} width={x.coverW} height={x.coverH} loading={i<2?'eager':'lazy'} decoding="async"/>:<BookOpen/>}</div><span><small>{x.date||x.kind}</small><h3>{x.title}</h3></span><ArrowUpRight/></a>)}</div>{!items.length&&<p>No entries found.</p>}{blog&&<div className="tabs">{Array.from({length:Math.ceil(items.length/n)},(_,j)=><a key={j} aria-current={pg===j+1?'page':undefined} href={d.path+(j?'?page='+(j+1):'')}>{j+1}</a>)}</div>}</section>
}
export default function Site({d,index,pg,variant,q}){
 const [bag,save]=useState([]),home=d.kind==='home',products=index.filter(x=>x.kind==='product')
 useEffect(()=>{try{const saved=localStorage.getItem('ps-preview');if(saved){const items=JSON.parse(saved);if(Array.isArray(items)&&items.length)save(items)}}catch{}},[])
 function update(next){save(next);localStorage.setItem('ps-preview',JSON.stringify(next))}
 function add(v,qty=1,target='/cart'){sessionStorage.removeItem('ps-declaration');update(bag.some(x=>x.id===v.id)?bag.map(x=>x.id===v.id?{...x,qty:Math.min(99,x.qty+qty)}:x):[...bag,{...v,qty}]);if(d.catalogOnly){
  const before=Number(bag.find(x=>x.id===v.id)?.qty||0)
  if(qty>0&&before<99)reportAdd(v.path,Math.min(qty,99-before))
 }location.href=target}
 return <>
 {d.theme.banner&&<div style={{background:d.theme.color,color:'#fff',textAlign:'center',padding:10}}>{d.theme.banner}</div>}<ShopHeader theme={d.theme} bag={bag} catalogOnly={d.catalogOnly}/>
 {(['product','cart'].includes(d.kind)||d.path==='/pages/laboratory-portal')&&<ResearchNotice/>}
  <main className={home?undefined:"store-page type-"+d.kind}>{!home&&d.kind!=='cart'&&d.path!=='/pages/laboratory-portal'&&<div className="wrap crumbs"><a href="/">Home</a> / {d.kind==='product'&&<><a href={d.categoryCrumb?.[1]||'/collections/all'}>{d.categoryCrumb?.[0]||'Catalog'}</a> / </>}{d.kind==='article'&&<><a href={d.path.slice(0,d.path.lastIndexOf('/'))}>Journal</a> / </>}{d.isProfile&&<><a href="/pages/learn">Learn</a> / </>}{d.label||d.title}</div>}
 {home&&<Hero theme={d.theme} products={products}/>}
 {(home||d.kind==='collection')&&<><Catalog index={index} d={d} home={home}/><Body d={d}/></>}
 {d.kind==='product'&&<Product {...{d,variant,add}}/>}
 {!process.env.PS_STORE_ONLY&&['blog','search'].includes(d.kind)&&<Listing {...{d,index,pg,q}}/>}
 {!process.env.PS_STORE_ONLY&&d.path==='/pages/laboratory-portal'&&<Portal catalogOnly={d.catalogOnly}/>}
 {d.path!=='/pages/laboratory-portal'&&['article','page'].includes(d.kind)&&<article className={d.isProfile?"reading profileRead":"reading"}>
 <style>{`
 .reading [id]{scroll-margin-top:105px}
 .profileRead .format-link{display:inline-flex;align-items:center;gap:7px;margin-top:12px;padding:9px 0 5px;border-bottom:1px solid #b19256;font-size:15px;color:#123849}
 .profileRead .format-link:hover{border-color:currentColor}
 .profileRead .reading-intro{background:#fff!important} .profileRead .reading-title.with-art img{width:100%;max-width:310px;height:270px;object-fit:contain;mix-blend-mode:multiply;justify-self:center}
 .profileRead .prose section>div>strong+span{display:block;margin:3px 0 12px}
 .profileRead .prose section>div>strong{color:#132e42}
 @media(max-width:680px){.profileRead .reading-title.with-art img{height:195px;margin:0 auto}}
 `}</style>
 <div className="reading-intro"><div className={'wrap reading-title'+(d.cover?' with-art':'')}>
 <div><div className="eyebrow"><b/>{d.kind==='article'?('Research journal'+(d.date?' · Published '+d.date:'')):d.path.startsWith('/pages/research-')?'Research library':d.path.startsWith('/policies/')?'Store policies':d.path==='/pages/learn'?'Learn':d.path==='/pages/how-to-read-a-coa'?'Quality & Testing':'Peptides Skin'}</div>
 <h1>{d.title}</h1>{d.formatPath&&<a className="format-link" href={d.formatPath}>View available formats <ArrowRight size={16}/></a>}</div>{d.cover&&<img alt={d.coverAlt||d.title} src={d.cover} width={d.coverW} height={d.coverH} srcSet={d.coverSet} sizes={d.coverSet?"(max-width: 720px) 94vw, 48vw":undefined} fetchPriority="high"/>}</div></div>
 {d.path==='/pages/laboratory-portal'&&<section className="ps-reading-note"><h2>Batch reports and certificates</h2><p>Select “Request a COA” on the product page and enter your email. Order and lot numbers are optional. We may contact you to confirm the batch.</p><a href="/collections/all">Choose a product</a><a href="/pages/how-to-read-a-coa">Read the COA guide</a></section>}
 {d.path==='/blogs/news/how-to-read-peptide-coa'&&<div className="ps-reading-note"><a href="/pages/how-to-read-a-coa#evidence-standards">Verify a batch with the COA checklist</a><a href="/pages/laboratory-portal">Request a batch report</a></div>}
 {d.path==='/pages/products-collections-sitemap'&&<div className="ps-reading-note"><a href="/collections/all">All compounds</a><a href="/collections/best-sellers">Best sellers</a><a href="/collections/best-selling">Featured research materials</a><a href="/pages/how-to-read-a-coa">Peptide COA checklist</a><a href="/pages/laboratory-portal">Batch report requests</a></div>}
 {d.libraryUpdated&&<p className="wrap" style={{fontSize:14,textAlign:'center'}}>Published by <a href="/pages/about-us">Peptides Skin</a> · Updated <time dateTime="2026-12-28">December 28, 2026</time></p>}
 {d.isProfile&&<nav className="profileGuide wrap" aria-label="Research profile sections">
 {d.profileTopic&&<p>{d.profileTopic}</p>}
 {d.hasQuestions&&<a href="#ps-profile-faq">Research questions</a>}
 {d.hasSources&&<a href="#profile-sources">Scientific sources</a>}
 <a href="/pages/learn#compound-index">All profiles</a>
 </nav>}
 {d.profiles&&<Learn items={d.profiles}/>}<Body d={d}/>
 {d.nextReading?.length>0&&<nav className="prose" aria-label="Related journal articles"><h2>Related research</h2><ul>{d.nextReading.map(x=><li key={x.path}><a href={x.path}>{x.title}</a></li>)}</ul></nav>}
 {d.relatedProfiles?.length>0&&<nav className="profileGuide wrap" aria-label="Related research profiles"><p>Related research profiles</p>{d.relatedProfiles.map(i=><a key={i.path} href={i.path}>{i.name}</a>)}</nav>}
 {d.kind==='article'&&<div className="ps-reading-note">{d.profileLinks?.map(x=><a key={x.path} href={x.path}>{x.name} research profile</a>)}<a href="/blogs/news">Back to the journal</a><a href="/pages/research-library">Browse the research library</a></div>}
 {d.path==='/pages/about-us'&&<section className="ps-reading-note"><h2>Check a source or a batch</h2><p>Journal references describe published research. For a specific vial, use the lot number on its label to request the corresponding documentation.</p><a href="/pages/research-library">Research library</a><a href="/pages/laboratory-portal">Batch documentation</a></section>}</article>}
 {!process.env.PS_STORE_ONLY&&d.kind==='cart'&&<Cart {...{bag,update,products}} catalogOnly={d.catalogOnly}/>}</main>
 <ShopFooter/></>
}

function Learn({items}){
 const [q,search]=useState('')
 const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 const list=items.filter(i=>normalize(i.name+' '+i.alias+' '+(i.topic||'')+' '+i.path).includes(normalize(q)))
 return <section id="compound-index" className="wrap learnGrid">
 <style>{`
 .learnGrid{padding:24px 0 44px;color:#102935}
 .learnActions,.learnRow{display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:space-between}
 .learnActions{font-size:16px;line-height:1.55}
 .learnActions a,.learnRow a{border-bottom:1px solid #b19256;font-size:14px;padding-bottom:3px}
 .learnRow{margin:25px 0 20px}
 .learnRow label{display:flex;align-items:center;gap:12px;flex:1;max-width:520px;background:white;border:1px solid #b7c8cc;padding:5px 15px;border-radius:9px}
 .learnRow input{border:none;background:transparent;font:inherit;color:inherit;min-width:0;width:100%;padding:10px 0}
 .learnRow small{font-size:14px;color:#536771}
 .learnCards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
 .learnCards a{border:1px solid #dae3e3;border-radius:16px;overflow:hidden;background:white;display:flex;flex-direction:column;padding:0 19px 20px;transition:border-color .2s}
 .learnCards a:hover{border-color:#b19352}
 .learnCards img{align-self:center;width:100%;height:clamp(160px,17vw,240px);object-fit:contain;mix-blend-mode:multiply}
 .learnCards figure{background:#fff;margin:0 -19px 16px;padding:14px;display:flex;justify-content:center}
 .learnCards small{font:14px/1.45 Arial,sans-serif;color:#374f59;margin-bottom:16px;overflow-wrap:anywhere}.learnCards strong{font-size:19px;font-weight:550;line-height:1.25;margin-bottom:10px}
 .learnCards span{display:flex;align-items:center;justify-content:space-between;font-size:14px;color:#42616d;margin-top:auto}
 .reading .prose strong+span{margin-left:.3em}
 @media(max-width:970px){.learnCards{grid-template-columns:repeat(3,minmax(0,1fr))}}
 @media(max-width:700px){.learnCards{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.learnCards a{padding:0 11px 14px}.learnCards figure{margin:0 -11px 12px;padding:8px}.learnCards strong{font-size:16px}.learnCards img{height:140px}.learnCards span{font-size:13px}.learnRow{gap:9px}.learnActions{gap:10px}.learnRow label{flex-basis:100%}}
 `}</style>
 <div className="learnActions">Search by name, abbreviation or topic. Try “copper” or “GHRH”.<a href="/pages/how-to-read-a-coa">How to check a COA ↗</a></div>
 <div className="learnRow"><label><Search size={19}/><input type="search" placeholder="Search by name or topic" aria-label="Search research profiles" value={q} onChange={e=>search(e.target.value)}/></label><small aria-live="polite">{list.length} of {items.length} profiles</small><a href="/pages/research-library">Articles by topic ↗</a></div>
 {!list.length&&<p>No matching profile. <button onClick={()=>search('')}>Clear search</button></p>}
 <div className="learnCards">{list.map(({path,name,display,topic,photo:{small,full}},i)=><a key={path} href={path}><figure><img src={small.url} width={small.w} height={small.h} srcSet={small.url+' '+small.w+'w, '+full.url+' '+full.w+'w'} sizes="(max-width:700px) 42vw, 240px" loading={i<4?'eager':'lazy'} alt={name+' research vial'}/></figure><strong>{display||name}</strong>{topic&&<small>{topic}</small>}<span>Read profile <ArrowUpRight size={16}/></span></a>)}</div>
 </section>
}
