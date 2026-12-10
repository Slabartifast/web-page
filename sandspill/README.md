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
