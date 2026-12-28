import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
export default async function handler(req,res){
 const {id}=req.query
 if(!['GET','HEAD'].includes(req.method)||typeof id!=='string'||!(/^[a-z0-9]{16,80}$/.test(id)))return res.status(404).end()
 try{
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  const url=await db.query(makeFunctionReference('editor:media'),{key:process.env.PS_PREVIEW_KEY,id})
  if(!url)return res.status(404).end()
  const r=await fetch(url)
  if(!r.ok||!['image/webp','image/avif'].includes(r.headers.get('content-type')))return res.status(404).end()
  res.setHeader('Cache-Control','private, max-age=86400, immutable')
  res.setHeader('Content-Type',r.headers.get('content-type'))
  res.setHeader('X-Content-Type-Options','nosniff')
  res.end(Buffer.from(await r.arrayBuffer()))
 }catch{return res.status(404).end()}
}
