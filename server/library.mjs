import {coaDetails,researchDirectory} from './documentation.mjs'
import {profileEvidence,sourceNode,visibleQuestions} from './evidence.mjs'
import readingGroups from './reading-groups.json' with {type:'json'}
import {topics,topicProfiles} from './profile-topics.mjs'
import {variantPhoto} from './product-media.mjs'
const quality='/pages/how-to-read-a-coa'
const set=({small,full})=>small.url+' '+small.w+'w, '+full.url+' '+full.w+'w'
function breadcrumbs(graph,base,parts){
 const node={'@type':'BreadcrumbList',itemListElement:parts.map(([name,path],i)=>({'@type':'ListItem',position:i+1,name,item:base+path}))}
 const previous=graph.find(n=>n['@type']==='BreadcrumbList')
 if(previous)Object.assign(previous,node)
 else graph.push(node)
}
// Explicit subject matches avoid confusing related compounds or variants.
const subjects = new Map([
 ['ghk-cu-peptide-overview',['ghk-cu']],
 ['tesamorelin-peptide',['tesamorelin']],
 ['sermorelin-peptide',['sermorelin']],
 ['ipamorelin-peptide',['ipamorelin']],
 ['retatrutide-peptide',['reta-peptide']],
 ['tirzepatide-peptide',['tirz-peptide']],
 ['semaglutide-peptide',['sema']],
 ['retatrutide-vs-tirzepatide',['reta-peptide','tirz-peptide']],
 ['retatrutide-vs-semaglutide',['reta-peptide','sema']],
 ['cagrilintide-research-profile',['cagri']],
 ['cagrisema-research-profile',['cagrisema']],
 ['what-is-bac-water',['bac-water']],
 ['bpc-157-tb-500-blend-evidence-limits',['bpc-157-tb-500']],
 ['nad-vs-nadh',['nad']]
])

export function libraryData(d,index,graph,read,base,media){
 const profiles=read('profiles'),p=profiles.find(i=>i.path===d.path)
 const hub=d.path==='/pages/learn',check=d.path===quality
 if(d.kind==='product'||d.kind==='article'){
  let parent=['Journal',d.path.slice(0,d.path.lastIndexOf('/'))]
  if(d.kind==='product'){
   const category=index.find(i=>i.kind==='collection'&&i.path.startsWith('/collections/')&&!i.path.startsWith('/collections/best-')&&i.path!=='/collections/all'&&i.items?.includes(d.path))
   parent=category?[category.title.replace(/ Research$/,''),category.path]:['Catalog','/collections/all']
   d.categoryCrumb=parent
  }
  breadcrumbs(graph,base,[['Home','/'],parent,[d.label||d.title,d.path]])
 }
 if(d.kind==='collection'||d.kind==='collections'){
  const pages=read('pages')
  for(const item of index.filter(x=>x.kind==='product')){
   const v=pages[item.path].variants.reduce((a,b)=>+a.price<=+b.price?a:b)
   const img=variantPhoto(item.path,v,media)
   if(!img)continue
   const profile=profiles.find(i=>i.path==='/pages/research-'+item.path.split('/').pop())
   if(profile&&profile.alias!==profile.name&&profile.alias.length<=6)item.label=profile.name+' ('+profile.alias+')'
   item.cover=img.small.url;item.photoW=img.small.w;item.photoH=img.small.h;item.photoSet=img.small.url===img.full.url?undefined:set(img)
   item.fromPrice=v.price;item.choice=item.path+'?variant='+v.id
   item.format=v.name.replace(/(\d)\s*mg/i,'$1 mg')
   if(item.path==='/products/survodutide-10mg')item.format='10 mg / '+item.format
   item.photoAlt=item.label+' research vial, '+item.format
  }
  const first=index.find(i=>i.photoSet&&(!d.items||d.items.includes(i.path)))
  if(first){d.socialImage=first.photoSet.split(', ')[1].split(' ')[0];d.socialAlt=first.photoAlt}
 }
 if(d.kind==='product'){
  const v=d.variants.find(v=>v.id===d.activeId)||d.variants.reduce((a,b)=>+a.price<=+b.price?a:b)
  d.socialImage=v.image;d.socialAlt=d.label+' research vial, '+v.name
  for(const node of graph)if(node['@type']==='ProductGroup')node.image=base+v.image
 }
 if(d.body)d.body=d.body.replace(/href="\/pages\/learn(?=#(?:verify-peptide-coa|coa-|evidence-standards)|"[^>]*>[^<]{0,60}(?:COA|certificate of analysis))/gi,'href="'+quality)
 if(d.kind==='article'&&d.path.startsWith('/blogs/news/')){
  // Use the bundled index. Do not fetch other articles to render a reading list.
  const candidates=new Set(readingGroups.filter(group=>group.includes(d.path)).flat())
  candidates.delete(d.path)
  d.nextReading=[]
  for(const path of candidates){
   if(d.body?.includes('href="'+path+'"')||d.body?.includes('href="'+encodeURI(path)+'"'))continue
   const item=index.find(i=>i.path===path&&i.kind==='article')
   if(item?.title)d.nextReading.push({path,title:item.title})
   if(d.nextReading.length===3)break
  }
  const page=graph.find(n=>n['@type']==='WebPage')
  if(page&&d.nextReading.length)page.relatedLink=d.nextReading.map(x=>base+x.path)
  const ids=subjects.get(d.path.slice('/blogs/news/'.length))||[]
  const matches=profiles.filter(x=>ids.includes(x.path.slice('/pages/research-'.length))&&index.some(i=>i.path===x.path))
  if(matches.length){
   d.profileLinks=matches.filter(x=>!d.body?.includes('href="'+x.path+'"')).map(({name,path})=>({name,path}))
   const article=graph.find(n=>n['@type']==='Article')
   if(article&&!article.about)article.about=matches.map(x=>({'@type':'Thing',name:x.name,url:base+x.path}))
  }
 }
 if(d.path==='/pages/research-library')researchDirectory(d,graph,base)
 if(!hub&&!p&&!check)return
 if(hub){
  for(const i of profiles)if(i.name.toLowerCase()!==i.alias.toLowerCase()&&i.alias.length<=6)i.display=i.name+' ('+i.alias+')'
  d.body=d.body.replace(/(<li id="([a-z-]+)"><a href="\/pages\/research-library#[a-z-]+">[^<]+<\/a>)<\/li>/g,(row,link,id)=>{
   const matches=(topicProfiles[id]||[]).map(slug=>profiles.find(x=>x.path==='/pages/research-'+slug)).filter(Boolean)
   if(!matches.length)return row
   const direct=matches.map(x=>'<a href="'+x.path+'">'+x.name+'</a>').join(' &middot; ')
   return link+'<div class="topicProfiles">Profiles: '+direct+'</div></li>'
  })
  d.body='<p>Choose a compound to see its identity, the questions researchers have studied and the limits of that evidence. For a specific batch, use the <a href="/pages/how-to-read-a-coa">certificate of analysis guide</a>.</p>'+d.body
  d.profiles=profiles.map(i=>({...i,topic:topics[i.path.slice(16)]?.[0]}));d.title='Peptide Research Profiles';d.label='Learn';d.cover=''
  d.seo='Peptide Research Profiles & Scientific Sources | Peptides Skin'
  d.socialImage='/journal-media/research-peptides-cellular-homeostasis-lab-hero-1200-8272190e7bfa.avif'
  d.socialAlt='Researcher studying molecular structures in a laboratory'
 }
 if(p){
  if(p.name!==p.alias&&p.alias.length<=6){
   d.title=p.name+' ('+p.alias+') Research Profile';d.label=d.title
  }
  if(p.path==='/pages/research-ghk-cu'){
   d.body=d.body.replace(/<a href="\/blogs\/news\/(?:live-conscious-collagen-peptides|make-wellness-peptides)">[\s\S]*?<\/a>/g,'')
  }
  const [topic,...related]=topics[p.path.slice(16)]||[]
  d.profileTopic=topic||''
  d.relatedProfiles=related.map(slug=>profiles.find(i=>i.path==='/pages/research-'+slug)).filter(Boolean).map(({path,name})=>({path,name}))
  d.body=d.body.replace('<h3>Primary and authoritative sources</h3>','<h3 id="profile-sources">Primary and authoritative sources</h3>')
  d.body=profileEvidence(d.body,p)
  d.hasSources=d.body.includes('id="profile-sources"')
  d.hasQuestions=d.body.includes('id="ps-profile-faq"')
  d.formatPath='/products/'+p.path.slice('/pages/research-'.length)
  d.cover=p.photo.small.url;d.coverSet=set(p.photo);d.coverAlt=p.name+' research vial';d.coverW=p.photo.small.w;d.coverH=p.photo.small.h;d.socialImage=p.photo.full.url;d.isProfile=true
  d.body=d.body.replace(/<img\b[^>]*>/gi,()=>'<img src="'+p.photo.small.url+'" srcset="'+set(p.photo)+'" sizes="(max-width: 680px) 80vw, 360px" style="max-width: min(100%,360px);height:auto" width="'+p.photo.small.w+'" height="'+p.photo.small.h+'" alt="'+p.name+' research vial">')
 }
 if(p?.path==='/pages/research-ghk-cu'){
  d.socialImage='/journal-media/collagen-stimulating-peptides-ghk-cu-matrikines-signaling-1200-811ebc9d0770.avif'
  d.socialAlt='GHK-Cu and collagen research'
 }
 if(p?.path==='/pages/research-nad'){
  d.socialImage='/journal-media/ps-nad-vs-nadh-electrons-1200-c01a7ab86008.avif'
  d.socialAlt='NAD+ and NADH electron transfer'
 }
 if(check){
  d.label='Peptide COA Checklist';d.title='Peptide COA Checklist'
  d.seo='Peptide COA Checklist & Batch Verification | Peptides Skin'
  d.cover='/journal-media/peptide-coa-reading-guide-diagram-1200-43e0159251c5.avif'
  d.coverAlt='How to read a peptide certificate of analysis';d.socialImage='/journal-media/high-end-biotechnology-laboratory-scene-a-gloved-1200-255028d12de3.avif'
  d.socialAlt='A gloved hand holding a sample vial for laboratory analysis'
  d.coverW=1200;d.coverH=800
  d.coverSet='/journal-media/peptide-coa-reading-guide-diagram-480-62c2df8ca5a0.avif 480w, '+d.cover+' 1200w'
  d.body=d.body.replace(/src="\/cdn\/shop\/files\/how-to-read-peptide-coa\.png[^"]*"/g,'src="/product-media/res-how-to-read-peptide-coa-1536.webp"')
  d.body=d.body.replaceAll('href="#compound-index"','href="/pages/learn#compound-index"')
 }
 d.canonical=base+d.path
 const main={'@type':hub?'CollectionPage':check?'TechArticle':'WebPage',name:d.title,url:d.canonical,description:d.desc,image:base+(check?d.cover:d.socialImage)}
 if(p&&d.hasSources){
  // Cite only the links in the profile's visible bibliography.
  const list=d.body.split('id="profile-sources"')[1]?.split('</section>')[0]?.match(/<ol\b[^>]*>([\s\S]*?)<\/ol>/i)?.[1]||''
  const urls=new Set(Array.from(list.matchAll(/href="(https:\/\/[^"]+)"/gi),m=>m[1].replaceAll('&amp;','&')))
  const sources=[...urls].filter(url=>!url.startsWith('https://doi.org/'))
  if(sources.length)main.citation=sources.map(sourceNode)
 }
 if(p){
  main.about={'@type':'Thing',name:p.name}
  if(p.alias&&p.alias!==p.name)main.about.alternateName=p.alias
  main.isPartOf={'@type':'CollectionPage',url:base+'/pages/learn',name:'Peptide Research Profiles'}
  if(d.relatedProfiles.length)main.relatedLink=d.relatedProfiles.map(x=>base+x.path)
 }
 if(p||hub||check){
  main.dateModified='2026-12-28'
  main.publisher={'@type':'Organization',name:'Peptides Skin',url:base+'/'}
  d.libraryUpdated=true
 }
 if(p&&d.hasQuestions){
  const questions=visibleQuestions(d.body)
  if(questions.length)main.hasPart={'@type':'FAQPage','@id':d.canonical+'#ps-profile-faq',mainEntity:questions}
 }
 if(hub)main.author=main.publisher
 if(check){
  main.headline=d.title
  coaDetails(d,main)
 }
 if(hub)main.mainEntity={'@type':'ItemList',numberOfItems:profiles.length,itemListElement:profiles.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.name,url:base+x.path,image:base+x.photo.full.url}))}
 const crumbs=[['Home','/'],...(p?[['Learn','/pages/learn']]:[]),[d.label||d.title,d.path]]
 graph.splice(0,graph.length,...graph.filter(n=>['Organization','WebSite'].includes(n['@type'])),main)
 breadcrumbs(graph,base,crumbs)
}
