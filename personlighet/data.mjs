// IPIP items are public domain. Norwegian wording is a new, unvalidated adaptation.
// The minus sign marks reverse-keyed items; IDs are stable across releases.
import {STUDY_ITEMS,STUDY_LABELS} from './study-2025.mjs?v=2026-12-08.1';
export const VERSION = '2026-12-04.2';
export const scaleLabels=mode=>mode==='study'?STUDY_LABELS:RESPONSE_LABELS;
export const scaleMax=mode=>mode==='study'?5:7;
export const modeName=mode=>mode==='study'?'Korttesten fra Aasvik mfl. (2025)':mode==='short'?'Kort IPIP-utvalg':'Lang IPIP-NEO-120';
// One original item per supplied facet; three positive and three reversed per domain.
// Selected for facet breadth and balanced direction before computing reference statistics.
// This is a new subset, not a published or separately validated IPIP-30 instrument.
export const SHORT_SELECTION = {
 E1:0,E2:2,E3:3,E4:3,E5:0,E6:0,
 N1:0,N2:3,N3:0,N4:3,N5:1,N6:0,
 C1:0,C2:3,C3:0,C4:1,C5:3,C6:2,
 O1:0,O2:1,O3:2,O4:0,O5:1,O6:3,
 A1:0,A2:0,A3:1,A4:1,A5:3,A6:0
};
export function sourceItemNumber(facet, repeat) {
 // The facet key lists these two positive pairs in a different order from the
 // administered questionnaire: work hard=20 / do more=50; help=14 / concern=44.
 const originalRepeat=facet==='C4'?[1,0,3,2][repeat]:facet==='A3'?[1,0,2,3][repeat]:repeat;
 return originalRepeat*30+(Number(facet[1])-1)*5+['N','E','O','A','C'].indexOf(facet[0])+1;
}
export const RESPONSE_LABELS = ['I svært liten grad', 'I liten grad', 'I litt liten grad', 'Verken eller', 'I litt stor grad', 'I stor grad', 'I svært stor grad'];
export const ORDER = ['E', 'N', 'C', 'O', 'A'];
export const FACTORS = {
 E: {name:'Ekstroversjon', subtitle:'Sosial energi og engasjement', color:'#087f8c', poles:['Mer tilbaketrukket','Mer utadvendt'], low:'Du beskriver en mer tilbaketrukket og rolig sosial stil. Du kan foretrekke noen få nære samtaler og tid alene for å hente deg inn. Det sier ikke at du mangler sosiale ferdigheter.', high:'Du beskriver en utadvendt og aktiv sosial stil. Du kan ha lett for å ta kontakt, snakke i grupper og oppsøke felles aktiviteter. Du kan samtidig trenge å gi andre rom og planlegge pauser.', middle:'Du beskriver en blanding av sosialt engasjement og behov for ro. Du kan trives med andre og samtidig sette pris på tid alene; situasjonen og hvem du er sammen med kan være avgjørende.', tip:'Legg merke til hvilke sosiale situasjoner som gir energi, og hvilke som tapper deg. Planlegg uken med begge deler i tankene.'},
 N: {name:'Nevrotisisme', subtitle:'Følsomhet for stress og negative følelser', color:'#a34f7d', poles:['Mer følelsesmessig ro','Mer følelsesmessig reaktivitet'], low:'Du beskriver relativt lite bekymring og følelsesmessig uro. Du kan beholde roen under press. Det kan være nyttig å lytte aktivt når andre opplever en situasjon som mer belastende enn du gjør.', high:'Du beskriver en tendens til bekymring og sterke reaksjoner på belastning. Du kan bli tidlig oppmerksom på mulige problemer, men også bruke mye energi på dem. Forutsigbarhet, pauser og støtte kan være verdt å prøve.', middle:'Du beskriver både følelsesmessig ro og sårbarhet for belastninger. Reaksjonene dine kan variere med søvn, krav og støtte. Dette er ikke en vurdering av psykisk helse.', tip:'Se etter hva som skjer før stresset øker: krav, søvn og uavklarte forventninger kan være konkrete steder å begynne.'},
 C: {name:'Planmessighet', subtitle:'Struktur, ansvar og gjennomføring', color:'#88601a', poles:['Mer spontan og fleksibel','Mer strukturert og målrettet'], low:'Du beskriver en fleksibel og mindre strukturert arbeidsstil. Du kan ha lett for å endre kurs, mens rutiner og frister kan kreve mer støtte. En enkel plan eller en ytre påminnelse kan gjøre gjennomføring lettere.', high:'Du beskriver en strukturert og målrettet stil. Du kan følge opp avtaler og holde fast ved oppgaver over tid. Pass samtidig på at detaljer og høye standarder ikke gjør det vanskelig å avslutte eller skifte retning.', middle:'Du beskriver både behov for struktur og rom for spontanitet. Du kan være grundig på noen områder og mer fleksibel på andre. Undersøk hvilke oppgaver som faktisk trenger mest planlegging.', tip:'Prøv én tydelig prioritet per dag. Vurder både om oppgaven blir gjort og om planen lar deg tilpasse deg det uventede.'},
 O: {name:'Åpenhet', subtitle:'Nysgjerrighet, ideer og erfaringer', color:'#6651a5', poles:['Mer kjent og konkret','Mer utforskende og idérik'], low:'Du beskriver en preferanse for det kjente, konkrete og praktiske. Du kan sette pris på velprøvde løsninger og klare rammer. Det er ikke et mål på intelligens eller evne til å lære.', high:'Du beskriver interesse for ideer, fantasi og nye erfaringer. Du kan like å utforske flere perspektiver og løsninger. Det kan være nyttig å velge hvilke ideer du vil omsette til noe konkret.', middle:'Du beskriver en blanding av nysgjerrighet og verdsetting av det kjente. Du kan like å prøve noe nytt på enkelte områder og foretrekke etablerte løsninger på andre.', tip:'Velg et lite eksperiment: en ny aktivitet, en annen forklaring eller et nytt perspektiv. Vurder hva som faktisk var interessant for deg.'},
 A: {name:'Medmenneskelighet', subtitle:'Tillit, omtanke og samarbeid', color:'#35754d', poles:['Mer kritisk og utfordrende','Mer tillitsfull og imøtekommende'], low:'Du beskriver en mer kritisk og direkte stil i møte med andre. Du kan være villig til å utfordre forslag og ivareta egne interesser. Tydelige begrunnelser og oppmerksomhet på andres reaksjoner kan gjøre uenighet mer konstruktiv.', high:'Du beskriver en tillitsfull og samarbeidsorientert stil. Du kan legge vekt på hensyn og å hjelpe andre. Det kan samtidig være nyttig å øve på grenser og si fra når du er uenig.', middle:'Du beskriver en balanse mellom hensyn til andre og det å stå på ditt. Du kan være samarbeidsvillig uten alltid å gi etter. Tillit og relasjonen kan påvirke hvilken side som kommer fram.', tip:'Tenk på en nylig uenighet. Fikk både ditt eget behov og den andres perspektiv plass i samtalen?'}
};

// Supplied facet descriptions retained in column 3 for the version-1 legacy report.
// Column 4 contains the translated original IPIP-NEO-120 items.
export const FACETS = [
 ['E1','Varme','Jeg er vennlig og imøtekommende og viser interesse for andre.',[
  'Jeg får lett nye venner.','Jeg føler meg vel sammen med andre.','-Jeg unngår kontakt med andre.','-Jeg holder andre på avstand.']],
 ['E2','Sosiabilitet','Jeg trives i sosiale sammenhenger og søker selskap.',[
  'Jeg liker store fester.','Jeg snakker med mange forskjellige mennesker på fester.','-Jeg foretrekker å være alene.','-Jeg unngår folkemengder.']],
 ['E3','Selvmarkering','Jeg tar lett ordet og hevder meg i grupper.',[
  'Jeg tar ledelsen.','Jeg prøver å lede andre.','Jeg tar styring over ting.','-Jeg venter på at andre skal vise vei.']],
 ['E4','Aktivitet','Jeg holder et høyt tempo og har en energisk livsstil.',[
  'Jeg er alltid opptatt med noe.','Jeg er alltid på farten.','Jeg gjør mye i fritiden.','-Jeg liker å ta det med ro.']],
 ['E5','Spenningssøking','Jeg liker variasjon, fart og nye opplevelser.',[
  'Jeg liker spenning.','Jeg søker eventyr.','Jeg liker å ta sjanser uten å tenke på risikoen.','Jeg oppfører meg vilt og hemningsløst.']],
 ['E6','Positive følelser','Jeg opplever lett glede og entusiasme.',[
  'Jeg utstråler glede.','Jeg har det mye moro.','Jeg er glad i livet.','Jeg ser lyst på livet.']],
 ['N1','Bekymring','Jeg har en tendens til å bekymre meg og føle uro.',[
  'Jeg bekymrer meg for ting.','Jeg frykter at det verste skal skje.','Jeg er redd for mange ting.','Jeg blir lett stresset.']],
 ['N2','Irritabilitet','Jeg blir lett irritert og sint.',[
  'Jeg blir lett sint.','Jeg blir lett irritert.','Jeg mister besinnelsen.','-Jeg lar meg ikke så lett irritere.']],
 ['N3','Nedstemthet','Jeg opplever lett nedstemthet og håpløshet.',[
  'Jeg føler meg ofte nedfor.','Jeg misliker meg selv.','Jeg er ofte langt nede i humøret.','-Jeg er komfortabel med meg selv.']],
 ['N4','Sosial selvbevissthet','Jeg blir lett flau eller usikker i sosiale situasjoner.',[
  'Jeg synes det er vanskelig å ta kontakt med andre.','Jeg er redd for å tiltrekke meg oppmerksomhet.','Jeg føler meg bare vel sammen med venner.','-Jeg lar meg ikke plage av vanskelige sosiale situasjoner.']],
 ['N5','Impulser og fristelser','Jeg har vansker med å kontrollere behov og impulser.',[
  'Jeg har perioder hvor jeg overdriver forbruk eller nytelse.','-Jeg overdriver sjelden mine nytelser.','-Jeg motstår lett fristelser.','-Jeg klarer å kontrollere det jeg har lyst på.']],
 ['N6','Sårbarhet for stress','Jeg blir lett overveldet i stressende situasjoner.',[
  'Jeg får lett panikk.','Jeg blir overveldet av det som skjer.','Jeg føler at jeg ikke klarer å håndtere ting.','-Jeg holder meg rolig under press.']],
 ['C1','Kompetanse','Jeg oppfatter meg selv som effektiv og kapabel.',[
  'Jeg fullfører oppgaver på en vellykket måte.','Jeg er svært god i det jeg gjør.','Jeg håndterer oppgaver uten problemer.','Jeg vet hvordan jeg skal få ting gjort.']],
 ['C2','Orden','Jeg liker struktur, system og ryddighet.',[
  'Jeg liker å rydde.','-Jeg glemmer ofte å legge ting tilbake på riktig plass.','-Jeg etterlater rot på rommet mitt.','-Jeg lar eiendelene mine ligge og slenge.']],
 ['C3','Plikttroskap','Jeg tar ansvar og følger regler og normer.',[
  'Jeg holder det jeg lover.','Jeg forteller sannheten.','-Jeg bryter regler.','-Jeg bryter løfter.']],
 ['C4','Prestasjonsstreben','Jeg setter meg mål og jobber hardt for å nå dem.',[
  'Jeg gjør mer enn det som forventes av meg.','Jeg jobber hardt.','-Jeg legger lite tid og innsats i arbeidet mitt.','-Jeg gjør bare nok arbeid til å klare meg.']],
 ['C5','Selvdisiplin','Jeg holder fokus og gjennomfører oppgaver.',[
  'Jeg er alltid forberedt.','Jeg gjennomfører planene mine.','-Jeg sløser bort tiden min.','-Jeg har vansker med å komme i gang med oppgaver.']],
 ['C6','Betenksomhet','Jeg tenker gjennom konsekvenser før jeg handler.',[
  '-Jeg kaster meg ut i ting uten å tenke.','-Jeg tar forhastede beslutninger.','-Jeg forhaster meg.','-Jeg handler uten å tenke.']],
 ['O1','Fantasi','Jeg har en livlig forestillingsevne og liker å dagdrømme.',[
  'Jeg har en livlig fantasi.','Jeg liker å la fantasien løpe fritt.','Jeg liker å dagdrømme.','Jeg liker å fortape meg i tanker.']],
 ['O2','Estetikk','Jeg setter pris på kunst, skjønnhet og sanseopplevelser.',[
  'Jeg mener kunst er viktig.','Jeg ser skjønnhet i ting som andre kanskje ikke legger merke til.','-Jeg liker ikke poesi.','-Jeg liker ikke å besøke kunstmuseer.']],
 ['O3','Følelser','Jeg er bevisst og åpen for mine følelsesmessige erfaringer.',[
  'Jeg opplever følelsene mine intenst.','Jeg kjenner andres følelser.','-Jeg legger sjelden merke til mine følelsesmessige reaksjoner.','-Jeg forstår ikke mennesker som blir følelsesladet.']],
 ['O4','Handlinger','Jeg er nysgjerrig på å prøve nye aktiviteter.',[
  'Jeg foretrekker variasjon framfor rutine.','-Jeg foretrekker å holde meg til ting jeg kjenner.','-Jeg misliker forandringer.','-Jeg er knyttet til tradisjonelle måter å gjøre ting på.']],
 ['O5','Ideer','Jeg er intellektuelt nysgjerrig og liker å reflektere.',[
  'Jeg liker å lese tekster som utfordrer meg.','-Jeg unngår filosofiske diskusjoner.','-Jeg har vansker med å forstå abstrakte ideer.','-Jeg er ikke interessert i teoretiske diskusjoner.']],
 ['O6','Verdier / liberalisme','Jeg er åpen for alternative verdier og perspektiver.',[
  'Jeg har en tendens til å stemme på politisk liberale kandidater.','Jeg mener at det ikke finnes noe absolutt rett og galt.','-Jeg har en tendens til å stemme på politisk konservative kandidater.','-Jeg mener vi bør slå hardt ned på kriminalitet.']],
 ['A1','Tillit','Jeg har tiltro til andres gode hensikter.',[
  'Jeg stoler på andre.','Jeg tror at andre har gode hensikter.','Jeg stoler på det folk sier.','-Jeg mistror folk.']],
 ['A2','Rettfremhet','Jeg er oppriktig og ærlig i samspill med andre.',[
  '-Jeg bruker andre for å nå mine egne mål.','-Jeg jukser for å komme meg fram.','-Jeg utnytter andre.','-Jeg hindrer andres planer.']],
 ['A3','Altruisme','Jeg ønsker å hjelpe og støtte andre.',[
  'Jeg bryr meg om andre.','Jeg liker å hjelpe andre.','-Jeg er likegyldig til andres følelser.','-Jeg tar meg ikke tid til andre.']],
 ['A4','Samarbeidsvilje','Jeg samarbeider gjerne og forsøker å unngå konflikter.',[
  '-Jeg liker en god krangel.','-Jeg roper til folk.','-Jeg fornærmer folk.','-Jeg tar igjen mot andre.']],
 ['A5','Beskjedenhet','Jeg er lite selvhevdende og beskjeden.',[
  '-Jeg mener at jeg er bedre enn andre.','-Jeg tenker svært høyt om meg selv.','-Jeg har en høy oppfatning av meg selv.','-Jeg skryter av mine gode egenskaper.']],
 ['A6','Følsomhet / omtanke','Jeg viser omtanke og empati for andres behov.',[
  'Jeg føler med hjemløse.','Jeg føler med dem som har det verre enn meg.','-Jeg er ikke interessert i andres problemer.','-Jeg prøver å la være å tenke på dem som trenger hjelp.']]
];

// Interleave E,N,C,O,A, then facets, then repetitions: five varied statements per page.
export function getItems(mode) {
 if(mode==='study')return STUDY_ITEMS.map(i=>({...i}));
 if (!['short','long'].includes(mode)) throw new Error('Ukjent testvariant');
 const items=[];
 for(let repeat=0;repeat<(mode==='short'?1:4);repeat++) {
  for(let facet=1;facet<=6;facet++) for(const factor of ORDER) {
   const row=FACETS.find(f=>f[0]===factor+facet);
   const selected=mode==='short'?SHORT_SELECTION[row[0]]:repeat;
   const raw=row[3][selected];
   items.push({id:`${mode}-${row[0]}-${selected+1}`,factor,facet:row[0],sourceNumber:sourceItemNumber(row[0],selected),reverse:raw.startsWith('-'),text:raw.replace(/^-/,'')});
  }
 }
 return items;
}

// Kajonius & Johnson (2019), Appendix A1, CC BY 4.0. Domain units are
// the mean of six four-item facet SUMS (4–20), NOT 24-item domain totals.
export const REFERENCE = {
 source:'Kajonius & Johnson (2019), tabell A1', url:'https://doi.org/10.5964/ejop.v15i2.1671',
 n:320128, population:'Selvrekrutterte voksne i USA, 19–69 år; gjennomsnittsalder 28,1 år',
 factors:{N:{mean:11.10,sd:2.66,alpha:.90},E:{mean:13.69,sd:2.36,alpha:.89},C:{mean:14.95,sd:2.34,alpha:.90},O:{mean:13.71,sd:2.06,alpha:.82},A:{mean:14.87,sd:2.01,alpha:.85}}
};
