# Fullgass 3000

Lokalt arkaderacing for 1–2 spillere, med 2–8 biler totalt. Resten kjøres av CPU.

## Spill

Åpne `racingspill/` via en statisk HTTP-server. Menyene går stegvis gjennom **deltakere → bane → bil → løp**. Ved to spillere bygger P1 og P2 hver sin bil, etter hverandre. Velg nøyaktig **tre poeng** per spillerbil. CPU-nivå velges under «Hvem er med?» og lagres sammen med resten av oppsettet: Lett, Normal eller Vanskelig. Valget er deaktivert når alle bilene har menneskelige førere. Alle poengene kan brukes på én ferdighet. Null poeng gir en fungerende grunnverdi.

Bilene gasser automatisk. P1: A/D, eller også venstre/høyre piltast i énspillermodus. P2: venstre/høyre piltast. Berøringsknappene under banen støtter flere samtidige fingre, pointer capture og pointer cancellation. Mellomrom eller Escape pauser. Spillet pauser også ved tapt fokus, skjult nettleserfane eller inaktiv fane på hovedsiden.

Oppsettvalg vises bare før løpet. Under banen ligger bare styrepilene og spillerstatus. Lyd og nytt oppsett ligger i pausemenyen, fullskjerm ved siden av pauseknappen.

Sirkelen, Åttetallet (fysisk kryss uten bro) og Krøllbanen har barrierer. Bilene kan dytte og rotere hverandre. Ingen bil flyttes automatisk tilbake til banen etter krasj, feil kjøreretning eller stillstand. Spillerne svinger seg ut av situasjonen selv. CPU-biler som står fast forsøker å styre seg løs med de samme kreftene. Ingen skade/eliminering.

CPU-bilene trekker ett av alle ti mulige trepoengsoppsett på nytt ved hvert løp. Førere med ulike ferdighetsnivåer blandes og plasseres tilfeldig i startfeltet. Også på Vanskelig er det tydelig forskjell mellom førerne, med individuelle reaksjonstider, gasspådrag, sporskifter og styrefeil. Vanskelig øker tempoet og gjør reaksjonene raskere. Bilverdier, grep og kollisjonsregler er like for mennesker og CPU; databilene får ingen motor- eller grepbonus. Simuleringen kan få en injisert tilfeldig generator for reproduserbare tester.

Veggtreff reflekterer bare farten inn mot barrieren. Farten langs barrieren bevares, også gjennom flere kollisjonspass i samme steg, slik at bilen glir langs kanten. Bil-mot-bil-kollisjonene beholder sin eksisterende respons.

## Arkitektur

- `config.mjs`: poengbudsjett, bilverdier og validering av lagrede innstillinger.
- `tracks.mjs`: banenes midtlinje, veibredde, lokalt rutesøk og globale veikanter.
- `simulation.mjs`: fast fysikksteg på 120 Hz, kollisjoner, samme gass/fysikk for CPU og spiller, fremdrift og målgang. Kan kjøres uten nettleser.
- `renderer.mjs`: Canvas 2D, mellomlagret banetegning, biler, begrensede spor og partikler. Ingen eksterne grafikk- eller spillbiblioteker.
- `input.mjs`: tastatur og uavhengige pointer-ID-er for begge spillere.
- `app.mjs`: DOM-menyer, løpsforløp, lyd, lokal lagring og integrasjon med hovedsiden.
- `embed.mjs`: automatisk iframe-høyde og pause ved bytte av hovedsidens fane.
- `../shared/game-fullscreen.mjs`: eksisterende felles fullskjermhjelper.

Løpet bruker sekvensielle kvart-rundeporter og et lokalt søk langs riktig gren av banen. Dermed bytter ikke bilen fremdriftsgren i åttetallskrysset. Bilkollisjoner og asfaltgrenser bruker globale koordinater slik at krysset er fysisk åpent.

Etter at første bil er i mål fortsetter løpet til alle fullfører, eller inntil 60 sekunder. Dersom alle menneskespillerne er ferdige, kan resultatlisten åpnes etter 8 sekunder. Ikke fullførte biler rangeres etter fremdrift, uten oppdiktede sluttider.

## Verifisering

Kjør `node racingspill/simulation.test.mjs` og `node racingspill/input.test.mjs` fra reporoten, eller `node --test racingspill/*.test.mjs` i et miljø som tillater egne testprosesser. Tester dekker trepoengsregelen, ekstreme biloppsett, alle startfelt, åttetallskrysset, kollisjoner, separate spillerkontroller, fire samtidige pekere, løft og kansellering av fingre, pause, rundetelling glidende veggtreff, vedvarende fart langs kanten, vanskelighetsgrader og førerspredning også på Vanskelig, og CPU-løp på samtlige baner.

GitHub Pages kan servere filene direkte. Ingen byggesteg, backend, konto eller tredjepartsnedlastinger kreves. Bare innstillinger og lydvalg lagres lokalt i nettleseren.
