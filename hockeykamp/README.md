# Hockeykamp

Et lite lokalt airhockeyspill uten pakker, bilder eller nettverkstjenester. To spillere på samme skjerm eller lett/vanskelig CPU. Måljakt til 3/5/7/10/15 eller 1/2/3/5 minutter. Resultattavle, pause, omkamp og fullskjerm. Spillet ligger i gullmenyen på hovedsiden.

Blå styres med WASD, rød med piltaster. Mus eller finger kan dra racketen på sin halvdel. Pointer-ID-er knytter to samtidige fingre til hver sin spiller; fanget peker beholder samme side over midtlinjen. Racketposisjon og hastighet begrenses i simuleringen, uavhengig av inndata. Spillet pauses ved skjult side, fokusbytte og bytte av nettsidefane. Mellomrom pauser. Innstillinger og resultat er vanlige HTML-kontroller.

`physics.mjs` har fast steg på 1/120 sekund, sirkelkollisjoner, avrundede målstolper, vantsprett, lav friksjon og overføring av rackethastighet til pucken. En kort avslagspause gir begge spillere tid før neste runde; ur fortsetter under avslag i tidskamper. Ingen spiller kan flytte gjennom pucken i avslagspausen. Stillestående puck gir nytt avslag etter sju sekunder. Vanskelig CPU reagerer raskere, beregner vantsprett og forsøker å komme bak pucken; lett CPU er tregere og har siktefeil. Ingen CPU flytter eller leser inndata fra motstanderens racket.

Kontroll: `node --test --test-isolation=none hockeykamp/physics.test.mjs`. Seks tester dekker halvdel-/fartsgrenser, glid/sprett, treffimpuls, mål, tidskamper og CPU. Lokal nettleserkontroll av oppstart, racket med mus, PvP-/tidsvalg, pause og fullskjerm. Fysisk nettbrett er ikke testet. Ingen etterkontroll av produksjon.
