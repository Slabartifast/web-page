# Kulebane 2000

Ti faste tegneoppgaver med økende kompleksitet: Portvakten, Under broen, To etasjer, Svingete S, A-fjellet, Krysset, Trappetårnet, Sneglehuset og to avsluttende portbaner med vekslende høyde. Alle verktøy er tilgjengelige fra start. Faste vegger kan brukes som ramper og bremser. Hint vises bare ved forespørsel.

## Poeng og lagring, regelsamling v3

10 000 poeng ved mål minus ceil(total tegnet vegglengde × 6), pluss 700 per sprettflate og 1 800 per katapult i kostnad. Minst ett poeng. Vanlig vegg koster dermed 12 ganger så mye som før. Lengde måles i de samme 900 × 560 koordinatene på alle skjermstørrelser. En vegg tvers over hele brettet koster 5 400. Forsøk og hint er gratis.

Nye baner og poeng bruker localStorage-nøkkelen kulebane2000-rules-v3 og delte modes level-01-v3 til level-10-v3. Gamle tegninger og rekorder beholdes under sine gamle nøkler og modes, men vises ikke sammen med de nye resultatene. community/kulebane-v3.sql er anvendt på den eksisterende scoretabellen; RLS og keep-best-trigger er beholdt. Rekorder er fortsatt klientberegnet, med samme tillitsmodell som nettstedets andre spill.

## Fysikk og kontroll

Canvas 2D, én kule, statiske linjer, to delsteg ved 120 Hz. Sprettflate har restitutsjon 1,35 mot 0,23 på vanlig vegg ved tydelige treff. Katapultens lengde 25–120 gir fart 320 + lengde × 3 i pilens retning. Hver katapult skyter én gang per forsøk. Kula må være rolig i bøtta i 0,3 sekunder. Å forlate brettet, også over øvre kant, avslutter forsøket. Native fullskjerm bruker shared/game-fullscreen.mjs.

node --test --test-isolation=none kulebane/*.test.mjs sandspill/*.test.mjs

Alle ti har testløsninger ved to tidssteg og med ±2 tegneavvik over ti variasjoner. Testene dekker dessuten kostnad, sprett, ut-av-brettet og to utskytninger i de siste banene. S-banen, A-fjellet og den siste portbanen er spilt til mål gjennom vanlige tegnedrag i nettleseren; v3-rekord er sendt og lest tilbake, deretter fjernet som testdata. Fysisk nettbrett er ikke testet.
