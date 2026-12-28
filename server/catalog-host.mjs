// A domain attachment alone must never unlock a deployment.
export function catalogEnabled(){
 return process.env.PS_PUBLIC_CATALOG==='enabled' && process.env.VERCEL_ENV==='production'
}
export function publicCatalog(host){
 return catalogEnabled() && host==='peptidesskin.com'
}
export function catalogPath(path){
 return path==='/' || /^\/(?:products|collections|blogs|pages|policies|78479818973\/policies)(?:\/|$)/.test(path)
}
export function publicAsset(path){
 return /^\/(?:_next\/static|cdn|images|journal-media|product-media|store-assets)\//.test(path)
  || /^\/(?:sitemap(?:_[a-z0-9_]+)?\.xml|llms(?:-full)?\.txt|agents\.md|favicon\.ico)$/.test(path)
}
