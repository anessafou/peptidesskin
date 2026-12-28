const contact = `<p>For help with a Peptides Skin listing, a certificate of analysis (COA) or an existing order, email <a href="mailto:peptidesskin@gmail.com">peptidesskin@gmail.com</a>.</p>
<h2>Which details should I include?</h2>
<ul><li><strong>Batch documents.</strong> Request a COA on the product page with your email. An order or lot number is optional. We verify the batch before sharing a report. For an existing order, use the email from your confirmation.</li>
<li><strong>Existing orders.</strong> Include your order reference and a short description of the issue. Never send passwords, card numbers or medical records.</li>
<li><strong>Research organizations.</strong> See <a href="/pages/b2b">institutional and bulk inquiries</a> for documentation requests.</li></ul>
<h2>Questions about a report?</h2>
<p>Start with <a href="/pages/how-to-read-a-coa#verify-peptide-coa">matching a report to a lot</a>. For a correction, include the page URL, the passage in question and a supporting source.</p>
<p>Peptides Skin provides research documentation only. We cannot advise on personal or veterinary use.</p>
<p><a href="/pages/faq">Frequently asked questions</a> · <a href="/pages/data-sharing-opt-out">Privacy choices</a> · <a href="/policies/contact-information">Contact policy</a></p>`

const about = `<p>Peptides Skin maintains a US-focused catalog of research materials and a library of references on peptide identity, analysis and documentation. Our audience includes laboratory teams and research buyers. The word “Skin” in our name does not indicate that a material is a cosmetic ingredient.</p>
<h2>How to use the catalog</h2>
<p>A <a href="/collections/all">catalog listing</a> identifies a material and its listed formats. A <a href="/pages/research-library">research profile</a> discusses published work. Neither establishes the composition of an individual sample.</p>
<h2>What a batch document tells you</h2>
<p>A certificate of analysis (COA) reports results for the sample or lot identified on the document. Use the <a href="/pages/how-to-read-a-coa">COA checklist</a> to compare the label, report number and laboratory before interpreting any result. For a specific record, <a href="/pages/contact">contact us</a> with the product name and lot number so we can check what documentation is available.</p>
<h2>Reading and checking our sources</h2>
<p>Follow the references in each article to check the study model, methods and publication date. A laboratory finding or animal study does not establish a clinical outcome. If you find an error, send us the page link and the source that supports your correction.</p>
<h2>Research use only</h2>
<p>Materials are for laboratory and analytical research only. They are not intended for human or veterinary use, injection, ingestion, cosmetic application, diagnosis, treatment or disease prevention.</p>
<h2>Help and policies</h2>
<ul><li><a href="/pages/laboratory-portal">Laboratory research portal</a> and <a href="/pages/b2b">institutional inquiries</a></li>
<li><a href="/pages/products-collections-sitemap">Product and collection directory</a></li>
<li><a href="/pages/image-licensing">Image licensing and permissions</a></li>
<li><a href="/policies/shipping-policy">Shipping policy</a> and <a href="/pages/data-sharing-opt-out">privacy choices</a></li></ul>`

const learnIntro = `<p>To read a peptide certificate of analysis (COA), match the material and lot to the label, confirm the report with the issuing laboratory, then read each result with its method and units. An HPLC area percentage alone cannot tell you the mass of peptide in a vial.</p>
<h2>Which part of the COA should I check first?</h2>
<ul><li><strong>Different lot numbers?</strong> <a href="#verify-peptide-coa">Check the sample and report identifiers</a> before relying on the result.</li>
<li><strong>Unsure what a result means?</strong> <a href="#coa-report-fields">Compare the method, result and specification</a>.</li>
<li><strong>Comparing a percentage with milligrams?</strong> <a href="#coa-units">Check which quantities the report measures</a>.</li></ul>`

const blendGuide='/blogs/news/ipamorelin-and-cjc-1295-blend-mechanistic-interactions-with-the-pituitary-gland'
const coaGuide='/blogs/news/how-to-read-peptide-coa'
const purityGuide='/blogs/news/purity-vs-net-peptide-content-in-research-peptides'
const searchSnippets = {
 '/products/bac-water': [
  'Bacteriostatic Water (BAC Water): 2, 3, 10 & 30 mL Vials',
  'Compare BAC water vial volumes and pack sizes for laboratory research. See which details to check on the label and in the batch documentation.'
 ],
 '/products/ghk-cu': [
  'GHK-Cu Copper Peptide: 50 mg and 100 mg Vials | Peptides Skin',
  'Compare 50 mg and 100 mg GHK-Cu research vials. Find Copper Tripeptide-1 specifications, pack sizes and a study of the copper complex.'
 ],
 '/products/survodutide-10mg': [
  'Survodutide 10 mg (BI 456906) | Peptides Skin',
  'Review the 10 mg survodutide research listing, compare packs of 1, 5 or 10 vials and find the published study on BI 456906.'
 ],
 '/products/tirz-peptide': [
  'Tirzepatide (TIRZ Peptide): Vial Sizes | Peptides Skin',
  'Compare listed tirzepatide research vials from 5 mg to 100 mg. Check the amount per vial, pack count and records for a specific lot.'
 ],
 '/products/cjc-dac': [
  'CJC-1295 with DAC: 5 mg and 10 mg Vials | Peptides Skin',
  'Compare CJC-1295 with DAC in 5 mg and 10 mg research vials. Find the study references and check the exact compound name against the lot report.'
 ],
 [blendGuide]: [
  'CJC-1295 and Ipamorelin: What Does the Evidence Show?',
  'Compare the evidence for CJC-1295 and ipamorelin. Learn why separate studies of each peptide cannot establish the effects of a blend.'
 ],
 [purityGuide]: [
  'Peptide Purity vs Net Peptide Content: A 10 mg Example',
  'Does 99% HPLC purity mean a 10 mg vial contains 9.9 mg of peptide? See how net peptide content, peak area and potency differ on a lab report.'
 ],
 '/blogs/news/how-to-read-peptide-coa': [
  'How to Read a Peptide COA in 5 Steps | Peptides Skin',
  'Use an example peptide certificate of analysis (COA) to check the lot number, interpret HPLC purity and LC-MS identity, and understand what ND means.'
 ],
 '/blogs/news/peptides-skincare-research-focused-guide-to-cosmetic-peptides': [
  'Peptides in Skin Care: Copper Peptides, Matrixyl & Argireline',
  'What do peptides do for skin? Compare copper peptides, Matrixyl and Argireline, and see how the formulation affects what a study can tell you.'
 ]
}

export function catalogCopy(d,override){
 const p=d.path
 if(p==='/pages/b2b'&&d.catalogOnly){
  page('B2B research inquiries','B2B research inquiries | Peptides Skin','Contact Peptides Skin about laboratory research materials, formats and documentation. Online ordering is currently unavailable.',
   '<p>Use the <a href="/pages/products-collections-sitemap">product and collection directory</a> to identify the exact listing. For a format comparison, include the amount per vial and the number of vials in your inquiry.</p><h2>Institutional inquiries</h2><p>For a certificate of analysis, select Request a COA on the product page. Only your email is required. For other documentation questions, email <a href="mailto:peptidesskin@gmail.com">peptidesskin@gmail.com</a> with the product name and your question.</p><p>For laboratory research only. Not for human or veterinary use.</p>')
  return
 }
 function page(title,seo,desc,body){
  d.title=title
  if(!override?.seo)d.seo=seo
  if(!override?.desc)d.desc=desc
  d.body=body
 }
 if(p==='/pages/contact'&&!d.body?.trim())page('Contact Peptides Skin','Contact Peptides Skin | COA and Order Support','Contact Peptides Skin about an existing order, a batch report or a catalog correction. See which product and lot details to include.',contact)
 if(p==='/pages/about-us'&&d.body?.includes('Peptides Skin: Brand Name and Research Scope'))page('About Peptides Skin','About Peptides Skin | Research Materials and Documentation','Learn how Peptides Skin separates catalog listings, research references and lot-specific certificates, and where to request documents or report an error.',about)
 if(p==='/pages/how-to-read-a-coa'){
  const body=d.body.replace(/<h2>From the lot number to HPLC and LC-MS<\/h2>\s*<p>[^<]+<\/p>/,learnIntro)
   .replace('Open the product page and use the COA request route for the applicable batch.','Use the <a href="/pages/contact">documentation contact</a> with the product and lot number to check whether a matching report is available.')
   .replace('<h2>Explore research pathways</h2>','<p>For laboratory resources and support, visit the <a href="/pages/laboratory-portal">laboratory research portal</a>.</p><h2>Explore research pathways</h2>')
  page('How to Read a Peptide COA','How to Read a Peptide COA: HPLC, LC-MS and Lot Numbers','Check the lot number, laboratory and test date on a peptide certificate of analysis. Learn how HPLC purity, LC-MS identity and peptide content differ.',body)
 }
 if(p==='/pages/faq'){
  d.body=d.body.replace('before ordering. Availability and processing details can vary by product and destination.', 'for US delivery information. For an existing shipment, contact support with your order reference.')
   .replace('Use the contact page for order or account support.', 'Use the <a href="/pages/contact">contact page</a> for order or account support.')
   .replace('Check the selected option and its listing details before placing a research order.', 'Select a format to see its listed details. A listing alone does not confirm availability.')
   .replace('Use the COA request form on the applicable product page and include the product and lot information when available. Documentation is matched by product and lot.','See <a href="/pages/how-to-read-a-coa">how to check a COA</a> or <a href="/pages/contact">request the available records</a> with the product name and lot number.')
 }
 if(p===coaGuide && d.body?.startsWith('<p>A report says')){
  d.body='<p>A peptide certificate of analysis (COA) records test results for a specific sample. Before reading a purity percentage, match the lot number on the label to the report and check who issued it. Then look for the test method and units beside each result.</p>'+d.body
 }
 if(p==='/collections/gh-axis-research' && d.body && !d.body.includes(blendGuide)){
  d.body+='<p>Comparing two entries? Read <a href="'+blendGuide+'">CJC-1295 and ipamorelin research</a> to see which findings come from studies of each peptide separately and which questions about blends remain open.</p>'
 }
 const snippet=searchSnippets[p]
 if(snippet){
  if(!override?.seo)d.seo=snippet[0]
  if(!override?.desc)d.desc=snippet[1]
 }
 if(!d.catalogOnly)return
 if(p.endsWith('/shipping-policy')||p.endsWith('/39800307933.html')){
  d.body='<p><strong>Online ordering is currently unavailable.</strong> Shipping estimates below apply only to existing orders. For help, <a href="/pages/contact">contact support</a>.</p>'+(d.body||'')
 }
 if(p==='/pages/learn')d.body=d.body?.replace('Fictional example.', 'Fictional example only. DEMO-014 is not a real lot or a certificate of analysis.')
 if(d.kind==='product'&&d.body){
  const contact='Send the product name and lot number to <a href="/pages/contact">documentation support</a> to ask about a matching report'
  const publicText=html=>html.replace('After purchase, enter your email in the request form. Our team manually checks the order and lot, then emails the matching COA.',contact+'. Availability depends on the lot.')
    .replace(/After purchase, enter your email in the (?:COA request form on this page|request form)|Use the email form on this page after purchase/g,contact)
    .replaceAll('The selected option and order details are displayed before checkout','The selector shows the reference price for each option')
    .replaceAll('Use the selectors above to review the options and price for your selection before checkout','Use the selectors above to compare formats and reference prices')
    .replaceAll('The general COA request form does not confirm that documentation is available for this SKU or lot','Contact support to check whether documentation is available for this SKU or lot')
  const notes={
   '/products/ipamorelin':'For compound identity and primary sources, see the <a href="/pages/research-ipamorelin">ipamorelin profile</a>. The <a href="/blogs/news/ipamorelin-peptide">journal review</a> discusses study findings. To check a particular vial, compare the product name and lot on the label with its batch report.',
   '/products/bac-water':'The mL value is the volume of one vial. The pack count tells you how many vials are listed. For a specific batch, <a href="/blogs/news-1/peptide-coa-lot-traceability">match the lot number on the label and report</a> before comparing records.',
   '/products/ghk-cu':'The 50 mg and 100 mg labels describe the amount per vial. <a href="https://pubmed.ncbi.nlm.nih.gov/3169264/">Maquart and colleagues studied a copper complex in fibroblast cultures</a>. Their paper does not test this lot. For that, <a href="'+coaGuide+'">check the sample and methods on the certificate of analysis</a>.',
   '/products/survodutide-10mg':'Each listed vial is labeled 10 mg. The options differ in vial count. The <a href="https://pubmed.ncbi.nlm.nih.gov/38560764/">published pharmacology study of survodutide</a> describes the research compound. To check a specific vial, <a href="/blogs/news-1/peptide-coa-lot-traceability">trace its lot number to the report</a>.',
   '/products/tirz-peptide':'TIRZ refers to tirzepatide in this catalog. Each mg value describes a single vial. When comparing a label with a report, <a href="'+purityGuide+'">distinguish net peptide content from the purity percentage</a>.',
   '/products/cjc-dac':'Check that the label and report both specify CJC-1295 with DAC. For background on separately studied compounds, see <a href="'+blendGuide+'">the research on CJC-1295 and ipamorelin</a>.'
  }
  const note=notes[p]
  const enrich=html=>note&&!html.includes(note)?html+'<p>'+note+'</p>':html
  d.body=publicText(d.body)
  if(d.layout?.below)d.layout.below=enrich(d.layout.below)
  else d.body=enrich(d.body)
  if(d.layout?.below)d.layout.below=publicText(d.layout.below)
 }
 if(p==='/'&&/for US orders/i.test(d.desc))d.desc='Explore the Peptides Skin catalog of research peptides and laboratory supplies. Compare vial sizes and learn how to match a certificate of analysis to a lot.'
 if(p==='/collections/all'){
  if(!d.title||/^all (compounds|products)$/i.test(d.title))d.title='Research peptide catalog'
  if(!override?.seo && /buy research peptides online|research peptide catalog & vial sizes/i.test(d.seo))d.seo='Research Peptide Catalog: Categories & Vial Sizes | Peptides Skin'
  if(!override?.desc && /for sale|Browse research peptides by category/i.test(d.desc))d.desc='Compare research peptides by category, amount per vial, pack count and reference price. Find the matching research notes and learn how to check a batch COA.'
  if(!d.body?.includes('id="catalog-guide"'))d.body=(d.body||'')+`
<section id="catalog-guide"><h2>Browse by research area</h2>
<p><a href="/collections/glp-1-metabolic-research">GLP-1 and metabolic research</a> · <a href="/collections/gh-axis-research">GH axis</a> · <a href="/collections/tissue-recovery-research">Tissue and recovery</a> · <a href="/collections/skin-cosmetic-research">Skin and cosmetic research</a> · <a href="/collections/melanocortin-pathway-research">Melanocortin pathway</a> · <a href="/collections/nad-pathway-research">NAD+ pathway</a> · <a href="/collections/research-essentials">Laboratory supplies</a></p>
<h2>How to compare research peptides</h2>
<p>Check whether the amount shown is for one vial or the whole pack. For example, 10 vials labeled 5 mg each list 50 mg in total. That label amount is separate from the <a href="${purityGuide}">net peptide content measured by a laboratory</a>. Prices are for reference. Online ordering is currently unavailable.</p>
<p>For published studies, browse the <a href="/pages/research-library">research library</a>. Request a batch report from the product page using your email. Include the lot number if available. Follow the <a href="${coaGuide}">five steps for reading a peptide COA</a> to compare the lot number, test methods and results.</p></section>`
 }
 if(p==='/pages/research-library'&&d.body)d.body=d.body.replace('by email with the product and lot information','on the product page using your email. A lot number is optional')
 if(p==='/collections/best-sellers'&&!d.body?.trim()){
  d.body='<h2>Comparing the listings</h2><p>Start with the unit on each label. BAC Water lists a volume in mL. Compound listings show an amount per vial in mg. Select the vial count before comparing pack prices.</p><p>For the differences between SEMA, RETA and TIRZ, see the <a href="/collections/glp-1-metabolic-research">metabolic research collection</a>. For a report tied to a vial, open its product page and select Request a COA.</p>'
  if(!override?.desc)d.desc='Compare vial amounts, pack sizes and listed prices for SEMA, RETA, TIRZ, CagriSema, NAD+ and BAC Water in the Best Sellers collection.'
 }
 if(p==='/collections/best-selling'&&d.body?.includes('Featured Best-Selling Research Listings')){
  d.body='<h2>Choose a research question</h2><p>For a comparison of two compounds, start with <a href="/blogs/news/retatrutide-vs-tirzepatide">retatrutide and tirzepatide</a> or <a href="/blogs/news/retatrutide-vs-semaglutide">retatrutide and semaglutide</a>.</p><p>For other research topics, explore <a href="/blogs/news/nad-vs-nadh">NAD+ and NADH terminology</a> and <a href="/blogs/news/bpc-157-tb-500-blend-evidence-limits">what studies of individual components tell us about the BPC-157 and TB-500 blend</a>.</p>'
  if(!override?.desc)d.desc='Explore five featured listings through comparative research on RETA, TIRZ and SEMA, NAD+ terminology and the evidence for the BPC-157 and TB-500 blend.'
 }
 if(p==='/collections/research-essentials'&&d.desc?.includes('order information'))d.desc='Compare listed BAC Water sizes and review specifications and documentation for laboratory research.'
 if(p==='/pages/laboratory-portal')d.body=d.body?.replace('<h2>Laboratory Research Portal</h2>','')
 if(p==='/pages/faq')d.body=d.body.replace('<h2>Frequently asked questions</h2>','<h2>Frequently asked questions</h2><details><summary>Can I place an order online?</summary><p>Online ordering is currently unavailable. You can browse the catalog, save selections in your browser and request documentation.</p></details>')
 if(p.startsWith('/pages/research-'))d.body=d.body?.replace(/Buy now/gi,'View listing')
 if(d.layout?.below)d.layout.below=d.layout.below.replace(/>[^<]+/g,text=>text.replace(/tirzepatide/gi,'TIRZ').replace(/semaglutide/gi,'SEMA'))
}

function plain(html){
 return html.replace(/<[^>]*>/g,'').replace(/&(?:amp|quot|#x27|#39|nbsp|lt|gt);/gi,t=>({'&amp;':'&','&quot;':'"','&#x27;':"'",'&#39;':"'",'&nbsp;':' ','&lt;':'<','&gt;':'>'}[t.toLowerCase()])).replace(/\s+/g,' ').trim()
}
export function syncCatalogGraph(d,graph){
 const existing=graph.find(x=>x['@type']==='FAQPage')
 if(existing||d.path==='/pages/learn'){
  const pairs=new Map()
  // Read only short question/answer pairs from the sanitized markup.
  for(const [,tag,question,answer] of (d.body||'').matchAll(/<(summary|h2|h3|p)\b[^>]*>((?:(?!<\/(?:summary|h2|h3|p)>)[\s\S])*?)<\/\1>(?=\s*<p\b[^>]*>([\s\S]*?)<\/p>)/gi)){
   const name=plain(question),text=plain(answer)
   if(!name.endsWith('?')||!text||name.length>180||pairs.has(name))continue
   if(d.path==='/pages/learn'&&tag!=='summary')continue
   if(d.kind==='article'&&!existing?.mainEntity?.some(q=>q.name===name))continue
   if(tag==='p'&&!question.startsWith('<strong>'))continue
   pairs.set(name,{'@type':'Question',name,acceptedAnswer:{'@type':'Answer',text}})
  }
  if(pairs.size){
   const faq=existing||{'@type':'FAQPage','@id':d.canonical+'#faq',url:d.canonical}
   faq.mainEntity=[...pairs.values()]
   if(!existing)graph.push(faq)
  }else if(existing)graph.splice(graph.indexOf(existing),1)
 }
 for(const n of graph){
  if(n['@type']==='WebPage'){
   if(d.catalogOnly&&d.kind==='product'&&d.title)n.name=d.title
   if(d.path==='/pages/contact')n['@type']='ContactPage'
   if(d.path==='/pages/about-us')n['@type']='AboutPage'
  }
  if(n['@type']==='Article'){
   if(n.author?.name==='Peptides Skin Research Team'&&n.author['@type']==='Person')n.author={'@id':'https://peptidesskin.com/#organization'}
   if(d.desc)n.description=d.desc
   if(d.path==='/pages/learn'){n.headline=d.title;n.description=d.desc}
  }
 }

 // Link each document to the entities already present in its public markup.
 const find=type=>graph.find(n=>n['@type']===type)
 const page=find('WebPage')||find('CollectionPage')||find('ContactPage')||find('AboutPage')||find('Blog')
 if(!page||!d.canonical)return
 page['@id'] ||= d.canonical+'#webpage'
 page.inLanguage ||= find('WebSite')?.inLanguage||'en'
 // Cite linked publications, official guidance and specific scientific records only.
 const sources=new Set()
 const content=[d.body,d.layout?.below].filter(Boolean).join(' ')
 for(const [,raw] of content.matchAll(/<a\b[^>]*?\bhref=["'](https:\/\/[^"']+)["']/gi)){
  const href=raw.replaceAll('&amp;','&')
  if(d.kind==='article'&&/^https:\/\/(?:goldbook\.iupac\.org\/terms\/|(?:www\.)?ebi\.ac\.uk\/chebi\/|www\.genome\.gov\/genetics-glossary\/|pmc\.ncbi\.nlm\.nih\.gov\/articles\/PMC\d+|www\.ncbi\.nlm\.nih\.gov\/(?:books\/NBK|pmc\/articles\/PMC)|pubchem\.ncbi\.nlm\.nih\.gov\/compound\/|www\.rcsb\.org\/structure\/|www\.uniprot\.org\/uniprotkb\/|www\.nature\.com\/articles\/|link\.springer\.com\/article\/|www\.fda\.gov\/[\w-]+\/[\w-]+|www\.accessdata\.fda\.gov\/drugsatfda_docs\/|www\.mdpi\.com\/\d|openstax\.org\/books\/)/i.test(href))sources.add(href)
  if(/^https:\/\/(?:pubmed\.ncbi\.nlm\.nih\.gov\/\d+\/?$|doi\.org\/10\.|clinicaltrials\.gov\/study\/NCT\d+|dailymed\.nlm\.nih\.gov\/dailymed\/drugInfo\.cfm\?setid=)/i.test(href))sources.add(href)
 }
 const work=find('Article')||page
 if(sources.size&&!work.citation)work.citation=[...sources].map(url=>({'@type':'CreativeWork',url}))
 if(d.catalogOnly&&d.kind==='product'){
  page.additionalType='https://schema.org/ItemPage'
  page.relatedLink=d.canonical.replace('/products/','/pages/research-')
  // Rebuild from the public selector. Never inherit stale imported sale or inventory claims.
  const previous=find('ProductGroup')
  const products=[]
  const seen=new Set()
  const id=d.canonical+'#product'
  const key=d.path.split('/').pop()
  const brand={'@type':'Brand',name:'Peptides Skin'}
  for(const v of d.variants||[]){
   const code=String(v.id||'')
   if(!code||seen.has(code)||!v.name||!/^\d+(?:\.\d{1,2})?$/.test(String(v.price))||!Number.isFinite(Number(v.price))||Number(v.price)<=0)continue
   seen.add(code)
   const url=d.canonical+'?variant='+encodeURIComponent(code)
   const size=v.name.replace(/(\d)\s*mg\b/gi,'$1 mg')
   let image=page.primaryImageOfPage?.url
   if(v.image){
    try{const u=new URL(v.image,d.canonical);if(u.protocol==='https:')image=u.href}catch{}
   }
   const variant={'@type':'Product','@id':url+'#variant',url,name:(d.label||d.title)+' '+size,
    size,productID:code,description:d.desc,brand,image,isVariantOf:{'@id':id},
    offers:{'@type':'Offer','@id':url+'#offer',url,priceCurrency:'USD',price:Number(v.price).toFixed(2),
     description:'Catalog reference price for this selection. Online ordering is currently unavailable.'}}
   const [amount,pack]=size.split(' / ')
   if(pack){
    variant.size=amount
    variant.additionalProperty=[{'@type':'PropertyValue',name:'Pack size',value:pack}]
   }
   products.push(variant)
  }
  if(previous)graph.splice(graph.indexOf(previous),1)
  if(products.length){
   graph.push({'@type':'ProductGroup','@id':id,url:d.canonical,name:d.title,description:d.desc,
    productGroupID:key,brand,variesBy:products.some(v=>v.additionalProperty)?['https://schema.org/size','Pack size']:['https://schema.org/size'],hasVariant:products})
  }else if(page.mainEntity?.['@id']===id)delete page.mainEntity
 }
 const group=find('ProductGroup')
 if(d.kind==='product'&&group&&Array.isArray(group.hasVariant)){
  group['@id'] ||= d.canonical+'#product'
  group.mainEntityOfPage={'@id':page['@id']}
  page.mainEntity={'@id':group['@id']}
  if(d.desc)group.description=d.desc
  for(const variant of group.hasVariant){
   if(variant['@type']!=='Product')continue
   variant.isVariantOf={'@id':group['@id']}
   if(group.brand)variant.brand ||= group.brand
   if(group.category)variant.category ||= group.category
   if(page.primaryImageOfPage?.url)variant.image ||= page.primaryImageOfPage.url
  }
 }
 const crumbs=find('BreadcrumbList')
 if(crumbs?.itemListElement?.length){
  crumbs['@id'] ||= d.canonical+'#breadcrumb'
  page.breadcrumb={'@id':crumbs['@id']}
 }
 const article=find('Article')
 if(article){
  article['@id'] ||= d.canonical+'#article'
  article.inLanguage ||= page.inLanguage
  article.mainEntityOfPage={'@id':page['@id']}
  page.mainEntity={'@id':article['@id']}
 }else{
  const list=find('ItemList')
  if(!group&&list?.itemListElement?.length){
   list['@id'] ||= d.canonical+'#items'
   page.mainEntity={'@id':list['@id']}
  }
 }
}
