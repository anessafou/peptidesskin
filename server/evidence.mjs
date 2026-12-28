import refs from './pubmed.json' with {type:'json'}

// PubMed metadata snapshot. Keep catalogue names out of literature searches.
const additional={
 'ghk-cu':['26236730','This review discusses GHK across several research settings. It does not establish the effects of a particular GHK-Cu formulation.'],
 melanotan:['26132941','The study concerns afamelanotide in erythropoietic protoporphyria. Its findings apply to that clinical context.'],
 nad:['31412242','The researchers studied nicotinamide riboside, a precursor. This is different from studying NAD+ itself.'],
 'pt-141':['31599847','The bremelanotide study reports follow-up in a defined study population. Its findings cannot establish the identity of a sample.']
}
const pub=id=>'https://pubmed.ncbi.nlm.nih.gov/'+id+'/'
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const extraId=url=>url.match(/^https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)\/?$/)?.[1]
export function sourceNode(url){
 const id=extraId(url)
 if(!refs[id])return {'@type':'CreativeWork',url}
 const [name,author,datePublished,doi]=refs[id]
 return {'@type':'ScholarlyArticle',name,url,author:{'@type':'Person',name:author},datePublished,
  identifier:[{ '@type':'PropertyValue',propertyID:'PMID',value:id},{'@type':'PropertyValue',propertyID:'DOI',value:doi}]}
}
export function profileEvidence(html,p){
 const extra=additional[p.path.slice(16)]
 const query=encodeURIComponent(p.name)
 html=html.replace(/href="https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\?term=[^"]*"/g,'href="https://pubmed.ncbi.nlm.nih.gov/?term='+query+'"')
 html=html.replace(/PubMed literature index for [^<]+<\/a>/g,'PubMed literature index for '+esc(p.name)+'</a>')
 const first=html.match(/<details><summary>.*?<\/summary><p>(.*?)<\/p>/)?.[1]
 const lead=first?.split('. ')[0]

 html=html.replace(/(<h3 id="profile-sources">[^<]+<\/h3>\s*<ol>)([\s\S]*?)<\/ol>/,(_,header,list)=>{
  if(extra&&!list.includes(pub(extra[0])))list+='<li><a href="'+pub(extra[0])+'">Additional reading</a></li>'
  list=list.replace(/<li><a href="(https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/)">[^<]+<\/a><\/li>/g,(li,url)=>{
   const id=extraId(url)
   if(!refs[id])return li

   const [title,author,year,doi]=refs[id]
   const note=extra?.[0]===id?' '+extra[1]:''
   const kind=({'3169264':'Primary study in cell culture','26236730':'Narrative review','29685734':'Primary study of NAD metabolism','31412242':'Human study of a precursor','9849822':'Preclinical study','25331030':'Randomized clinical trial'})[id]
   return '<li>'+(kind?'<strong>'+kind+'</strong> · ':'')+esc(author)+' ('+year+'). '+esc(title)+' <a href="'+url+'">PMID '+id+'</a> · <a href="https://doi.org/'+doi+'">DOI '+doi+'</a>'+note+'</li>'
  })
  return header+list+'</ol>'
 })
 if(lead&&!lead.includes('<')){
  const statement=lead.replace(/\.$/,'')+'.'
  if(!html.includes('Explore this compound'))return html.replace(/<\/h2>/,'</h2><p>'+statement+'</p>')
  html=html.replace('<h2>Explore this compound</h2>\n<p>Review the research context, related literature, product formats, and batch documentation in one place.</p>',
   '<p>'+statement+' <a href="#profile-sources">Sources and further reading</a></p>')
 }
 return html
}
const plain=s=>s.replace(/<[^>]+>/g,' ').replaceAll('&amp;','&').replaceAll('&nbsp;',' ').replaceAll('&#39;',"'").replaceAll('&quot;','"').replace(/\s+/g,' ').trim()
export function visibleQuestions(html){
 return [...html.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map(([,q,a])=>({
  '@type':'Question',name:plain(q),acceptedAnswer:{'@type':'Answer',text:plain(a)}
 })).filter(x=>x.name&&x.acceptedAnswer.text)
}
