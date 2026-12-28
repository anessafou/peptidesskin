import {catalogEnabled,publicCatalog,catalogPath,publicAsset} from './server/catalog-host.mjs'
import redirects from './data/redirects.json'
import {NextResponse} from 'next/server'
import {createHmac,timingSafeEqual} from 'node:crypto'

const cookie='__Host-psPreview'
const lifetime=3600
function same(a,b){
 const x=Buffer.from(a),y=Buffer.from(b)
 return x.length===y.length && timingSafeEqual(x,y)
}
export function proxy(req){
 const path=req.nextUrl.pathname
 if(req.method==='POST'&&['/api/saved-bag','/api/coa-request','/api/checkout'].includes(path)&&publicCatalog(req.headers.get('host')))return NextResponse.next()
 if(req.method==='POST'&&path==='/api/traffic'&&publicCatalog(req.headers.get('host')))return NextResponse.next()
 if(req.method==='POST'&&path==='/api/payment-events')return NextResponse.next()
 const entry=process.env.PS_STAFF_PATH
 const staffEntry=!!entry && /^[a-f0-9]{36}$/.test(entry) && same(path,'/'+entry)
 if(/^\/(admin|dashboard)(?:\/|$)/i.test(path)){
  return new NextResponse('Not Found',{status:404,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}})
 }
 const host=req.headers.get('host')
 const readOnly=['GET','HEAD'].includes(req.method)
 if(readOnly&&catalogEnabled()&&host==='www.peptidesskin.com'){
  const dest=new URL('https://peptidesskin.com')
  dest.pathname=path
  dest.search=req.nextUrl.search
  return NextResponse.redirect(dest,308)
 }
 if(readOnly&&!staffEntry&&publicCatalog(host)){
  if(path==='/robots.txt')return new NextResponse('User-agent: *\nContent-Signal: search=yes, ai-train=no\nAllow: /\nDisallow: /api/\nDisallow: /account\nDisallow: /checkout\nDisallow: /cart\nSitemap: https://peptidesskin.com/sitemap.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300','Vercel-CDN-Cache-Control':'public, s-maxage=3600'}})
  // Allow the existing route handler to resolve only known storefront aliases.
  const alias=Object.hasOwn(redirects,path)&&catalogPath(redirects[path])
  if(alias||catalogPath(path)||publicAsset(path)||path==='/api/media'||path==='/search'||path==='/cart'||path==='/checkout'){
   const headers=new Headers(req.headers)
   headers.delete('authorization')
   const response=NextResponse.next({request:{headers}})
   if(/^\/sitemap(?:_[a-z0-9_]+)?\.xml$/.test(path)||['/llms.txt','/llms-full.txt','/agents.md'].includes(path)){
    response.headers.set('Cache-Control','public, max-age=300')
    response.headers.set('Vercel-CDN-Cache-Control','public, s-maxage=3600')
   }
   if(path==='/checkout'||path==='/search'||path==='/cart'||path==='/api/media')response.headers.set('X-Robots-Tag','noindex')
   return response
  }
 }
 const pass=process.env.PS_SITE_PASSWORD
 const api=req.nextUrl.pathname.startsWith('/api/')
 const now=Math.floor(Date.now()/1000)
 const ticket=expiry=>expiry+'.'+createHmac('sha256',pass).update('preview-api:'+req.nextUrl.host+':'+expiry).digest('hex')
 const saved=req.cookies.get(cookie)?.value||''
 const expiry=Number(saved.split('.')[0])
 // Keep the API ticket signing key independent of the browser login.
 const login=process.env.PS_SITE_LOGIN || (pass && 'Basic '+Buffer.from('preview:'+pass).toString('base64'))
 const basic=pass && login && same(login,req.headers.get('authorization')||'')
 // Browsers may omit Basic credentials on fetch. Keep the staff check separate.
 const valid=pass && api && Number.isSafeInteger(expiry) && expiry>now && expiry<=now+lifetime && same(saved,ticket(expiry))
 if(!basic && !valid){
  const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}
  if(api)return NextResponse.json({error:'Preview access expired. Reload this page and sign in again.'},{status:401,headers})
  return new NextResponse('Private staging preview',{status:401,headers:{...headers,'WWW-Authenticate':'Basic realm="Peptides Skin preview"'}})
 }
 const headers=new Headers(req.headers)
 headers.delete('authorization')
 const options={request:{headers}}
 const r=staffEntry
  ? NextResponse.rewrite(new URL('/dashboard',req.url),options)
  : NextResponse.next(options)
 r.headers.set('X-Robots-Tag','noindex, nofollow')
 if(staffEntry)r.headers.set('Referrer-Policy','no-referrer')
 r.headers.set('Cache-Control',/^\/(?:(?:journal|product)-media|store-assets)\/(?:[a-z0-9-]+-[a-f0-9]{12}\.avif|[a-f0-9]{16}\.(?:css|js))$/.test(path)?'private, max-age=31536000, immutable':'private, no-store')
 if(basic && !api && req.headers.get('accept')?.includes('text/html')){
  r.cookies.set(cookie,ticket(now+lifetime),{path:'/',secure:true,httpOnly:true,sameSite:'strict',maxAge:lifetime})
 }
 return r
}
