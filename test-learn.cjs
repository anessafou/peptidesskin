const assert=require('node:assert/strict'), read=n=>structuredClone(require('./data/'+n+'.json'))
const index=read('index'),pages=read('pages'),graphs=read('graphs'),base='https://peptidesskin.com'
const profiles=read('profiles')
for(const group of require('./server/reading-groups.json')){
 assert.equal(new Set(group).size,group.length)
 for(const path of group)assert.equal(pages[path]?.kind,'article',path)
}
require('./check-slugs.cjs')(index,pages,read('redirects'))
require('esbuild').transformSync(require('fs').readFileSync('ui/Site.jsx','utf8'),{loader:'jsx'})
;(async()=>{
 const {libraryData}=await import('./server/library.mjs')
 let articles=0,links=0
 for(const d of Object.values(pages)){
  const p=profiles.find(x=>x.path===d.path)
  if(!p&&d.kind!=='article'&&d.path!=='/pages/learn')continue
  const graph=graphs[d.path]||[]
  libraryData(d,index,graph,read,base)
  if(p){
   const main=graph.find(x=>x.isPartOf?.url===base+'/pages/learn')
   assert.equal(main.about.name,p.name)
   assert.equal(main.hasPart.mainEntity.length,10)
   assert.equal(new Set(main.hasPart.mainEntity.map(q=>q.name)).size,10)
   assert(!/pubmed[^"]*term=[^"]*mg/.test(d.body))
   for(const c of main.citation){
    assert(d.body.includes(c.url.replaceAll('&','&amp;')))
    if(c['@type']==='ScholarlyArticle'){
     assert(c.author.name&&c.datePublished&&c.name)
     assert(c.identifier.every(id=>d.body.includes(id.value)))
    }
   }
   assert.equal(d.canonical,base+p.path)
   assert.equal(d.cover,p.photo.small.url)
   for(const url of main.relatedLink||[])assert(pages[url.slice(base.length)])
  }
  if(d.nextReading){
   assert(d.nextReading.length<=3)
   for(const link of d.nextReading){
    assert(link.title&&link.path!==d.path)
    assert(!d.body.includes('href="'+link.path+'"'))
    assert(!d.body.includes('href="'+encodeURI(link.path)+'"'))
   }
  }
  if(d.profileLinks){
   articles++
   const article=graph.find(x=>x['@type']==='Article')
   for(const subject of article.about){
    const path=subject.url.slice(base.length)
    assert(pages[path]&&(d.body.includes('href="'+path+'"')||d.profileLinks.some(x=>x.path===path)))
   }
   links+=d.profileLinks.length
  }
 }
 console.log({articles,links,profiles:profiles.length})
 assert.equal(articles,14)
})()
