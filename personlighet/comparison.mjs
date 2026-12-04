import data from './references.mjs?v=2026-12-04.2';
import {REFERENCE,ORDER} from './data.mjs?v=2026-12-04.2';
export {data as referenceData};
// All statistics use keyed ITEM MEANS on the original 1–5 response metric.
export const GROUPS=[...data.groups.map(g=>({...g,source:data.source.url,sourceTitle:data.source.title,method:'Egen aggregering av Johnsons rådata',scale:'Engelsk 1–5',independent:false})),
 {id:'usa-published',label:'USA · publisert tabell (2019)',n:320128,ageMean:28.13,years:null,note:'Selvrekrutterte voksne, 19–69 år. Overlapper Johnson-dataene; ikke en uavhengig replikasjon.',source:REFERENCE.url,sourceTitle:REFERENCE.source,method:'Publisert tabell A1',scale:'Engelsk 1–5',modes:{long:Object.fromEntries(ORDER.map(f=>[f,{mean:REFERENCE.factors[f].mean/4,sd:REFERENCE.factors[f].sd/4,alpha:REFERENCE.factors[f].alpha}]))}},
 {id:'danish-study',label:'Danmark · veterinærstudie (2019)',n:525,ageMean:25.54,womenPercent:91,years:null,note:'Veterinærstudenter og nyutdannede, 20–56 år, 91 % kvinner. Egen datainnsamling på dansk; ikke representativt for Danmark.',source:'https://doi.org/10.1080/19012276.2018.1470553',sourceTitle:'Vedel, Gøtzsche-Astrup & Holm (2019), tabell 4',method:'Publisert tabell 4; faktorsummer delt på 24',scale:'Dansk 1–5',independent:true,modes:{long:{N:{mean:66/24,sd:15.7/24,alpha:.89},E:{mean:83.5/24,sd:14/24,alpha:.89},O:{mean:80.1/24,sd:12.1/24,alpha:.81},A:{mean:97/24,sd:8.7/24,alpha:.75},C:{mean:88.9/24,sd:12/24,alpha:.85}}}}
];
export const availableGroups=mode=>GROUPS.filter(g=>g.modes[mode]);
export const toFive=value=>1+(value-1)*4/6;
export const toSeven=value=>1+(value-1)*6/4;
export function compare(mode,factor,value,id,personal=null){
 if(!['short','long'].includes(mode)||!ORDER.includes(factor)||!Number.isFinite(value)||value<1||value>7)return null;
 if(id==='personal'){
  const other=personal?.[factor];if(!Number.isFinite(other)||other<1||other>7)return null;
  return {kind:'person',reference:other,delta:value-other,z:null};
 }
 const group=GROUPS.find(g=>g.id===id),stat=group?.modes[mode]?.[factor];
 if(!stat||!Number.isFinite(stat.sd)||stat.sd<=0)return null;
 const reference=toSeven(stat.mean);
 return {kind:'sample',reference,delta:value-reference,z:(toFive(value)-stat.mean)/stat.sd,n:group.n,alpha:stat.alpha};
}
export function validatePersonal(values){
 if(!values||ORDER.some(f=>!Number.isFinite(values[f])||values[f]<1||values[f]>7))return null;
 return Object.fromEntries(ORDER.map(f=>[f,values[f]]));
}
