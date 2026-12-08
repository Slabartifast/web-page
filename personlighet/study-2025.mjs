// Aasvik, Ulleberg & Hagenzieker (2025), supplementary Table 5, original wording.
// The main text calls this Mini-IPIP, but the published items match Norwegian BFI-20.
// Keep the neutral study-specific name; do not substitute Donnellan's Mini-IPIP items.
export const STUDY_LABELS=['Helt uenig','Litt uenig','Verken enig eller uenig','Litt enig','Helt enig'];
export const STUDY_ITEMS=[
 ['E','Er pratsom',false],['E','Har en tendens til å være stille av meg',true],['E','Kan være sky og reservert',true],['E','Er utadvendt og sosial',false],
 ['A','Er hjelpsom og uegoistisk ovenfor andre',false],['A','Kan være kald og fjern',true],['A','Er hensynsfull og vennlig overfor de fleste mennesker',false],['A','Kan noen ganger være uhøflig mot andre',true],
 ['C','Gjør en grundig jobb',false],['C','Kan være uforsiktig',true],['C','Har en tendens til å ha lite orden på tilværelsen',true],['C','Legger planer og følger dem opp',false],
 ['N','Er deprimert, nedtrykt',false],['N','Er avslappet, takler stress godt',true],['N','Bekymrer meg mye',false],['N','Blir lett nervøs',false],
 ['O','Er original, kommer med nye ideer',false],['O','Har livlig fantasi',false],['O','Liker å spekulere, leker med ideer',false],['O','Har få kunstneriske interesser',true]
].map(([factor,text,reverse],i)=>({id:`study-${i+1}`,factor,text,reverse}));
export const STUDY_REFERENCE={id:'aasvik-2025',label:'Norsk studie · Aasvik mfl. (2025)',n:1902,years:[2022,2022],publicationYear:2025,ageMean:null,womenPercent:37,
 note:'Norsk transportundersøkelse fra 2022. 63 % menn, bare 5 % under 30 år og 56 % med minst tre års universitetsutdanning. Overvekt av eldre, menn og høyt utdannede; ikke en representativ norsk norm.',
 source:'https://doi.org/10.3389/fpsyg.2025.1531386',sourceTitle:'Aasvik, Ulleberg & Hagenzieker (2025), tabell 1 og vedleggstabell 5',
 appendixDownload:'https://ndownloader.figshare.com/files/53519543',
 method:'Publiserte faktorgjennomsnitt og standardavvik, fire utsagn per faktor',scale:'Norsk 1–5',independent:true,
 modes:{study:{E:{mean:3.06,sd:.76,alpha:.84},N:{mean:2.16,sd:.74,alpha:.82},C:{mean:3.91,sd:.51,alpha:.51},O:{mean:3.28,sd:.67,alpha:.67},A:{mean:3.85,sd:.51,alpha:.61}}}};
