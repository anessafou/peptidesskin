// Public storefront only. Keep historical Shopify assets and editor paths intact.
const trace='/blogs/news-1/peptide-coa-lot-traceability'
const fallback='/cdn/shop/files/ps-peptide-coa-lot-check.webp'
export function journalMedia(page,index,graph,images,base){
 function lookup(url){
  if(typeof url!=='string')return
  try{
   const u=new URL(url,base)
   if(u.origin===base)return images[decodeURIComponent(u.pathname)]
  }catch{}
 }
 for(const item of index){
  if(item.kind!=='article')continue
  const thumb=lookup(item.cover||(item.path===trace?fallback:''))?.small
  if(thumb){item.cover=thumb.url;item.coverW=thumb.w;item.coverH=thumb.h}
 }
 if(page.kind!=='article')return
 if(!page.cover&&page.path===trace){
  page.cover=fallback
  page.coverAlt='Peptide certificate of analysis and lot number check'
 }
 const image=lookup(page.cover)
 if(image){
  const {full,small}=image
  page.cover=full.url
  page.coverW=full.w
  page.coverH=full.h
  if(full.w>small.w)page.coverSet=small.url+' '+small.w+'w, '+full.url+' '+full.w+'w'
 }
 if(page.cover?.startsWith('/'))for(const node of graph){
  if(['Article','BlogPosting'].includes(node['@type']))node.image=base+page.cover
 }
}
export function articleImage(attrs,images,base){
 const src=attrs.src||''
 const key=src.startsWith(base+'/')?src.slice(base.length):src
 const img=images[key.split('?')[0]]?.full
 return {tagName:'img',attribs:img?{...attrs,src:img.url,width:String(img.w),height:String(img.h),loading:'lazy',decoding:'async'}:attrs}
}