import {VERSION, RESPONSE_LABELS, ORDER, FACTORS, FACETS, REFERENCE, getItems} from './data.mjs';
import {score, exploratoryZ, responseBand, validateDraft} from './scoring.mjs';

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
let state=null, saved=null, persistent=false, zVisible=false;
try { saved=validateDraft(JSON.parse(localStorage.getItem(STORAGE))); } catch { /* Storage is optional. */ }
const persistMessage='Svarene kan ikke lagres på denne enheten. Testen virker fortsatt, men fremdriften forsvinner hvis du laster siden på nytt.';

function save() {
 if(!persistent||!state) return;
 try { localStorage.setItem(STORAGE,JSON.stringify({...state,version:VERSION})); saved={...state,answers:{...state.answers}}; }
 catch { const notice=root.querySelector('[data-save-notice]'); if(notice) notice.textContent=persistMessage; }
}
function erase() {
 try { localStorage.removeItem(STORAGE); } catch { /* No server-side data exists. */ }
 saved=null; state=null; persistent=false; zVisible=false; landing();
}
function moveFocus(selector) {
 requestAnimationFrame(()=>{ const el=root.querySelector(selector); if(el) { el.focus({preventScroll:true}); el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}); } });
}
function sectionTitle(kicker,title,text='') { return `<div class="pt-heading"><p class="pt-kicker">${kicker}</p><h3>${title}</h3>${text?`<p>${text}</p>`:''}</div>`; }
function methodology() {
 return `<div class="pt-method">
 <details><summary>Testgrunnlag, nøyaktighet og skåring</summary><div class="pt-detail-body">
 <h4>To ulike verktøy</h4><p>Korttesten er 30 førstepersonsformuleringer basert på fasettbeskrivelsene Ole har brukt tidligere. Seks utsagn inngår i hver faktor. Dette er en egen refleksjonstest, uten dokumentert reliabilitet eller validerte normer. Ett utsagn er ikke nok til en egen pålitelig fasettskår.</p>
 <p>Langtesten er en ny norsk oversettelse av de 120 åpne IPIP-utsagnene i ${citations.key}, med fire utsagn per fasett og 24 per faktor. IPIP er et selvstendig, åpent instrument, ikke den lisensierte NEO-PI-R. Navnene på enkelte fasetter er gjort mer hverdagslige. O6 i IPIP måler særlig politisk liberalisme, og er ikke identisk med generell åpenhet for verdier.</p>
 <h4>Hvor nøyaktig er resultatet?</h4><p>Flere utsagn gir et bredere grunnlag og vanligvis mindre tilfeldig målefeil. For den engelske IPIP-NEO-120 rapporterte ${citations.johnson} faktor-reliabilitet (Cronbachs alfa) omtrent 0,81–0,90 og fasett-reliabilitet omtrent 0,63–0,88 i det store internettutvalget. Alfa er intern konsistens, ikke «prosent riktig» og ikke et mål på hvor stabil én persons resultat er.</p>
 <p>Disse tallene gjelder originalinstrumentet. Denne norske oversettelsen, sjupunktsskalaen og den blandede rekkefølgen er ikke validert. Vi oppgir derfor ingen målt nøyaktighetsprosent eller individuelle konfidensintervaller. Fasettene er mer usikre enn faktorene. Tidsanslagene 3–5 og 12–18 minutter er praktiske anslag, ikke målt gjennomføringstid.</p>
 <h4>Fra svar til profil</h4><p>Hvert svar er 1–7. Omvendt formulerte langtest-utsagn snus med <code>8 − svar</code>. Faktorskåren er gjennomsnittet av seks utsagn i korttesten eller 24 i langtesten. Fasettene i langtesten er gjennomsnittet av fire utsagn. Alle utsagn må besvares. Ingen svar forhåndsvelges.</p>
 <p>Beskrivelsene bruker svarskalaen: under 3, fra 3 til og med 5, eller over 5. Dette er pedagogiske lesegrenser; de er ikke befolkningsgrenser, diagnoser eller statistisk bestemte «typer». Det beregnes ingen samlet personlighetsskår.</p>
 <h4>Hva med z-skårer?</h4><p>En normert z-skår krever sammenlignbare målinger: <code>z = (skår − referansegruppens gjennomsnitt) / referansegruppens standardavvik</code>. Vi har ikke norske normer for disse variantene. Korttesten viser derfor ingen normert z-skår.</p>
 <p>For langtesten kan du aktivt slå på en <strong>utforskende sammenligning</strong> med ${citations.norms}. Referansen er 320 128 selvrekrutterte voksne i USA, 19–69 år. Den er ikke representativ for Norge og er ikke alders- eller kjønnstilpasset her. Referansens faktorverdier er gjennomsnitt av seks fasettsummer på 4–20.</p>
 <p>Før sammenligningen omregnes ditt gjennomsnitt <code>x</code> fra 1–7 til <code>4 × [1 + (x − 1) × 4/6]</code>. Dette tilpasser endepunktene til 4–20; det dokumenterer <strong>ikke</strong> at språk, svarkategorier eller måleegenskaper er like. Z-verdiene er derfor foreløpige regneeksempler med egne svar, ikke validerte plasseringer i en befolkning. Vi viser ingen persentiler. Se også ${citations.ipip}.</p>
 <div class="pt-table-wrap"><table><caption>Amerikansk referanse, tabell A1. Enhet: 4–20.</caption><thead><tr><th>Faktor</th><th>Gjennomsnitt</th><th>Standardavvik</th></tr></thead><tbody>${ORDER.map(f=>`<tr><th scope="row">${FACTORS[f].name}</th><td>${fmt(REFERENCE.factors[f].mean,2)}</td><td>${fmt(REFERENCE.factors[f].sd,2)}</td></tr>`).join('')}</tbody></table></div>
 <p>Referansetall gjengitt fra Kajonius & Johnson (2019), CC BY 4.0. Omregning og norsk tilpasning er gjort for denne siden. Versjon ${VERSION}.</p>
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
 </ul><p>Faggrunnlag gjennomgått 4. desember 2026. Forskning på modellen validerer ikke automatisk denne nettutgaven.</p></div></details></div>`;
}
function landing() {
 const draft=state||saved;
 root.innerHTML=`<div class="pt-hero"><div><p class="pt-kicker">Personlighet · Femfaktormodellen</p><h2 tabindex="-1">Bli litt bedre<br>kjent med deg selv.</h2><p class="pt-lead">Fem dimensjoner. Mange nyanser. Utforsk hvordan du vanligvis tenker, føler og handler – og hva forskningen faktisk kan fortelle oss.</p><div class="pt-actions"><button class="pt-primary" data-choose>Finn din test</button><button class="pt-text-button" data-research>Les forskningen</button></div><p class="pt-small">Gratis · Uten innlogging · Svarene behandles på enheten din</p></div>
 <div class="pt-spectrum" aria-label="Personlighet beskrives langs fem dimensjoner, uten én ideell profil"><p>Et spekter, ikke en bås.</p>${ORDER.map((f,i)=>`<div style="--trait:${FACTORS[f].color}"><span>${FACTORS[f].name}</span><div class="pt-spectrum-line"><i style="left:${[67,32,76,57,64][i]}%"></i></div></div>`).join('')}<small>Illustrasjon av fem dimensjoner, ikke et testresultat.</small></div></div>
 ${draft?`<aside class="pt-resume"><div><strong>${draft.complete?'Du har et ferdig resultat':'Du har en test du kan fortsette på'}</strong><p>${Object.keys(draft.answers).length} av ${getItems(draft.mode).length} utsagn besvart${saved?' · lagret i denne nettleseren':''}.</p></div><div class="pt-actions"><button class="pt-primary" data-resume>${draft.complete?'Se resultatet':'Fortsett testen'}</button><button class="pt-text-button" data-delete>Slett svar og resultat</button></div></aside>`:''}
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
 <div class="pt-choice-grid"><article><p class="pt-kicker">Et første blikk</p><h4>Kort test</h4><p class="pt-duration">3–5 <span>minutter</span></p><ul><li>30 utsagn · 6 sider</li><li>Oversikt over de fem faktorene</li><li>Basert på Oles fasettbeskrivelser</li><li>Grovt refleksjonsverktøy; nøyaktighet ikke undersøkt</li></ul><p class="pt-small">Ingen normerte z-skårer eller egne fasettskårer.</p><button class="pt-secondary" data-start="short">Velg kort test</button></article>
 <article class="pt-recommended"><p class="pt-kicker">For flere nyanser</p><h4>Lang test <span class="pt-badge">Anbefalt for fordypning</span></h4><p class="pt-duration">12–18 <span>minutter</span></p><ul><li>120 utsagn · 24 sider</li><li>Fem faktorer og 30 underfasetter</li><li>Norsk tilpasning av IPIP-NEO-120</li><li>Bredere målegrunnlag; norsk utgave ikke validert</li></ul><p class="pt-small">Valgfri, utforskende z-sammenligning med amerikanske referansedata.</p><button class="pt-primary" data-start="long">Velg lang test</button></article></div>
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
  const begin=()=>{ if(saved) {try{localStorage.removeItem(STORAGE);}catch{} saved=null;} state={mode:button.dataset.start,answers:{},page:0,complete:false}; zVisible=false; save(); questionnaire(); moveFocus('.pt-test-title'); };
  if(state||saved) confirmAction('Starte en ny test?','Da fjernes svarene fra den forrige testen i denne nettleseren. En rapport du har lastet ned beholdes.',begin); else begin();
 });
 const resume=root.querySelector('[data-resume]'); if(resume) resume.onclick=()=>{state=state||{...saved,answers:{...saved.answers}};persistent=!!saved;if(state.complete) results();else questionnaire();moveFocus('.pt-test-title');};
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

function zChart(factor,value) {
 const z=exploratoryZ(state.mode,factor,value), position=(Math.max(-3,Math.min(3,z))+3)/6*100;
 return `<div class="pt-z"><div class="pt-score-line"><strong>Utforskende z = ${signed(z)}</strong><span>Amerikansk referanse</span></div><div class="pt-z-track" aria-label="Utforskende z ${signed(z)}, sammenlignet med amerikanske referansedata"><i style="left:${position}%"></i></div><div class="pt-axis"><span>−3 SD</span><span>0 · referansens snitt</span><span>+3 SD</span></div>${Math.abs(z)>3?'<p class="pt-small">Punktet er ved enden av figuren; den beregnede verdien er utenfor ±3 SD.</p>':''}<p class="pt-small">${z<0?'Under':'Over'} referansens snitt etter lineær omregning. Språk og svarskala er ulike; dette er ikke en validert befolkningsplassering.</p></div>`;
}
function resultText(report) {
 const lines=['MIN FEMFAKTORPROFIL',new Date().toLocaleDateString('nb-NO'),`${state.mode==='short'?'Kort':'Lang'} test · versjon ${VERSION}`,'','Gjennomsnitt på svarskalaen 1–7. Høyt/lavt beskriver svarskalaen, ikke plassering blant andre mennesker.'];
 for(const f of ORDER) {const v=report.factors[f],factor=FACTORS[f];lines.push('',`${factor.name}: ${fmt(v,2)} av 7`,factor[responseBand(v)],`Refleksjon: ${factor.tip}`);if(zVisible) lines.push(`Utforskende z (USA, ikke validert norsk norm): ${signed(exploratoryZ(state.mode,f,v))}`);if(report.facets) for(const facet of FACETS.filter(row=>row[0][0]===f)) lines.push(`  ${facet[1]}: ${fmt(report.facets[facet[0]],2)} av 7`);}
 if(report.uniform) lines.push('','Alle råsvar er like. Gjentatt bruk av ett svaralternativ kan gi et lite informativt resultat; vurder om svarene faktisk beskriver deg.');
 lines.push('','BEGRENSNINGER','Norsk tilpasning og sjupunktsskala er ikke validert. Ingen diagnose eller grunnlag for viktige avgjørelser. Fasetter er mer usikre enn brede faktorer. Beskrivelsene bruker pedagogiske grenser: under 3, 3–5 og over 5.');
 if(zVisible) lines.push('','Z-REFERANSE',REFERENCE.source,REFERENCE.url,`N=${REFERENCE.n}. ${REFERENCE.population}. Originalen bruker fem svaralternativer. Referanseenheten er 4–20. Omregning: 4 × [1 + (x − 1) × 4/6]; z = (omregnet skår − M) / SD. Omregning etablerer ikke like måleegenskaper. Ingen persentiler beregnes. Referansedata: CC BY 4.0.`);
 lines.push('','KILDER','https://ipip.ori.org/30FacetNEO-PI-RItems.htm','https://doi.org/10.1016/j.jrp.2014.05.003',REFERENCE.url,'https://doi.org/10.1177/0956797619831612','https://doi.org/10.1037/bul0000226','https://doi.org/10.1073/pnas.1908430116','https://doi.org/10.1016/j.jrp.2009.09.004','https://doi.org/10.1037/bul0000365');return lines.join('\n');
}
function results() {
 const report=score(state.mode,state.answers);
 root.innerHTML=`<div class="pt-results"><p class="pt-kicker">Din femfaktorprofil · ${state.mode==='short'?'30':'120'} utsagn</p><h2 class="pt-test-title" tabindex="-1">Et utgangspunkt for<br>å forstå deg selv.</h2><p class="pt-lead">Her er mønsteret i svarene dine. Les profilen sammen med erfaringene dine – og med rom for at noe ikke treffer.</p>
 <div class="pt-actions pt-report-actions"><button class="pt-primary" data-download>Last ned rapport</button><button class="pt-secondary" data-print>Skriv ut / lagre PDF</button><button class="pt-text-button" data-edit>Se gjennom svar</button></div>
 ${report.uniform?'<aside class="pt-note"><strong>Du brukte samme svaralternativ på alle utsagn.</strong><p>Dette kan være tilsiktet, men gir ofte et lite informativt resultat. Sjekk gjerne svarene, særlig utsagn som beskriver motsatte tendenser.</p></aside>':''}
 <aside class="pt-note"><strong>Skårene viser svarene dine, ikke rangeringen din.</strong><p>Gjennomsnitt fra 1 til 7, etter eventuell snuing av utsagn. 4 er midten av svarskalaen, ikke befolkningens gjennomsnitt. Kort og lang test kan ikke uten videre sammenlignes direkte.</p></aside>
 ${state.mode==='long'?`<div class="pt-reference"><label class="pt-check"><input type="checkbox" data-z ${zVisible?'checked':''}><span>Vis utforskende z-sammenligning <small>Amerikansk referanse · ikke validerte norske normer</small></span></label><p class="pt-small">Du velger selv om du vil se denne foreløpige sammenligningen. Norske ord og sjupunktssvar er ikke validert mot referansens engelske fempunktssvar. Z-verdiene kan være misvisende; de er regneeksempler, ikke sikre plasseringer blant andre mennesker.</p>${zVisible?`<p class="pt-small">${citations.norms}. N = 320 128 selvrekrutterte voksne, 19–69 år. Din 1–7-skår omregnes lineært til 4–20 før <code>z = (skår − M) / SD</code>. Se metodeavsnittet for alle forutsetninger. Ingen persentiler vises.</p>`:''}</div>`:'<p class="pt-small">Korttesten har ikke et dokumentert normgrunnlag. Derfor beregnes ingen z-skår eller persentil for denne varianten.</p>'}
 <div class="pt-result-list">${ORDER.map(f=>{const v=report.factors[f],factor=FACTORS[f],band=responseBand(v);return `<article class="pt-result-card" style="--trait:${factor.color}"><div class="pt-result-heading"><div><p class="pt-kicker">${factor.subtitle}</p><h3>${factor.name}</h3></div><div class="pt-score">${fmt(v)}<span>av 7</span></div></div>
 <div class="pt-result-track" role="img" aria-label="${factor.name}: gjennomsnitt ${fmt(v)} på svarskalaen 1 til 7"><span class="pt-midpoint"></span><i style="left:${(v-1)/6*100}%"></i></div><div class="pt-axis"><span>${factor.poles[0]}</span><span>${factor.poles[1]}</span></div>
 <p class="pt-band">${band==='low'?'Svarene heller mot den nedre delen av skalaen':band==='high'?'Svarene heller mot den øvre delen av skalaen':'Svarene ligger i den midtre delen av skalaen'}</p><p>${factor[band]}</p><div class="pt-reflection"><strong>Noe å utforske</strong><p>${factor.tip}</p></div>
 ${zVisible?zChart(f,v):''}
 ${report.facets?`<details class="pt-facets"><summary>Se seks underfasetter</summary><p class="pt-small">Fire utsagn per fasett. Visning på svarskalaen, uten normering. Små forskjeller bør ikke overtolkes. ${f==='O'?'Fasetten verdier / liberalisme inkluderer politiske holdninger og er kulturavhengig.':''}${f==='N'?'«Nedstemthet» og «bekymring» her er fasettnavn, ikke diagnoser.':''}</p><div>${FACETS.filter(row=>row[0][0]===f).map(row=>`<div class="pt-facet-row"><span>${row[1]}</span><meter min="1" max="7" value="${report.facets[row[0]]}" aria-label="${row[1]}"></meter><strong>${fmt(report.facets[row[0]])}</strong></div>`).join('')}</div></details>`:''}</article>`;}).join('')}</div>
 <div class="pt-takeaway"><h3>Hva kjennes igjen i hverdagen?</h3><p>Velg ett trekk du kjenner deg igjen i. Tenk på en konkret situasjon hvor det hjelper deg, og en hvor det gjør ting vanskeligere. Spør gjerne noen du kjenner godt hvordan de oppfatter deg. Uenighet mellom perspektivene kan være interessant i seg selv.</p><p>Praktiske refleksjoner på denne siden er forslag, ikke dokumenterte tiltak tilpasset din skår. Resultatet må ikke brukes til å diagnostisere deg eller bestemme hvilke muligheter du har.</p></div>
 ${methodology()}<div class="pt-actions pt-bottom-actions"><button class="pt-secondary" data-home>Tilbake til introduksjonen</button><button class="pt-text-button" data-delete>Slett svar og resultat</button></div><p class="pt-footnote">${persistent?'Svarene er lagret i denne nettleseren til du sletter dem.':'Svarene forsvinner når siden lastes på nytt eller lukkes.'} Rapporten inneholder ikke råsvarene dine.</p></div>`;
 const toggle=root.querySelector('[data-z]');if(toggle) toggle.onchange=e=>{const scroll=window.scrollY;zVisible=e.target.checked;results();root.querySelector('[data-z]').focus({preventScroll:true});window.scrollTo(0,scroll);};
 root.querySelector('[data-download]').onclick=()=>{const blob=new Blob([resultText(report)],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`min-femfaktorprofil-${new Date().toISOString().slice(0,10)}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 root.querySelector('[data-print]').onclick=()=>{const details=[...root.querySelectorAll('details')],open=details.map(d=>d.open);details.forEach(d=>d.open=true);document.body.classList.add('pt-printing');const restore=()=>{document.body.classList.remove('pt-printing');details.forEach((d,i)=>d.open=open[i]);window.removeEventListener('afterprint',restore);};window.addEventListener('afterprint',restore);window.print();};
 root.querySelector('[data-edit]').onclick=()=>{state.complete=false;state.page=0;save();questionnaire();moveFocus('.pt-test-title');};root.querySelector('[data-home]').onclick=()=>{landing();moveFocus('h2');};bindDelete();
}
if(root) landing();
