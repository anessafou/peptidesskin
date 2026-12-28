const fs=require('node:fs')
const pages=JSON.parse(fs.readFileSync('data/pages.json','utf8'))
const seed=Object.entries(pages).map(([path,page])=>{
 if(!page.path||path!==page.path)throw Error('Invalid snapshot entry')
 return JSON.stringify({path,payload:JSON.stringify(page)})
})
fs.writeFileSync('.seed.jsonl',seed.join('\n')+'\n')
console.log('Prepared '+seed.length+' storefront pages')
