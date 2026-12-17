# Sandspill 1000

Mark (17. desember 2026): Tyngdekraft behandles hvert steg før søk etter jord, slik at jord/planter ved siden av en mark ikke holder den svevende. Mark faller to celler per steg, stopper ved første materiale og kan gå inn i vann, jord og gjørme. Disse tre materialene opprettholder livet; ellers tørker mark ut etter fire sekunder. Sterk varme, ild og lava dreper straks. Åpen bunn slipper mark ut. Uttørking lagres og valideres, med støtte for eldre lagringer uten feltet. Fuktig jord gir et avkom etter omtrent 80 sekunder under sammenhengende gode forhold; planter over kan korte dette til omtrent 53 sekunder. Vann alene gir ingen avkom. Bestanden er fortsatt begrenset til 32. Fire målrettede tester dekker fall, underlag/varme, langsom formering og lagring; eksisterende formerings-/lagringstester er også kjørt.

## Små lekesett og åpne byggemål (desember 2026)

Spillet åpner nå på en blank tegneflate og har to valg: **Tom verden** og **Små lekesett**. Tom verden starter et tomt lerret og kan angres. Velgeren samler seks lekesett uten oppgaver og fire med oppgaver. Alle kan endres og lekes videre i; oppgavesettene starter på pause. Den gamle knappen for ny verden og hintknappene er fjernet.

De fire målene er Bekken til dammen, Grus til værs, Skatten i saltvannet og Ditt eget regnvær. TNT-settet inneholder bare mål-koppen og gulvet; saltsettet bare saltvann og gulv; regnsettet bare gulv. Spilleren bygger alt utstyr selv. Grus teller bare når det har fått en TNT-impuls og er i koppen. Salt teller ved faktisk fordamping av saltvann, og takregn teller kondensering under et tegnet tak. Nye tellinger og grusets opphav følger lagring, angre og bevegelse. Gamle lagringer uten disse feltene støttes.

De enkle fyll/slipp/tenn-oppgavene, grusfilteret og den lett løste sandtak-oppgaven er tatt ut av utvalget. Den lille hagen og Øybyggeren er tatt ut som overlapp med De hengende hagene og Vulkanøya; lagrede materialer i tidligere verdener beholdes. Hagene har nå mark. Kanonverkstedet har en ferdig lekekanon for fri eksperimentering; dette er eget lekesett, ikke TNT-oppgaven. Stans det store vannet har et stort hevet vannkar med en bred lekkasje mot en åpen dal der spilleren kan bygge sin egen demning.

Trykkbølgens retning beholder nå forflytningen fra bølgens opphav fremfor å normaliseres ved hvert rutenettsteg. Dette fjerner en skjevhet i skrå skudd uten å endre skjerming eller materialmasse.

Lokal kontroll: alle fire byggemål løst med tre tilfeldighetsfrø, seks tester av startinnhold/progresjon/lagring/lekkasje, fire relevante TNT-/kollisjons-/lagringstester samt resettester av endrede lekesett. Nettleserkontroll av meny, tom verden, den bare mål-koppen, fullskjerm, vannlekkasjen og faktisk avfyring i Kanonverkstedet. Ingen ny kontrollrunde på produksjon etter publisering.

## Vulkan, trykk, TNT, salt og mark (desember 2026)

Væskebrønner fyller nå også over egen høyde. Når utløpet er neddykket, finner pumpen den sammenhengende væskeregionen og fyller de laveste tilgjengelige luftcellene langs overflaten. Vegger og andre materialer overskrives aldri. Tilkoblede pumper deler ett søk og beholder hver sin strømningsmengde. Sand og gass bruker fortsatt sine vanlige utløp. Vulkanøya har tre lavabrønner dypt i et hulrom med en åpen skorstein. Magma stiger til krateret og renner over kanten.

`blast.mjs` gir TNT en avgrenset trykkbølge som følger åpne veier og stoppes av Vegg. Sammenhengende ladningsceller behandles samlet. Mengde og materialenes relative spillmasse påvirker impuls; grus har større masse enn sand. Korn får bevegelsesmengde, tyngde, luftmotstand og kollisjon gjennom oppdelte bevegelsessteg. Ingen virkelige eksplosivmengder, energier eller ballistiske måleenheter brukes. Flyttefeltene lagres med verdenen, og eldre lagringer støttes.

Salt løser seg i vann, smelter is til saltvann, gir en høyere fordampingsterskel og blir igjen når vann fordamper. Effektene er forsterket og modellen bruker ikke grader Celsius. Saltvann har egen farge. Kilder om kokepunkt/frysepunkt og krystallisering ligger i spillets hjelp (APS og ACS). Sand blir fortsatt ikke til glass.

`worms.mjs` eier inntil 32 mark som tegnes over materialrutene. Ett trykk gir én mark; dra gir avstand mellom dem. De beveger seg mot fuktig, planterik jord og formerer seg langsomt i gode leveområder. Mark lagres, kan angres og fjernes med viskelær. Detaljer og reaksjonstips ligger i hjelpen.

Målrettet lokal kontroll: nye tester i `eruption.test.mjs` dekker stigende væsker, separate pumpebudsjetter, utbrudd, TNT-antennelse, mengde/masse, skjerming, kanalstyring, kollisjoner, salt, mark og lagring. Eksisterende brønn-/verdenstester og utvalgte bevegelses-/plante-/lagringstester er kjørt. Lokal nettleserkontroll av materialvalg, vulkan, hjelp og fullskjerm. Ingen kontrollrunde på den publiserte siden.

Et selvstendig sandlaboratorium for mus, penn og berøring. Åpnes via `../#sandspill` eller direkte i denne mappen. Ingen eksterne pakker, API-er eller nedlastede bilde-/lydfiler. Emoji gjengis av enheten. Egen implementasjon inspirert av falling sand-sjangeren; ingen Sandspiel-kode eller grafikk er brukt.

## Modell

Canvas 2D viser et fast rutenett på 240 × 160. En JavaScript-simulering håndterer materialene uten spillmotor: hvert rutenettpunkt er én materialcelle. Simuleringen kjører 30 faste steg per sekund, høyst tre steg per bilde. Vekslende gjennomløpsretning og markering av flyttede celler begrenser retningsskjevhet og dobbel bevegelse. Dette er en pedagogisk forenkling, ikke en kvantitativ fysikkmodell.

`engine.mjs` eier materialer, bevegelse, reaksjoner, utfordringer og lagringsformat. `app.mjs` eier tegning, inndata og menyer. `embed.mjs` håndterer høydetilpasning og pause når foreldresiden bytter fane. Lagring bruker én lokalStorage-plass med versjonsnummer og validering. Inntil seks strøk/verdenbytter kan angres. Nye verdener krever et ekstra knappetrykk og kan angres. Nettleseren kan blokkere lokal lagring; dette vises som en melding.

## Kontroller

Velg materiale, tegn med mus/finger/penn. Hold for å helle. Pause stopper materialbevegelsen; tegning fungerer fortsatt. Ett steg avanserer simuleringen én gang. Tastatur på tegneflaten: piltaster flytter penselen, mellomrom tegner. Escape avslutter stor visning. Stor visning fyller spillvinduet; lenken på hovedsiden kan åpne spillet uten hovedsidens ramme.

## Kontroll

`node --test --test-isolation=none sandspill/engine.test.mjs`

Nettleserkontroll: berøring, tegnestrøk, fullført hageutfordring, lagre/åpne med identisk bilde, dialog, stor visning, hovedsidens fane og skjermbredder 390/768/1024/1366. Kontrollert med Edge/Chromium; fysisk iPad/Safari er ikke testet.

## Utvidelse 2

Lava, olje, brennbar lett gass, vind, røyk, gnister og fast vegg. Stein faller. Oppdatert plantevekst gjennom vann og eget stigende varmefelt. Lagring fra første versjon støttes; tidligere stein vil falle. Felt for varme og vind lagres sammen med materialer.

Alle åtte utfordringer har automatiserte løsningsforløp testet med tre tilfeldighetsfrø. Nettlesertest gjennomført via CUA på lokal server: varme-, gass-, vind- og oljeoppgaven ga seiersmelding. Kontrollert 390 og 1024 piksler, lagre/åpne og visuell flamme/røyk-kontroll. Fysisk nettbrett er ikke testet.

## Utvidelse 3

Fire redigerbare verdener: vulkan, hage, elv/demning og is/varme. Verdensvalg og utfordringer åpnes i dialoger. Materialforklaringer ligger i hjelpen; tips til hver verden åpnes separat. Verdensnavn og tips beholdes ved lagring og angre.

Plantevekst: én aktiv vekstspiss per gren, maksimalt ett nytt segment omtrent hvert 1,5 sekund; fire vannceller brukes per nytt segment. Nyvekst behandles ikke på nytt samme steg. Hver spiss har et begrenset vekstbudsjett. Damp sprer seg sideveis og slipper ut ved øvre og sidekant. Fast bunn er standard, åpen bunn kan velges i hjelp og lagres.

Lava: to kontaktende vannceller per størknet lavacelle i spillmodellen. Begge vanncellene blir damp. Delvis nedkjøling følger lavaen hvis den flytter seg. Dette er en spillbalanse, ikke et universelt masse- eller volumforhold for virkelig lava.

Kontrollert: 15 reaksjons-/utfordringstester og fire verdenstester; mobiloppsett, verdensvalg, tips, hjelp, bunnvalg og lagring i nettleser.

## Utvidelse 4

Sammenhengende planter deler vann fra hele kroppen og nærliggende våt jord. Opptak kan samles over flere steg; fire vanndråper brukes per ny del. Én vekstoperasjon per koloni hvert 24. steg gir små kvister innen en kjegleform, opptil 34 celler høyde / 160 celler per sammenhengende koloni. Plantesaft lagres og valideres bakoverkompatibelt.

Fordamping beholder ca. 85 % som damp, resten går ut av modellen. Damp kondenserer ved øvre kant og kalde tak. Gjentatte vannsykluser taper derfor vann. Ild nær vann blir røyk, ikke ny vanndamp fra selve ilden. Grus tar opp og slipper videre vann i små porer; våt jord blir gjørme som kan tørke. Varmt grus kan smelte, og vått grus kan langsomt slipes til sand. Varm olje kan bli gass; antent gass skaper et vindpuff. Alle reaksjoner er forenklede spillregler. Vulkanen har en åpen strøm mot havet og ingen skjult, utilgjengelig magmablokk.

## Tre oppdagelsesoppgaver

Regn i rommet, Gjennom gruset og Fra vått til tørt. Måltekstene røper ikke verktøyet som trengs. Hint kommer i tre trinn og åpnes bare ved klikk. Seier baseres på registrert regndannelse, fuktighet i nedre gruslag og både dannet og tørket gjørme. Måltall og reaksjonsstatistikk lagres og kan angres. Vått grus tegnes blåere. Direkte ild eller lava kan tørke gjørme. Alle oppgaver er løst i simulering med tre tilfeldighetsfrø. Grusoppgaven er også fullført gjennom nettleserkontrollene.

Varmeledning (v6): vegger leder varme lag for lag i fire retninger; større tykkelse gir tregere oppvarming. Luft transporterer varme oppover, mens faste stoffer og væsker lagrer og utveksler varme. Tre og jord isolerer mer. Varme vegger får en svak varm fargetone. Varmefeltet er en spillmodell, ikke grader Celsius. Eksisterende lagringer bruker allerede varmefeltet og trenger ingen migrering. Alle fordampingsveier beholder omtrent 85 % som damp.

## Fullskjerm, frø og brensel (v7)

Fullskjermknappen bruker shared/game-fullscreen.mjs og nettleserens Fullscreen API med navigationUI hide. Begge innbyggingsrammer gir fullscreen-tillatelse. Native fullscreenchange gir korrekt retur ved avslutning. Spilleflaten tilpasses ledig plass med samme sideforhold og korrekte tegnekoordinater; meny og tegneverktøy ligger utenfor lerretet. Der API-et ikke støttes brukes stor visning med forklaring. Native fullskjerm og retur er kontrollert både direkte og innebygd i hovedsiden. Fysisk Android/iPad er ikke testet.

Frøknappen åpner fire valg: bregne, tre, rose og solsikke. Ett trykk planter ett frø; trekk gir minst 12 modellpiksler mellom frøene. Jord og vann kreves for spiring, og hele plantekroppen tar opp vann. Hver ny celle forbruker fire vanndråper; plantene har egne røtter og blander ikke art eller vekstform når de møtes. Bregnen beholder langsom fri kvistvekst; de nye artene bruker avgrensede silhuetter med stamme, blader, kronblad og blomstersentrum. Voksenhøyder: tre 34, rose 18 og solsikke 29 celler. Utvikling hvert 12. steg for de nye artene (én celle om gangen); bregne hvert 24. steg. Ingen vekst uten nok vann. Identitet, plantedeler, røtter og frøvalg inngår i lagring og angre. Gamle lagringer uten feltene får bregne/standardverdier.

Lavaens varmekilde er redusert fra 650 til 260 spillenheter. Olje avgir gass ved varmefelt 24–100, antennes automatisk over 110 eller ved flammer/kontakt med brennende olje. Brennende olje er en egen flytende tilstand med 600–900 steg drivstoff (20–30 sekunder ved 30 steg/s), svakere varmekilde på 90 og jevn flammetilførsel ved åpen overflate. Vann kan slukke den, og drivstoffet tar slutt. Verdiene er spillregler, ikke temperaturer eller naturkonstanter.

Kontroll: 49 beståtte tester for begge spill, inkludert artsforskjeller, voksenform, vanning, gamle/nye lagringer, brennstoff, gassdannelse og lavakjøling. De elleve utfordringene og alle ti kulebanene består fortsatt.

## Materialbrønner (v8)

En synlig Brønn-knapp åpner syv materialvalg: sand, vann, grus, jord, lava, olje og gass. Trykk plasserer én fast kilde; trekk plasserer flere med mellomrom. Den separate kildelisten påvirkes ikke av partikkelbevegelse, varme eller tyngdekraft. Hver fjerde simuleringsoppdatering forsøkes tre utslipp ved munningen. Kun tomme celler fylles; et blokkert utløp stopper naturlig, uten å slette vegger eller lage ventende partikkelkøer. Gass slippes over brønnen og stiger. Andre materialer slippes under. Partiklene bruker ellers den vanlige fysikken og reaksjonene.

Maks 24 kilder, én kilde innen syv celler (ny plassering der endrer materialet). Viskelæret fjerner kilder. Pause, angre, verdensbytte og lagring inkluderer kildene; gamle lagringer får tom kildeliste. Brønnens valgt materiale lagres også. sources.mjs isolerer kildeplassering, utslipp og validering fra resten av motoren. Valget bygger på den vanlige faste spout-modellen i sjangeren, se https://people.ece.cornell.edu/land/courses/ece5760/FinalProjects/f2010/ss868/ss868/index.html . Ingen ny motor eller eksterne avhengigheter.

Nettleserkontroll: vann og sand er plassert, slettet/angret og lagret/gjenåpnet. Testene dekker blokkert/åpent utløp, gassretning, normal flytting, kildetak, gamle lagringer, og vann som kjøler lava når strømmen når fram.

## Brønnoppgaver, verdener og større trær (v9)

Bekken til dammen og Sanden i beholderen starter med faste kilder. Målet er henholdsvis 100 vannceller i dammen og 80 sandceller i beholderen. Et stiplet målområde viser hvor materialet skal samles. Oppgavene har tre hintnivåer: observasjon først, egenskaper deretter, og et konkret forslag bare ved videre forespørsel. Hinttelling nullstilles ved ny oppgave og gjenåpning. Måloppnåelse beholder leken, viser grønn oppgaveboks og stjerne ved målet og annonserer seiersmeldingen. Ingen ekstra modal stopper leken.

Tre nye verdener: Regnfabrikken (varme gjennom karbunn, fordamping og regn under tak), De hengende hagene (fosser, jord/gjørme, grus og ulike planter), Øybyggeren (lava/vann gir grus som bygger seg opp i et hav). Eksisterende verdener er oppdatert med påfyll til vulkan/hav, vannet blomsterbed og stort tre, et vedvarende lite utløp i demningen, og oljelampe ved isen. Alle verdener er redigerbare.

Trær vokser til 60 celler i høyden og opptil 43 i bredden, mot 34 × 21 før. Tre overlappende kroner, tykkere nedre stamme og lange greiner gir en mer organisk form. Kronen vokser fra midten og utover. Trevekst skjer én celle per sjette simuleringssteg og bruker fortsatt fire vanndråper per celle; andre arter beholder sine intervaller. Maks 1 100 celler per tre, og den ferdige formen har 927. Eksisterende lagringsfelter brukes fortsatt.

Avgrenset lokal kontroll: de to oppgavene løst med tre tilfeldighetsfrø, redigering/gjenoppbygging av alle syv verdener, dokumenterte automatiske reaksjoner i de nye verdenene og voksenform for plantene. Bekken til dammen er også løst gjennom vanlig tegning i lokal nettleser, med første hint og seiersmarkering kontrollert. Ingen ekstra kontrollrunde av den offentlige siden etter publisering.
