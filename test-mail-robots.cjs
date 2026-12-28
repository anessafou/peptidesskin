const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const Module=require('node:module')
function load(path){
 const out=buildSync({entryPoints:[path],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'}).outputFiles[0].text
 const mod=new Module(path,module)
 mod.paths=module.paths
 mod._compile(out,path)
 return mod.exports
}
;(async()=>{
 const {checkTemplate,savedMail}=load('server/mail.js')
 assert((await checkTemplate()).ok)
 const sample={subject:'COA review request',text:'Email only',to:'peptidesskin@gmail.com'}
 for(const to of [sample.to,{address:'qa+bag@example.test',name:''}]){
  const msg=savedMail({...sample,to,html:'<p>Test</p>',attachments:[]})
  assert.equal(msg.to.address,typeof to==='string'?to:to.address)
  assert(!('attachments' in msg))
 }
 for(const to of ['bad','a@example.test,b@example.test',null])assert.throws(()=>savedMail({...sample,to}))
 const {proxy}=load('proxy.js')
 process.env.VERCEL_ENV='production'
 process.env.PS_PUBLIC_CATALOG='enabled'
 const host='peptidesskin.com'
 const r=proxy({method:'GET',headers:new Headers({host}),nextUrl:new URL('https://'+host+'/robots.txt')})
 const txt=await r.text()
 for(const line of ['User-agent: *','Allow: /','Content-Signal: search=yes, ai-train=no','Sitemap: https://peptidesskin.com/sitemap.xml',...['api/','cart','checkout','account'].map(p=>'Disallow: /'+p)])assert(txt.split('\n').includes(line),line)
 assert.equal(require('ws/package.json').version,'8.23.4')
 assert.equal(require('nodemailer/package.json').version,'11.4.1')
 console.log('Mail templates, recipients, robots and dependency checks passed')
})()
