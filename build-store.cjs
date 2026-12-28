const fs=require('node:fs'),crypto=require('node:crypto'),esbuild=require('esbuild')
function asset(type,bytes){
 const url='/store-assets/'+crypto.createHash('sha256').update(bytes).digest('hex').slice(0,16)+'.'+type
 fs.writeFileSync('public'+url,bytes)
 return url
}
async function bundle(){
 fs.mkdirSync('public/store-assets',{recursive:true})
 const result=await esbuild.build({entryPoints:['ui/store-client.jsx'],bundle:true,write:false,minify:true,target:'es2020',
  jsx:'automatic',jsxImportSource:'preact',alias:{'react':'preact/compat','react/jsx-runtime':'preact/jsx-runtime'},
  define:{'process.env.PS_STORE_ONLY':'true','process.env.NODE_ENV':'"production"'},
  plugins:[{name:'server-head',setup(build){
   build.onResolve({filter:/^next\/head$/},()=>({path:'head',namespace:'server'}))
   build.onLoad({filter:/.*/,namespace:'server'},()=>({contents:'export default function Head(){return null}'}))
  }}]})
 const script=asset('js',result.outputFiles[0].contents)
 const all=['product-theme','commerce','style','admin','product','basket','storefront','snapshot']
 function css(keep,slug){
  const raw=all.filter(x=>keep.includes(x)).map(x=>fs.readFileSync(x+'.css','utf8')).join('\n')
  let source=raw
  if(slug!==undefined){
   const root=require('postcss').parse(raw)
   root.walkRules(rule=>{
    if(!rule.selector.includes('[data-product='))return
    const active=rule.selectors.filter(x=>!x.includes('[data-product=')||x.includes('[data-product="'+slug+'"]'))
    if(active.length)rule.selectors=active
    else rule.remove()
   })
   source=root.toString()
  }
  return esbuild.transformSync(source,{loader:'css',minify:true,target:['safari15','chrome99']}).code
 }
 const common=['commerce','style','storefront']
 const full=asset('css',css(all))
 fs.writeFileSync('data/store-styles.json',JSON.stringify({full}))
 const productFiles=[...common,'product','product-theme']
 const slugCss={}
 for(const [,slug] of fs.readFileSync('product-theme.css','utf8').matchAll(/data-product="([^"]+)"/g)){
  if(!Object.hasOwn(slugCss,slug))slugCss[slug]=css(productFiles,slug)
 }
 fs.writeFileSync('data/fast-styles.json',JSON.stringify({script,home:css(common),product:css(productFiles,''),slugCss}))
}
bundle().catch(e=>{console.error(e);process.exitCode=1})
