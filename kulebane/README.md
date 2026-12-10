# Kulebane 2000

Et lite tegne- og fysikkspill med tre baner, fast start og målbøtte. All grafikk tegnes med Canvas 2D. Ingen eksterne biblioteker, bilder eller lydfiler. Selvstendig JavaScript-fysikk er valgt fordi spillet bare trenger én kule og statiske linjer; simuleringsmodellen er uavhengig av nettleseren og kan testes direkte.

Tegn med finger, penn eller mus. Tegning er låst mens kula er på tur. Man kan gå tilbake til tegnebordet eller slippe samme kule på nytt. Viskelær fjerner hele tegnestrøk; faste vegger kan ikke viskes bort. Tastatur på banen: piltaster flytter blyanten, mellomrom velger endepunkter, Shift gir små steg. Tegninger og løste baner lagres lokalt. Lagringsfeil hindrer ikke spilling.

Fysikk: 900 × 560 modellkoordinater, 120 faste tidssteg per sekund med to delsteg, tyngdekraft, begrenset fart, friksjon og lav sprett mot linjer med avrundede ender. Kula må være inne i bøtta og bevege seg rolig i 0,3 sekunder for å registrere mål. Rullingens vinkel er en visuell tilnærming; dette er ikke full rigid-body-dynamikk.

Banene er løst i nettleser gjennom vanlige tegnedrag. Automatisk test kjører løsningene ved to tidssteg og med små tegneavvik, og sjekker at uendrede baner ikke løses av seg selv. Nettlesertest dekker målmelding på alle tre baner, hint, angre, lagring/gjenåpning og innbygging på hovedsiden. Fysisk nettbrett/Safari er ikke testet.

Kjør: node --test --test-isolation=none kulebane/physics.test.mjs
