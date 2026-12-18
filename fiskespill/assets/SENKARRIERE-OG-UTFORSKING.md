# Senkarriere og utforsking – 18. desember 2026

Spillets neste steg bør gi grunner til å dra ut, komme hjem og sette spor i bygda. Flere varige prisbonuser ville gjøre overskuddspengene til enda flere overskuddspenger. Derfor er denne rundens langsiktige oppgraderinger bygdeprosjekter med feltarbeid og synlige resultater.

## Dette er lagt inn

Bygdeprosjekter åpner fra dag 25 og fiskernivå 8. Oversikten finnes under Meny; bidrag og fiskedonasjoner gjøres hos restaurantverkstedet, under fanen Bygdeprosjekter. Man kan bidra med inntil 10 000 kr om gangen eller finansiere resten av et trinn. Dette er frivillige mål etter de vanlige oppgraderingene.

| Prosjekt | Tre trinn, kr | Arbeid i tillegg til penger | Resultat |
|---|---:|---|---|
| Fjordatlaset | 25 000 / 65 000 / 140 000 | Besøk 2/4/5 landemerker, oppdag 8/14/20 arter og doner 4/8/12 ulike arter. Senere trinn krever også saltvannsfisk og en mer krevende art. | Et kartstativ og voksende artsarkiv ved verkstedet; hedersmerker. |
| Kystfyret | 40 000 / 100 000 / 220 000 | Finn Kystodden og besøk Ytterleden med båt på 1/4/10 forskjellige dager. | Et slitent fyr får lys, ny linse og ferdig utsmykning. |
| Bygdegildet | 30 000 / 90 000 / 190 000 | Etter finansiering: tre ulike gode kvelder per trinn, minst 8/20/50 serverte, 60/70/80 matpoeng og ingen avvist eller uten mat. Vis også variasjon i rettene. | Vimpler og utsmykning på restauranten; hedersmerker. |

Samlet pris er **900 000 kr**. Prosjektene gir ingen nye pris-, fangst-, XP- eller ryktemultiplikatorer. Gildekvelder bruker den vanlige bordsetningen; de legger ikke til ekstra gjester eller serveringsrunder. Donert fisk forsvinner faktisk fra bag/tank og kan ikke selges en gang til. Bare én fisk av hver art behøves i atlaset.

Fem landemerker er lagt inn: Sivvika, Gamlefossen, Fjellvarden, Kystodden og Ytterleden. De oppdages ved besøk og lagres med karrieren. Kartets tåke beholdes; spørsmålstegn dukker opp innenfor utforsket område, og besøkte steder får navn. Besøk før prosjektstart teller. Hedersmerker vises også på startsiden og i dagens oppsummering.

## Hva simulatoren viser

Verktøy: `tests/analyze-legacy.cjs`. Råresultater: `assets/BALANCE-LEGACY-V7.json`.

Testen kjørte seks par karrierer, hvert par med samme tilfeldighetsfrø: tre med vanlig tempo og tre med effektiv spilling, over 75 dager. Den bruker det faktiske fisket, kundene og kjøpssystemet. Prosjektstrategien kjøpte først alt vanlig utstyr og agn, beholdt minst 20 000 kr eller tre kvelders omsetning i reserve, og bidro deretter med 10 000 kr per dag.

| Median etter 75 dager | Vanlig tempo | Effektiv spilling |
|---|---:|---:|
| Vanlige kjøp, med og uten prosjekter | 47 | 47 |
| Kveldsinntekt, med og uten prosjekter | 12 402 kr | 22 487 kr |
| Bidratt til prosjekter | 95 000 kr | 185 000 kr |
| Oppsparte penger uten prosjekter | 224 713 kr | 588 355 kr |
| Oppsparte penger med prosjekter | 129 713 kr | 403 355 kr |
| Forskjell i fangst, inntekt og rykte i hvert par | 0 | 0 |

Bidragene startet dag 59–68 ved vanlig tempo og dag 49–57 ved effektiv spilling. Tidlig progresjon og vanlige kjøp var uendret med denne sparestrategien. Spilleren kan selv velge å bidra tidligere etter opplåsingen, og vil da utsette andre kjøp.

**Begrensning:** Simulatoren gjentar sine vanlige fiskeplasser. Den later ikke som den har funnet alle landemerker eller donert manglende arter. Derfor stopper enkelte prosjekttrinn på feltarbeid selv om karrieren har penger. Testen viser kontantbruk og fravær av økonomisk tilbakekobling, ikke at hele innholdet er spilltestet eller at sluttiden er fastslått. Nye båtturer og donasjoner kan koste fangsttid og salgbare fisk.

Med de observerte sluttinntektene tilsvarer første prosjekttrinn omtrent 1–3 kvelders omsetning. De dyreste trinnene tilsvarer omtrent 6–18 kvelder. Hele prisen på 900 000 kr tilsvarer omtrent 40–73 slike kvelder før eksisterende sparepenger; dette er en regneøvelse med fast inntekt, ikke en prognose for ferdige prosjekter.

Funksjonstestene sjekker blant annet fullføring av alle ni trinn, nøyaktig pengebruk, lagring, butikkgrenser, faktiske fiskedonasjoner, ulike besøksdager og at premier ikke gir mer penger eller XP. Nye menyer og verdensmarkører er kontrollert med programbaserte tester; de har ikke fått en ny visuell nettlesertest her.

## Krydder jeg anbefaler videre – forslag, ikke implementert

### 1. Dagens spor: én grunn til å velge en annen rute

La Astrid, Ivar eller skogsvandreren komme med ett kort, stedsbestemt tips: «Det vaka ved den gamle stokken i morges.» Et lite område får et tydelig naturtegn, for eksempel flytende løv, fugler eller urolige småfisk. Spilleren kan ta en omvei eller fortsette med planen sin.

Tipset bør først og fremst påvirke **hvilken art som søker mot agnet**, ikke gi høyere kvalitet eller større fisk. Start med én mulighet per dag, maksimalt tre relevante kast og ingen stabling. Behold krav til agn, dybde og utstyr. Mål i simulatoren om omveien blir et obligatorisk inntektsvalg; da er fordelen for stor.

### 2. En øymagiker som tilbyr et valg med en bakside

Dette passer som et lite innslag av bygdeeventyr. Båten trengs for å nå øya, og turen bruker en merkbar del av dagen. Magikeren har korte replikker og tilbyr én av to effekter for de neste tre kastene:

- **Strømblikk:** Se skjulesteder og strømkant tydeligere. Det er informasjon, ikke en råvarebonus.
- **Stille agn:** Fisk skremmes mindre av bevegelse, men agnet trekkes saktere inn. Nyttig ved en sky stim, risikabelt sent på dagen.

Bare én effekt kan være aktiv. Ingen garantert fisk, ingen varig kvalitetsøkning og ingen automatisk hjemreise. Magikeren kan etter hvert få en liten historie knyttet til fyret. Før implementering bør øya plasseres slik at turen er et reelt alternativ til fjellvann, ikke bare ekstra ventetid på sjøen.

### 3. Små historier som samles gjennom handling

Tre–fem korte fortellinger kan knyttes til en forlatt rasteplass, et gammelt naust og en gjengrodd brygge. Et funn gir et spor til neste sted. En bestemt fisk eller rett kan være løsningen, men bør ikke kreve en ekstremt sjelden vekt. Premien kan være et bilde til restauranten, båtfarge, nytt skiltmotiv eller en replikk fra en innbygger. Bruk eksisterende dagbok og kart; unngå enda en valuta og enda et oppdragsvindu.

### 4. Fiskeplasser med lesbare forskjeller

Bygg videre på siv, stokker og strømvirvler: morgen ved sivet, sky fisk i klart vann, stim som trekker langs en dybdekant. Vær og tidspunkt kan endre plassering og atferd uten å øke samlet fiskemengde. La spilleren lære tegnene i verdenen. Det gir dybde til eksisterende kasting og agnvalg.

### 5. Et personlig avtrykk i landsbyen

Senere overskudd kan kjøpe båtlakk, restaurantens farger, benker, en liten hage og en samling fangstportretter. Gi hvert kjøp en konkret forhåndsvisning og plass i verdenen. Disse fungerer best som tillegg til prosjektenes utfordringer, ikke som eneste langsiktige mål.

**Prioritet:** Begynn med dagens spor og to tydelige naturhendelser. Test om de faktisk endrer rutevalg og agnbruk uten å øke dagsinntekten vesentlig. Deretter ville jeg bygd magikerøya som én liten, ferdig opplevelse. Flere tilfeldige samleobjekter over hele kartet bør komme senere; de gjør lett verdenen travel uten at valgene blir bedre.
