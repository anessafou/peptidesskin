import {ConvexHttpClient} from 'convex/browser'
import {makeFunctionReference} from 'convex/server'
import {eventId,verifyPayment} from '../../server/payments.mjs'
export const config={api:{bodyParser:false}}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 const provider=req.query.provider
 if(req.method!=='POST'||!['stripe','paypal'].includes(provider)||'https://'+req.headers.host!==process.env.PS_PAYMENT_ORIGIN)return res.status(404).end()
 try{
  const chunks=[]
  let size=0
  for await(const chunk of req){size+=chunk.length;if(size>524288)return res.status(413).end();chunks.push(chunk)}
  const id=await eventId(provider,Buffer.concat(chunks),req.headers)
  if(id===false)return res.status(403).end()
  if(!id)return res.status(204).end()
  const db=new ConvexHttpClient(process.env.CONVEX_URL)
  const args={key:process.env.PS_PREVIEW_KEY,token:''}
  const attempt=await db.query(makeFunctionReference('store:read'),{...args,action:'paymentLookup',data:JSON.stringify({provider,id})})
  if(!attempt||attempt.code)return res.status(204).end()
  const transaction=await verifyPayment(attempt)
  if(!transaction)return res.status(503).end()
  const result=await db.mutation(makeFunctionReference('store:write'),{...args,action:'settlePayment',data:JSON.stringify({ref:attempt.ref,id,transaction})})
  return res.status(result.code?204:503).end()
 }catch{return res.status(503).end()}
}