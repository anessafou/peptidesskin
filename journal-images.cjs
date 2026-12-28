const fs=require('fs'),a=Object.values(require('./data/pages.json')).filter(x=>x.kind==='article'),src=s=>decodeURIComponent(s.split('?')[0]),inline=x=>[...x.body.matchAll(/<img\b[^>]*?\ssrc=["']([^"']+)/gi)].map(m=>m[1]),covers=a.map(x=>x.cover).filter(Boolean),body=a.flatMap(inline),all=[...new Set([...covers,...body].map(src))]
const sharp=require('sharp'),crypto=require('crypto')
const map={},dest='/journal-media/'
fs.mkdirSync('public'+dest,{recursive:true})
sharp.concurrency(2)
async function encode(f,max,quality,limit){
 let result
 for(let q=quality;q>=34;q-=5){
  result=await sharp('public'+f).rotate().resize(max,max,{fit:'inside',withoutEnlargement:true}).avif({quality:q,effort:5}).toBuffer({resolveWithObject:true})
  if(result.data.length<=limit)break
 }
 const {data,info}=result
 const name=f.split('/').pop().replace(/\.[^.]+$/,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,70).replace(/-+$/,'')
 const url=dest+name+'-'+info.width+'-'+crypto.createHash('sha256').update(data).digest('hex').slice(0,12)+'.avif'
 fs.writeFileSync('public'+url,data)
 return {url,w:info.width,h:info.height}
}
;(async()=>{
 for(const f of all){
  const isCover=covers.some(c=>src(c)===f)||f.endsWith('ps-peptide-coa-lot-check.webp')
  const full=await encode(f,isCover?1200:1350,isCover?48:54,isCover?85000:105000)
  const small=isCover&&Math.max(full.w,full.h)>500?await encode(f,480,41,23000):full
  map[f]={full,small}
 }
 fs.writeFileSync('data/journal-images.json',JSON.stringify(map,null,2)+'\n')
 console.log('mapped',all.length)
})().catch(e=>{console.error(e);process.exitCode=1})