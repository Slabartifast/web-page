# Kulebane 2000

Ti oppgaver i Canvas 2D, med én kule og statiske linjer. Baner 1–3 introduserer ramper og faste hindringer. Bane 4 gir sprettflate; bane 6 gir katapult. Senere baner varierer retning, port, høyde og hindringer. Ingen tidsstraff, ubegrensede forsøk og tre hint per bane.

## Poeng og verktøy

10 000 poeng ved mål minus ceil(total vegglengde / 2), 120 per sprettflate og 400 per katapult. Minst 1 poeng ved mål. Alle bruker de samme 900 × 560 modellkoordinatene uansett skjermstørrelse. Fast geometri koster ingenting. Sletting og angre oppdaterer kostnaden; mislykkede forsøk og hint koster ingenting.

Sprettflate er en rett linje med normal restitutsjonsfaktor 1,35 ved treff over 65 hastighetsenheter; vanlige vegger har 0,23. Katapult tegnes fra en rund skål til en retningspil, lengde 25–120. Kula utløser skålen innen 26 modellpiksler. Fart = 320 + 3 × pilens lengde, i pilens retning. Én utløsning per katapult per slipp, synlig grå når brukt.

## Lagring og delt toppliste

Tegninger, stjerner og lokale rekorder lagres per bane. Gamle tegninger fra trebanersversjonen leses fortsatt. Berøring, mus og tastatur støttes; Shift + piltaster finjusterer. Den valgfrie nettmodulen bruker samme Supabase-identitet, game_scores-tabell og community_game_leaderboard-visning som Tower Defense og fiskespillet. En beste rekord per anonym nettleseridentitet per bane, mode level-01-v2 til level-10-v2. Navn og deling krever et aktivt valg etter mål. Kallenavn anbefales. Feil på nettmodulen hindrer ikke spilling.

community/kulebane-scores.sql er den anvendte utvidelsen av de tre eksisterende CHECK-begrensningene; RLS og keep-best-trigger er beholdt. Klientberegnede rekorder har samme tillitsmodell som nettstedets andre spill, ingen serververifisering av fysikken.

## Kontroll

node --test --test-isolation=none kulebane/*.test.mjs

Alle ti oppgaver har løsningsfiksturer ved to tidssteg og med små tegneavvik. Tester dekker kollisjon ved høy fart, poeng, verktøyintroduksjon og aktivering. Nettleserkontroll dekker sprett, katapult, deling/lesing av rekord, gjenåpning og responsive bredder 390 og 768. Fysisk nettbrett/Safari er ikke testet.

Fullskjerm (v3): delt Fullscreen API-modul med Sandspill, iframe-tillatelse på hovedsiden, automatisk tilpasning av lerretet og synlig avslutningsknapp. Innbygd native fullskjerm, målmelding og retur til hovedsiden er kontrollert i nettleser. Nettlesere uten støtte får stor visning som reserve.
