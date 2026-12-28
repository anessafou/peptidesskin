const assert=require('node:assert/strict')
const fs=require('node:fs')
const pages=require('./data/pages.json')
const graphs=require('./data/graphs.json')
const base='https://peptidesskin.com'
const ids=body=>[...body.matchAll(/ id="([^"]+)"/g)].map(m=>m[1])
;(async()=>{
 const {guideCopy}=await import('./server/guide-copy.mjs')
 const {libraryData}=await import('./server/library.mjs')
 const read=n=>require('./data/'+n+'.json')
 const paths=['/pages/how-to-read-a-coa','/pages/research-library','/pages/research-ghk-cu','/pages/research-nad','/blogs/news/what-is-a-peptide-bond','/blogs/news/what-is-a-peptide-bond-definition-formation-planarity-protein-folding','/blogs/news/ipamorelin-peptide']
 for(const path of paths){
  const d=structuredClone(pages[path]),graph=structuredClone(graphs[path]||[])
  if(d.kind==='article')guideCopy(d,graph)
  libraryData(d,read('index'),graph,read,base)
  for(const id of ids(pages[path].body))assert(ids(d.body).includes(id),path+'#'+id)
  for(const [,href] of d.body.matchAll(/href="([/#][^"]*)"/g)){
   const url=new URL(href,base+path),target=decodeURI(url.pathname)
   assert(url.origin===base&&Object.hasOwn(pages,target),href)
   if(url.hash&&target===path)assert(ids(d.body).includes(url.hash.slice(1)),href)
  }
  const type=d.kind==='article'?'Article':d.isProfile?'WebPage':path.endsWith('library')?'CollectionPage':'TechArticle'
  const main=graph.find(n=>n['@type']===type)
  assert(main?.dateModified&&main.citation.length,path)
  for(const ref of main.citation)assert(d.body.includes(ref.url),ref.url)
  if(d.isProfile||type==='TechArticle')assert.equal(main.hasPart.mainEntity.length,d.isProfile?10:3)
  if(type==='TechArticle'||type==='CollectionPage')assert(d.body.includes('Only your email is required'))
  if(d.socialImage)assert(fs.existsSync('public'+d.socialImage))
 }
 console.log('Documentation links, retained anchors, structured data and sources passed')
})()
