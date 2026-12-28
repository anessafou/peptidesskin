import {articleRevision} from './article-revision.mjs'
export const guides={
 'what-is-a-peptide-bond':[
  'Peptide Bond Formation and Hydrolysis',
  'How do amino acids form an amide bond? Follow the carbonyl carbon and nitrogen through bond formation and hydrolysis.',
  'A peptide bond connects the carbonyl carbon of one amino acid to the nitrogen of another. Hydrolysis breaks this link. To follow the reaction, locate those two atoms on either side of the bond.',
  'what-is-a-peptide-bond-definition-formation-planarity-protein-folding','How bond geometry affects folding'],
 'what-is-a-peptide-bond-definition-formation-planarity-protein-folding':[
  'Why Peptide Bonds Are Planar and How Proteins Fold',
  'Explore why rotation around the peptide bond is restricted and how the adjacent backbone angles shape protein folding.',
  'The peptide bond has partial double-bond character. This restricts rotation, so much of the flexibility of the backbone comes from the bonds on either side of the alpha carbon.',
  'what-is-a-peptide-bond','The chemistry of bond formation and cleavage'],
 'collagen-mimetic-peptides':[
  'Collagen Mimetic Peptides and Triple-Helix Models',
  'How researchers use defined sequences to model a collagen triple helix and interpret measurements of thermal stability.',
  'A collagen mimetic peptide models a selected feature of collagen. A defined sequence lets researchers compare how individual substitutions affect the stability of a model helix.',
  'hydrolyzed-collagen-peptides','How a collagen hydrolysate differs from a defined sequence'],
 'collagen-peptides-benefits':[
  'Collagen Peptide Studies: What the Evidence Covers',
  'Compare the material, population and endpoints in collagen peptide studies before applying a finding to a different preparation.',
  'Start with the preparation the researchers actually tested. A result for one hydrolysate applies to the materials and conditions described in that study. The words “collagen peptides” alone cannot establish equivalence.',
  'collagen-peptides-powder','Reading the material description on a label'],
 'hydrolyzed-collagen-peptides':[
  'Hydrolyzed Collagen: Peptide Size and Composition',
  'Learn how source material and fragment size affect the characterization of a collagen hydrolysate and how to read a molecular weight distribution.',
  'Hydrolyzed collagen contains fragments of different lengths. Two samples can have the same average molecular weight and still contain different proportions of short and long fragments.',
  'collagen-mimetic-peptides','Defined sequences in collagen models'],
 'collagen-peptides-powder':[
  'Collagen Peptide Powder: Reading Labels and Reports',
  'Compare powder labels with laboratory records. Check the material source, batch identifier and reported composition before comparing samples.',
  'Powder describes a physical form. To identify the material, match its source and lot to the laboratory report, then check which properties the laboratory measured.',
  'hydrolyzed-collagen-peptides','Interpreting fragment size and composition'],
 'buy-peptides-safely-in-the-usa':[
  'US Laboratory Procurement: Peptide Records Checklist',
  'A checklist for US research teams comparing the product name, lot identifier and analytical records for a specific laboratory material.',
  'For a single lot, compare the material name and identifier across the vial label, the order record and the certificate. A mismatch leaves an open question about which sample the laboratory tested.',
  'how-to-evaluate-research-peptide-companies','How to assess documentation across suppliers'],
 'how-to-evaluate-research-peptide-companies':[
  'How to Evaluate a Peptide Supplier’s Documentation',
  'Compare supplier documentation across batches, including laboratory attribution, test methods, report dates and traceable sample identifiers.',
  'Ask whether a supplier can connect each report to a specific batch. Checking several reports can reveal repeated identifiers, missing dates or changes in test methods that a single certificate would miss.',
  'buy-peptides-safely-in-the-usa','A checklist for an individual lot'],
 'peptides':[
  'Peptide Classification: Structure and Modifications',
  'Distinguish linear and cyclic structures, sequence changes and chemical modifications when reading peptide names in research.',
  'A peptide name may refer to a sequence, a modified form or a family of related molecules. Compare the sequence, connectivity and chemical modifications before treating two names as interchangeable.',
  'what-are-peptides','An introduction to amino acid chains'],
 'core-peptides':[
  'Peptide Motifs in Signaling and Collagen Research',
  'Explore what a shared sequence motif can tell researchers about signaling or structure and where comparisons between peptides break down.',
  'A motif is a recognizable pattern within a sequence. The same pattern can occur in different molecular contexts. Its position and surrounding residues matter when interpreting a comparison.',
  'peptides','How to classify peptide structures'],
 'peptide-sciences':[
  'Peptide Analysis: Identity, Purity and Evidence',
  'Learn which questions sequence information, analytical tests and published studies can answer about a peptide sample.',
  'A sequence describes the intended molecule. An analytical report describes a tested sample. A published study describes observations under specific conditions. Each answers a different question.',
  'purity-vs-net-peptide-content-in-research-peptides','Purity and net peptide content explained'],
 'ipamorelin-peptide':[
  'Ipamorelin Research: Selectivity and Study Limits',
  'Read the original ipamorelin research in context. Compare experimental endpoints and distinguish findings about the molecule from batch documentation.',
  'Selectivity describes a comparison under specific test conditions. The <a href="https://pubmed.ncbi.nlm.nih.gov/9849822/">original study by Raun and colleagues</a> describes the experimental models and the responses measured.',
  'sermorelin-peptide','Sermorelin research and its evidence limits']
}
export function guideCopy(d,graph,override){
 const entry=guides[d.path.slice('/blogs/news/'.length)]
 if(!entry||!d.path.startsWith('/blogs/news/'))return
 const [title,desc,lead,other,label]=entry
 d.title=title
 d.label=title
 if(!override?.seo)d.seo=title
 if(!override?.desc)d.desc=desc
 articleRevision(d,graph)
 const href='/blogs/news/'+other
 const link=d.body.includes('href="'+href+'"')?'':' <a href="'+href+'">'+label+'</a>.'
 d.body=d.body.replace(/<p><em>(?:By Dr\. Anya Sharma|Dr\. Sharma is|Medically Reviewed by Dr\. A\. Wallace)[^<]*<\/em><\/p>/gi,'')
 d.body='<p>'+lead+link+'</p><p><small>Published by <a href="/pages/about-us">Peptides Skin</a> · Updated December 28, 2026</small></p>'+d.body
 for(const n of graph){
  if(n['@type']==='Article')Object.assign(n,{headline:title,description:d.desc,dateModified:'2026-12-28',author:{'@type':'Organization',name:'Peptides Skin',url:'https://peptidesskin.com/pages/about-us'}})
  if(n['@type']==='WebPage')Object.assign(n,{name:d.seo,description:d.desc,dateModified:'2026-12-28'})
 }
}
