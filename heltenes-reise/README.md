# Heltenes reise

Et fullstendig, turbasert samarbeidseventyr for 1–5 spillere på én skjerm. Kapittel 1: Trollkongens tyveri. Vanlig HTML, CSS og JavaScript; ingen eksterne kjøretidsbiblioteker, kontoer, nettjenester eller betalte API-er.

Åpne `index.html`, eller server mappen med en statisk webserver. På nettstedet ligger spillet under `heltenes-reise/`, med en gullfarget lenke i spillmenyen. Anbefalt på mobil: åpne spillet i eget vindu.

## Innhold

Fem unike helter, valgfrie heltenavn, fire hovedruter, ti utfordringer, begge symbolgåtene, steintrollkamp, leirbål, tre bossfaser, tre betingede avslutninger, individuelle medaljer og nivå 2-valg for fremtidige kapitler. Alle attributter testes to ganger per rute. Hjelp, spesialevner, inventar og omkast følger manusets regler. Ingen enkeltspiller slås ut. Turrekkefølgen fortsetter gjennom scenebytter.

Én `index.html` med tre interne skript: historiedata, spillmotor og DOM-grensesnitt. Historieinnholdet er skilt fra reglene. To originale pixelillustrasjoner i `assets/`: et sammenhengende verdenskart brukt som lokasjonsbilder, og et portrettark med fem helter og Grumle. Vedlegget inneholdt ingen av de omtalte ti illustrasjonsfilene, så disse er laget for denne utgaven. Spillet virker også uten bildene.

Lokale lagringsnøkler: `heltenes-reise-save-v1`, `heltenes-reise-records-v1`, `heltenes-reise-settings-v1`. Lagring skjer også mens et kast venter på bekreftelse, slik at oppdatering av siden ikke gir dobbelt belønning. Nytt eventyr ber om bekreftelse før heltevalg når en lagring finnes; selve lagringen erstattes først når det nye eventyret starter. Lagringsfeil vises uten å stoppe spillet.

Nivå 2-oppgraderinger, spart stjernebeholdning og historieutfall lagres for senere kapitler. Kapittel 2 er ikke implementert; disse bonusene gis derfor ikke ved omspill av kapittel 1. Norsk opplesning avhenger av nettleserens tilgjengelige stemmer. Musikk og effekter lages lokalt med Web Audio og kan slås av hver for seg. Redusert bevegelse støttes.

## Kontroll

`node tests/rules.cjs` tester alle 20 kombinasjoner av gruppestørrelse/rute, alle fem soloklasser og mekanikkene isolert.

`node tests/browser.cjs` kjører virkelige klikk på PC, mobil og nettbrett, to komplette kapitler, lagring/gjenåpning, dobbeltklikk, lydinnstillinger, inventar, alle avslutninger og integrasjonen med hovedsiden. Bruk de eksisterende `TD_PLAYWRIGHT_MODULE`- og `TD_CHROME`-miljøvariablene fra hovedprosjektet. Skjermbilder lagres lokalt under `tests/artifacts/`.

Ved publisering: oppdater `.github-sync` fra `origin/main`, kopier kun dette spillets `index.html`, `assets/` og `README.md` til nettstedets `heltenes-reise/`, og behold den avgrensede endringen i nettstedets `index.html`. Ikke bruk Tower Defense sitt publiseringsskript til dette spillet. Verifiser GitHub Pages og begge offentlige inngangene etter push.
