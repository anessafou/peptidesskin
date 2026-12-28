const fs=require('node:fs'),crypto=require('node:crypto'),sharp=require('sharp')
const images=require('./data/product-images.json'),map={}
;(async()=>{
for(const [file,m] of Object.entries(images)){
 if(!file.includes('home-card-no-strength'))continue
 const buf=await sharp('public'+file).resize(340).avif({quality:71,effort:4,chromaSubsampling:'4:4:4'}).toBuffer()
 const url=m.small.url.replace(/540-[a-f0-9]+\.avif$/,'340-'+crypto.createHash('sha256').update(buf).digest('hex').slice(0,12)+'.avif')
 if(url===m.small.url)throw Error('Bad path')
 fs.writeFileSync('public'+url,buf);map[m.small.url]=url
}
fs.writeFileSync('data/card-thumbs.json',JSON.stringify(map,null,2)+'\n')
})()