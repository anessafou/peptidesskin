// Short reading prompts reflect the subjects covered in each existing profile.
export const topics={
 'tirz-peptide':['How do GIP and GLP-1 studies describe tirzepatide?','sema','reta-peptide'],
 'reta-peptide':['What do the three receptor names mean in retatrutide studies?','tirz-peptide','survodutide-10mg'],
 sema:['How do researchers identify semaglutide and describe its structure?','tirz-peptide','cagrisema'],
 cagri:['How does an HPLC result differ from a product specification?','cagrisema'],
 'bac-water':['What do preservative labels and liquid units tell you?'],
 'bpc-157-tb-500':['What can studies of individual components tell us about a blend?','cagrisema'],
 'aod-9604':['How does a fragment differ from the full growth hormone?','tesamorelin'],
 ipamorelin:['Which questions can receptor studies and human studies answer?','sermorelin','cjc-dac'],
 'ghk-cu':['What did fibroblast studies measure with this copper peptide?'],
 'melanotan-2':['How does Melanotan II differ from Melanotan I and PT-141?','melanotan','pt-141'],
 'cjc-dac':['How do studies distinguish CJC-1295 with and without DAC?','sermorelin','ipamorelin'],
 melanotan:['How do studies compare Melanotan I with alpha-MSH?','melanotan-2','pt-141'],
 'pt-141':['How are PT-141 and bremelanotide named in melanocortin research?','melanotan-2','melanotan'],
 tesamorelin:['Which endpoints did tesamorelin studies measure?','sermorelin','cjc-dac'],
 'survodutide-10mg':['What do GCGR and GLP-1 receptor assays measure?','reta-peptide','tirz-peptide'],
 cagrisema:['How do studies describe cagrilintide and semaglutide together?','cagri','sema'],
 sermorelin:['How do GHRH studies interpret changes in hormone levels?','tesamorelin','cjc-dac'],
 nad:['How does NAD+ differ from NADH and its precursors?']
}
export const topicProfiles={
 'sema-research':['sema'],'tirz-research':['tirz-peptide'],'reta-research':['reta-peptide'],
 'metabolic-context':['cagri','cagrisema','survodutide-10mg'],'quality-methods':['bac-water'],
 'gh-research':['aod-9604','cjc-dac','ipamorelin','sermorelin','tesamorelin'],
 'skin-collagen':['ghk-cu'],'tissue-immune':['bpc-157-tb-500'],
 melanocortin:['melanotan','melanotan-2','pt-141'],'nad-biochemistry':['nad']
}
