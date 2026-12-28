const fs=require('node:fs'),sharp=require('sharp'),crypto=require('node:crypto')
;(async()=>{
 const related={}
 for(const name of ['hero-scientific-rigor-vial','hero-vial-graphic','hero-full-banner']){
  const file='/images/'+name+'.jpg'
  const buf=await sharp('public'+file).resize(216,176,{fit:'cover'}).avif({quality:65,chromaSubsampling:'4:4:4'}).toBuffer()
  const url='/product-media/'+name+'-216-'+crypto.createHash('sha256').update(buf).digest('hex').slice(0,12)+'.avif'
  fs.writeFileSync('public'+url,buf)
  related[file]=url
  console.log(file,buf.length)
 }
 fs.writeFileSync('data/related-thumbs.json',JSON.stringify(related,null,2)+'\n')
})()