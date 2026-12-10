# Statusrapport – Tower Defense, 10. desember 2026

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
