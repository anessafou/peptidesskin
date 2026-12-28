import media from './data/responsive-files.json' with {type:'json'}
export default {
 async rewrites(){
  const beforeFiles=[]
  for(const [url,{sizes}] of Object.entries(media)){
   for(const [width,destination] of Object.entries(sizes)){
    beforeFiles.push({source:url.replaceAll('.', '\\.'),has:[{type:'query',key:'width',value:width}],destination})
   }
  }
  return {beforeFiles}
 },
outputFileTracingIncludes:{'/*':['./data/*.json']},poweredByHeader:false,devIndicators:false,async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},
 {key:'X-Frame-Options',value:'SAMEORIGIN'},
 {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
 {key:'Content-Security-Policy-Report-Only',value:"default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'"},
 {key:'Referrer-Policy',value:'no-referrer'}]}]}}


