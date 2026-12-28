import {guideCopy} from './guide-copy.mjs'
import {libraryData} from './library.mjs'
import {catalogCopy,syncCatalogGraph} from './catalog-copy.mjs'
import {publicCatalog,catalogPath} from './catalog-host.mjs'
import {enrich,metadata,importedCopy,policyTarget} from './seo.mjs'
import {productMedia} from '../server/product-media.mjs'
import {journalMedia,articleImage} from '../server/journal-media.mjs'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
import sanitize from '../server-sanitize.cjs'
const base='https://peptidesskin.com'
// Entries are limited to the bundled storefront index, never accounts or orders.
const pageCache = new Map()
async function catalogPage(url, path, res) {
 const cached = pageCache.get(path)
 if (cached && cached.until > Date.now()) {
  res.setHeader('X-Catalog-Cache','HIT')
  return JSON.parse(cached.payload)
 }
 res.setHeader('X-Catalog-Cache','MISS')
 let timer
 try {
  const client = new ConvexHttpClient(url)
  const payload = await Promise.race([
   client.query(makeFunctionReference('site:page'), {path, key:process.env.PS_PREVIEW_KEY}),
   new Promise(resolve => { timer = setTimeout(() => resolve(null), 3200) })
  ])
  if (!payload) return null
  const page = JSON.parse(payload)
  if (page.path !== path) return null
  pageCache.set(path, {payload, until: Date.now() + 15 * 60 * 1000})
  return page
 } finally { clearTimeout(timer) }
}
// The small revision check invalidates a warm renderer after an admin save.
// Only public page metadata and the requested page body are cached here.
let published = {version:-1,config:{},edits:new Map()}
async function storefront(url,path){
 if(!url||!/^https:\/\/[a-z0-9-]+\.convex\.cloud$/.test(url))return published
 const previous=published
 const version=previous.config.items?.[path]&&!previous.edits.has(path)?-1:previous.version
 let timer
 try{
  const response=await Promise.race([
   new ConvexHttpClient(url).query(makeFunctionReference('editor:storefront'),{path,version,key:process.env.PS_PREVIEW_KEY}),
   new Promise(resolve=>{timer=setTimeout(()=>resolve(null),3000)})
  ])
  if(!response)return previous
  if(response.config===undefined)return {...previous,availability:response.availability}
  const state=response.version===previous.version?previous:{version:response.version,config:JSON.parse(response.config),edits:new Map()}
  if(response.page)state.edits.set(path,response.page)
  if(state.version>=published.version)published=state
  return {...state,availability:response.availability}
 }catch{return previous}finally{clearTimeout(timer)}
}


// Always give each response its own mutable copy of the build snapshot.
const files=new Map()
function readData(name){
 if(!files.has(name))files.set(name,fs.readFileSync(process.cwd()+'/data/'+name+'.json','utf8'))
 return JSON.parse(files.get(name))
}
export async function getServerSideProps({params,query,res,req}){
 const read=readData
 const path='/'+(params.route||[]).join('/')
 const url=process.env.CONVEX_URL
 const state=await storefront(url,path)
 const {items:custom={},theme={},seo={}}=state.config
 const index=read('index')
 for(const meta of Object.values(custom)){
  const i=index.findIndex(x=>x.path===meta.path)
  if(i<0)index.push(meta)
  else index[i]={...index[i],...meta}
 }
 for(const item of index)if(seo[item.path])Object.assign(item,seo[item.path])

 if(!index.some(x=>x.path===path)){
  const to=read('redirects')[path]
  if(typeof to==='string'&&to.startsWith('/')&&!to.startsWith('//')&&to!==path)return {redirect:{destination:to,permanent:true}}
  return {notFound:true}
 }
 let d,mode='snapshot'
 // These two guides always use bundled content. Skip the discarded page query.
 if(path==='/pages/learn'||path==='/pages/how-to-read-a-coa'){
  d=read('pages')[path]
  mode='guide'
 }else if(state.edits.has(path)){
  d=JSON.parse(state.edits.get(path))
  mode='cloud-convex'
  res.setHeader('X-Catalog-Cache','EDIT')
 }else
 if(url&&/^https:\/\/[a-z0-9-]+\.convex\.cloud$/.test(url)){
  try { d=await catalogPage(url,path,res); if(d)mode='cloud-convex' } catch { d=null }

 }


 if(!d)d=read('pages')[path]
 if(d&&path.startsWith('/pages/research-')&&path!=='/pages/research-library'&&!state.edits.has(path)){
  const local=read('pages')[path]
  if(local)d.body=local.body
 }
 if(!d)return {notFound:true}
 if(seo[path])Object.assign(d,seo[path])
 d.catalogOnly=publicCatalog(req?.headers?.host)
 d.indexable=d.catalogOnly&&catalogPath(path)
 d.theme=theme
 enrich(d,index)
 res.setHeader('X-Preview-Source',mode)
 let original=false
 if(d.kind==='product'){
  const layout=JSON.parse(fs.readFileSync(process.cwd()+'/data/product-layout.json','utf8'))[d.path]
  if(layout){
   const {body,original:hash,...display}=layout
   d.layout=display
   original=createHash('sha256').update(d.body||'').digest('hex')===hash
   if(original)d.body=body
   const related=readData('related-thumbs')
   if(display.below)display.below=display.below.replace(/src="(\/images\/[^"]+\.jpg)"/g,(original,url)=>
    Object.hasOwn(related,url)?'decoding="async" fetchpriority="low" src="'+related[url]+'"':original)
  }
 }
 catalogCopy(d,seo[path])
 if(path==='/products/ghk-cu')d.title='GHK-Cu Copper Peptide'
 if(path==='/collections/best-selling'&&d.body){
  d.body=d.body.replace('Featured Best-Selling Research Listings (RUO)','About this selection')
   .replace('This collection highlights five current research listings:', 'This editorial selection spans several research areas:')
 }
 const images=['article','blog','search'].includes(d.kind)?read('journal-images'):{}
 if(d.body)d.body=sanitize(d.body,{transformTags:d.kind==='article'?{img:(_tag,attrs)=>articleImage(attrs,images,base)}:{},allowedTags:[...sanitize.defaults.allowedTags,'img','details','summary','figure','figcaption','sub','sup'],allowedAttributes:{'*':original?['id','class','scope','open']:['id'],a:['href','title'],img:['src','alt','loading','width','height','decoding'],td:['colspan','rowspan']},allowedSchemes:['https','http','mailto','tel'],allowProtocolRelative:false})
 const pg=Math.max(1,parseInt(query.page)||1)
 let graph=read('graphs')[path]||[]
 if(custom[path]){
  graph=graph.filter(n=>!['ProductGroup','Product','Article','ItemList'].includes(n['@type']))
  for(const n of graph)if(n['@type']==='WebPage'){n.name=d.seo;n.description=d.desc}
  if(!graph.length)graph.push({'@type':'WebPage',name:d.seo,url:d.canonical,description:d.desc})
  if(d.kind==='article')graph.push({'@type':'Article',headline:d.title,datePublished:d.date,image:base+d.cover,url:d.canonical})
  if(d.kind==='product')graph.push({'@type':'ProductGroup',name:d.title,productGroupID:path.split('/').pop(),description:d.desc,brand:{'@type':'Brand',name:'Peptides Skin'},variesBy:['https://schema.org/size'],hasVariant:d.variants.map(v=>({'@type':'Product',name:d.title+' '+v.name,size:v.name,image:base+v.image,offers:{'@type':'Offer',price:v.price,priceCurrency:'USD',url:d.canonical+'?variant='+v.id}}))})
 }
 if(seo[path]){
  for(const node of graph||[])if(['WebPage','CollectionPage','Blog'].includes(node['@type'])){node.name=d.seo;node.description=d.desc}
 }
 if(d.kind==='blog'){
  const posts=index.filter(x=>x.path.startsWith(path+'/')||d.relatedArticles?.includes(x.path)).sort((a,b)=>b.date.localeCompare(a.date))
  const total=Math.max(1,Math.ceil(posts.length/12))
  if(pg>total)return {notFound:true}
  if(pg>1){
   d.canonical=base+path+'?page='+pg
   d.seo=d.seo.replace(/ *[|] *Peptides Skin$/,'')+' – Page '+pg+' | Peptides Skin'
   d.desc='Page '+pg+' of '+total+' in the Peptides Skin journal. '+posts[(pg-1)*12].title+' and more research articles.'
   for(const node of graph)if(['Blog','WebPage'].includes(node['@type'])){
    node.url=d.canonical;node.name=d.seo;node.description=d.desc;node['@id']=d.canonical+'#blog'
   }
  }
  const entries=posts.slice((pg-1)*12,pg*12)
  if(entries.length)graph.push({'@type':'ItemList',numberOfItems:entries.length,itemListElement:entries.map((post,i)=>({'@type':'ListItem',position:i+1,url:base+post.path,name:post.title}))})
 }
 if(!custom[path]&&!seo[path]){
  importedCopy(d)
  const target=policyTarget(path)
  if(target&&!custom['/policies/'+target]){
   d.canonical=base+'/policies/'+target
   graph=read('graphs')['/policies/'+target]||graph
  }
 }
 if(!custom[path]&&d.kind==='article')guideCopy(d,graph,seo[path])
 journalMedia(d,index,graph,images,base)
 const media={...read('product-images'),...read('format-photos')}
 productMedia(d,index,graph,media,base)
 metadata(d,index,graph,base,d.kind==='product'?read('stock'):{},state.availability)
 syncCatalogGraph(d,graph)
 if(d.catalogOnly){
  const files=read('responsive-files')
  const resize=html=>html.replace(/<img\b[^>]*>/gi,tag=>{
   const url=tag.match(/\ssrc="([^"]+)"/i)?.[1]
   const img=files[url?.split('?')[0]]
   if(!img||/\ssrcset=/i.test(tag))return tag
   const set=Object.entries(img.sizes).map(([w,path])=>path+' '+w+'w').join(', ')
   const dims=/\s(width|height)=/i.test(tag)?'':' width="'+img.width+'" height="'+img.height+'"'
   return tag.replace(' src="',' srcset="'+set+'" sizes="(max-width: 760px) 94vw, 760px"'+dims+' src="')
  })
  if(d.body)d.body=resize(d.body)
  if(d.layout?.below)d.layout.below=resize(d.layout.below)
  for(const node of graph){
   if(node['@type']==='Organization')node.logo=base+'/cdn/shop/files/peptidesskin-peptide-logo.png'
   if(node.copyrightNotice)node.copyrightNotice=node.copyrightNotice.replace(/^(?:┬®|Â©)/,'©')
  }
 }
 if(d.kind==='product')d.activeId=String(query.variant||'')
 libraryData(d,index,graph,read,base,media)
 const socialPath=/peptidesskin-peptide-logo.*\.avif$/i.test(d.socialImage)?'/cdn/shop/files/peptidesskin-peptide-logo.png':d.socialImage
 if(socialPath)d.socialSize=read('social-sizes')[socialPath.split('?')[0]]||null
 d.graph=graph
 let visible=index
 if(d.kind==='product')visible=[]
 if(['home','collection','collections'].includes(d.kind)){
  const thumbs=readData('card-thumbs')
  for(const i of index)if(thumbs[i.cover])i.thumb=thumbs[i.cover]
 }
 if(d.kind==='home')visible=index.filter(x=>x.kind==='product'||x.kind==='collection').map(({path,kind,label,cover,heroImage,socialCover,thumb,fromPrice,items,title})=>({path,kind,label,cover,heroImage,socialCover,thumb,fromPrice,items,title}))
 // Keep browser and personalized responses out of shared caches.
 if(d.indexable && (mode==='cloud-convex'||mode==='guide') && !req.headers.cookie && !req.headers.authorization &&
    !req.url.includes('?') && !res.getHeader('Set-Cookie') && (['home','collection','article','blog'].includes(d.kind) || d.isProfile || path==='/pages/learn' || path==='/pages/research-library' || path==='/pages/how-to-read-a-coa')){
  const guide=path==='/pages/research-library'||path==='/pages/how-to-read-a-coa'
  res.setHeader('Vercel-CDN-Cache-Control',guide?'public, s-maxage=300, stale-while-revalidate=60':'public, s-maxage=60, stale-while-revalidate=60')
 }
 return {props:{d,index:JSON.parse(JSON.stringify(visible)),pg,variant:String(query.variant||''),q:String(query.q||'')}}
}
