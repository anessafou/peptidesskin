import CertificateRequest from './CertificateRequest'
import {useState,useRef,useEffect} from 'react'
import {ArrowLeft,ArrowRight,ShoppingBag,Plus,Minus} from 'lucide-react'

export function ResearchNotice(){
 const dialog=useRef(null)
 useEffect(()=>{
  try{if(sessionStorage.getItem('ps-research-notice')==='yes')return}catch{}
  if(!dialog.current.open)dialog.current.showModal()
 },[])
 function enter(){
  try{sessionStorage.setItem('ps-research-notice','yes')}catch{}
  dialog.current.close()
 }
 return <dialog className="pd-notice" ref={dialog} onCancel={event=>event.preventDefault()} aria-labelledby="pd-notice-title">
 <h2 id="pd-notice-title">IMPORTANT — RESEARCH USE ONLY</h2>
 <p>Products on this website are for <strong>legitimate laboratory research use only</strong> and are <strong>not for human consumption</strong>. By continuing, you confirm you are <strong>21 years or older</strong>. If you are under <strong>21 years</strong>, please leave this site.</p>
 <button onClick={enter}>I am 21+ years — Enter</button>
 <button onClick={()=>location.replace('about:blank')}>I am under 21 years — Leave</button>
 </dialog>
}
function Documentation({d,v}){
 const [draft,set]=useState('')
 return <aside className="ps-detail-col"><div className="ps-ruo-note"><strong>Research Use Only</strong><span>Supplied for laboratory research and analytical workflows only. Not for human or veterinary use.</span></div>
 {d.catalogOnly?<p><a href="#request-coa">Request a COA</a></p>:d.path!=='/products/bac-water'&&<form className="ps-coa-request" onChange={()=>set('')} onSubmit={e=>{
  e.preventDefault()
  const email=e.currentTarget.elements.email.value
  set('mailto:peptidesskin@gmail.com?subject='+encodeURIComponent('COA request: '+d.title)+'&body='+encodeURIComponent('Please review my COA request for '+d.title+' — '+formatName(v)+'. My contact email is '+email+'.'))
 }}>
 <h2 className="ps-coa-title">Request COA by email</h2><p className="ps-coa-intro">Enter your email to request the applicable Certificate of Analysis. Requests are reviewed manually by our team.</p>
 <div className="ps-coa-field"><label htmlFor="coa-email">Email address</label><input id="coa-email" type="email" name="email" autoComplete="email" required/></div>
 <button className="pd-gold">Request COA</button>{draft&&<p role="status"><a href={draft}>Open email draft →</a> Nothing sent yet.</p>}</form>}</aside>
}

function formatName(x){return x.name.replace(/(\d)\s*mg\b/gi,'$1 mg')}

export default function Product({d,variant,add}){
 const lightbox=useRef(null)
 const [zoom,setZoom]=useState(false)
 const [v,set]=useState(d.variants.find(x=>x.id===variant)||(d.catalogOnly?d.variants.reduce((best,item)=>Number(item.price)<Number(best.price)?item:best):d.variants[0]))
 const [qty,setQty]=useState(1),start=useRef(null)
 const fields=x=>formatName(x).split(' / ')
 const options=fields(v).map((_,i)=>[...new Set(d.variants.map(x=>fields(x)[i]).filter(Boolean))].sort((a,b)=>parseFloat(a)-parseFloat(b)))
 const images=[...new Set(d.variants.map(x=>x.image))]
 const [slide,show]=useState(images.indexOf(v.image))
 const move=n=>{
 const src=images[(slide+n+images.length)%images.length]
 selectPhoto(src)
 }
 function selectPhoto(src){
 const options=d.variants.filter(item=>item.image===src)
 const target=options.find(item=>fields(item).at(-1)===fields(v).at(-1))||options[0]
 select(target)
 }
 function select(x){
  set(x);show(images.indexOf(x.image))
  const url=new URL(location.href);url.searchParams.set('variant',x.id)
  history.replaceState(history.state,'',url)
 }
 const [photoW,photoH]=d.photoDimensions?.[images[slide]]||[540,540]
 // Square vials are contained inside a height-limited box on phones.
 const mobileSize=photoW!==photoH?'92vw':d.path==='/products/ghk-cu'?'clamp(154px, 22svh, 202px)':'clamp(170px, 26svh, 246px)'
 const shown=images[slide]===v.image?v:d.variants.find(x=>x.image===images[slide])
 const imageAlt=d.label+' research vial'+(images[slide].includes('no-strength')?'':' — '+(d.path==='/products/survodutide-10mg'?'10 mg':formatName(shown).split(' / ')[0]))
 const order=target=>add({...v,label:d.label,path:d.path},Number(qty)||1,target)
 return <div className="ps-product-page" data-compound={d.path.split("/").pop()}><div className="ps-product-inner wrap">
 <div className="ps-hero-container">
 {d.catalogOnly&&<div className="mobile-summary">
 <strong>{d.label}</strong><span aria-live="polite">${Number(v.price).toFixed(2)} USD</span>
 <small style={{gridColumn:"1/-1"}}>{formatName(v)} · Reference price only</small><small style={{gridColumn:"1/-1"}}>Online ordering is currently unavailable.</small></div>}
 <div className="ps-image-card" data-format={images[slide].includes("cagri-5mg")?"wide":"standard"} onTouchStart={e=>start.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-start.current;if(Math.abs(dx)>45)move(dx>0?-1:1)}}>
 <div className="product-orbit" aria-hidden="true"/><img width={photoW} height={photoH} style={{height:"auto"}} fetchPriority="high" src={images[slide]} srcSet={d.responsive?.[images[slide]]} sizes={d.responsive?.[images[slide]]?'(max-width: 749px) '+mobileSize+', (max-width: 760px) 92vw, 520px':undefined} alt={imageAlt}/>
 {images.length>1&&<><button aria-label="Previous image" onClick={()=>move(-1)}><ArrowLeft size={18}/></button><button aria-label="Next image" onClick={()=>move(1)}><ArrowRight size={18}/></button>
 <div className="pd-count">{slide+1} / {images.length}</div><div className="pd-dots">{images.map((src,i)=><button aria-label={'Image '+(i+1)} key={src} aria-pressed={i===slide} onClick={()=>selectPhoto(src)}/>)}</div></>}
 <div className="ps-enlarge"><button type="button" onClick={()=>{setZoom(true);lightbox.current.showModal()}}>＋ Enlarge image</button>
 <dialog aria-label="Product image" ref={lightbox} onClose={()=>setZoom(false)} onClick={e=>{if(e.target===lightbox.current)lightbox.current.close()}}>
 <form method="dialog"><button>Close ×</button></form><div style={{overflow:"auto",maxHeight:"75dvh"}}>
 {zoom&&<img width={photoW} height={photoH} style={{height:"auto"}} src={images[slide]} alt={imageAlt}/>}</div></dialog></div></div>
 <div className="ps-info-col"><div className="pd-options">
 {v.image.includes('no-strength')&&<p role="status">Illustrative vial. Selected format: {formatName(v)}.</p>}
 <div className="eyebrow"><b/>Research use only</div><h1>{d.title}</h1><a style={{textDecoration:"underline",fontSize:14}} href={"/pages/research-"+d.path.split("/").pop()}>Read research profile</a>
 {options.map((values,i)=>{
 const label=d.layout?.options[i]||'Variant',pack=label==='Pack size'
 return <fieldset key={i}><legend>{label}</legend><div className={pack?'pd-packs':'pd-sizes'} style={{'--cols':Math.min(values.length,pack?3:4)}}>
 {values.map(value=>{
 const match=d.variants.find(x=>fields(x)[i]===value&&fields(v).every((a,j)=>i===j||fields(x)[j]===a))
 const choice=match||d.variants.find(x=>fields(x)[i]===value)
 return <button key={value} aria-pressed={fields(v)[i]===value} onClick={()=>select(choice)}>{value}{pack&&/^10 vial/i.test(value)&&<small>Better Value</small>}</button>
 })}</div></fieldset>})}
 <div className="pd-price" aria-live="polite">{d.catalogOnly&&<small className="reference-label">Reference price</small>}${Number(v.price).toFixed(2)} USD</div>
 {d.catalogOnly&&<div className="catalog-order-note" id="catalog-order-note">
 <strong>Online ordering is currently unavailable.</strong>
 Adding items to your cart does not place an order or reserve stock.
 </div>}
 <div className="pd-buy"><div className="pd-step"><button aria-label="Decrease quantity" onClick={()=>setQty(Math.max(1,+qty-1))}><Minus size={15}/></button>
 <input aria-label="Quantity" type="number" min="1" max="99" value={qty} onBlur={()=>setQty(+qty||1)} onChange={e=>setQty(e.target.value===''?'':Math.max(1,Math.min(99,Math.floor(+e.target.value))))}/>
 <button aria-label="Increase quantity" onClick={()=>setQty(Math.min(99,+qty+1))}><Plus size={15}/></button></div>
 <button className="pd-gold" aria-describedby={d.catalogOnly?'catalog-order-note':undefined} onClick={()=>order('/cart')}><ShoppingBag size={16} aria-hidden="true"/>Add to cart</button></div>
 {d.catalogOnly?<a className="pd-gold pd-now" href="#request-coa" onClick={()=>document.querySelector("#request-coa input")?.focus({preventScroll:true})}>Request a COA</a>:<button className="pd-gold pd-now" onClick={()=>order('/pages/laboratory-portal')}>Buy Now</button>}
 {d.catalogOnly?<section className="ps-shipping-summary"><p><a href="/pages/contact">Contact us about product documentation</a></p></section>:d.layout&&<div dangerouslySetInnerHTML={{__html:d.layout.shipping}}/>}
 </div></div></div>
 {d.catalogOnly&&<CertificateRequest key={v.id} d={d} v={v}/>}
 <div className="product-reading"><div className="pd-description"  data-product={d.path.split('/').pop()} dangerouslySetInnerHTML={{__html:d.body||''}}/>
 <Documentation key={v.id} d={d} v={v}/></div>
 <section className="ps-facts"><h2>{d.label} reference</h2>
 <table><tbody>{options.map((vals,i)=><tr key={i}><th scope="row">{d.layout?.options?.[i]||('Option '+(i+1))}</th><td>{vals.join(' · ')}</td></tr>)}</tbody></table>
 <details><summary>Which {d.label} image am I viewing?</summary><p>{formatName(d.variants.find(x=>x.image===images[slide]))}. The image gallery and the selected option can differ.</p></details>
 <details><summary>How do I check documentation for {d.label}?</summary><p>Match the lot on the label with the report. <a href="/pages/contact">Contact support</a> with the lot and product name or read the <a href="/pages/how-to-read-a-coa">COA guide</a>.</p></details></section>
 {d.layout&&<div dangerouslySetInnerHTML={{__html:d.layout.below}}/>}

 </div></div>
}