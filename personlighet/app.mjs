import {VERSION, RESPONSE_LABELS, ORDER, FACTORS, FACETS, REFERENCE, getItems} from './data.mjs?v=2026-12-04.3';
import {score, responseBand, validateDraft} from './scoring.mjs?v=2026-12-04.3';
import {availableGroups, GROUPS, SAMPLE_GUIDE, compare, validatePersonal} from './comparison.mjs?v=2026-12-04.3';
import {OWNER_PROFILES} from './owner-profile.mjs?v=2026-12-04.3';

const root=document.getElementById('personality-app');
const STORAGE='oa-personlighet-v1';
const fmt=(n,d=1)=>n.toLocaleString('nb-NO',{minimumFractionDigits:d,maximumFractionDigits:d});
const signed=n=>(n>0?'+':'')+fmt(n,2);
const ref=(url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
const citations={
 johnson:ref('https://doi.org/10.1016/j.jrp.2014.05.003','Johnson (2014)'),
 key:ref('https://ipip.ori.org/30FacetNEO-PI-RItems.htm','IPIPs åpne skåringsnøkkel'),
 norms:ref(REFERENCE.url,'Kajonius & Johnson (2019), tabell A1'),
 soto:ref('https://doi.org/10.1177/0956797619831612','Soto (2019)'),
 work:ref('https://pmc.ncbi.nlm.nih.gov/articles/PMC6859351/','Wilmot & Ones (2019)'),
 wellbeing:ref('https://pubmed.ncbi.nlm.nih.gov/31944795/','Anglim mfl. (2020)'),
 relations:ref('https://doi.org/10.1016/j.jrp.2009.09.004','Malouff mfl. (2010)'),
 change:ref('https://doi.org/10.1037/bul0000365','Bleidorn mfl. (2022)'),
 ipip:ref('https://ipip.ori.org/newNorms.htm','IPIPs råd om normer')
};
let state=null, saved=null, persistent=false, referenceId='norway', personalProfile=null,legacyShort=null;
try {
 const raw=JSON.parse(localStorage.getItem(STORAGE));saved=validateDraft(raw);
 if(raw?.version==='2026-12-04.1'&&raw.mode==='short'&&raw.answers&&typeof raw.answers==='object') {
  const allowed=new Set(FACETS.map(f=>`short-${f[0]}-1`));
  if(Object.entries(raw.answers).every(([id,v])=>allowed.has(id)&&Number.isInteger(v)&&v>=1&&v<=7))legacyShort=raw;
 }
} catch { /* Storage is optional. */ }
const persistMessage='Svarene kan ikke lagres på denne enheten. Testen virker fortsatt, men fremdriften forsvinner hvis du laster siden på nytt.';

function save() {
 if(!persistent||!state) return;
 try { localStorage.setItem(STORAGE,JSON.stringify({...state,version:VERSION})); saved={...state,answers:{...state.answers}}; }
 catch { const notice=root.querySelector('[data-save-notice]'); if(notice) notice.textContent=persistMessage; }
}
function erase() {
 try { localStorage.removeItem(STORAGE); } catch { /* No server-side data exists. */ }
 saved=null; state=null; persistent=false; referenceId='norway'; personalProfile=null;legacyShort=null;landing();
}
function moveFocus(selector) {
 requestAnimationFrame(()=>{ const el=root.querySelector(selector); if(el) { el.focus({preventScroll:true}); el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}); } });
}
function sectionTitle(kicker,title,text='') { return `<div class="pt-heading"><p class="pt-kicker">${kicker}</p><h3>${title}</h3>${text?`<p>${text}</p>`:''}</div>`; }
function methodology() {
 return `<div class="pt-method">
 <details><summary>Testgrunnlag, nøyaktighet og skåring</summary><div class="pt-detail-body">
 <h4>To ulike lengder, egne referansetall</h4><p>Korttesten er et fast utvalg av 30 utsagn fra IPIP-NEO-120: ett fra hver av de 30 fasettene Ole beskrev, seks per faktor. Tre utsagn per faktor er positivt formulert og tre er omvendt formulert. Utvalget er laget for denne siden; det er ikke en publisert, separat validert «IPIP-30». Referansetallene er beregnet for akkurat disse 30 utsagnene, ikke lånt fra de 120. Ett utsagn er ikke nok til en egen pålitelig fasettskår.</p>
 <p>Langtesten er en ny norsk oversettelse av de 120 åpne IPIP-utsagnene i ${citations.key}, med fire utsagn per fasett og 24 per faktor. IPIP er et selvstendig, åpent instrument, ikke den lisensierte NEO-PI-R. Navnene på enkelte fasetter er gjort mer hverdagslige. O6 i IPIP måler særlig politisk liberalisme, og er ikke identisk med generell åpenhet for verdier.</p>
 <h4>Hvor nøyaktig er resultatet?</h4><p>Flere utsagn gir et bredere grunnlag og vanligvis mindre tilfeldig målefeil. For den engelske IPIP-NEO-120 rapporterte ${citations.johnson} faktor-reliabilitet (Cronbachs alfa) omtrent 0,81–0,90 og fasett-reliabilitet omtrent 0,63–0,88 i det store internettutvalget. Alfa er intern konsistens, ikke «prosent riktig» og ikke et mål på hvor stabil én persons resultat er.</p>
 <p>Disse tallene gjelder originalinstrumentet. Denne norske oversettelsen, sjupunktsskalaen og den blandede rekkefølgen er ikke validert. Vi oppgir derfor ingen målt nøyaktighetsprosent eller individuelle konfidensintervaller. Fasettene er mer usikre enn faktorene. Tidsanslagene 3–5 og 12–18 minutter er praktiske anslag, ikke målt gjennomføringstid.</p>
 <h4>Fra svar til profil</h4><p>Hvert svar er 1–7. Omvendt formulerte utsagn snus med <code>8 − svar</code>. Faktorskåren er gjennomsnittet av seks utsagn i korttesten eller 24 i langtesten. Fasettene i langtesten er gjennomsnittet av fire utsagn. Alle utsagn må besvares. Ingen svar forhåndsvelges.</p>
 <p>Beskrivelsene bruker svarskalaen: under 3, fra 3 til og med 5, eller over 5. Dette er pedagogiske lesegrenser; de er ikke befolkningsgrenser, diagnoser eller statistisk bestemte «typer». Det beregnes ingen samlet personlighetsskår.</p>
 <h4>Hvem sammenligner du deg med?</h4><p>Vi har beregnet egne referansetall fra ${ref('https://osf.io/wxvth/','Johnsons åpne IPIP120-data')} og den tilhørende ${ref('https://osf.io/download/hgm7n/','kodeboken')}. De 619 150 radene ble avgrenset til komplette svar på alle 120 utsagn og alder 18–80 år. Da gjensto 339 788 svar. Den samme gruppen brukes til å beregne både 30- og 120-utgaven, med egne gjennomsnitt og standardavvik for hver lengde.</p>
 <p>Land er selvoppgitt. Norge har 748 svar; Norden (Norge, Sverige, Danmark, Finland, Island) har 4 197; USA 243 249 og Storbritannia 16 439. Alle svarte på engelsk i 2001–2011. Landgruppene, Norden og totalgruppen overlapper; de er ikke uavhengige undersøkelser. Utvalgene er selvrekrutterte og er ikke nasjonalt representative. Vi har ikke kunnet kontrollere gjentatte deltakelser, og har ikke alders- eller kjønnsvektet tallene.</p>
 <p>Langtesten tilbyr også ${citations.norms} og en uavhengig dansk ${ref('https://doi.org/10.1080/19012276.2018.1470553','studie av Vedel mfl. (2019), tabell 4')}. Det danske utvalget besto av 525 veterinærstudenter og nyutdannede, 91 % kvinner. Det er ikke et dansk befolkningsgjennomsnitt. Disse publiserte tabellene har ikke referanser for vårt 30-utvalg og kan derfor bare velges i langtesten.</p>
 <h4>Z-skårer og omregning</h4><p>Ditt gjennomsnitt <code>x</code> omregnes fra 1–7 til <code>1 + (x − 1) × 4/6</code> på originalens 1–5-skala. Deretter er <code>z = (omregnet skår − utvalgets gjennomsnitt) / utvalgets standardavvik</code>. Alle referanser bruker gjennomsnitt per utsagn. I 2019-tabellen fra USA er M og SD derfor delt på 4; i den danske tabellen er de delt på 24.</p>
 <p>Omregning av endepunkter dokumenterer <strong>ikke</strong> like måleegenskaper. Norsk språk, sju svaralternativer og den selvstendige administrasjonen av korttesten er ikke validert mot disse historiske referansene. Z-skårene er utforskende plasseringer i valgte nettutvalg, ikke sikre plasseringer i befolkningen. Vi viser ingen persentiler. Se også ${citations.ipip}.</p>
 <p>Det er observert intern konsistens også for 30-utvalget: i totalgruppen varierer alfa omtrent fra 0,45 til 0,67, mot 0,82–0,90 for 120-utgaven. Dette viser at kortprofilen har vesentlig mer usikkerhet, særlig for åpenhet og medmenneskelighet. Tallene gjelder utsagn hentet fra en lengre engelskspråklig test; de validerer ikke den norske korttesten som egen test.</p>
 <h4>Norske kilder vi undersøkte uten å blande inn normene</h4><p>${ref('https://doi.org/10.3389/fpsyg.2022.858920','Føllesdal & Soto (2022)')} validerte norsk BFI-2 og undersøkte kortformene. ${ref('https://www.psykologtidsskriftet.no/artikkel/2011as09ae-Norsk-kortversjon-av-Big-Five-Inventory-BFI-20-','Engvik & Clausen (2011)')} utviklet norsk BFI-20. Dette er andre instrumenter og andre utsagn; deres gjennomsnitt kan ikke uten videre brukes som normer her. Vi fant også en norsk IPIP-NEO-120-pilot med 298 deltakere i ${ref('https://spa-convention.org/wp-content/uploads/2022/03/Conv-22-Book-3-02-22.pdf#page=102','SPA-programmet fra 2022')}, men ikke en etterprøvbar normtabell fra denne piloten.</p>
 <p>En vurdering fra en språkmodell av «gjennomsnittsnordmannen» er ikke observerte persondata og brukes ikke som norm. En enkeltpersons profil kan derimot sammenlignes med dine skårer på samme skala. Da viser vi poengforskjeller, ikke z-skårer.</p>
 <p>Alle aggregeringer kan etterprøves fra ${ref(new URL('./references.json',import.meta.url).href,'referansefilen')} og koden i GitHub-arkivet. Kildearkivet hos ${ref('https://doi.org/10.23668/psycharchives.2448','PsychArchives')} oppgir CC BY 4.0. Rådata publiseres ikke på denne siden. Utgaven av korttesten fra før ${VERSION} hadde andre utsagn og kan ikke bruke de nye referansene.</p>
 </div></details>
 <details><summary>Personvern, lagring og bruk</summary><div class="pt-detail-body"><p>Testen beregnes i nettleseren. Testkoden sender ikke svar eller resultater til Ole, en database eller en analysetjeneste. Ingen konto eller navn er nødvendig. Nettstedets vert kan behandle vanlige tekniske besøkslogger; det er noe annet enn å samle inn testsvar.</p><p>Uten lagring ligger svarene bare i minnet til siden lastes på nytt eller lukkes. Velger du «Husk fremdriften på denne enheten», lagres svarene lokalt i denne nettleseren til du sletter dem. Andre som bruker samme nettleserprofil kan se dem. Unngå dette valget på en delt enhet. «Slett svar og resultat» fjerner testens lokale lagring. En nedlastet eller utskrevet rapport må du slette selv.</p><p>Dette er et pedagogisk tilbud, først og fremst for voksne. Resultatene egner seg til refleksjon, ikke diagnose, rekruttering eller andre avgjørelser med store konsekvenser. Det finnes ikke innsamlede resultater fra denne nettsiden eller en «gjennomsnittlig besøkende» å sammenligne deg med.</p></div></details>
 <details><summary>Forskningskilder og videre lesning</summary><div class="pt-detail-body"><ul class="pt-sources">
 <li>${citations.johnson}. <em>Measuring thirty facets of the Five Factor Model with a 120-item public domain inventory.</em> Utvikling av originaltesten.</li>
 <li>${citations.norms}. <em>Assessing the structure of the Five Factor Model of Personality (IPIP-NEO-120) in the public domain.</em> Referansedata og struktur; tabell A1.</li>
 <li>${citations.soto}. <em>How Replicable Are Links Between Personality Traits and Consequential Life Outcomes?</em> Replikasjon av 78 sammenhenger.</li>
 <li>${citations.work}. <em>A century of research on conscientiousness at work.</em> Oversikt over 92 metaanalyser.</li>
 <li>${citations.wellbeing}. <em>Predicting psychological and subjective well-being from personality: A meta-analysis.</em></li>
 <li>${citations.relations}. <em>The Five-Factor Model of personality and relationship satisfaction of intimate partners: A meta-analysis.</em></li>
 <li>${citations.change}. <em>Personality stability and change: A meta-analysis of longitudinal studies.</em></li>
 <li>${citations.key}. Åpne originalutsagn og retning på skåringen. Norsk oversettelse på denne siden er ikke en offisielt validert norsk IPIP-versjon.</li>
 <li>${ref('https://osf.io/wxvth/','Johnsons rådata og kodebok')}. Grunnlag for de nye land- og kortformberegningene.</li>
 <li>${ref('https://doi.org/10.1080/19012276.2018.1470553','Vedel, Gøtzsche-Astrup & Holm (2019)')}. Dansk validering og tabell 4.</li>
 <li>${ref('https://doi.org/10.3389/fpsyg.2022.858920','Føllesdal & Soto (2022)')}. Norsk BFI-2; annen test enn IPIP.</li>
 </ul><p>Faggrunnlag gjennomgått 4. desember 2026. Forskning på modellen validerer ikke automatisk denne nettutgaven.</p></div></details></div>`;
}
function landing() {
 const draft=state||saved;
 root.innerHTML=`<div class="pt-hero"><div><p class="pt-kicker">Personlighet · Femfaktormodellen</p><h2 tabindex="-1">Bli litt bedre<br>kjent med deg selv.</h2><p class="pt-lead">Fem dimensjoner. Mange nyanser. Utforsk hvordan du vanligvis tenker, føler og handler – og hva forskningen faktisk kan fortelle oss.</p><div class="pt-actions"><button class="pt-primary" data-choose>Finn din test</button><button class="pt-text-button" data-research>Les forskningen</button></div><p class="pt-small">Gratis · Uten innlogging · Svarene behandles på enheten din</p></div>
 <div class="pt-spectrum" aria-label="Personlighet beskrives langs fem dimensjoner, uten én ideell profil"><p>Et spekter, ikke en bås.</p>${ORDER.map((f,i)=>`<div style="--trait:${FACTORS[f].color}"><span>${FACTORS[f].name}</span><div class="pt-spectrum-line"><i style="left:${[67,32,76,57,64][i]}%"></i></div></div>`).join('')}<small>Illustrasjon av fem dimensjoner, ikke et testresultat.</small></div></div>
 ${draft?`<aside class="pt-resume"><div><strong>${draft.complete?'Du har et ferdig resultat':'Du har en test du kan fortsette på'}</strong><p>${Object.keys(draft.answers).length} av ${getItems(draft.mode).length} utsagn besvart${saved?' · lagret i denne nettleseren':''}.</p></div><div class="pt-actions"><button class="pt-primary" data-resume>${draft.complete?'Se resultatet':'Fortsett testen'}</button><button class="pt-text-button" data-delete>Slett svar og resultat</button></div></aside>`:''}
 ${legacyShort?'<aside class="pt-note pt-legacy"><strong>Din tidligere korttest er bevart på enheten.</strong><p>Korttesten har fått nye utsagn med egne referansedata. Gamle svar kan ikke tolkes som svar på de nye utsagnene. Last ned den tidligere profilen før du tar den nye testen.</p><div class="pt-actions"><button class="pt-secondary" data-legacy>Last ned tidligere kortprofil</button><button class="pt-text-button" data-delete>Slett tidligere svar</button></div></aside>':''}
 <div class="pt-section">${sectionTitle('Modellen','Fem trekk som finnes i oss alle','Du får en profil langs kontinuerlige dimensjoner. Ingen kombinasjon er en fasit på et godt menneske, og samme trekk kan være nyttig i én situasjon og krevende i en annen.')}
 <div class="pt-factor-grid">${ORDER.map(f=>`<article style="--trait:${FACTORS[f].color}"><span class="pt-factor-mark" aria-hidden="true">${f}</span><h4>${FACTORS[f].name}</h4><p>${FACTORS[f].subtitle}</p><small>${FACTORS[f].poles[0]}<br>til ${FACTORS[f].poles[1].toLowerCase()}</small></article>`).join('')}</div></div>
 <div class="pt-section" data-research-section>${sectionTitle('Forskningsgrunnlaget','Hva henger personlighet sammen med?','Funnene beskriver mønstre mellom mennesker. De er ikke en spådom om akkurat ditt liv, og korrelasjon viser ikke alene hva som er årsak og virkning.')}
 <div class="pt-research-grid">
 <article><p class="pt-kicker">Arbeid og gjennomføring</p><h4>Vaner og innsats over tid</h4><p>Planmessighet henger sammen med arbeidsrelatert prestasjon og ansvarlig atferd. En stor forskningsoversikt samlet 92 metaanalyser. Sammenhengene varierer med oppgaven og arbeidsmiljøet; en skår sier ikke hvilket yrke du bør ha.</p><p class="pt-citation">${citations.work}</p></article>
 <article><p class="pt-kicker">Trivsel og følelser</p><h4>Ulike veier til å ha det bra</h4><p>En metaanalyse av 462 utvalg med over 334 000 deltakere viste særlig sammenhenger mellom trivsel og nevrotisisme, ekstroversjon og planmessighet. Hvilket trekk som betyr mest, avhenger også av hvordan trivsel måles.</p><p class="pt-citation">${citations.wellbeing}</p></article>
 <article><p class="pt-kicker">Nære relasjoner</p><h4>Samspill betyr noe</h4><p>En metaanalyse av 19 utvalg fant sammenhenger mellom tilfredshet i parforhold og lavere nevrotisisme samt høyere medmenneskelighet, planmessighet og ekstroversjon. Utvalgene gjaldt heterofile par; funnene er ingen test av hvem som passer sammen.</p><p class="pt-citation">${citations.relations}</p></article>
 </div><div class="pt-evidence"><div><strong>Robuste mønstre, med forbehold</strong><p>I en forhåndsregistrert replikasjonsstudie var 87 % av 78 undersøkte sammenhenger statistisk signifikante i forventet retning. Effektene var typisk svakere enn i originalstudiene. Dette er støtte for forskningsfeltet, ikke «87 % nøyaktighet» i en personlighetstest. ${citations.soto}.</p></div><div><strong>Relativt stabil betyr ikke uforanderlig</strong><p>Langtidsstudier viser både stabilitet og endring gjennom livet. Et svar i dag fanger verken alle situasjonene dine eller hele framtiden din. ${citations.change}.</p></div></div>
 <aside class="pt-note"><strong>Et nyttig kart med noen hvite felt</strong><p>Selvrapport påvirkes av dagsform, selvinnsikt og ønsket om å fremstå på en bestemt måte. Språk og kultur kan endre hva utsagnene måler. Femfaktormodellen beskriver brede mønstre; den er ikke et fullstendig bilde av verdier, evner, identitet eller livssituasjon. Testen gir ingen diagnose.</p></aside></div>
 <div class="pt-section" data-choice-section>${sectionTitle('Velg dybde','Hvor mye vil du utforske?','Svar ut fra hvordan du vanligvis er over tid og i ulike situasjoner. Begge variantene bruker den samme skalaen fra 1 til 7.')}
 <div class="pt-choice-grid"><article><p class="pt-kicker">Et første blikk</p><h4>Kort test</h4><p class="pt-duration">3–5 <span>minutter</span></p><ul><li>30 utsagn · 6 sider</li><li>Oversikt over de fem faktorene</li><li>Ett IPIP-utsagn per underfasett</li><li>Egne referansetall for akkurat de 30 utsagnene</li></ul><p class="pt-small">Velg Norge, Norden, USA eller andre nettutvalg. Kortere test gir mer usikre resultater.</p><button class="pt-secondary" data-start="short">Velg kort test</button></article>
 <article class="pt-recommended"><p class="pt-kicker">For flere nyanser</p><h4>Lang test <span class="pt-badge">Anbefalt for fordypning</span></h4><p class="pt-duration">12–18 <span>minutter</span></p><ul><li>120 utsagn · 24 sider</li><li>Fem faktorer og 30 underfasetter</li><li>Norsk tilpasning av IPIP-NEO-120</li><li>Bredere målegrunnlag; norsk utgave ikke validert</li></ul><p class="pt-small">De samme landutvalgene, pluss publiserte referanser fra USA og en dansk studie.</p><button class="pt-primary" data-start="long">Velg lang test</button></article></div>
 <p class="pt-small">Tidsbruk er anslått. Ta den tiden du trenger. Flere utsagn er ikke en garanti for et korrekt resultat.</p>
 <label class="pt-check"><input type="checkbox" data-persist ${persistent?'checked':''}> <span>Husk fremdriften på denne enheten <small>Valgfritt. Bruk bare på en privat enhet. Du kan slette alt senere.</small></span></label>
 <p role="status" class="pt-small" data-save-notice></p></div>
 ${methodology()}<p class="pt-footnote">En profil for refleksjon. Ikke en merkelapp du må leve opp til.</p>`;
 root.querySelector('[data-choose]').onclick=()=>root.querySelector('[data-choice-section]').scrollIntoView({behavior:'smooth'});
 root.querySelector('[data-research]').onclick=()=>root.querySelector('[data-research-section]').scrollIntoView({behavior:'smooth'});
 root.querySelector('[data-persist]').onchange=e=>{
  persistent=e.target.checked;
  if(persistent) { if(state) save(); }
  else {
   if(!state&&saved) state={...saved,answers:{...saved.answers}};
   try { localStorage.removeItem(STORAGE);saved=null; }
   catch {root.querySelector('[data-save-notice]').textContent='Nettleseren lot oss ikke fjerne lagringen. Du kan slette nettstedets data i nettleserinnstillingene.';}
  }
 };
 root.querySelectorAll('[data-start]').forEach(button=>button.onclick=()=>{
  const begin=()=>{ if(saved||legacyShort) {try{localStorage.removeItem(STORAGE);}catch{} saved=null;legacyShort=null;} state={mode:button.dataset.start,answers:{},page:0,complete:false}; referenceId='norway';personalProfile=null;save();questionnaire();moveFocus('.pt-test-title'); };
  if(state||saved||legacyShort) confirmAction('Starte en ny test?','Da fjernes svarene fra den forrige testen i denne nettleseren. En rapport du har lastet ned beholdes.',begin); else begin();
 });
 const resume=root.querySelector('[data-resume]'); if(resume) resume.onclick=()=>{state=state||{...saved,answers:{...saved.answers}};persistent=!!saved;if(state.complete) results();else questionnaire();moveFocus('.pt-test-title');};
 const legacy=root.querySelector('[data-legacy]');if(legacy)legacy.onclick=()=>{
  const entries=Object.values(legacyShort.answers),complete=entries.length===30;
  const lines=['TIDLIGERE KORTPROFIL · versjon 2026-12-04.1',`${entries.length} av 30 utsagn besvart.`, 'Disse utsagnene ble erstattet i versjon 2026-12-04.2. Ingen nye referanser er brukt.'];
  if(complete)for(const f of ORDER){const values=FACETS.filter(row=>row[0][0]===f).map(row=>legacyShort.answers[`short-${row[0]}-1`]);lines.push(`${FACTORS[f].name}: ${fmt(values.reduce((a,b)=>a+b,0)/6,2)} av 7`);}
  else lines.push('Testen var ufullstendig. Ingen faktorskårer beregnes.');
  downloadText(lines.join('\n'),'min-tidligere-kortprofil.txt');
 };
 bindDelete();
}
function confirmAction(title,description,action) {
 const dialog=document.createElement('dialog'); dialog.className='pt-dialog';dialog.innerHTML=`<h3>${title}</h3><p>${description}</p><div class="pt-actions"><button class="pt-secondary" data-cancel>Behold svarene</button><button class="pt-primary" data-confirm>Bekreft</button></div>`; root.append(dialog);
 dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();dialog.querySelector('[data-confirm]').onclick=()=>{dialog.close();action();};dialog.addEventListener('close',()=>dialog.remove());dialog.showModal();dialog.querySelector('[data-cancel]').focus();
}
function bindDelete() {root.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>confirmAction('Slette svar og resultat?','Dette fjerner testens lagrede svar fra denne nettleseren. Nedlastede rapporter slettes ikke.',erase));}

function questionnaire() {
 const items=getItems(state.mode),pageItems=items.slice(state.page*5,state.page*5+5),count=Object.keys(state.answers).length;
 root.innerHTML=`<div class="pt-test"><div class="pt-test-top"><p class="pt-kicker">${state.mode==='short'?'Kort test · 30 utsagn':'Lang test · IPIP-NEO-120-tilpasning'}</p><button class="pt-text-button" data-pause>Ta en pause</button></div>
 <h2 class="pt-test-title" tabindex="-1">Hvor godt beskriver dette deg?</h2><p>Tenk på hvordan du vanligvis er, ikke bare i dag. Det finnes ingen riktige eller gale svar.</p>
 <div class="pt-progress-info"><span>Side ${state.page+1} av ${items.length/5}</span><span data-count>${count} av ${items.length} besvart</span></div><progress value="${count}" max="${items.length}" aria-label="Antall besvarte utsagn"></progress>
 <details class="pt-scale-help" ${matchMedia('(max-width: 720px)').matches?'open':''}><summary>Se hva tallene 1–7 betyr</summary><ol>${RESPONSE_LABELS.map((label,i)=>`<li><strong>${i+1}</strong> ${label}</li>`).join('')}</ol></details>
 <div class="pt-scale-head" aria-hidden="true"><span>Vurder hvert utsagn</span><div>${RESPONSE_LABELS.map((label,i)=>`<span><b>${i+1}</b>${label}</span>`).join('')}</div></div>
 <form novalidate><div class="pt-questions">${pageItems.map((item,i)=>`<fieldset data-item="${item.id}"><legend><span class="pt-question-number">${state.page*5+i+1}.</span> ${item.text}</legend><div class="pt-options">${RESPONSE_LABELS.map((label,j)=>`<label><input type="radio" name="${item.id}" value="${j+1}" ${state.answers[item.id]===j+1?'checked':''} required aria-label="${j+1} – ${label}"><span>${j+1}</span><small>${label}</small></label>`).join('')}</div></fieldset>`).join('')}</div>
 <p class="pt-error" role="alert" data-error></p><div class="pt-test-bottom"><button type="button" class="pt-secondary" data-back ${state.page===0?'disabled':''}>Forrige side</button><span class="pt-small">${persistent?'Lagring på denne enheten er slått på.':'Svarene huskes mens siden er åpen.'}</span><button type="submit" class="pt-primary">${state.page===items.length/5-1?'Se min profil':'Neste side'}</button></div></form>
 <p class="pt-small" role="status" data-save-notice></p><div class="pt-under-test"><button class="pt-text-button" data-delete>Slett svar og avslutt</button><p class="pt-small">${state.mode==='long'?'Noen utsagn handler om ubehagelige følelser, og fire handler om politiske holdninger. Du kan avbryte når som helst. Ingen svar sendes inn.':'Dette er en refleksjonstest uten validerte normer. Ingen svar sendes inn.'}</p></div></div>`;
 root.querySelectorAll('input[type=radio]').forEach(input=>input.onchange=()=>{
  state.answers[input.name]=Number(input.value);save();input.closest('fieldset').classList.remove('pt-missing');
  const count=Object.keys(state.answers).length;root.querySelector('progress').value=count;root.querySelector('[data-count]').textContent=`${count} av ${items.length} besvart`;
  if(pageItems.every(i=>state.answers[i.id])) root.querySelector('[data-error]').textContent='';
 });
 root.querySelector('form').onsubmit=e=>{
  e.preventDefault();const missing=pageItems.filter(i=>!state.answers[i.id]);
  if(missing.length) {root.querySelector('[data-error]').textContent=`Vurder ${missing.length===1?'det siste utsagnet':`de ${missing.length} ubesvarte utsagnene`} før du går videre.`;missing.forEach(i=>root.querySelector(`[data-item="${i.id}"]`).classList.add('pt-missing'));root.querySelector(`[name="${missing[0].id}"]`).focus();return;}
  if(state.page<items.length/5-1){state.page++;save();questionnaire();}else{state.complete=true;save();results();}moveFocus('.pt-test-title');
 };
 root.querySelector('[data-back]').onclick=()=>{if(state.page>0){state.page--;save();questionnaire();moveFocus('.pt-test-title');}};
 root.querySelector('[data-pause]').onclick=()=>{save();landing();moveFocus('h2');};bindDelete();
}

function ownerProfile(){const profile=OWNER_PROFILES[state.mode];return profile?.version===VERSION?validatePersonal(profile.factors):null;}
function selectedComparison(factor,value){return compare(state.mode,factor,value,referenceId==='owner'?'personal':referenceId,referenceId==='owner'?ownerProfile():personalProfile);}
function comparisonTitle(){return referenceId==='personal'?'Privat sammenligningsprofil':referenceId==='owner'?'Ole':GROUPS.find(g=>g.id===referenceId)?.label||'Kun svarskala';}
function sampleGuide(){return `<details class="pt-sample-guide"><summary>Kort om utvalgene: likheter og forskjeller</summary><p class="pt-small"><strong>Felles:</strong> Selvrapport på IPIP-NEO-120 eller en språktilpasning, med fem svaralternativer i originalmaterialet. Ingen av disse gruppene er representative befolkningsutvalg. For korttesten bruker vi bare referanser som kan beregnes fra de samme 30 originalutsagnene.</p><div class="pt-sample-grid">${availableGroups(state.mode).map(g=>`<article><h4>${g.label}</h4><p class="pt-sample-n">${fmt(g.n,0)} deltakere · snittalder ${fmt(g.ageMean)} år</p><p>${SAMPLE_GUIDE[g.id].who}</p><p class="pt-small"><strong>Forskjellen:</strong> ${SAMPLE_GUIDE[g.id].difference}</p></article>`).join('')}</div><p class="pt-small"><strong>Overlapp:</strong> Norge er del av Norden, og begge er del av totalutvalget. USA og Storbritannia er også del av totalutvalget. De fem nettutvalgene bygger på samme innsamling på engelsk fra 2001–2011, med samme avgrensning til komplette svar og alder 18–80 år. Større utvalg betyr ikke automatisk en riktigere sammenligning for deg.</p><p class="pt-small"><strong>Enkeltprofiler:</strong> En privat profil eller Oles eventuelle profil er én person, ikke en normgruppe. Da viser vi poengforskjeller uten z-skår.</p></details>`;}
function referenceSelector(){
 const group=GROUPS.find(g=>g.id===referenceId),owner=ownerProfile();
 return `<div class="pt-reference pt-reference-picker"><label class="pt-select-label" for="pt-reference-select">Velg sammenligningsgrunnlag</label>
 <select id="pt-reference-select" data-reference>${availableGroups(state.mode).map(g=>`<option value="${g.id}" ${referenceId===g.id?'selected':''}>${g.label} · n = ${fmt(g.n,0)}</option>`).join('')}<option value="personal" ${referenceId==='personal'?'selected':''}>En privat sammenligningsprofil</option><option value="owner" ${referenceId==='owner'?'selected':''} ${owner?'':'disabled'}>${owner?'Ole · offentlig profil':'Ole · ingen resultater publisert ennå'}</option><option value="raw" ${referenceId==='raw'?'selected':''}>Kun svarskala · uten referanse</option></select>
 ${sampleGuide()}
 ${group?`<div class="pt-reference-meta"><strong>${fmt(group.n,0)} deltakere · ${group.years?group.years.join('–'):'publisert 2019'}</strong><span>Gjennomsnittsalder ${fmt(group.ageMean)} år${Number.isFinite(group.womenPercent)?` · ${fmt(group.womenPercent,0)} % kvinner`:''}</span></div><p>${group.note}</p><p class="pt-small">${ref(group.source,group.sourceTitle)}. ${group.scale}. ${state.mode==='short'?'Tallene er beregnet for de samme 30 originalutsagnene, hentet fra den fulle 120-testen.':'Tallene gjelder de 120 utsagnene.'} Alle sammenligninger er utforskende: norsk språk og sjupunktsskala er ikke validert mot referansen.</p>`:''}
 ${referenceId==='personal'?`<p>Legg inn fem gjennomsnitt fra <strong>samme testlengde og versjon</strong>, på skalaen 1–7. Profilen brukes bare mens siden er åpen. Ikke bruk tall fra en annen test eller en annen skala.</p><form class="pt-person-form" data-person-form><div class="pt-person-inputs">${ORDER.map(f=>`<label for="pt-person-${f}">${FACTORS[f].name}<input id="pt-person-${f}" name="${f}" type="number" step="0.01" min="1" max="7" required inputmode="decimal" value="${personalProfile?.[f]??''}"></label>`).join('')}</div><p class="pt-error" role="alert" data-person-error></p><button class="pt-secondary" type="submit">Bruk privat profil</button></form><p class="pt-small">Én person gir ikke en normalfordeling eller et standardavvik. Her vises forskjell i skalapoeng, uten z-skår og uten «hvem som er best».</p>`:''}
 ${referenceId==='owner'?'<p>Dette er en sammenligning med én offentlig delt profil fra samme test. Forskjeller vises i skalapoeng; dette er ikke en normgruppe.</p>':''}
 ${referenceId==='raw'?'<p>Viser bare dine gjennomsnitt fra 1 til 7. 4 er midten av svarskalaen, ikke befolkningens gjennomsnitt.</p>':''}
 <p class="pt-small">En annen referanse kan endre z-skåren selv om svarene dine er identiske. Landutvalgene bygger på samme historiske datainnsamling. Velg det grunnlaget som er mest relevant for deg, og les hvem som faktisk deltok.</p></div>`;
}
function zChart(factor,value) {
 const c=selectedComparison(factor,value);if(!c)return '';
 if(c.kind==='person')return `<div class="pt-z"><strong>${signed(c.delta)} skalapoeng sammenlignet med ${referenceId==='owner'?'Ole':'den private profilen'}</strong><p class="pt-small">Din skår: ${fmt(value)} · Sammenligningsprofil: ${fmt(c.reference)}. Ingen z-skår beregnes for en enkeltperson.</p></div>`;
 const position=(Math.max(-3,Math.min(3,c.z))+3)/6*100,summary=c.z<-.5?'Under gjennomsnittet i dette utvalget':c.z>.5?'Over gjennomsnittet i dette utvalget':'Rundt gjennomsnittet i dette utvalget';
 return `<div class="pt-z"><div class="pt-score-line"><strong>Utforskende z = ${signed(c.z)}</strong><span>${comparisonTitle()}</span></div><div class="pt-z-track" aria-label="Utforskende z ${signed(c.z)} sammenlignet med ${comparisonTitle()}"><i style="left:${position}%"></i></div><div class="pt-axis"><span>−3 SD</span><span>0 · utvalgets snitt</span><span>+3 SD</span></div>${Math.abs(c.z)>3?'<p class="pt-small">Verdien er utenfor ±3 SD; markøren står ved figurens ende.</p>':''}<p><strong>${summary}.</strong> Utvalgets snitt tilsvarer ${fmt(c.reference)} på din sjupunktsskala. Du ligger ${fmt(Math.abs(c.delta))} skalapoeng ${c.delta<0?'under':'over'} dette snittet.</p><p class="pt-small">«Rundt snittet» betyr innenfor ±0,5 SD, en pedagogisk lesegrense. Språk og svarskala er forskjellige; dette er ikke en presis eller diagnostisk befolkningsplassering.</p></div>`;
}
function downloadText(text,filename){const blob=new Blob([text],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function resultText(report) {
 const lines=['MIN FEMFAKTORPROFIL',new Date().toLocaleDateString('nb-NO'),`${state.mode==='short'?'Kort':'Lang'} test · versjon ${VERSION}`,`Sammenligning: ${comparisonTitle()}`,'','Gjennomsnitt på svarskalaen 1–7. Beskrivelsene gjelder ditt svarmønster. Z-skårene er utforskende sammenligninger med det valgte utvalget.'];
 for(const f of ORDER) {const v=report.factors[f],factor=FACTORS[f],c=selectedComparison(f,v);lines.push('',`${factor.name}: ${fmt(v,2)} av 7`,factor[responseBand(v)],`Refleksjon: ${factor.tip}`);if(c){lines.push(`Referanse på 1–7-skalaen: ${fmt(c.reference,2)}; forskjell ${signed(c.delta)} skalapoeng.`);if(c.z!==null)lines.push(`Utforskende z: ${signed(c.z)} (ikke validert befolkningsnorm).`);else lines.push('Enkeltprofil: ingen z-skår.');}if(report.facets) for(const facet of FACETS.filter(row=>row[0][0]===f)) lines.push(`  ${facet[1]}: ${fmt(report.facets[facet[0]],2)} av 7`);}
 if(report.uniform) lines.push('','Alle råsvar er like. Gjentatt bruk av ett svaralternativ kan gi et lite informativt resultat; vurder om svarene faktisk beskriver deg.');
 lines.push('','BEGRENSNINGER','Norsk tilpasning og sjupunktsskala er ikke validert. Ingen diagnose eller grunnlag for viktige avgjørelser. Fasetter er mer usikre enn brede faktorer. Beskrivelsene bruker pedagogiske grenser: under 3, 3–5 og over 5.');
 const group=GROUPS.find(g=>g.id===referenceId);
 if(group)lines.push('','REFERANSEGRUNNLAG',group.sourceTitle,group.source,`N=${group.n}. ${group.note}`,`Opprinnelig måleskala: ${group.scale}. Gjennomsnittsalder ${fmt(group.ageMean)} år. ${group.years?'Innsamlingsår: '+group.years.join('–')+'.':''}`,'Ditt 1–7-gjennomsnitt x omregnes til 1–5 med 1 + (x − 1) × 4/6; z = (omregnet skår − M) / SD. M og SD gjelder gjennomsnitt per utsagn og denne testlengden. Omregning dokumenterer ikke like måleegenskaper. Ingen persentiler. «Rundt snittet»: ±0,5 SD. Landgrupper overlapper og er ikke uavhengige studier. Rådata: Johnson (2014), IPIP120.dat. Kodebok: DAT120.doc. Kildearkiv: https://doi.org/10.23668/psycharchives.2448 (CC BY 4.0).');
 if(state.mode==='short')lines.push('Korttesten er et nytt, balansert 30-utvalg fra IPIP-NEO-120, ikke en separat validert IPIP-30. Referansene er beregnet fra de samme 30 utsagnene under administrasjon av den lange testen.');
 lines.push('','KILDER','https://ipip.ori.org/30FacetNEO-PI-RItems.htm','https://doi.org/10.1016/j.jrp.2014.05.003',REFERENCE.url,'https://doi.org/10.1177/0956797619831612','https://doi.org/10.1037/bul0000226','https://doi.org/10.1073/pnas.1908430116','https://doi.org/10.1016/j.jrp.2009.09.004','https://doi.org/10.1037/bul0000365');return lines.join('\n');
}
function results() {
 const report=score(state.mode,state.answers);
 root.innerHTML=`<div class="pt-results"><p class="pt-kicker">Din femfaktorprofil · ${state.mode==='short'?'30':'120'} utsagn</p><h2 class="pt-test-title" tabindex="-1">Et utgangspunkt for<br>å forstå deg selv.</h2><p class="pt-lead">Her er mønsteret i svarene dine. Les profilen sammen med erfaringene dine – og med rom for at noe ikke treffer.</p>
 <div class="pt-actions pt-report-actions"><button class="pt-primary" data-download>Last ned rapport</button><button class="pt-secondary" data-print>Skriv ut / lagre PDF</button><button class="pt-text-button" data-edit>Se gjennom svar</button></div>
 ${report.uniform?'<aside class="pt-note"><strong>Du brukte samme svaralternativ på alle utsagn.</strong><p>Dette kan være tilsiktet, men gir ofte et lite informativt resultat. Sjekk gjerne svarene, særlig utsagn som beskriver motsatte tendenser.</p></aside>':''}
 ${referenceSelector()}
 <div class="pt-profile-legend"><span><i class="pt-own-key"></i> Din skår</span>${ORDER.some(f=>selectedComparison(f,report.factors[f]))?'<span><i class="pt-reference-key"></i> Valgt referanse på samme skala</span>':''}</div>
 <p class="pt-small">Gjennomsnitt fra 1 til 7 etter eventuell snuing av utsagn. Fylte punkter viser dine svar; diamanter viser referansen, omregnet til samme skala. Kort og lang test har egne referansetall og er ikke direkte utskiftbare.</p>
 <div class="pt-result-list">${ORDER.map(f=>{const v=report.factors[f],factor=FACTORS[f],band=responseBand(v);return `<article class="pt-result-card" style="--trait:${factor.color}"><div class="pt-result-heading"><div><p class="pt-kicker">${factor.subtitle}</p><h3>${factor.name}</h3></div><div class="pt-score">${fmt(v)}<span>av 7</span></div></div>
 <div class="pt-result-track" role="img" aria-label="${factor.name}: din skår ${fmt(v)} på svarskalaen 1 til 7${selectedComparison(f,v)?`, referanse ${fmt(selectedComparison(f,v).reference)}`:''}"><span class="pt-midpoint"></span>${selectedComparison(f,v)?`<b class="pt-reference-marker" style="left:${(selectedComparison(f,v).reference-1)/6*100}%"></b>`:''}<i style="left:${(v-1)/6*100}%"></i></div><div class="pt-axis"><span>${factor.poles[0]}</span><span>${factor.poles[1]}</span></div>
 <p class="pt-band">${band==='low'?'Svarene heller mot den nedre delen av skalaen':band==='high'?'Svarene heller mot den øvre delen av skalaen':'Svarene ligger i den midtre delen av skalaen'}</p><p>${factor[band]}</p><div class="pt-reflection"><strong>Noe å utforske</strong><p>${factor.tip}</p></div>
 ${zChart(f,v)}
 ${report.facets?`<details class="pt-facets"><summary>Se seks underfasetter</summary><p class="pt-small">Fire utsagn per fasett. Visning på svarskalaen, uten normering. Små forskjeller bør ikke overtolkes. ${f==='O'?'Fasetten verdier / liberalisme inkluderer politiske holdninger og er kulturavhengig.':''}${f==='N'?'«Nedstemthet» og «bekymring» her er fasettnavn, ikke diagnoser.':''}</p><div>${FACETS.filter(row=>row[0][0]===f).map(row=>`<div class="pt-facet-row"><span>${row[1]}</span><meter min="1" max="7" value="${report.facets[row[0]]}" aria-label="${row[1]}"></meter><strong>${fmt(report.facets[row[0]])}</strong></div>`).join('')}</div></details>`:''}</article>`;}).join('')}</div>
 <div class="pt-takeaway"><h3>Hva kjennes igjen i hverdagen?</h3><p>Velg ett trekk du kjenner deg igjen i. Tenk på en konkret situasjon hvor det hjelper deg, og en hvor det gjør ting vanskeligere. Spør gjerne noen du kjenner godt hvordan de oppfatter deg. Uenighet mellom perspektivene kan være interessant i seg selv.</p><p>Praktiske refleksjoner på denne siden er forslag, ikke dokumenterte tiltak tilpasset din skår. Resultatet må ikke brukes til å diagnostisere deg eller bestemme hvilke muligheter du har.</p></div>
 ${methodology()}<div class="pt-actions pt-bottom-actions"><button class="pt-secondary" data-home>Tilbake til introduksjonen</button><button class="pt-text-button" data-delete>Slett svar og resultat</button></div><p class="pt-footnote">${persistent?'Svarene er lagret i denne nettleseren til du sletter dem.':'Svarene forsvinner når siden lastes på nytt eller lukkes.'} Rapporten inneholder ikke råsvarene dine.</p></div>`;
 root.querySelector('[data-reference]').onchange=e=>{const scroll=window.scrollY;referenceId=e.target.value;results();root.querySelector('[data-reference]').focus({preventScroll:true});window.scrollTo(0,scroll);};
 const personForm=root.querySelector('[data-person-form]');if(personForm)personForm.onsubmit=e=>{e.preventDefault();const values=Object.fromEntries(ORDER.map(f=>[f,Number(personForm.elements.namedItem(f).value)])),valid=validatePersonal(values);if(!valid){root.querySelector('[data-person-error]').textContent='Oppgi et tall mellom 1 og 7 for hver faktor.';return;}personalProfile=valid;const scroll=window.scrollY;results();root.querySelector('[data-reference]').focus({preventScroll:true});window.scrollTo(0,scroll);};
 root.querySelector('[data-download]').onclick=()=>downloadText(resultText(report),`min-femfaktorprofil-${new Date().toISOString().slice(0,10)}.txt`);
 root.querySelector('[data-print]').onclick=()=>{const details=[...root.querySelectorAll('details')],open=details.map(d=>d.open);details.forEach(d=>d.open=true);document.body.classList.add('pt-printing');const restore=()=>{document.body.classList.remove('pt-printing');details.forEach((d,i)=>d.open=open[i]);window.removeEventListener('afterprint',restore);};window.addEventListener('afterprint',restore);window.print();};
 root.querySelector('[data-edit]').onclick=()=>{state.complete=false;state.page=0;save();questionnaire();moveFocus('.pt-test-title');};root.querySelector('[data-home]').onclick=()=>{landing();moveFocus('h2');};bindDelete();
}
if(root) landing();
