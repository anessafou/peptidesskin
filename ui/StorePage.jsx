import Head from 'next/head'
import Site from './Site'
const base='https://peptidesskin.com'
function Metadata({d,index}){
 const imageAlt=d.socialAlt||(/peptidesskin-peptide-logo/.test(d.socialImage)?'Peptides Skin logo':d.coverAlt||d.title||'Peptides Skin')
 const ld={'@context':'https://schema.org','@graph':d.graph}
 const socialImage=base+(/peptidesskin-peptide-logo.*\.avif$/i.test(d.socialImage)?'/cdn/shop/files/peptidesskin-peptide-logo.png':d.socialImage)
 return <Head><meta name="viewport" content="width=device-width, initial-scale=1" key="viewport"/><title>{d.seo}</title><meta name="description" content={d.desc}/><meta name="robots" content={d.indexable?'index,follow,max-image-preview:large':'noindex,nofollow'}/><link rel="canonical" href={d.canonical}/><meta property="og:title" content={d.seo}/><meta property="og:description" content={d.desc}/><meta property="og:url" content={d.canonical}/><meta property="og:type" content={d.kind==='article'||d.path==='/pages/how-to-read-a-coa'?'article':'website'}/><meta property="og:site_name" content="Peptides Skin"/><meta property="og:image" content={socialImage}/>{d.socialSize&&<><meta property="og:image:width" content={String(d.socialSize[0])}/><meta property="og:image:height" content={String(d.socialSize[1])}/></>}<meta property="og:image:alt" content={imageAlt}/><meta name="twitter:image:alt" content={imageAlt}/><meta name="twitter:card" content="summary_large_image"/><meta name="twitter:image" content={socialImage}/><link rel="alternate" type="text/plain" title="Research directory" href="/llms.txt"/><script type="application/ld+json"  dangerouslySetInnerHTML={{__html:JSON.stringify(ld).replace(/</g,'\\u003c')}}/></Head>
}
export default function StorePage({fast,...props}){
 const {graph,...d}=props.d
 const state={...props,d}
 return <><Metadata {...props}/>{fast&&<Head>
 <style dangerouslySetInnerHTML={{__html:fast.css}}/>
 <script id="store-data" type="application/json" dangerouslySetInnerHTML={{__html:JSON.stringify(state).replace(/</g,'\\u003c')}}/>
 <script src={fast.script} defer/>
 </Head>}<Site {...state}/></>
}
