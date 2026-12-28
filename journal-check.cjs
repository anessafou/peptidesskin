const fs=require('fs'),a=Object.values(require('./data/pages.json')).filter(x=>x.kind==='article'),src=s=>decodeURIComponent(s.split('?')[0]),inline=x=>[...x.body.matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)/gi)].map(m=>m[1]),covers=a.map(x=>x.cover).filter(Boolean),body=a.flatMap(inline),all=[...new Set([...covers,...body].map(src))]
const assert=require('node:assert/strict'),sharp=require('sharp'),map=require('./data/journal-images.json')
const len=x=>fs.statSync('public'+x).size
const sum=x=>x.reduce((n,f)=>n+len(f),0)
;(async()=>{
 const {journalMedia,articleImage}=await import('./server/journal-media.mjs')
 const index=require('./data/index.json'),graph=require('./data/graphs.json')
 const base='https://peptidesskin.com'
 for(const p of a){
  journalMedia(p,[],graph[p.path],map,base)
  assert.ok(p.cover.endsWith('.avif'),p.path)
  assert.equal(graph[p.path].find(x=>x['@type']==='Article').image,base+p.cover)
  for(const url of inline(p))assert.ok(articleImage({src:url},map,base).attribs.src.endsWith('.avif'))
 }
 journalMedia({kind:'blog'},index,[],map,base)
 const thumbs=index.filter(x=>x.kind==='article').map(x=>x.cover)
 assert.ok(thumbs.every(x=>x.endsWith('.avif')))
 const files=new Set()
 for(const x of all)for(const {url,w,h} of Object.values(map[x])){
  if(files.has(url))continue
  files.add(url)
  const buf=fs.readFileSync('public'+url)
  assert.equal(buf.toString('ascii',8,12),'avif')
  const {info}=await sharp(buf).raw().toBuffer({resolveWithObject:true})
  assert.equal(info.width,w);assert.equal(info.height,h)
 }
 const full=all.map(f=>map[f].full.url),old=covers.map(src)
 console.log({articles:a.length,original:sum(all),full:sum(full),thumbs:sum(thumbs),coversOriginal:sum(old),maximum:Math.max(...full.map(len)),files:files.size,totalBytes:sum([...files]),maxCard:Math.max(...thumbs.map(len)),larger:all.filter(f=>len(f)<len(map[f].full.url)).length})
})().catch(e=>{console.error(e);process.exitCode=1})