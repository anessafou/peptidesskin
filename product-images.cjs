const fs=require('fs'),pages=require('./data/pages.json'),products=Object.values(pages).filter(x=>x.kind==='product'),layouts=require('./data/product-layout.json'),p=products[0],layout=layouts[p.path],home=pages['/'],idx=require('./data/index.json'),graph=require('./data/graphs.json');const get=s=>decodeURIComponent(s.split('?')[0]),cards=idx.filter(x=>x.kind==='product').map(x=>x.cover),vars=products.flatMap(x=>x.variants),logo='/cdn/shop/files/peptidesskin-peptide-logo_1.webp',paths=[...new Set([...cards,...vars.map(x=>x.image),...products.map(x=>x.cover),logo].map(get))],refs=s=>[...new Set([...JSON.stringify(s).matchAll(/\/cdn\/[^"<>?\\]+\.(?:webp|avif|png|jpe?g)/gi)].map(m=>get(m[0])))]
const sharp=require('sharp'),crypto=require('crypto')
const hero='/cdn/shop/files/peptides-skin-bac-water-hero.png'
const map={},folder='/product-media/'
fs.mkdirSync('public'+folder,{recursive:true})
sharp.concurrency(2)
async function encode(f,size){
 const orig=sharp('public'+f)
 const options={effort:4,chromaSubsampling:'4:4:4',...(f===logo&&!size?{lossless:true}:{quality:size?68:72})}
 if(size)orig.resize(size,size,{fit:'inside',withoutEnlargement:true})
 const {data,info}=await orig.avif(options).toBuffer({resolveWithObject:true})
 const url=folder+f.split('/').pop().replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9-]/g,'-')+'-'+info.width+'-'+crypto.createHash('sha256').update(data).digest('hex').slice(0,12)+'.avif'
 fs.writeFileSync('public'+url,data)
 return {url,w:info.width,h:info.height}
}
;(async()=>{
 for(const f of [...paths,hero]){
  const full=await encode(f)
  const small=await encode(f,f===logo?128:cards.some(x=>get(x)===f)?540:800)
  map[f]={full,small}
  if(Object.keys(map).length%10===0)console.log(Object.keys(map).length)
 }
 fs.writeFileSync('data/product-images.json',JSON.stringify(map,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})