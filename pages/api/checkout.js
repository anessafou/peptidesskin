import handler from './preview'
import {publicCatalog} from '../../server/catalog-host.mjs'

// Allow only guest checkout operations. Staff, editor and account APIs stay private.
export default async function checkout(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const action=req.body?.action
 if(!publicCatalog(req.headers.host)||req.method!=='POST'||req.headers.origin!=='https://peptidesskin.com'||!req.headers['content-type']?.startsWith('application/json')||!['declare','quote','place','confirmPayment','account'].includes(action))return res.status(403).json({error:'Unavailable.'})
 if(action==='account')return res.json({user:null})
 if(action==='place'&&typeof req.body?.email==='string'&&req.body.email.trim().toLowerCase()!==req.body.declaration?.email)return res.status(400).json({error:'Use the email from your research declaration.'})
 // Keep guest data separate from staff sessions and private preview accounts.
 const guest={headers:req.headers,method:'POST',cookies:{},socket:req.socket,body:{...req.body,save:false,cartRef:undefined}}
 return handler(guest,res)
}
export const config={api:{bodyParser:{sizeLimit:'12kb'}}}
