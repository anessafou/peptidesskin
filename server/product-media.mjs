// These six legacy files show the lower strength even on higher-strength variants.
// Replace only these legacy matches with the verified labelled format.
const legacy={
 '/products/bpc-157-tb-500':['20mg','bpc-157-tb-500-research-blend-vial','bpc-157-tb-500'],
 '/products/aod-9604':['5mg','aod-9604-research-vial','aod-9604'],
 '/products/ghk-cu':['100mg','ghk-cu-copper-peptide-research-vial','ghk-cu'],
 '/products/cjc-dac':['10mg','cjc-1295-dac-research-vial','cjc-dac'],
 '/products/tesamorelin':['10mg','tesamorelin-research-vial','tesamorelin'],
 '/products/cagrisema':['20mg','cagrisema-research-vial','cagrisema']
}
export function variantPhoto(path,v,images){
 const file=v.image?.split('?')[0]
 const rule=legacy[path]
 if(rule&&v.name.split('/')[0].replace(/\s/g,'').toLowerCase()===rule[0]&&file==='/cdn/shop/files/peptides-skin-'+rule[1]+'.png'){
  return images[rule[2]+'-'+rule[0]] || images['/cdn/shop/files/peptides-skin-'+rule[2]+'-home-card-no-strength.png']
 }
 return images[file]
}
// Resolve only known local assets. Never guess from a product name or strength.
export function productMedia(page,index,graph,images,base){
 function lookup(url){
  if(typeof url!=='string'||!url)return
  try{
   const u=new URL(url,base)
   if(u.origin===base)return images[decodeURIComponent(u.pathname)]
  }catch{}
 }
 for(const item of index){
  if(item.kind!=='product')continue
  const img=lookup(item.cover)
  if(!img)continue
  item.cover=img.small.url
  if(page.kind==='home'){
   item.socialCover=img.full.url
   item.heroImage=img.small.url+' '+img.small.w+'w, '+img.full.url+' '+img.full.w+'w'
  }
 }
 if(page.kind==='product'){
  const cover=lookup(page.cover)
  if(cover)page.cover=cover.full.url
  page.responsive={}
  page.photoDimensions={}
  for(const variant of page.variants){
   const img=variantPhoto(page.path,variant,images)||lookup(variant.image)
   if(!img)continue
   const {small,full}=img
   variant.image=full.url
   page.photoDimensions[full.url]=[full.w,full.h]
   if(small.url===full.url)continue
   page.responsive[full.url]=[
    full.mobile && full.mobile+' 500w',
    small.url+' '+small.w+'w',
    full.medium && full.medium+' 750w',
    full.url+' '+full.w+'w'
   ].filter(Boolean).join(', ')
  }
 }
 if(page.kind!=='product'&&page.kind!=='home')return
 function visit(node){
  if(!node||typeof node!=='object')return
  for(const [key,value] of Object.entries(node)){
   if(typeof value==='object')visit(value)
   else if(['url','contentUrl','thumbnailUrl','image','logo','@id'].includes(key)){
    const img=lookup(value)
    if(img){
     node[key]=base+img.full.url
     if(node['@type']==='ImageObject'){node.width=img.full.w;node.height=img.full.h}
    }
   }
  }
 }
 visit(graph)
 if(page.kind==='product'){
  const byID=new Map(page.variants.map(v=>[v.id,v.image]))
  for(const group of graph)for(const v of group.hasVariant||[]){
   const id=new URL(v.url||'/',base).searchParams.get('variant')
   const image=byID.get(id)
   if(image?.startsWith('/product-media/'))v.image=base+image
  }
 }
}