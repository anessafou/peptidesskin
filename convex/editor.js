import {internalMutationGeneric as internalMutation,internalQueryGeneric as internalQuery,queryGeneric as query,mutationGeneric as mutation} from 'convex/server'
import {v} from 'convex/values'

const key=v.string(), token=v.string()
function guard(secret){
 if(!process.env.PS_PREVIEW_KEY||secret!==process.env.PS_PREVIEW_KEY)throw Error('Access denied')
}
async function owner(ctx,token){
 const who=await ctx.db.query('sessions').withIndex('token',q=>q.eq('digest',token)).unique()
 if(!who||who.owner!=='admin'||who.expires<=Date.now())throw Error('Staff login required')
}
const get=(ctx,name)=>ctx.db.query('edits').withIndex('name',q=>q.eq('name',name)).unique()
const parse=doc=>doc?JSON.parse(doc.value):{}
async function save(ctx,name,value){
 const existing=await get(ctx,name)
 if(value===null){if(existing)await ctx.db.delete(existing._id);return}
 const row={name,value,version:(existing?.version||0)+1}
 if(existing)await ctx.db.replace(existing._id,row)
 else await ctx.db.insert('edits',row)
}
export const read=query({args:{key,groups:v.array(v.string())},handler:async(ctx,a)=>{
 guard(a.key)
 const docs=await Promise.all(a.groups.map(name=>get(ctx,name)))
 if(a.groups.includes('catalog')){
  const list=parse(await get(ctx,'published')).items||{}
  for(const path of Object.keys(list))docs.push(await get(ctx,'page:'+path))
 }
 return docs.filter(Boolean).map(({name,version,value})=>({name,version,value}))
}})
export const storefront=query({args:{key,path:v.string(),version:v.number()},handler:async(ctx,a)=>{
 guard(a.key)
 const config=await get(ctx,'published')
 const version=config?.version||0
 const availability={}
 if(a.path.startsWith('/products/')){
  for(const row of await ctx.db.query('stock').take(250))availability[row.variant]=row.qty>0
 }
 if(version===a.version)return {version,availability}
 const page=await get(ctx,'page:'+a.path)
 return {version,availability,config:config?.value||'{}',page:page?.value||null}
}})
export const commit=mutation({args:{key,token,changes:v.array(v.object({name:v.string(),version:v.number(),value:v.union(v.null(),v.string())}))},handler:async(ctx,a)=>{
 guard(a.key)
 const published=parse(await get(ctx,'published'))
 let changed=false
 for(const {name,version,value} of a.changes){
  if(!['team','carts'].includes(name))await owner(ctx,a.token)
  if(!['team','carts','ops','management','articleDrafts'].includes(name)&&!name.startsWith('page:/'))throw Error('Unknown record')
  const doc=await get(ctx,name)
  if((doc?.version||0)!==version)return false
 }
 for(const {name,value} of a.changes){
  const next=value&&JSON.parse(value)
  if(name.startsWith('page:/')){
   const path=name.slice(5)
   published.items??={}
   if(!next)delete published.items[path]
   else {
    const {body,variants,...meta}=next
    published.items[path]=meta
   }
   changed=true
  }
  if(name==='ops'&&JSON.stringify(published.theme)!==JSON.stringify(next.theme)){
   published.theme=next.theme||{}
   changed=true
  }
  if(name==='management'&&JSON.stringify(published.seo)!==JSON.stringify(next.seo)){
   published.seo=next.seo||{}
   changed=true
  }
  await save(ctx,name,value)
 }
 if(changed)await save(ctx,'published',JSON.stringify(published))
 return true
}})
export const upload=mutation({args:{key,token},handler:async(ctx,a)=>{
 guard(a.key);await owner(ctx,a.token)
 return ctx.storage.generateUploadUrl()
}})
export const media=query({args:{key,id:v.id('_storage')},handler:async(ctx,a)=>{
 guard(a.key)
 return ctx.storage.getUrl(a.id)
}})
export const discardMedia=mutation({args:{key,token,id:v.id('_storage')},handler:async(ctx,a)=>{
 guard(a.key);await owner(ctx,a.token)
 const list=parse(await get(ctx,'published')).items||{}
 for(const path of Object.keys(list)){
  if((await get(ctx,'page:'+path))?.value.includes(a.id))return false
 }
 if(await ctx.storage.getUrl(a.id))await ctx.storage.delete(a.id)
 return true
}})


// Editorial work never enters the storefront's published index.
export const draftUpload=internalMutation({args:{},handler:async ctx=>ctx.storage.generateUploadUrl()})
export const reviewDrafts=internalQuery({args:{},handler:async ctx=>parse(await get(ctx,'articleDrafts'))})
export const stageDraft=internalMutation({
 args:{slug:v.string(),title:v.string(),keyword:v.string(),intent:v.string(),source:v.string(),notes:v.string(),body:v.string(),revision:v.number(),
  seo:v.optional(v.string()),desc:v.optional(v.string()),excerpt:v.optional(v.string()),
  images:v.optional(v.array(v.object({id:v.id('_storage'),alt:v.string(),file:v.string()})))},
 handler:async(ctx,a)=>{
  const name='articleDrafts'
  const drafts=parse(await get(ctx,name))
  const path='/blogs/news/'+a.slug
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.slug)||a.slug.length>90||!a.source.startsWith('https://')||
    ![a.title,a.intent,a.keyword,a.notes].every(x=>x.trim()))throw Error('Incomplete brief')
  if(await get(ctx,'page:'+path))throw Error('Already published')
  if((drafts[path]?.revision||0)!==a.revision)throw Error('Review the latest draft first')
  const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
  for(const [id,d] of Object.entries(drafts)){
   if(id!==path&&['keyword','intent','title'].some(k=>norm(a[k])===norm(d[k])))throw Error('Duplicate editorial target')
  }
  if(a.images){
   if(a.images.length!==3||new Set(a.images.map(i=>i.id)).size!==3)throw Error('Provide three images')
   for(const img of a.images){
    const media=await ctx.db.system.get('_storage',img.id)
    if(!media||media.contentType!=='image/avif'||media.size<30720||media.size>70000||!img.alt.trim())throw Error('Invalid draft image')
   }
  }
  drafts[path]={...a,revision:a.revision+1,updated:Date.now()}
  const value=JSON.stringify(drafts)
  if(new TextEncoder().encode(value).length>850000)throw Error('Review draft capacity')
  await save(ctx,name,value)
  return {path,revision:a.revision+1}
 }
})
