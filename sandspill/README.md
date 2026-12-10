# Sandspill 1000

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
