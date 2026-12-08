import data from './references.mjs?v=2026-12-08.1';
import {REFERENCE,ORDER} from './data.mjs?v=2026-12-08.1';
import {STUDY_REFERENCE} from './study-2025.mjs?v=2026-12-08.1';
export {data as referenceData};
// All statistics use keyed ITEM MEANS on the original 1–5 response metric.
export const GROUPS=[STUDY_REFERENCE,...data.groups.map(g=>({...g,source:data.source.url,sourceTitle:data.source.title,method:'Egen aggregering av Johnsons rådata',scale:'Engelsk 1–5',independent:false})),
 {id:'usa-published',label:'USA · publisert tabell (2019)',n:320128,ageMean:28.13,years:null,note:'Selvrekrutterte voksne, 19–69 år. Overlapper Johnson-dataene; ikke en uavhengig replikasjon.',source:REFERENCE.url,sourceTitle:REFERENCE.source,method:'Publisert tabell A1',scale:'Engelsk 1–5',modes:{long:Object.fromEntries(ORDER.map(f=>[f,{mean:REFERENCE.factors[f].mean/4,sd:REFERENCE.factors[f].sd/4,alpha:REFERENCE.factors[f].alpha}]))}},
 {id:'danish-study',label:'Danmark · veterinærstudie (2019)',n:525,ageMean:25.54,womenPercent:91,years:null,note:'Veterinærstudenter og nyutdannede, 20–56 år, 91 % kvinner. Egen datainnsamling på dansk; ikke representativt for Danmark.',source:'https://doi.org/10.1080/19012276.2018.1470553',sourceTitle:'Vedel, Gøtzsche-Astrup & Holm (2019), tabell 4',method:'Publisert tabell 4; faktorsummer delt på 24',scale:'Dansk 1–5',independent:true,modes:{long:{N:{mean:66/24,sd:15.7/24,alpha:.89},E:{mean:83.5/24,sd:14/24,alpha:.89},O:{mean:80.1/24,sd:12.1/24,alpha:.81},A:{mean:97/24,sd:8.7/24,alpha:.75},C:{mean:88.9/24,sd:12/24,alpha:.85}}}}
];
export const availableGroups=mode=>GROUPS.filter(g=>g.modes[mode]);
export const SAMPLE_GUIDE={
 'aasvik-2025':{who:'1 902 deltakere i en norsk transportundersøkelse i 2022. 63 % menn; 5 % under 30 år; 56 % med minst tre års universitetsutdanning.',difference:'Samme publiserte norske utsagn, skåringsretning og fempunktsskala som denne 20-utgaven. Eldre, menn og høyt utdannede er overrepresentert. Studien gir en forskningsreferanse, ikke en norsk befolkningsnorm.'},
 norway:{who:'Voksne som oppga Norge og tok testen på engelsk.',difference:'Mer lokalt sammenligningsgrunnlag, men det minste landutvalget blant valgene her. Ikke et representativt Norge.'},
 nordic:{who:'Deltakere fra Norge, Sverige, Danmark, Finland og Island, samlet.',difference:'Flere observasjoner enn Norge alene. Landene teller etter antall svar, ikke etter folketall; dette er ikke en nordisk befolkningsnorm.'},
 usa:{who:'Voksne som oppga USA og tok testen frivillig på nettet.',difference:'Det største enkeltlandsutvalget. Mange svar gir stabile utvalgsestimater, men fjerner ikke skjev rekruttering eller kulturforskjeller.'},
 uk:{who:'Voksne som oppga Storbritannia i samme engelskspråklige undersøkelse.',difference:'Et relativt stort alternativ til USA, beregnet med samme alders- og fullstendighetskrav.'},
 international:{who:'Alle inkluderte voksne i det historiske nettmaterialet, på tvers av land.',difference:'Størst totalt, men omtrent 72 % oppga USA. Det er et deltakervektet nettutvalg, ikke et verdensgjennomsnitt.'},
 'usa-published':{who:'Amerikanske deltakere, 19–69 år, analysert i en publisert studie.',difference:'Publiserte referansetall for hele testen, med en annen avgrensning enn våre beregninger. Overlapper rådataene; ikke en ny, uavhengig undersøkelse.'},
 'danish-study':{who:'Danske veterinærstudenter og nyutdannede, 20–56 år; 91 % kvinner.',difference:'En uavhengig studie på dansk, men et smalt fag- og kjønnsutvalg. Passer særlig til å se hvor mye valg av referanse kan bety.'}
};
export const toFive=value=>1+(value-1)*4/6;
export const toSeven=value=>1+(value-1)*6/4;
export function compare(mode,factor,value,id,personal=null){
 const max=mode==='study'?5:7;
 if(!['short','long','study'].includes(mode)||!ORDER.includes(factor)||!Number.isFinite(value)||value<1||value>max)return null;
 if(id==='personal'){
  const other=personal?.[factor];if(!Number.isFinite(other)||other<1||other>max)return null;
  return {kind:'person',reference:other,delta:value-other,z:null};
 }
 const group=GROUPS.find(g=>g.id===id),stat=group?.modes[mode]?.[factor];
 if(!stat||!Number.isFinite(stat.sd)||stat.sd<=0)return null;
 const reference=mode==='study'?stat.mean:toSeven(stat.mean);
 return {kind:'sample',reference,delta:value-reference,z:((mode==='study'?value:toFive(value))-stat.mean)/stat.sd,n:group.n,alpha:stat.alpha};
}
export function validatePersonal(values,max=7){
 if(!values||ORDER.some(f=>!Number.isFinite(values[f])||values[f]<1||values[f]>max))return null;
 return Object.fromEntries(ORDER.map(f=>[f,values[f]]));
}
