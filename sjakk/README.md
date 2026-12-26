# Sjakknøtter

Oppgradert brettvisning med mørke paneler, elfenben/grønne ruter, egne SVG-brikker og et samlet uttrykk for nøtter, spillerprofiler, rating og partigjennomgang. Brikkegrafikken i `pieces.mjs` er tegnet for dette prosjektet. Ingen grafikk fra Chess.com er hentet eller kopiert.

`board.mjs` håndterer klikk og Pointer Events for mus, penn og berøring. Drag starter etter fem piksler, bruker pointer capture, viser brikken under pekeren og markerer mål. Slipp utenfor brettet eller Escape avbryter. Lovlige trekk beregnes av eksisterende chess.js; løsningen kontrolleres fremdeles av oppgave-API-et. Tastatur: Tab til brettet, piltaster for fokus, Enter/mellomrom for valg. Snu brettet endrer kun visningsretningen. Motspill og partigjennomgang animeres i 200 ms; redusert bevegelse slår av dette og konfetti.

Bevarte lagringsnøkler for profiler og statistikk. Lasting av nye nøtter annullerer eldre asynkrone svar slik at et gammelt svar ikke overskriver en nyere nøtt. Ingen ny byggprosess eller ekstra avhengigheter.

Lokal kontroll: JavaScript-syntaks, ekte oppgave fra API, klikkvalg/lovlige trekk, musedrag av springer, feil trekk og tilbakeføring, brettsnudding og 390 px mobilbredde uten horisontal overflyt. Fysisk berøringsenhet er ikke testet. Ingen kontrollrunde på produksjon etter publisering.
