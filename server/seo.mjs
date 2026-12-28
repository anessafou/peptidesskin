const sources=[
 "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/q7a-good-manufacturing-practice-guidance-active-pharmaceutical-ingredients",
 "https://pmc.ncbi.nlm.nih.gov/articles/PMC11946782/",
 "https://pubmed.ncbi.nlm.nih.gov/11276314/",
 "https://pubmed.ncbi.nlm.nih.gov/9849822/",
 "https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/warning-letters/gram-peptides-721806-03312026",
 "https://www.fda.gov/drugs/types-applications/investigational-new-drug-application-ind",
 "https://pubchem.ncbi.nlm.nih.gov/compound/Testosterone",
 "https://www.ncbi.nlm.nih.gov/books/NBK26830/",
 "https://www.ncbi.nlm.nih.gov/books/NBK26813/",
 "https://grants.nih.gov/policy-and-compliance/policy-topics/reproducibility",
 "https://www.fda.gov/drugs/pharmaceutical-quality-resources/expiration-dates-questions-and-answers"
]
const reading={
 'core-peptides':[7,'For background on amino acid chains and folding, see','The Shape and Structure of Proteins (NCBI Bookshelf)'],
 'ipamorelin-peptide':[3,'For the original preclinical pharmacology data, see','Raun et al., Ipamorelin, the first selective growth hormone secretagogue'],
 'cortagen-s-potential-in-cellular-aging-stress-and-regeneration':[2,'For the limits of the animal evidence, see the','Cortagen sciatic nerve study in rats (PubMed)'],
 'vialox-peptide-mechanism-of-action-postsynaptic-modulation-of-the-neuromuscular-junction':[1,'For context on Vialox and the evidence for topical peptides, see this','review of cosmetic peptides (PubMed Central)'],
 'how-do-peptides-work-core-bioactive-motifs-receptor-binding-signaling-amp-degradation':[8,'For background on receptors and signaling, see','Cell Communication (NCBI Bookshelf)'],
 'what-is-a-peptide-bond-definition-formation-planarity-protein-folding':[7,'For the relationship between peptide bonds and chain geometry, see','The Shape and Structure of Proteins (NCBI Bookshelf)'],
 'how-to-reconstitute-peptides-ruo-a-practical-lab-guide-for-lyophilized-peptide-handling':[10,'For why stability data matter when assessing shelf life, see the','FDA questions and answers on drug expiration dates'],
 'peptide-coa-lot-traceability':[0,'For an example of batch identification on certificates for active pharmaceutical ingredients, see','FDA Q7A guidance, section 11.4']
}
const policy={
 39800439005:'Find contact details for Peptides Skin and learn how to reach the store about an order or a question about its policies.',
 39445922013:'Read the Peptides Skin privacy policy covering personal data, how the store uses it and how to contact us with privacy questions.',
 39800307933:'Review the Peptides Skin shipping policy for order processing and delivery information before placing an order.',
 39800078557:'Review the Peptides Skin refund policy, including eligibility and how to contact the store about an order issue.',
 39799816413:'Read the Peptides Skin terms of service for use of the website, customer responsibilities and conditions that apply to orders.'
}
const topic='/blogs/ipamorelin-and-cjc-1295-blend-mechanistic-interactions-with-the-pituitary-gland'
export function enrich(d,index){
 const slug=d.path.split('/').pop()
 if(!d.desc&&d.path.includes('/policies/'))d.desc=policy[slug.split('.')[0]]||''
 if(d.path===topic)d.relatedArticles=index.filter(x=>x.kind==='article'&&/\/(?:ipamorelin|cjc-1295)-/.test(x.path)).map(x=>x.path)
 function append(url,label,context=''){
  if(!d.body?.includes('href="'+url+'"'))d.body=(d.body||'')+'<p>'+context+'<a href="'+url+'">'+label+'</a>.</p>'
 }
 if(d.path==='/collections/all')append('/collections/best-selling','Featured research materials')
 if(d.path==='/pages/research-ipamorelin')append(topic,'Ipamorelin and CJC-1295 research articles')
 if(d.path==='/collections/all'){
  append('/collections/best-sellers','Compare Best Sellers by vial size and pack count')
  append('/pages/b2b','Institutional research inquiries')
 }
 if(d.path==='/collections/skin-cosmetic-research')append('/blogs/news/ghk-cu-peptide-overview','GHK-Cu research overview','For study methods and evidence limits, read the ')
 if(d.path==='/collections/melanocortin-pathway-research')append('/pages/learn#compound-index','compound index','Compare the names and research sources for Melanotan I, Melanotan II and PT-141 in the ')
 if(d.path==='/collections/glp-1-metabolic-research')append('/blogs/news/retatrutide-vs-semaglutide','Retatrutide and semaglutide in published research')
 if(d.path==='/collections/research-essentials')append('/blogs/news/what-is-bac-water','BAC Water terminology and label information')
 if(d.path==='/collections/tissue-recovery-research')append('/pages/bpc-157-peptide','BPC-157 evidence and regulatory context')
 if(d.path==='/pages/research-library')append(topic,'Ipamorelin and CJC-1295 journal collection')
 if(d.path==='/pages/products-collections-sitemap')append('/pages/b2b','Institutional documentation inquiries')
 if(d.kind!=='article')return
 d.body=(d.body||'')
 .replace(/<a href="https:\/\/ocw\.mit\.edu\/courses\/7-06-cell-biology-spring-2020\/">[^<]*<\/a>/g,'<a href="'+sources[7]+'">NCBI Bookshelf: The Shape and Structure of Proteins</a>')
 .replace(/For further guidance, consult <a href="https:\/\/www\.fda\.gov\/[^"]*life-threatening"[^>]*>[^<]*<\/a>/g,'For information on investigational drugs, see the <a href="'+sources[5]+'">FDA overview of IND applications</a>')
 .replace(/Legitimate suppliers explicitly prohibit[^<]*<a href="https:\/\/www\.fda\.gov\/[^"]*unproven-treatments[^"]*"[^>]*>[^<]*<\/a>/g,'In a <a href="'+sources[4]+'">warning letter to Gram Peptides</a>, FDA considered how products were marketed when assessing intended use, including products labeled for research')
 .replace(/<a href="https:\/\/www\.ebi\.ac\.uk\/chebi\/CHEBI%3A17347">[^<]*<\/a>/g,'<a href="'+sources[6]+'">PubChem structure for testosterone</a>')
 .replaceAll('https://www.nih.gov/research-training/rigor-reproducibility',sources[9])
 .replace('Accurate experimental planning may also involve tools like a <a href="/pages/peptide-calculator">peptide calculator</a>.','To compare lot identifiers and reported purity, see <a href="/pages/learn">how to read a peptide certificate of analysis</a>.')
 if(Object.hasOwn(reading,slug)){
  const [id,caption,title]=reading[slug]
  append(sources[id],title,caption+' ')
 }
}
export function storeSku(path,v,stock){
 const original=stock[v.id]?.sku
 const pack=v.name.match(/(\d+)\s*vial/i)?.[1]
 if(!original||!pack)return 'LOCAL-'+v.id
 return original+(path==='/products/melanotan-2'?'-II':'')+'-P'+pack
}
const logo='/product-media/peptidesskin-peptide-logo-1-512-de9792ba4e3a.avif'
export function metadata(d,index,graph,base,stock,availability){
 const related=d.items?.[0]||d.path.replace(/^\/pages\/research-/,'/products/')
 const list=graph.find(n=>n['@type']==='ItemList')?.itemListElement
 const target=d.kind==='blog'?list?.[0]?.url?.replace(base,''):related
 const image=index.find(x=>x.path===target&&['article','product'].includes(x.kind))?.cover
 d.socialImage=d.cover||(d.path==='/pages/learn'?'/cdn/shop/files/how-to-read-peptide-coa.png?v=1797003432&width=1536':image)||logo
 for(const node of graph){
  if(['WebPage','CollectionPage','Blog'].includes(node['@type'])){
   if(d.desc)node.description=d.desc
   if(d.seo)node.name=d.seo
   if(d.socialImage!==logo)node.primaryImageOfPage={'@type':'ImageObject',url:base+d.socialImage}
  }
  if(node['@type']!=='ProductGroup')continue
  for(const product of node.hasVariant||[]){
   const url=product.url||product.offers?.url
   const id=new URL(url,base).searchParams.get('variant')
   const v=d.variants.find(x=>x.id===id)
   if(!v)continue
   product.sku=storeSku(d.path,v,stock)
   product.url=url
   product['@id']=url+'#variant'
   if(product.offers){
    const available=availability?.[id]??((stock[id]?.initial??v.initial??0)>0)
    product.offers.availability='https://schema.org/'+(available?'InStock':'OutOfStock')
    product.offers.price=v.price
   }
  }
 }
}
// Match imported copy only. Explicit SEO edits take priority.
const summaries={
 '/blogs/news/retatrutide-vs-tirzepatide':'Compare retatrutide and tirzepatide receptor studies, trial designs and evidence limits. Learn why separate trials cannot establish a direct comparison.',
 '/blogs/news/are-peptides-steroids':'Compare amino acid chains with the four-ring structure of steroids. See how to use molecular structure to distinguish the two classes.',
 '/blogs/news/peptide-database':'Find peptide sequences and structures in research databases. Use insulin to see how a precursor and its mature chains can have different lengths.',
 '/blogs/news/nad-vs-nadh':'Compare NAD+ and NADH, how they transfer electrons, and what an NAD+/NADH ratio can tell researchers about a sample.',
 '/pages/data-sharing-opt-out':'Review your privacy choices for cookies, advertising and personal information sharing on Peptides Skin, including how to opt out.',
 '/pages/laboratory-portal':'Find the research library, compound profiles, product documentation and order support through the Peptides Skin laboratory portal.',
 '/pages/image-licensing':'Read the usage terms for Peptides Skin product photos and visual assets and learn how to request licensing permission from Zenvirox Media LLC.'
}
const titles={
 'Core Peptides in Biochemistry: Structure, Signaling & Collagen Researc':'Core Peptides: Structure, Signaling and Collagen Research',
 'How Do Peptides Work? Core Bioactive Motifs, Receptor Binding, Signali':'How Do Peptides Work? Receptor Binding and Signaling',
 'What Is a Peptide Bond? Definition, Formation, Planarity & Protein Fol':'What Is a Peptide Bond? Formation, Planarity and Folding',
 'Peptide Backbone Structure: What N–Cα–C Stands For (Protein Backbone E':'Peptide Backbone Structure: What N–Cα–C Means',
 'What Are Collagen Peptides? Research Evidence and Material Identity':'What Are Collagen Peptides? Identity and Research Evidence',
 'Research Grade Peptides: Supplier Evaluation and Quality Documentation':'Research Grade Peptides: Supplier and Documentation Checks',
 'P021 Peptide: Neuroprotective, Neurogenic, and CNTF-Mimetic Mechanisms':'P021 Peptide Research: CNTF Mimicry and Neurogenesis'
}
export function importedCopy(d){
 if(policyTarget(d.path))d.seo=d.seo+' | Peptides Skin Policies'
 if(d.path==='/search')d.desc='Search the Peptides Skin catalog, research articles and documentation by name or topic.'
 if(d.path==='/collections')d.desc='Browse Peptides Skin research categories and find compound profiles, product listings and laboratory documentation.'
 if(d.desc?.length>165&&Object.hasOwn(summaries,d.path))d.desc=summaries[d.path]
 if(d.seo?.length>65&&d.seo.endsWith(' | Peptides Skin')){
  const title=d.seo.slice(0,-' | Peptides Skin'.length)
  d.seo=Object.hasOwn(titles,title)?titles[title]:title
 }
}
// These legacy Shopify documents have identical visible text to the named policies.
const policyAlias={
 '39800439005.html':'contact-information',
 '39445922013.html':'privacy-policy',
 '39800078557.html':'refund-policy',
 '39800307933.html':'shipping-policy',
 '39799816413.html':'terms-of-service'
}
export function policyTarget(path){
 return path.startsWith('/78479818973/policies/')?policyAlias[path.split('/').pop()]:null
}
