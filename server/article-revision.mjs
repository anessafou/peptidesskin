import {sourceNode} from './evidence.mjs'
const chemistry='what-is-a-peptide-bond'
const geometry='what-is-a-peptide-bond-definition-formation-planarity-protein-folding'
const backbone='/blogs/news/peptide-backbone-structure-what-n-c%CE%B1-c-stands-for-protein-backbone-explained'
const translation='https://www.ncbi.nlm.nih.gov/books/NBK26829/'
const structure='https://www.ebi.ac.uk/training/online/courses/foundations-protein-structure/fundamentals-of-protein-composition/summary/'
const pub=id=>'https://pubmed.ncbi.nlm.nih.gov/'+id+'/'
const frame=(file,alt)=>'<figure><img loading="lazy" src="/images/'+file+'.jpg" alt="'+alt+'"/></figure>'
const bodies={
 [chemistry]:`
<h2>Which atoms form the link?</h2>
<p>Follow the carbon in the C=O group of one residue to the nitrogen of the next. The C–N link is an amide bond. In a peptide backbone it connects consecutive residues, so a linear chain of four amino acids contains three such links. The chain still has two ends, called the N-terminus and the C-terminus.</p>
${frame('peptide-bond-diagram','The carbonyl carbon of one amino acid joins the nitrogen of the next.')}
<h2>Why does a reaction diagram show water?</h2>
<p>Compare the formulas of two free amino acids with the formula of the resulting dipeptide. The difference is one water molecule. The drawing below accounts for those atoms. It leaves out the steps that make bond formation possible inside a cell.</p>
${frame('dehydration-synthesis','Formal condensation of two amino acids, showing the atoms accounted for by water.')}
<h2>Where does the energy come from in a cell?</h2>
<p>Before translation, an enzyme uses ATP to attach an amino acid to its transfer RNA. The ribosome then transfers the growing chain from one tRNA to the amino group carried by the next. The energy stored in the ester linkage supports that transfer. GTP also supports steps such as tRNA delivery and movement of the ribosome along the message.</p>
<p>See the diagrams of tRNA charging and chain elongation in <a href="${translation}">From RNA to Protein, Molecular Biology of the Cell</a>.</p>
<h2>What changes during hydrolysis?</h2>
<p>Hydrolysis consumes water and splits a peptide bond. Cutting one internal bond in a linear chain yields two fragments. One gains a new carboxyl end and the other a new amino end. Proteases catalyze this reaction and differ in which links they recognize.</p>
<section id="research-faq"><h2>How can I check a reaction diagram?</h2>
<p>Count the residues and the links before and after the reaction. If two dipeptides join end to end, the result has four residues and three links. If one link is hydrolyzed, the total residue count stays the same.</p></section>
<p>Review <a href="/blogs/news/what-are-peptides">peptide basics</a> or trace the atoms in a <a href="${backbone}">backbone diagram</a>. For examples of chains in research, see <a href="/blogs/news/collagen-mimetic-peptides">collagen models</a> and <a href="/blogs/news/how-do-peptides-work-core-bioactive-motifs-receptor-binding-signaling-amp-degradation">peptide motifs and signaling</a>.</p>`,
 [geometry]:`
<section id="introduction"><h2 id="definition-box">The peptide plane</h2>
<p id="key-takeaways">Picture the backbone as a series of nearly flat panels connected by hinges. The panels are peptide units. The hinges are the two bonds that meet at each alpha carbon.</p>
<p id="table-of-contents"><a href="#planarity">The plane</a> · <a href="#rotation">Backbone angles</a> · <a href="#cis-trans">Cis and trans</a> · <a href="#diagram">Reading a diagram</a></p></section>
<section id="ccp-what-is"><h2 id="planarity">Why does the peptide unit stay nearly flat?</h2>
<p id="bond-type">The nitrogen lone pair can share electron density with the carbonyl group. This resonance gives the carbon–nitrogen bond some double-bond character. Twisting that bond disrupts the overlap, making free rotation energetically unfavorable.</p>
${frame('peptide-bond-resonance','Two resonance contributors for the amide group.')}
<p id="context-where-found">In a typical backbone unit, the carbonyl carbon and oxygen, the amide nitrogen and its hydrogen, and the two adjacent alpha carbons lie close to one plane.</p>
${frame('peptide-bond-planarity','Six atoms of a peptide unit arranged almost in one plane.')}</section>
<h2 id="rotation">Which angles change as a chain folds?</h2>
<ul><li><strong>Phi (φ)</strong> describes rotation about the nitrogen–alpha carbon bond.</li><li><strong>Psi (ψ)</strong> describes rotation about the alpha carbon–carbonyl carbon bond.</li><li><strong>Omega (ω)</strong> describes the torsion across the peptide C–N bond itself.</li></ul>
<p>A Ramachandran plot places one residue at a pair of phi and psi values. Some combinations bring atoms too close together. Others occur repeatedly in helices and sheets. An unusual point calls for a closer look at that residue and its surroundings.</p>
<h2 id="cis-trans">How do cis and trans differ?</h2>
<p>In the common trans arrangement, the two alpha carbons are on opposite sides of the link and omega is near 180°. In cis they are on the same side and omega is near 0°. Cis occurs more often before proline than before most other residues.</p>
${frame('peptide-bond-trans-cis','Opposite-side and same-side arrangements of the adjacent alpha carbons.')}
<h2 id="diagram">How to read a backbone diagram</h2>
<p>Find the repeating <a href="${backbone}">N–Cα–C sequence</a>. Mark each carbonyl carbon, then follow its bond to the next nitrogen. Compare the orientation of two successive planes to locate the change in direction.</p>
<section id="faq"><h2>Does a planar bond make a protein flat?</h2><p>No. Adjacent planes can face different directions. Repeated local angles build three-dimensional structures.</p></section>
<section id="formation"><h2 id="bio-vs-chem">Following a reaction instead?</h2><p id="ribosome">For the role of the ribosome and <span id="hydrolysis">hydrolysis</span>, see <a href="/blogs/news/${chemistry}">how peptide links form and break</a>.</p></section>
<section id="conclusion"><h2 id="references">Further reading</h2><p><a href="${structure}">EMBL-EBI, Foundations of protein structure</a> · <a href="/blogs/news/what-are-peptides">Peptide basics</a></p></section>`,
 'ipamorelin-peptide':`
<h2>What did the original study measure?</h2>
<p>Raun and colleagues compared growth hormone release with other hormonal responses in preclinical models. In the comparison with growth hormone-releasing hormone, the authors reported no statistically significant difference in ACTH or cortisol release under the conditions tested.</p>
<p>This comparison describes specific endpoints. It cannot establish that all other hormones are unaffected or predict a clinical benefit.</p>
<p><strong>Preclinical study</strong> · Raun K and colleagues, 1998 · <a href="${pub(9849822)}">PMID 9849822</a> · <a href="https://doi.org/10.1530/eje.0.1390552">DOI 10.1530/eje.0.1390552</a></p>
<h2>Did a human trial answer the same question?</h2>
<p>Beck and colleagues investigated a different question in patients recovering from bowel surgery. Their randomized, placebo-controlled study did not find statistically significant differences in the key or secondary efficacy analyses. Those outcomes concern postoperative recovery, whereas the earlier study examined hormone release.</p>
<p><strong>Clinical trial</strong> · Beck DE and colleagues, 2014 · <a href="${pub(25331030)}">PMID 25331030</a> · <a href="https://doi.org/10.1007/s00384-014-2030-8">DOI 10.1007/s00384-014-2030-8</a></p>
<h2>What can a batch report establish?</h2>
<p>A laboratory report concerns the sample identified on it. Neither publication verifies the contents of a particular vial. See the <a href="/pages/research-ipamorelin">ipamorelin research profile</a> for compound identity and the <a href="/pages/how-to-read-a-coa">COA checklist</a> for sample documentation.</p>
<p>For laboratory research only. <a href="/collections/gh-axis-research">GH axis directory</a> · <a href="/products/ipamorelin">Ipamorelin listing and document request</a></p>`
}
export function articleRevision(d,graph){
 const slug=d.path.split('/').pop()
 if(!Object.hasOwn(bodies,slug))return
 const node=graph.find(n=>n['@type']==='Article')
 const published=node?.datePublished?.slice(0,10)
 if(published)d.date=published
 d.body=bodies[slug]+'<p id="ps-article-cluster-links"><a href="/pages/learn">Compound profiles</a> · <a href="/pages/research-library">Research library</a></p>'
 if(node)node.citation=(slug===chemistry?[translation]:slug===geometry?[structure]:[pub(9849822),pub(25331030)]).map(sourceNode)
}
