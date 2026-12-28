const fs=require('fs'),pages=require('./data/pages.json'),products=Object.values(pages).filter(x=>x.kind==='product'),layouts=require('./data/product-layout.json'),p=products[0],layout=layouts[p.path],home=pages['/'],idx=require('./data/index.json'),graph=require('./data/graphs.json');const get=s=>decodeURIComponent(s.split('?')[0]),cards=idx.filter(x=>x.kind==='product').map(x=>x.cover),vars=products.flatMap(x=>x.variants),logo='/cdn/shop/files/peptidesskin-peptide-logo_1.webp',paths=[...new Set([...cards,...vars.map(x=>x.image),...products.map(x=>x.cover),logo].map(get))],refs=s=>[...new Set([...JSON.stringify(s).matchAll(/\/cdn\/[^"<>?\\]+\.(?:webp|avif|png|jpe?g)/gi)].map(m=>get(m[0])))]
const assert=require('node:assert/strict'),sharp=require('sharp'),map=require('./data/product-images.json'),base='https://peptidesskin.com'
;(async()=>{
 const {productMedia}=await import('./server/product-media.mjs')
 let orig=0,full=0,small=0,min=100,larger=[],n=0,schemas=0
 for(const [f,im] of Object.entries(map)){
  const input=sharp('public'+f),meta=await input.metadata()
  const before=fs.statSync('public'+f).size
  orig+=before
  for(const [type,v] of Object.entries(im)){
   const buf=fs.readFileSync('public'+v.url)
   assert.equal(buf.toString('ascii',8,12),'avif')
   const {data,info}=await sharp(buf).raw().toBuffer({resolveWithObject:true})
   assert.equal(info.width,v.w);assert.equal(info.height,v.h)
   if(type==='small'){small+=buf.length;continue}
   full+=buf.length;if(buf.length>before)larger.push(f)
   assert.equal(meta.width,v.w);assert.equal(meta.height,v.h)
   const src=await input.raw().toBuffer()
   assert.equal(data.length,src.length)
   if(f===logo)continue
   let err=0,count=0
   for(let y=Math.floor(.30*v.h);y<.82*v.h;y++)for(let i=Math.floor(v.w*.30);i<v.w*.70;i++){
    const k=(y*v.w+i)*3
    for(let j=k;j<k+3;j++){err+=(src[j]-data[j])**2;count++}
   }
   min=Math.min(min,10*Math.log10(count*255*255/err))
  }
 }
 productMedia(home,idx,graph['/'],map,base)
 assert.equal(idx.filter(i=>i.kind==='product'&&i.cover.endsWith('.avif')).length,18)
 for(const item of products){
  const d=structuredClone(item),g=graph[item.path]
  productMedia(d,[],g,map,base)
  const vs=g.find(x=>x.hasVariant)?.hasVariant||[]
  for(const [i,v] of d.variants.entries()){
   const neutral=[5,6,8,10,13,15].includes(products.indexOf(item))&&v.name.split(' / ')[0]!==item.variants[0].name.split(' / ')[0]
   const expected=map[get(neutral?item.cover:item.variants[i].image)].full.url
   assert.deepEqual(v,{...item.variants[i],image:expected})
   n++
   const node=vs.find(x=>x.url?.endsWith('variant='+v.id))
   if(node){assert.equal(node.image,base+expected);schemas++}
  }
 }
 assert.equal(schemas,n);console.log({orig,full,small,min,larger,n,schemas})
 for(let list of [cards,vars.map(v=>v.image)])console.log([...new Set(list.map(get))].reduce((acc,f)=>[acc[0]+fs.statSync('public'+f).size,acc[1]+fs.statSync('public'+map[f].full.url).size,acc[2]+fs.statSync('public'+map[f].small.url).size],[0,0,0]))
})().catch(e=>{console.error(e);process.exitCode=1})