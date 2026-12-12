# Heltenes reise

Et fullstendig, turbasert samarbeidseventyr for 1–5 spillere på én skjerm. Kapittel 1: Trollkongens tyveri. Vanlig HTML, CSS og JavaScript; ingen eksterne kjøretidsbiblioteker, kontoer, nettjenester eller betalte API-er.

Åpne `index.html`, eller server mappen med en statisk webserver. På nettstedet ligger spillet under `heltenes-reise/`, med en gullfarget lenke i spillmenyen. Anbefalt på mobil: åpne spillet i eget vindu.

## Innhold

Fem unike helter, valgfrie heltenavn, fire hovedruter, ni vanlige utfordringer, tre småkamper, åtte fortellende mellomscener, leirbål og Grumles tre bossfaser. Tre betingede avslutninger, individuelle medaljer og nivå 2-valg for fremtidige kapitler. Ingen enkeltspiller slås ut. Turrekkefølgen fortsetter gjennom scener og faser. Varighetsestimatet er fjernet.

Revidert etter brukerens tilbakemelding: lengre scene- og utfallstekster; mellomscener som husker tidligere valg; moserotter, steintroll og alven Kvist før Grumle. Kampene gir reelle valg mellom alle fem egenskaper, med heltens egne handlingsnavn, stjerner og terskel synlig. Det opprinnelige kravet om nøyaktig to kast med hver egenskap gjelder dermed ikke lenger i kampene. Fiendene triller synlige D6-ferdighetssjekker etter at alle heltene har handlet. De har ulike angrep/ferdighetsnivåer. Ingen motangrep etter at en motstander har gitt opp. Småkampene åpner veien senest etter tre runder, men belønningen krever seier.

Melodi ved fossen, runeekko hos kjempen, sortering av stjernebrikker hos kisten, firetoners krystallekko og uglenes gåte. Symboler gjør alle oppgavene spillbare uten lyd. Ett løst puslespill gir +1 på scenens kast; nye forsøk gir aldri flere bonuser. Resultatene viser eksakt hjertetap, beskyttelse, belønning og tapte historiefortrinn. Heltens evne kan brukes direkte ved kastet, og et informasjonsfelt nederst viser alle fem ferdigheter og evnestatus.

Én `index.html` med tre interne skript: historiedata, spillmotor og DOM-grensesnitt. Historieinnholdet er skilt fra reglene. To originale pixelillustrasjoner i `assets/`: et sammenhengende verdenskart brukt som lokasjonsbilder, og et portrettark med fem helter og Grumle. Vedlegget inneholdt ingen av de omtalte ti illustrasjonsfilene, så disse er laget for denne utgaven. Spillet virker også uten bildene.

Lokale lagringsnøkler beholdes: `heltenes-reise-save-v1`, `heltenes-reise-records-v1`, `heltenes-reise-settings-v1`. Ny tilstand har versjon 2; gamle payloads migreres uten å nullstille progresjon eller allerede trillede terninger. Lagring skjer også mens spillerens eller fiendens kast venter på bekreftelse, slik at oppdatering av siden ikke gir omkast eller dobbel belønning. Nye mellomscener som ligger bak en gammel lagringsposisjon spilles ikke om igjen. Nytt eventyr ber om bekreftelse før heltevalg når en lagring finnes; selve lagringen erstattes først når det nye eventyret starter. Lagringsfeil vises uten å stoppe spillet.

Nivå 2-oppgraderinger, spart stjernebeholdning og historieutfall lagres for senere kapitler. Kapittel 2 er ikke implementert; disse bonusene gis derfor ikke ved omspill av kapittel 1. Norsk opplesning avhenger av nettleserens tilgjengelige stemmer. Musikk og effekter lages lokalt med Web Audio og kan slås av hver for seg. Redusert bevegelse støttes.

## Kontroll

`node tests/rules.cjs` tester alle 20 kombinasjoner av gruppestørrelse/rute, alle fem soloklasser, tre småkamper, mellomscener, gåter, fiendekast, konsekvenser og ekte versjon 1-lagringer fra `tests/fixtures/v1-saves.json`.

`node tests/browser.cjs` kjører virkelige klikk på PC, mobil og nettbrett, to komplette kapitler, Lyra/magivalget, fiendens terning, raske evner, eksplisitt dårlig utfall, lagring/gjenåpning, migrering, dobbeltklikk, lydinnstillinger, alle avslutninger og hovedsiden. Bruk de eksisterende `TD_PLAYWRIGHT_MODULE`- og `TD_CHROME`-miljøvariablene fra hovedprosjektet. `HR_CHECK=denied` kjører bare testen med blokkert lagring. Skjermbilder lagres lokalt under `tests/artifacts/`.

Ved publisering: oppdater `.github-sync` fra `origin/main`, kopier kun dette spillets `index.html`, `README.md` og testfiler/fixtures til nettstedets `heltenes-reise/`. Kopier bilder bare hvis de er endret. Testartefakter og midlertidige arbeidsfiler publiseres ikke. Ikke bruk Tower Defense sitt publiseringsskript til dette spillet. Verifiser GitHub Pages og begge offentlige inngangene etter push.
