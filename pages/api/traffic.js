import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
import {publicCatalog} from '../../server/catalog-host.mjs'
import index from '../../data/index.json'
import {channels,mediums} from '../../ui/traffic'
const paths=new Set(['/', '/cart','/search',...index.map(x=>x.path)])
const safe=x=>paths.has(x)?x:'/other'
export const config={api:{bodyParser:{sizeLimit:'2kb'}}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const h=req.headers
 if(!publicCatalog(h.host)||req.method!=='POST'||h.origin!=='https://peptidesskin.com'||!h['content-type']?.startsWith('application/json')||!channels.includes(req.body?.source))return res.status(403).end()
 if(h['sec-gpc']==='1'||h.dnt==='1'||/bot|crawler|spider|headless/i.test(h['user-agent']||''))return res.status(204).end()
 const country=/^[A-Z]{2}$/.test(h['x-vercel-ip-country']||'')?h['x-vercel-ip-country']:'ZZ'
 try{
  const {medium,device,entry,page,visit,more,first}=req.body
  let detail
  if(page!==undefined){
   if(!mediums.includes(medium)||!['Mobile','Tablet','Desktop'].includes(device)||typeof page!=='string'||typeof entry!=='string'||typeof visit!=='boolean')return res.status(400).end()
   const stage=!first?'':page.startsWith('/products/')?'product':page==='/cart'?'bag':page==='/pages/contact'?'contact':['/pages/learn','/pages/laboratory-portal'].includes(page)?'docs':page==='/search'?'search':''
   if(req.body.event==='add'){
    const units=req.body.units
    if(!Number.isInteger(units)||units<1||units>99||!paths.has(page)||!page.startsWith('/products/'))return res.status(400).end()
    detail=JSON.stringify({medium,device,entry:safe(entry),page,visit:false,units,firstAdd:req.body.firstAdd===true,eligible:req.body.eligible===true,startHour:req.body.startHour})
   }else detail=JSON.stringify({medium,device,entry:safe(entry),page:safe(page),visit,more:!!more,stage})
  }
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  await db.mutation(makeFunctionReference('store:countTraffic'),{key:process.env.PS_PREVIEW_KEY,source:req.body.source,country,...(detail?{detail}:{})})
  return res.status(204).end()
 }catch{return res.status(503).end()}
}
