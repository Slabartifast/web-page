# v104 — kampanje, faste bosser og ytelse, 16. desember 2026

Kampanjen er nå ferdig når bølge20 er ryddet. Resultatbildet har **Restart**, vanlig serverinnsending og **Continue · Endless**. Endeløs modus begynner med forberedelsene til21 og beholder byen, innbyggerne, forskningen, ressursene og kamploggen. Belønninger gis én gang. Et nytt spill starter alltid en fersk kampanje.

Achievements har tre nye **Campaign Champion**-medaljer for Easy/Normal/Hard og **The Triple Crown** for alle tre. De krever faktisk fullført kampanje. De gamle rekordene og medalje-ID-ene beholdes, mens30-bølgemålene er merket som endeløs modus. Startpanelet viser kampanjemålet for valgt vanskelighetsgrad.

Bossenes HP er fast for hver bølge og vanskelighetsgrad. På Normal: Warlord5 har876,8HP; Siege King10/15/20 har2796,8/3072,8/3348,8HP. Den gamle tilfeldige HP-faktoren50–150% er fjernet for bossene. Andre fiender og bossenes øvrige egenskaper beholder eksisterende regler. Den opprinnelige tilfeldige trekningen konsumeres fortsatt, slik at andre egenskaper og senere spawning ikke får forskjøvet tilfeldighetssekvens.

## Ytelsesarbeidet

Profileringen pekte på mange gjentatte søk gjennom bygningslistene for hvert kollisjonsspørsmål. Nå bygges ett midlertidig oppslag fra ruter til levende bygninger per oppdatering. Fysikken bruker fortsatt samme nøyaktige sirkel-/segmenttester og fersk HP/portstatus. Oppslaget forkastes ved kartendringer og etter hver oppdatering; de direkte diagnosefunksjonene beholder original oppførsel. Ruteplanleggerens eksisterende tidsbudsjett er beholdt.

Kontrollert sammenligning med150 fiender,29 tårn,19 hus og720 kampbilderammer, kjørt gammel/ny/ny/gammel. Begge versjoner brukte samme simulerte tid, tilfeldigheter og rutearbeid. Alle fire kjøringer endte med **helt identiske fiendeposisjoner og HP**, samme220853 posisjonsoppslag og samme rutekø.

| Siste måleserie, gjennomsnitt av to kjøringer | v103 | v104 |
| --- | ---: | ---: |
| Spilloppdatering |6,77ms|5,87ms|
| Oppdatering og tegning samlet |9,54ms|9,21ms|
| 95-persentil, snitt |17,95ms|15,05ms|

Oppdateringsdelen ble omtrent13% billigere, men totalen bedret seg bare rundt3% i denne serien. En tidligere serie viste større gevinst; betydelig variasjon mellom kjøringer gjør at vi ikke bør love et bestemt FPS-løft. Tegning og enkelte lange pauser er fortsatt begrensninger. Dette er syntetisk CPU-måling på én maskin, ikke en full vanlig spilltest. Den gjenbrukbare målingen ligger i `scripts/performance-benchmark.cjs` og krever en uendret referansemappe.

## Kontroll og siste anbefalinger

Målrettede tester er bestått:180 boss-spawns med fast HP, bevart RNG,2838 kollisjons-/posisjonskontroller, reelle angrep/ankomster og kampanjeforløp19→20→valgfri21. Muse- og berøringsklikk, synlige medaljer, omlasting, ny run og servermeldingen for seier er kontrollert. Full sluttkontroll er bestått:22 testprogrammer, inkludert130 frosne kampreferanser,194 økonomiscenarier,127 systemscenarier og105 reelle navigasjonsscenarier. Frosne referansefiler er beholdt; gamle tilfeldige boss-HP er et eksplisitt unntak bare i testnettleseren, mens de nye reglene kontrolleres separat. Publisering kontrolleres separat.

Før vi regner spillet som ganske ferdig, ville jeg prioritert:

1. Spill et par ferske normal-/hard-kampanjer med de nye prisene og bossene. Se særlig på gull ved10/15/20, ridderdødsfall og bossenes levetid. Flere runs trengs før en ny generell HP-økning er begrunnet.
2. En liten visuell runde: tydeligere egne silhuetter for stall/skytebane, bossenes angrepssignaler og en mer særpreget avslutning. Høyere lesbarhet gir mer verdi nå enn mange nye systemer.
3. En enkel innstilling for færre lyseffekter/flytetekster på svakere maskiner, etter profilering av tegningen. Bevar kamplogg og spillregler.
4. Deretter en kort feilrunde med vanlige spillere. Utvidelser som handel, styrte piler og flere forskningsgrener bør vente til den avgrensede20-bølgerskampanjen er prøvd.

Koden har nå en tydelig eier for kampanjeavslutning og et avgrenset kollisjonsoppslag. Den store HTML-filen og historiske lag er fortsatt teknisk gjeld, men en større omskriving er ikke nødvendig for å levere en stabil, avsluttet kampanje.

--- Tidligere status ---

# v103 — fotavtrykk, vedlikehold og første økonomijustering, 15. desember 2026

Stall og skytebane bruker **3×2 ruter**. Kollisjonen blokkerte disse allerede, men det siste eldre kartlaget mistet det komplette fotavtrykket ved beregning av bakken. Nå bruker rutenettet hele fotavtrykket, uten sirkulær utvidelse inn i nabofeltene, og fundamentet mørklegger de samme seks rutene. Bygging, hindringer og sletting beholder den felles kollisjonsmodellen.

Bossfeilen kunne gjenskapes ved universitetet: En stor fiende kolliderte med bygningen før sentrum kom innenfor den gamle angrepsgrensen. Nå bruker akkurat denne angrepsgrenen avstanden til ytterkanten og den felles ruteplanleggeren. Seks fiendetyper angriper fra alle fire sider i hovedløkken. Målvalg, skade og skuddtakt beholdes. Alle fire tårntyper er prøvd med faktiske skudd for Closest, Strongest, Boss og Lowest HP. Strongest betyr høyest maksimal HP; Boss prioriterer boss hvis en er synlig og innen rekkevidde, ellers nærmeste. Leirprioriteringen er beholdt.

Universitetet har reparasjon og salg som andre bygninger; menyen bruker også den felles løpende oppdateringen, slik at den forblir åpen mens spillet kjører; forskning åpnes via Town. Manuell universitetsreparasjon gir120HP for18tre+12stein. Salg gir43tre+28stein, eller90% med Deconstruction; forskningen refunderes ikke. Ansatte forskere blir ledige. Husreparasjon koster12tre+4stein; de øvrige manuelle bygningsreparasjonene hadde allerede steinpris. Én helsestolpe over hver enhet/bygning går fra grønn via gul til rød. Radialmenyer skjuler stolpene, og resultatbildet er fortsatt uten stolper.

**Town infirmary** har tre nivåer:5/10/15 forskning og2,5/5/7,5HP per sekund. Det krever universitet for å kjøpe, virker nær byen under kamp etter3,2sekunder uten skade, og starter låst i nye spill. Midtnivået er den tidligere farten. Oppgjørets25HP og gjenoppstandelse er beholdt.

## Analyse av din v102-run

| Bølge | Varighet | Samlet fiende-HP | Faktisk DPS | Gull etter oppgjør | Befolkning |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 |53,0s|3625|68|2062|14|
| 10 |66,5s|14653|220|4206|33|
| 15 |84,6s|29031|343|5057|61|
| 20 |56,3s|34896|620|8252|101|

Totalt257832 effektiv skade: bueskyttertårn41,0%, snipere28,7%, ridder18,9%, soldater7,6%, bombard3,9%, byen0,1%. Det var fire ridderdødsfall. Dette er én strategi/run, ikke en sammenligning av like investerte strategier. Samlet DPS inkluderer bevegelse og venting mellom spawning; det er ikke teoretisk tårn-DPS.

Bossene levde40,5/47,6/47,3/10,2sekunder ved5/10/15/20. Boss20 hadde2247HP mot3193 ved10. En viktig årsak til ujevne bossutfordringer ligger i et aktivt V20-lag: **HP og flere andre egenskaper trekkes mellom50 og150%**. Derfor kan en senere boss bli svakere selv med positiv bølgeskalering. Denne tilfeldigheten er ikke endret i prispatchen.

## Innført prispatch

De to første kjøpene i hver gulloppgraderingsgren er uendret. Tredje pris øker10%, fjerde20%, femte35%, før eksisterende vanskelighetsfaktor/avrunding. Ridderen stopper fortsatt ved3 og tårn/by ved5. Eksempel tårnskade:80/136/211/298/410gull. Gull fra drap, avstandsbonus og bølgeoppgjør reduseres5% fra bølge6. Leirbelønninger og de første fem bølgene er beholdt. Fiendenes HP/skade/antall er uendret.

Samme registrerte tårnkjøp ville alene kostet4054gull ekstra; ridderkjøpene154ekstra, før byoppgraderinger og lavere inntekt. Det gir en meningsfull reduksjon i overskuddet uten en stor prisvegg i åpningen. Dette er en etterberegning av kjøpene, ikke en spådom om en ny run: dyrere oppgraderinger endrer også når de kan kjøpes og dermed kampforløpet.

## Veien videre

Jeg anbefaler20 som avslutning på en kampanje, med valgfri endeløs modus etterpå. Det gir et tydelig mål uten å fjerne eksisterende sene bølger. Ingen ny bølgegrense er innført her. Før en kampanjeavslutning bør boss20 få en forutsigbar utfordring og en ordentlig seiersskjerm.

Neste balanseforsøk bør snevre inn **bossenes** HP-variasjon til90–110% før generell HP økes. Mål deretter bosslevetid, gullreserve og skadekilder på ferske ridder-, tårn- og økonomistrategier. Befolkningens vekst14→101 er fortsatt sterk; gullhandel eller bedre piler bør vente til effekten av prispatchen er målt. DPS×tilgjengelig kamptid mot spawn-HP er en nyttig kontroll, men fanger ikke rekkevidde, bomskudd, blokkering, overkill og prioritering. Regning hjelper med å velge forsøk; vanlig spilling må bekrefte dem.

Ytelse er fortsatt en reell utfordring: bølge20 hadde24,2ms gjennomsnittlig oppdateringskostnad og236,7ms største stopp; ruteloggen hadde212,7ms maksimum og opptil709bilderammers venting for en enhet. Målingene inkluderer mulig nettleser-/systempause og er ikke et rent algoritmeprofil. Neste ytelsesrunde bør profilere de dyreste ruteporsjonene, fysisk kollisjon og tegning hver for seg; denne patchen hevder ikke at hakkingen er løst.

Full sluttkontroll er bestått:21 testprogrammer, inkludert130 frosne kampreferanser,194 økonomiscenarier,127 systemscenarier og105 virkelige navigasjonsscenarier. Nye tester dekker285 kjøp,16 prioritetsskudd og24 universitetsangrep. En siste loggretting sikrer at Salvage føres som salg; berørte syntaks-, telemetri-, v103- og innsiktstester ble kjørt på nytt og bestod. Publisering kontrolleres separat. Frosne referanser er beholdt; godkjente regelunntak er eksplisitte i testadapterne.

--- Tidligere status ---

# v102 — fordelte rutesøk og pålitelighet, 11. desember 2026

## Endringene

Tunge rutesøk, målfelter, avstandsfelt og vurdering av gjennombrudd kan nå fortsette over flere bilderammer. Ett felles budsjett sikter mot 3 ms, med høyst 8 192 små arbeidssteg per oppdatering. Identiske målområder og ruter gjenbrukes; en felles rutetrestruktur til byen deles mellom fiender med samme kollisjonsradius. Bevegelse sjekker fortsatt fersk kollisjon. Målprioritet, skade, fart, portregler og gjennombrudd beholdes. Et uferdig avstandsfelt er ukjent, ikke et bevis på at byen er sperret inne.

Planleggeren forbereder kommende bølger mens byen organiseres. Uendrede belegg beholder ferdige beregninger gjennom bølgestart; reell bygging, ødeleggelse, endret terreng eller erstattede kolliderobjekter gjør dem ugyldige. Gamle resultater kan ikke flyttes inn i et nytt kart. Kamploggen registrerer rutetid, kølengde og ventetid slik at neste spilltest kan vise hva som fortsatt er dyrt.

Ridders død koster fremdeles **2 innbyggere**. Tapet fordeles nå mellom ansatte og ledige, og jobbene reduseres sammen med folketallet. Et ødelagt bebodd hus mister opptil **4 innbyggere**; tomme hus dreper ingen. Fordelingen bruker grunnkapasitet 10 og husenes stabile rekkefølge. Ingen tilfeldig trekning eller dobbel belastning. Antall ansatte kan aldri overstige antall innbyggere.

Det var faktisk to tegnelag for bygningshelse. Nå har bygninger én helsestolpe, og ingen stolper tegnes over tap/seier. Bølgeforhåndsvisningen bruker en fast 36-pikslers ramme øverst til venstre, med bevart bildeformat. Run log ligger inne i resultatpanelet, over og til høyre for Restart.

Den aktive V11-produksjonen reparerte bare vegger og tårn. Rester av det eksisterende budsjettet fordeles nå mellom hus, staller, bueskytterhus, fakler og universitet. Vegg-/tårnprioritet, grunnreparasjon og samlet budsjett beholdes; V79s økonomiregler er fortsatt separate. Alle bygningstyper er kontrollert gjennom faktisk bølgeavslutning.

## Ytelse og begrensninger

Én lokal sammenligning med 150 fiender, 29 oppgraderte tårn, 19 hus, lik byggetid og 720 kampoppdateringer: v101 største CPU-bilderamme **400 ms**, v102 **70 ms**; første kampoppdatering **400 → 16 ms**. Rutearbeidets største målte porsjon var 4,1 ms. Dette er et mål på jevnere levering, ikke lavere samlet arbeid: gjennomsnittet var **7,9 → 11,7 ms**, og 95-persentilen **12,8 → 20,4 ms**. Kraftig samtidig spawning og skiftende hindringer kan fremdeles gi en kø og korte stopp. Testen er syntetisk og er ikke et FPS-løfte.

Neste ytelsesarbeid bør måle den nye loggens faktiske rutekø/ventetid og kostnaden i fysisk kollisjon/tegning ved bølge 15–25. Delte beregninger og forberedelse reduserer kald venting, men mer arbeid kan fortsatt flyttes fra hovedtråden senere. Ikke øk fiendeantallet før dette er målt i vanlig spilling.

## Hva den vedlagte runnen sier om balansen

Runnen startet med fersk forskning. Ved slutten av bølge 20 hadde byen allerede **6 431 gull**, før tårnsalget i bølge 21. Bueskyttertårn leverte rundt **58 %** av skaden og snipere **26 %**. Byen avsluttet bølge 11–21 med full helse etter oppgjøret. Bossen i bølge 20 levde bare **23,8 sekunder**, mot **41,0 sekunder** i bølge 10. Dette er et tydelig grunnlag for å undersøke hvor raskt forsvar og økonomi skalerer; tapet i bølge 22 var bevisst fremprovosert og bør ikke tolkes som spillets normale vanskelighetsgrense.

Ingen ny gull- eller pilforskning er implementert, i tråd med brukerens valg. Konkrete forslag til en senere patch:

1. **Handel fremfor en snøballende gulljobb:** Universitet + marked nivå 3, forskningspris 20. Selg 100 tre eller 100 stein for 20 gull, maksimalt tre handler per bølge. Ingen tilbakekjøpssløyfe. Dette er et forsiktig utgangspunkt til testing, ikke en vedtatt pris.
2. **Undersøk vekst og gullbruk før mer inntekt:** Befolkningen gikk fra 47 til 90 mellom bølge 15 og 19. Prøv først de korrigerte tapene. Et senere eksperiment kan begrense innflytting til seks per bølge etter bølge 10, eller gi nyttige, gjentakbare gullutgifter. Endre én av disse aksene om gangen.
3. **Mål pilenes treffandel før en skadeforbedring:** Bueskyttere dominerer allerede skaden. Prediktiv sikting eller litt større pilhastighet er et mer kontrollerbart første forsøk enn full homing. En eventuell sen forskningsgren bør ha begrenset styring og en tydelig pris eller bytte mellom presisjon og skuddtakt.
4. **Mål for bossvarighet:** Hvis målet er omtrent 35 sekunder med samme forsvar som i bølge 20, tilsvarer 23,8-sekundersmålingen rundt 47 % mer effektiv bosshelse. Dette er bare et regnegrunnlag; det må prøves etter feilrettingene og med flere strategier, før en slik HP-økning vedtas.

## Kontroll

Full sluttkontroll er bestått: 20 testprogrammer, inkludert 130 frosne kampreferanser og 105 reelle navigasjonsscenarier. Navigasjon sammenlignes både med de gamle direkte kampreferansene og gjennom den virkelige oppdateringsløkken. Nye tester krever ankomst og angrep/gjennombrudd, bevegelige mål, avbrutte jobber, nye hindringer, forberedelse og ugyldiggjøring. De kontrollerer også faktisk ridderdød, husødeleggelse, alle reparasjonstyper, sprites, én helsestolpe og resultatknappen. De frosne referansefilene er beholdt; V11-sammenligningen tillater bare den beskrevne reparasjonsutvidelsen.

--- Tidligere status ---

# v101 — pålitelighet og ytelse, 11. desember 2026

Nye spill nullstiller forskning, oppgraderinger, ressurser, enheter og skadestatistikk. Gamle lagringsformater leses fortsatt, men bare rekorder/prestasjoner/innstillinger beholdes mellom spill. Dette erstatter tidligere omtale av varig forskningsprogresjon nedenfor. Det forklarer også hvorfor tidligere balanseinntrykk kunne variere mellom tilsynelatende nye spill.

Følgebueskyttere og byvakter bruker nå én aktiv kontroller i `tower-defense-support.js`, koblet til riktig V6-binding og den felles ruteplanleggeren. Den separate V75-vaktoppdateringen som nullstilte fart og rute hver bilderamme er tatt ut av kjøringen. Eksisterende målprioriteringer, skadestatistikk, kjøpspriser og leirangrep beholdes. Regresjoner krever både omvei rundt hus og faktisk skade, også gjennom hovedløkken.

Ytelse: rutegrafen undersøker felter ved behov, identiske kollisjonsspørsmål gjenbrukes innen grafens levetid, og unødvendig avstandsfelt til byen beregnes ikke for hver vanlig fiende. Den fysiske kollisjonen leser fortsatt fersk tilstand. Samme lokale Chrome-fixture, 240 bilderammer med 70 fiender, 19 hus og 8 tårn: v100 gjennomsnitt15,8ms/største stopp1420ms; v101 11,1ms/328ms. Dette er én maskins syntetiske CPU-måling, ikke et FPS-løfte. Et kaldt tungt rutesøk kan fortsatt gi synlig stopp. Neste tiltak er en felles tidsramme for ruteberegning og videre måling av faktisk spilling ved bølge10–20.

Ridderen snur og bremser raskt, med samme toppfart og priser. Bølgevisningen har én tegner og felles knappgeometri, kortene holder seg innenfor panelet, og Run log ligger øverst til høyre i bølgerapporten. Tårnlys er lagt inn i den aktive nattmasken, mens kamploggen tegnes én gang etter mørket. Menyknappen er flyttet til venstre, og ressursavstanden følger målt tekstbredde.

Full sluttkontroll er bestått:19 testprogrammer, inkludert frosne kamp-/økonomi-/systemreferanser, reell navigasjon, zoom og serverinnsending. Målrettet kontroll dekker nullstilling og ekte omlasting, soldatangrep/ruting, styring ved30/60/120fps,20 bølgeoppsett, rapportknapp, lyspiksler ved zoom0,5/1/1,6 og store ressursbeløp. Ingen HP-/pris-/inntektspatch er lagt inn. Test nye balanserunder med fersk forskning og de nå fungerende soldatene før fiendene gjøres sterkere.

---

# Statusrapport – Tower Defense, 11. desember 2026

## Tillegg: versjon 100 – målt kamp, forskning, fart og ytelse

Kamploggen ligger i en egen modul, med lesbar rapport og JSON under Run log / Copy log. Den følger faktisk skade uten overkill, skade per type og tårn/enhet, fiende-HP og antall som faktisk spawnet, bosslevetid, forsterkninger, bølgetid, kjøp med ressursendringer, rekruttering, bygget/savnet/solgt, ridderdød og gjenopprettet forskning. Ressurser før/etter bølger og CPU-/bildeintervallmålinger gir grunnlag for senere balanse- og ytelsesarbeid. Loggen beholdes i minnet og sendes ikke til noen server. Generelle hendelser begrenses til siste 2 000 med tydelig teller for utelatte hendelser; komplette kjøp, tap, bosser, bølger og summer lagres separat. Rå treff lagres ikke som enkeltstående hendelser.

### Crop rotation og Logistics

Et trippelkjøp fra ett faktisk trykk ble ikke gjenskapt. Alle fem samleteknologier testes med både mus og touch, inkludert kompatibilitetshendelser og forsinket gjentatt pekerhendelse. Ett trykk kjøper ett nivå. Lagret progresjon kan imidlertid gjenopprette tidligere forskningsnivåer: testen viser at gjenopprettet Crop rotation 2 korrekt blir 3 med ett trykk. Dette er en mulig forklaring, ikke en sikker konklusjon om brukerens runde. Rapporten registrerer nå gjenopprettede nivåer og før-/etter-nivå for hvert kjøp, og forskningsklikk har 1 100ms vern. Sekundære pekere og andre museknapper kjøper ikke forskning. Eksisterende progresjon er bevart.

Logistics har nå fem kjøp per runde og prisene 5, 10, 15, 20, 25 forskning. Betaling og visning bruker samme funksjon. Et sjette kjøp hverken betaler eller gir ressurser; MAX vises rødt. Ingen markedspris eller annen produksjonsregel er endret. Town-knappens gamle 4/5-teller er fjernet; forskningens egen fremdrift beholdes.

### Ridderfart

Måling før endringen viste 152 px/s uten trening, men omtrent 164 ved både nivå 1, 2 og 3, selv om de oppgitte toppfartene var 270/388/506. V10 tvang akselerasjonen til samme minimum, og konstant V9-bremsing under aktiv bevegelse satte en terminalfart. Den gamle overstyringen er fjernet og aktiv fremdrift bremses ikke lenger samtidig. Faktisk målt fart er nå 152/270/388/506. Priser, toppfartstall og treningstak er uendret; stoppbremsing og kollisjon beholdes. Riktig fart kan øke ridderens reelle styrke, så neste balansepatch må bruke data fra denne versjonen.

### Ytelse og visning

Prosjektiler undersøker nå nærliggende ruter før de eksisterende eksakte trefftestene. Opprinnelig fienderekkefølge beholdes, og indeksen oppdateres ved død/spawn, også dødsavkom i samme bilde. Små/tette grupper bruker lineært søk for å unngå sorteringskostnad uten gevinst. En egen test sammenligner 300 søk og kontrollerer spawning, fjerning, bevegelse og tette grupper; eksisterende kampreferanser kontrollerer faktisk skade og prosjektiloppførsel.

Visuelle effekter begrenses til 160 skadetall, 120 ringer og 100 splats. Tilfeldighetssekvensen er bevart. Uendrede DOM-statuskontroller begrenses til 10Hz, med umiddelbar kontroll på neste bilde når noe er merket endret. Spilltidssteg, AI, kollisjon og øvrig senbalanse er beholdt. Dette reduserer arbeidsmengde, men er ikke et løfte om at alle langvarige hakkeproblemer på alle maskiner er borte. Loggens CPU- og bildeintervallmålinger skal vise hvor videre arbeid bør settes inn.

Tårnforhåndsvisning viser styrkebeskrivelse og footprint over to linjer; et eldre mellomlag videresender nå begge argumentene korrekt. Tekst om fast-clear-score er fjernet. Nye dialoger er kontrollert på desktop og touch.

De gamle referansefilene er ikke regenerert. Økonomisammenligningen tillater eksplisitt kun de to nye Logistics-resultatene; skjermadapteren tillater kun bestilt tekst-/Logistics-visning. Tidligere v99-unntak er bevart. Full sluttkontroll og GitHub/Pages-verifisering inngår før ferdigmelding.


## Tillegg: versjon 99 – første godkjente balansepatch

### Tårnbetaling

Alle fire tårntyper trekker nå den eksisterende tre-/steinprisen atomisk gjennom den delte ressurstjenesten. Betaling skjer etter godkjent plassering og før tårnet opprettes. Manglende ressurser eller ugyldig plassering gir verken trekk eller nytt tårn. Feilen var ikke bølgespesifikk: V80 forsøkte å bruke V6-lokale hjelpefunksjoner og falt tilbake til en gullgren, mens kostnaden var tre/stein. Menyen kunne kreve at ressursene fantes, uten at de deretter ble trukket. De eldre systemtestene brukte delvis utgåtte tårnnøkler, men fire aktive byggetilfeller fantes også: referansene deres inneholdt gratisbygging som bevart atferd. I v99 tillates bare det godkjente byggetrekket for de fire tårnene, også i tre etterfølgende vedlikeholdsresultater; øvrige felt er identiske og referansefilen er urørt.

### Bossantall og bølge 5

Mengdeøkningen kopierer nå bare vanlige fiender. Samme mengdemultiplikator og antall tillegg beholdes; i bølge 10 erstattes den feilaktig kopierte Siege King-oppføringen med en vanlig ulv fra kopieringsutvalget. Det er én Siege King i denne bølgen. De andre køene i bølge 1–20 er identiske med v98, bortsett fra de bestilte 20 % lengre spawnintervallene i bølge 5.

Warlord grunn-HP er 800 (før 940), første innkalling kommer etter 12 sekunder, deretter brukes 9 sekunders grunnintervall (før 6,5). Eksisterende variasjon på senere intervaller, forsterkningspakke og grense på 15 pakker er bevart. Andre fiendetyper, skade, fart, priser, økonomi og vanskelighetsfaktorer er uendret. Ingen generell HP-økning er lagt til. Korrekt tårnbetaling gjør faktiske investeringer dyrere enn den feilaktige gratisbyggingen, så den samlede opplevde vanskelighetsendringen må spilltestes.

### Kontroll og neste balansearbeid

En ny suite kontrollerer 120 tårntransaksjoner: alle fire typer før bølge 1/4/5/10/15, eksakt beløp, mangel på hver valuta, tom beholdning, blokkert plass og utdaterte menyvalg. Ekte pekerklikk kontrollerer betaling gjennom meny/input. Alle 20 bølgekøer sammenlignes med målte, frosne v98-data og kun de godkjente forskjellene tillates. Andre definisjoner sammenlignes uendret. Warlord HP, første/senere innkalling og 15-pakkersgrensen kontrolleres på Easy/Normal/Hard. Bossdød må la bølgen fortsette mens forsterkninger lever, og bølgen skal fullføres når de er drept.

De gamle v91-kampreferansene er ikke regenerert. Den historiske kampsuiten bruker uttrykkelig gammel Warlord-konfigurasjon for å kontrollere de øvrige 130 scenariene; den nye balanse-suiten bruker de publiserte v99-reglene uten slik tilpasning. Full sluttkontroll og GitHub/Pages-verifisering inngår i publisering.

Regning gir et godt grunnlag for kø-HP, forsterkningslast, maksimal DPS og tilbakebetaling. Den tidligere strategimodellen forutsatte imidlertid klarerte bølger uten tap og nominell kapasitet; den målte ikke menneskelig seiersprosent. Neste justering bør bruke faktiske runder på Easy og Normal, særlig 4–6 og 9–11. Registrer base-/ridder-HP, ødelagte investeringer, bossens levetid og antall innkallinger. Vurder markedets lange tilbakebetaling og ridderens senere nivåtak etter at disse målingene finnes. Ikke innfør markedsgull-buff eller mer fiende-HP samtidig med denne avgrensede patchen.


## Tillegg: versjon 98 – aktiv bølgeproduksjon i økonomimodulen og tydeligere UI

V11-kroppen er flyttet fra HTML til `TowerDefenseEconomy.createWaveProduction().produce`. Den lokale V6-bindingen som `finishWaveV9` bruker, er beholdt som en tynn adapter. Tilstand og avhengigheter hentes eksplisitt; hver kjøring bruker gjeldende spilltilstand. V79 har fortsatt sin egen fabrikk og inngang. Ingen produksjonsregler, priser, avrundinger eller rekkefølge er slått sammen eller endret. En ny 64-scenariers sammenligning mot den frosne V11-kroppen fra publisert v97 beskytter matgrenser, befolkningsvekst, reparasjonsrekkefølge, rapport/logg og utskiftet spilltilstand.

Hjelpeguiden måler faktiske tekstlinjer og setter av plass til Previous/Next, i stedet for faste seksjonshopp som skjøv siste avsnitt bak knappene. Alle tre sider kontrolleres i både by- og plasseringsmodus på desktop/mobil; teksten avkortes ikke. Kosmetisk kartvalg er hoppet over: Start beholder valgt vanskelighetsgrad, laster progresjon, bruker skogtemaet og går til byplassering med guide.

Oppgraderingsgrenser deles nå mellom kjøpsregler og visning: ridder 3, landsby 5 og tårn 5. Ved grensen vises rød MAX i stedet for pris og tenkt neste forbedring. Samleforskningsgrener viser rød MAX ved 3. Engangsforskning beholder Active; reparasjon, forsterkning og logistikk får ingen ny grense.

De frosne referansefilene for økonomi, kamp, systemer og skjermtegning er uendret. De gamle regelscenarienes testserver beholder deres opprinnelige oppstart med en uttrykkelig testadapter, slik at ny automatisk byplassering ikke endrer referansenes geometri eller tilfeldighetssekvens. Den nye oppstarten testes separat gjennom faktisk Enter og hjelpeguidens pekerhendelser. Skjermsammenligningens adapter tillater bare den bestilte MAX-teksten/fargen i gammel forskningsvisning.

Dette rydder eierskapet til aktiv produksjon, men fjerner ikke resten av den historiske arkitekturen: statisk opptelling viser fortsatt 42 historiske installasjonslag, 290 direkte funksjonsoverstyringer, 60 hook-registreringer og 6 scope-broer. Den undersøkte produksjonslisten har ingen uavklarte kandidater; en troverdig prosent for all død kode finnes fortsatt ikke. Neste strukturgrep bør være en uttrykkelig bølgeslutt-koordinator som dokumenterer kallrekkefølgen før flere gamle wrappers fjernes.

For en senere balansepatch: registrer faktisk mat/vekst/reparasjon/forskning ved bølgeslutt, overlevde bølger og gull/ressurser brukt per strategi. Sammenlign ridderfokus, tårnfokus og økonomifokus på samme oppsett og vanskelighetsgrad. Fastsett først ønsket varighet og trykk tidlig/midt/sent; juster deretter én tallgruppe av gangen. Hold grafikk, kodeflytting og balansering i separate endringer, og oppdater regelfixtures bare ved eksplisitt godkjente regelendringer.

## Tillegg: versjon 97 – trygg sletting av gamle produksjonsimplementasjoner

De seks kandidatene er undersøkt med søk etter kall, eksporter og lagrede basereferanser, samt runtime-sporing ved både direkte produksjonsberegning og faktisk bølgeslutt. Fem er slettet: den opprinnelige V6-implementasjonen, V9, V10, boligvarianten V66 og V69-wrapperen. Det omfatter 195 linjer gamle funksjonskropper. Den ubrukte V69-basereferansen er også fjernet; en lokal variabeldeklarasjon beholdes for riktig binding.

**V11 var ikke død kode.** `finishWaveV9` ligger i V6-virkeområdet og bruker den lokale `applyTownProduction`, som fremdeles peker på V11. V79 erstatter en separat global funksjon med samme navn og er dermed ikke den normale bølgesluttens produksjonssti. Denne undersøkelsen korrigerer den tidligere antakelsen om at alle seks kandidater var erstattet i praksis. Ingen av de to aktive reglene er endret eller slått sammen. Den globale direktestien skrives nå eksplisitt som `window.applyTownProduction` for å synliggjøre skillet.

Økonomitesten beholder alle 194 uendrede v93-scenarier og sporer nå inngangene eksplisitt. Den krever V11 ved bølgeslutt og V79 ved direkte beregning. Den erstatter også den globale funksjonen midlertidig med en feil i testnettleseren og kontrollerer at bølgeslutt fortsatt bruker sin lokale binding. Dette beskytter mot en fremtidig «opprydding» som utilsiktet endrer spillereglene. Referanseverdier er ikke regenerert.

Den avgrensede kandidatlisten er dermed ferdig behandlet: fem fjernet og én bekreftet aktiv. Dette er ikke bevis på at resten av spillet er uten død kode. Andre historiske funksjonskjeder, kommenterte lag og scope-broer gjenstår. Neste eventuell konsolidering bør først sammenligne de to aktive produksjonsreglene og bevare bølgesluttens oppførsel uttrykkelig.

```mermaid
flowchart LR
  Wave[Bølgeslutt: finishWaveV9] --> Local[V6-lokal applyTownProduction / V11]
  Direct[Globalt direkte kall] --> Global[window.applyTownProduction / V79]
  Global --> Economy[tower-defense-economy.js]
```

## Tillegg: versjon 96 – én skjerm-eier og felles layout

By og forskning har nå hver én tegner og én autoritativ layoutmodell i `tower-defense-screen-layouts.js`. Modellene gjenbrukes av tegning, klikk, hjelpetekster og rulling, og fornyes når definisjoner eller rulleposisjon endres. Eldre kompatibilitetsnavn videresender bare til samme modell. Tegningens gamle klikkfelt er ikke lenger inputens autoritet.

V11-byskjermen, eldre V33/V64-forskningstegning og alternative by-/forskningslayouter er fjernet fra produksjonskoden, sammen med tegningskjeder og den gamle alternative forskningsklikkruten. Låsemarkeringer, tellere, hjelpetekster og varsler er faste seksjoner i byens ene tegner. Forskning har én innmatingsrute for kjøp/info/lukking. Klikk utenfor den synlige rulleflaten kjøper ikke lenger et skjult kort. Spilleregler, priser, progresjon og debouncing er bevart.

Netto er 1101 linjer fjernet fra HTML og kjørt JavaScript (inkludert blanklinjer/kommentarer, testreferanser holdt utenfor). HTML er rundt 23 700 linjer. Direkte overstyringer er redusert fra 305 til 294. Av den tidligere avgrensede kandidatlisten på 714 linjer gjenstår seks gamle produksjonsimplementasjoner på 249 linjer. Dette er fortsatt kandidater, ikke en fullstendig opptelling av død kode. Andre historiske spillag og scope-broer gjenstår.

Skjermtesten sammenligner 28 desktop-/mobiltilstander mot beholdte v95-kontroller og layouter i samme nettleser; den sammenligner ikke lenger med den bevisst fjernede overtegningen. Den krever én tegning per aktiv skjerm, identiske kontroller/klikkfelt og samme modell i input og tegning. Alle forskningskort kjøpes gjennom faktiske klikk på begge skjermstørrelser. Jobber, info, rulling, lukking, skjulte kort og utdaterte klikkfelt testes. Egne modelltester dekker cache, nye definisjoner, rullegrenser og ny spilltilstand. Historiske referanser er kun testdata.

```mermaid
flowchart LR
  TownDraw[Én bytegner] --> TownLayout[Felles bymodell]
  TownInput[Jobber, oppgraderinger og info] --> TownLayout
  ResearchDraw[Én forskningstegner] --> ResearchLayout[Felles forskningsmodell]
  ResearchInput[Kort, info, lukking og rulling] --> ResearchLayout
```

Det konkrete eierskapsproblemet for disse to skjermene er dermed ryddet opp. Den resterende vedlikeholdsrisikoen ligger i andre historiske overstyringer og adaptere i HTML-filen. Neste avgrensede opprydding kan undersøke de seks gamle produksjonsimplementasjonene; det bør ikke gjøres som blind sletting av alle funksjoner som tester ikke kaller.

## Tillegg: versjon 95 – tegning av by og forskning, arkitekturstatus

Layout, tegning, hjelpetekster, låsemarkeringer og klikkfelter for by- og forskningsskjermer er flyttet til `tower-defense-town-screen.js` og `tower-defense-research-screen.js`. Kallestedene bruker eksplisitte avhengigheter og gjeldende spilltilstand. Tegnere oppdaterer fortsatt klikkfelter og rullegrenser; disse sidevirkningene er bevart. HTML-filen er nå rundt 24 300 linjer, omtrent 770 færre i denne runden.

28 skjermtilstander på desktop (1440×1000) og mobil (390×844) sammenlignes med originale v94-funksjoner i samme nettleser. Piksler, Canvas-kommandoer, klikkfelter og ressursbalanser må være identiske. Faktiske klikk på jobber, forskningskjøp, rulling og lukking testes også. Gamle funksjoner finnes kun som testreferanser i testoppsettet; de lastes ikke som en ekstra produksjonsfil.

**Hvor skoen trykker:** Vedlikeholdsrisikoen er fortsatt betydelig i koblingene mellom historiske lag. En runtime-måling viser at byskjermen fortsatt tegner V11 under V66, med V75 som ekstra låsemarkering. Forskningsskjermen kjører V33-, V64- og V65-tegning etter hverandre. Disse lagene er aktive og kan gi overtegning og visuelle rester; de er ikke død kode. Denne runden flytter tegningen og beskytter dagens oppførsel, men konsoliderer ikke denne rekkefølgen.

Statisk inventar i produksjons-HTML: 42 historiske installasjonsfunksjoner, 305 direkte funksjonsoverstyringer fordelt på 150 navn, 60 registrerte hooks og seks scope-broer. Dette er rå strukturtall, ikke antall lag som alle kjører i hver frame. Nye moduler gjør reglene tydeligere og testdekningen reduserer regresjonsrisikoen, men gamle adaptere og eierskapet til layout/hendelser er fortsatt hovedutfordringen.

**Hvor mye død kode?** I det avgrensede utvalget av gamle by-/produksjonsimplementasjoner er 12 kandidater på til sammen 714 linjer kartlagt. De er erstattede implementasjoner som ikke er dagens vanlige sti. Dette er en konkret fjerningsliste for videre analyse, ikke bevis på at alle kan slettes eller et totalt anslag for hele spillet. Eksakt total er ikke fastslått: eksporter, lagrede basereferanser og ulike lokale variabler med samme navn må kontrolleres før sletting. Arkivfiler og testreferanser er holdt utenfor tallene. Kjør `node scripts/architecture-audit.cjs` for navn og linjer.

Neste prioritet bør være én ansvarlig tegner og én layoutmodell per skjerm, med samme modell brukt av input. Deretter kan gamle implementasjoner fjernes én kjede om gangen med referansetestene som kontrakt. Mobil portrett og enkelte eksisterende overlapp/visuelle rester er fortsatt egne forbedringspunkter; ingen spillbalanse er endret her.

Den observerte hovedkoblingen er:

```mermaid
flowchart TD
  Draw[Samlet draw-kall] --> Core[Grunntegning: V6]
  Core --> OldTown[By: V11]
  Draw --> Hooks[Registrerte draw-hooks]
  Hooks --> Town[By: V75 → V66]
  Hooks --> R33[Forskning: V33]
  Hooks --> R64[Forskning: V64]
  Hooks --> R65[Forskning: V65]
  OldTown --> TownModule[town-screen.js]
  Town --> TownModule
  R33 --> ResearchModule[research-screen.js]
  R64 --> ResearchModule
  R65 --> ResearchModule
```

## Tillegg: versjon 94 – byøkonomi og forskning

Aktiv byøkonomi ligger nå i `tower-defense-economy.js`: jobber/rekruttering, boliggrenser og prognoser, daggryets produksjon, matforbruk og befolkningsvekst, reparasjoner og gullinntekt. `tower-defense-research.js` samler forskningskjøp, virkninger, nivåer/progresjon, produksjonsrater og forskningspoeng ved bølgeslutt. Tynne tilpasninger beholder eksisterende kallrekkefølge og dynamiske koblinger til senere regler.

194 scenarier er fanget fra uendret versjon 93 og beskytter blant annet matgrenser, fulle boliger, skadde/døde bygg, alle forskningsvalg med og uten universitet/ressurser, gjentatt forskning til nivågrensen, rekruttering, vanskelighetsgrader og markedsinntekt. Disse inngår i målrettet økonomitest, full publiseringskontroll og GitHub-kontrollene. Spilleregler, priser, avrunding og lagringsformat er beholdt.

Tegning av by-/forskningsskjermer og eldre inaktive produksjonslag er fortsatt i HTML-filen. Ingen balansering eller nye spillfunksjoner er lagt til i denne runden.

## Tillegg: versjon 93 – byggemenyer, hendelser, ressurser og lagring

Byggemenyenes kategorier, katalogvalg, radiale menymodeller, kontekstvalg og handlinger er flyttet til `tower-defense-build-menu.js`. Den sentrale håndteringen av tastatur, peker, klikk, byskjerm/forskning, syntetiske trykk, 1100 ms-dobbelttrykkvern og spillmeny ligger i `tower-defense-input.js`. De gjenværende spesialiserte hendelsene registreres gjennom samme register, på sine opprinnelige plasser for å bevare rekkefølgen. Oppstartsfeil har fortsatt en separat tidlig lytter.

Ressurskontroller og endringer bruker nå `tower-defense-resources.js`: samme balansemodell for bygging, forskning, oppgraderinger, belønninger, refusjoner, produksjon og forbruk. Kjøp endrer ingen ressurser dersom hele kostnaden ikke kan betales. Priser, avrunding og produksjonsregler er bevart. Ukjente ressurser og ugyldige tall avvises eksplisitt.

`tower-defense-storage.js` samler lagringsnøkler, rådata/JSON og progresjonens serialisering, lagring, gjenoppretting og tømming. Zoom, prestasjoner og kompatibilitetsdata bruker samme tjeneste. Eksisterende nøkler og formater er beholdt, inkludert gamle scoredata som ugjennomsiktige sikkerhetskopier; ingen lokal poengtavle eller lokal scoreinnsending er gjeninnført.

127 scenarier er fanget fra uendret versjon 92 og sammenlignes med den nye koden: menyvalg, bygging, vedlikehold/riving, oppgraderinger, forskning, tastatur og progresjon. Egne kontroller dekker ekte omlasting, korrupt/blokkert nettleserlagring, atomiske ressurskjøp og hendelsesrekkefølge/avregistrering. De tidligere kamp-, navigasjons- og grensesnittstestene beholdes. Nye systemtester inngår både i publiseringsrutinen og GitHub-kontrollene.

Dette er fortsatt en trinnvis opprydding: tegning, produksjons-/forskningsvirkninger og noen historiske tilpasninger ligger i HTML-filen. Neste naturlige steg er å samle byøkonomi/forskning og redusere de gjenværende overstyringslagene. Mobilvisning i portrett og ytelse i svært store bølger trenger fortsatt egne forbedringer.

## Tillegg: versjon 92 – kampmoduler, zoom og byggefeil

Den aktive koden for fiendenes målvalg, nærkamp, avstandsangrep, forsterkninger, grunnleggende skade/belønning, tårnild og prosjektiltreff er flyttet ut til `tower-defense-targeting.js`, `tower-defense-enemy-combat.js` og `tower-defense-combat.js`. Fiendekontrolleren angir nå prioriteringsrekkefølgen eksplisitt i stedet for å stable de aktive v13/v33/v64/v65/v85-overstyringene. Avhengigheter sendes inn gjennom et avgrenset grensesnitt. Historiske grensesnitt, økonomi, enkelte skadeoverstyringer og bygningsholdbarhet ligger fortsatt i HTML-filen; dette er en trinnvis opprydding.

Det er også etablert egne moduler for plasseringsregler og zoom. HTML-filen er redusert med omtrent 1400 linjer. Spilleregler og prioriteringer er ikke rebalansert.

**Byggefeilene:** Den sene plasseringskontrollen lette etter forskning i `state.research`, mens poengene ligger i `state.researchResource`. Fakler manglet i den felles byggekatalogen og ble avvist som ukjent byggetype. Videre kunne rutenettet for bygde hindringer gi nabofelt kunstige blokkeringsmarginer. Universitet og fakler bruker nå samme øvre venstre felt, faktisk fotavtrykk, ressursmodell og validering i forhåndsvisning og bygging. Universitetets oppføring oppdaterer nå også det faktiske kartet gjennom runtime-koblingen.

**Zoom:** Kontrollene ligger under handlingene i spillmenyen. Området er 50–160 %, `+`/`-` endrer zoom og `0` eller prosentknappen gjenoppretter 100 %. Valget lagres. Kamera, pekerkoordinater, rutetegning, lys og minimapets utsnitt følger zoomnivået. Valgt vanskelighetsgrad har også fått bedre tekstkontrast.

**Poengtavle:** Lokal rangering og filtervisning er fjernet, og startskjermen har fått to kolonner. Resultat/navn beholdes og sendes til nettsiden via den eksisterende `community-tower-score`-meldingen. Innsending skriver ikke en lokal rangering, og gamle lokale topplister får ikke hindre serverinnsending. Personlige rekorder, prestasjoner og forskningsprogresjon er separate og beholdes. Ved direkte åpning uten nettsiden forklares det at serverinnsending skjer gjennom nettsiden.

**Kontroller:** 29 rutetester, 130 scenarier sammenlignet med den uendrede v91-koden, 105 scenarier i den faktiske spillmotoren, 12 plasserings-/ressursscenarier og interaksjonstester for zoom, lagring, kartklikk ved 50/160 %, poengtavlefjerning og meldingen til nettsiden. Kampreferansene er fanget fra originalen, med kontroll av at eldre referanser ikke endres når flere tilfeller legges til. Testene kjøres også på GitHub. Nettlesertestene bruker Chrome/Playwright fordi Browser-pluginen ikke er tilgjengelig, og omfatter 1440 × 1000 og 390 × 844.

**Neste sunne utviklingssteg:**

1. Skill ut UI/hendelsesbehandling og byggemenyer, der mange gamle overstyringer fortsatt finnes. Behold testene for faktiske klikk, kostnader og koordinater som krav.
2. Samle lagring og ressursendringer i én tjeneste. Felles ressursnavn og tydelige svar fra serverinnsending vil forhindre flere feil av samme type som forskningskontrollen.
3. Profilér store bølger og samle oppdateringskostnader før det tilføyes mange nye enheter. Mobil layout i portrett er fortsatt en egen forbedringsoppgave.
4. Deretter er gjentatt bygging med Shift, tydelige tastatursnarveier, enkel pause og bedre bølgeinformasjon nyttige QoL-tiltak. Nye fiender bør ha tydelige roller og beskrives med data oppå de nye kampgrensesnittene.

Nedenfor følger den opprinnelige v91-gjennomgangen som historikk.

## Vurdering

Spillet har mange ferdige systemer: fire karttemaer, fiendetyper, bølger, bygging, økonomi, forskning, følgesvenner, progresjon, prestasjoner og poengtavle. Det er en innholdsrik spillbar prototype. Den største tekniske utfordringen er at mye funksjonalitet fortsatt ligger i én HTML-fil på omtrent 27 700 linjer, bygget opp av historiske lag som overstyrer hverandre. Dette gjør det vanskelig å se hvilken funksjon spillet faktisk bruker.

Denne gjennomgangen retter den konkrete navigasjonsfeilen og etablerer tester av både ruteren og den virkelige spillmotoren. Den innebærer ikke en full gjennomgang av balanse, alle oppgraderinger eller alle sene bølger.

## Hovedårsaken til at fiendene satt fast

`moveEnemyTowardV85`, brukt av raiders, rotter, brutes og packleaders, sjekket om `moveEnemyPlanned` fantes. Planleggeren var imidlertid definert inne i en annen funksjons lokale virkeområde. Sjekken feilet stille, og fiendene brukte i stedet direkte bevegelse mot målet. Dermed hadde forbedringer av den eksterne ruteren liten effekt på disse fiendene.

Nettlesertesten gjenskapte at fiender gikk rett inn i terreng og ble stående i 300 simulerte sekunder uten å skade byen. Isolerte rutetester kunne ikke oppdage den manglende koblingen.

## Andre påviste feil som er rettet

- Statisk terreng og bygde hindringer var blandet i samme blokkeringsrutenett. Bygg behandles nå som levende objekter, og vennlige enheter kan passere porter.
- Den nye ruteren hadde slått av gammel hindringsbekjempelse uten å erstatte den. En fiende finner nå en gangbar omvei først. Hvis bygg stenger alle veier, velger den et faktisk stengende bygg langs en terrenggyldig rute, går i nærkamp og fortsetter mot sitt opprinnelige mål etter ødeleggelsen.
- Ødeleggelse av bygg forsøkte også å kalle en utilgjengelig lokal funksjon. Den felles runtime-koblingen oppdaterer nå kartet og forkaster gamle ruter.
- Ruten kunne stoppe før angrepsavstand og falle tilbake til et felt mot byen uavhengig av valgt mål. Ruteren følger nå målet helt frem til riktig grense.
- Et mål ble tidligere avvist dersom det ikke var forbundet med byen, selv når fienden kunne nå det fra sin egen posisjon. Dette rammet blant annet jakt på ridderen.
- Store hus brukte en dekorativ radius som kunne gjøre nærkamp fysisk umulig. Ruting og angrepsavstand bruker nå samme bygningsfotavtrykk.
- Romslig toleranse rundt veipunkter kuttet svinger inn i hindringer. Veipunkter nås nå presist, med begrenset bevegelse per tidssteg.
- Punktprøver langs en rute kunne overse en liten kollisjon mot et hjørne. Produksjonskoden kontrollerer nå avstanden mellom hele bevegelsesstrekningen og blokkerte ruter geometrisk.
- Kollisjonsmotoren delte alle diagonale bevegelser opp i to akser. Den prøver nå den klare diagonalen før eventuell glidning langs en vegg.
- Ulik kollisjonsklaring og en eldre gjenopprettingsrutine kunne motarbeide ruteren. De relevante kodestiene bruker nå samme radius og unngår den gamle sidelengs overstyringen.
- Stillstand brukes ikke lenger som grunn til å teleportere en fiende gjennom intakte hindringer. Lokal korrigering er forbeholdt faktisk overlapp.

## Bevarte prioriteringer

| Fiende | Målregel |
| --- | --- |
| Raider | Byen |
| Ulv | Levende ridder, ellers byen |
| Brute | Nærmeste kvalifiserte mål |
| Packleader/splitter | Nærmeste kvalifiserte mål |
| Rotte | Eksisterende tilfeldig målvalg og varighet |
| Avstandsfiender og artilleri | Eksisterende regler for mål, sikt og avstand |

Ruteren velger vei til et allerede valgt mål. Et midlertidig gjennombrudd i et stengende bygg endrer ikke fiendetypens overordnede målregel.

## Testbevis

- **29 rutetester:** fullført ankomst, U-formede hindringer, radier fra 8 til 31, små og store tidssteg, bevegelig spiller, retrett, store hus, nye bygg, ødeleggelse, porter, flere lag med murer, ny spilltilstand og presise hjørnekollisjoner. Testene kontrollerer også at enheten ikke går inn i hindringer eller overskrider bevegelsesbudsjettet.
- **105 scenarier i den virkelige spillmotoren:** 96 ankomster og faktiske angrep på byen, fra åtte startpunkter på tre genererte kart for hvert av de fire temaene; i tillegg mur-gjennombrudd, portkollisjon, fem målprioriteringer, husangrep og gjennombrudd via hele spillets oppdateringssløyfe.
- De 96 kartankomstene ble fullført innen 41,8 simulerte sekunder i testsettet.
- Oppstart, kartvalg, bygjennomgang, bølgeforhåndsvisning og bølgestart testes i Chrome med tastatur. Skjermbilder kontrolleres i 1440 × 1000 og 390 × 844.
- Ingen JavaScript-feil i de fullførte kart- og AI-kjøringene. Syntaks og alle seks scriptreferanser kontrolleres separat.
- Den tidligere publiserte ruteren feilet åtte av de første 23 nye rutetestene. Den tidligere runtime-koblingen feilet 63 av 104 spillscenarier før rettelsen.

Testene bruker deterministisk tilfeldighet og simulert tid. De er ikke et bevis på at alle mulige kart eller byggkombinasjoner er feilfrie. Langtidsspill, alle sjefstyper og ytelse ved svært store bølger trenger egne kontroller.

## Vedlikehold og publisering

Navigasjon er samlet i `scripts/tower-defense-pathing.js`, med felles geometri i `scripts/navigation-geometry.js`. Tester, kodeoversikt og publiseringsrutine er dokumentert i README. `AGENTS.md` bevarer ønsket om å publisere ferdige endringer til GitHub.

`scripts/publish.ps1` kontrollerer tester og syntaks, henter siste nettsideversjon, nekter å overskrive nyere spillendringer uten gjennomgang, kopierer spillfilene og publiserer dem til `main`. GitHub Actions kjører også rutetestene og nettlesertestene. Pages-deploy må bekreftes etter publisering.

Ved oppstart av gjennomgangen var spillets HTML på GitHub én integrasjonslinje nyere enn den lokale filen: innsending til nettsidens felles poengtavle. Denne endringen er bevart. Andre endringer på resten av nettsiden holdes utenfor spillrettelsen.

## Viktigste gjenstående arbeid

1. **Flytt fiendeoppførsel og målvalg ut av de historiske funksjonslagene.** Dette er neste naturlige opprydding. Behold én eksplisitt kobling til navigasjon, kollisjon og skadebehandling.
2. **Reduser den store HTML-filen og døde versjonslag gradvis.** Flytt ett system om gangen med regresjonstester. En total omskriving samtidig med feilretting ville økt risikoen vesentlig.
3. **Bedre mobilvisning i portrett.** Visuell kontroll viser at canvaset blir strukket og tekst trang. Dette er en eksisterende layoutsvakhet og er ikke endret i navigasjonsrettelsen.
4. **Mål ytelsen i sene bølger.** Kart og forbindelser gjenbrukes nå, men mange samtidige fiender, bygg og skudd bør profileres før større innholdsutvidelser.
5. **Spilltest balansen etter rettelsen.** Når fiendene faktisk kommer frem, kan eldre bølger oppleves vanskeligere. Skade, helse og målprioriteringer er ikke generelt rebalansert her.
