import {sourceNode,visibleQuestions} from './evidence.mjs'
const standards='https://pubmed.ncbi.nlm.nih.gov/36949371/'
const ms='https://pubmed.ncbi.nlm.nih.gov/38997482/'
const content='https://pubmed.ncbi.nlm.nih.gov/26424264/'
const published={name:'Peptides Skin','@type':'Organization',url:'https://peptidesskin.com/pages/about-us'}
const comparison=`<section id="coa-methods"><h2>What does each measurement tell you?</h2>
<div style="overflow-x:auto"><table><thead><tr><th scope="col">Measurement</th><th scope="col">What to read</th><th scope="col">What remains unknown</th></tr></thead><tbody>
<tr><th scope="row">HPLC area %</th><td>The share of integrated detector response attributed to the reported peak under the stated method.</td><td>The mass of peptide in the vial. Detector responses can differ between compounds.</td></tr>
<tr><th scope="row">LC-MS</th><td>Compare the reported mass with the expected molecular form. Check the units and the way the laboratory assigned the signal.</td><td>A matching mass alone cannot distinguish every sequence or establish sterility.</td></tr>
<tr><th scope="row">Net peptide content</th><td>Find the quantity, units, analytical method and reporting basis, such as mg per vial or mass fraction.</td><td>Water and counterions can contribute to total powder weight. A chromatographic area percentage alone cannot resolve these contributions.</td></tr>
</tbody></table></div>
<p>Method references on PubMed cover <a href="${standards}">peptide reference standards</a>, <a href="${ms}">mass spectrometry</a> and <a href="${content}">amino acid analysis</a>.</p>
<h2>When to check with the laboratory</h2>
<ul><li>The lot on the label differs from the report.</li><li>Two samples with different identifiers share an unexplained report number.</li><li>The document gives a percentage without a method, units or a clear explanation of what was measured.</li></ul>
<p>These are reasons to investigate. They do not establish forgery. Find the laboratory’s contact details independently and ask it to confirm the report identifier and version.</p></section>`
const faq=`<section id="coa-questions"><h2>Questions about requesting a COA</h2>
<details><summary>Can I request a COA before placing an order?</summary><p>Yes. Choose a product and format, select Request a COA and enter your email. Order and lot numbers are optional. The team reviews the request and may ask for more information to identify the batch.</p></details>
<details><summary>Can I use a report for a different lot?</summary><p>A different lot can illustrate the report format. It cannot verify your vial. Match the sample identifier and lot before relying on the results.</p></details>
<details><summary>Does 98% HPLC area mean 98 mg in a 100 mg vial?</summary><p>No. Relative detector response and measured mass are different quantities. Look for a separate, quantitative content result with units and a reporting basis.</p></details></section>`
export function coaDetails(d,main){
 d.body=d.body.replace('<a href="/pages/laboratory-portal">Request a batch report →</a>','<a href="/collections/all">Choose a product to request a COA</a>. Only your email is required. Order and lot numbers are optional.')
 d.body+=comparison+faq
 Object.assign(main,{author:published,citation:[standards,ms,content].map(sourceNode),hasPart:{'@type':'FAQPage','@id':d.canonical+'#coa-questions',mainEntity:visibleQuestions(faq)}})
}
export function researchDirectory(d,graph,base){
 const page=graph.find(n=>n['@type']==='CollectionPage')
 d.libraryUpdated=true
 d.socialImage='/cdn/shop/files/peptide-research-library-peptides-skin.png'
 d.socialAlt='Open scientific index with molecular motifs on a navy background'
 d.body=d.body.replace(/<h2>Quality and documentation<\/h2>[\s\S]*?<h2>Research use only<\/h2>/,'<h2>Quality and documentation</h2><p>Choose a product and select Request a COA. Only your email is required. An order or lot number is optional. <a href="/collections/all">Find a product</a>.</p><h2>Research use only</h2>')
 const start=`<section id="library-start"><h2>Which source answers your question?</h2>
<p><strong>Compound identity.</strong> Start with a <a href="/pages/learn">research profile</a>. Follow its publication links to check the model and outcomes studied.</p>
<p><strong>Strength of evidence.</strong> Compare the <a href="https://pubmed.ncbi.nlm.nih.gov/3169264/">original fibroblast study</a> with a <a href="https://pubmed.ncbi.nlm.nih.gov/26236730/">review of GHK research</a>. The first describes one experiment. The review brings together findings from several settings.</p>
<p><strong>Batch evidence.</strong> Use the <a href="/pages/how-to-read-a-coa#coa-methods">comparison of HPLC, LC-MS and net content</a> to decide which result addresses the label claim.</p></section>`
 d.body=d.body.replace('<div id="ps-research-topic-directory">',start+'<div id="ps-research-topic-directory">')
 if(page)Object.assign(page,{dateModified:'2026-12-28',publisher:published,primaryImageOfPage:{'@type':'ImageObject',url:base+d.socialImage},citation:[3169264,26236730].map(id=>sourceNode('https://pubmed.ncbi.nlm.nih.gov/'+id+'/'))})
}
