# Grafikkrunde 10, 19. desember 2026

Denne oppdateringen samler spillets grafikk rundt samme tegnede pikselstil.

## Vegetasjon og naturtyper

Revidert etter tilbakemelding: gran, bjørk, eik og busker bruker igjen ett av de tidligere godkjente stillbildene. De fire tegnede animasjonsrutene er beholdt som kildemateriale, men veksles ikke mellom i spillet. Vind er nå en svært liten, kontinuerlig skjæring og skalering rundt et fast rotfeste: normalt under en halv verdenspiksel i trekronen. Redusert bevegelse slår deformasjonen av.

Måkene har hver sin startposisjon, hastighet, fase og løpende genererte veipunkter, koblet sammen med myke kurver. De vender i flyretningen og har ulike perioder med vingeslag og glideflukt. De deler ikke lenger samme sirkulære bane.

Fjellområdet bruker nye teksturer av granitt, lav og lyngmark, blandet gradvis inn mot lavlandet. Skogen har ny mose- og humusbunn med myke overganger. Fiske, stier, vanngeometri og kollisjon er ikke endret.

## Dybde, skygger og lys

Spiller, beboere, trær, busker, høye rekvisitter, hus og bygdeprosjekter bruker samme sortering etter fotpunktets høyde. Spilleren tegnes én gang i denne køen. Det gjør at spilleren kan være både bak og foran et tre eller hus. Myke kontaktskygger tegnes fra et lite, gjenbrukt PNG-bilde.

Dagslyset går gradvis fra kjølig morgen via nøytralt dagslys til varm ettermiddag og blåere kveld. Vinduer og lykter får varme lyslag fra omtrent klokken 15. Ingen dynamisk lysmotor eller nye partikkelsystemer er lagt til.

## Tegnede rekvisitter

Tang, vannliljer, sopp, tønner, brønn, lykter, flagg, klessnor, fiskegarn, havnekran, oppslagstavle, vimpler og fire stadier av fyret er PNG-sprites. Sommerfugler, måker og øyenstikkere har to bildeframes. Fiskestangen bruker også et rasterbilde. De geometriske dekorfigurene er fjernet fra miljøtegningen. Funksjonelle elementer som fiskesnøre, tekst, brukerflate og klipping av vann bruker fortsatt vanlig canvas-/DOM-tegning.

## Restaurant som utskiftbare lag

Restauranten har en egen rombakgrunn og separate møbler. Etter brukerens tilbakemelding er det ingen personer eller illustrerte gjester i restaurantscenen, heller ikke under serveringen. Innredningen alene viser restaurantens utvikling.

| Oppgradering | Synlig endring |
| --- | --- |
| Lokale 1–5 | Teppe, maritime veggdetaljer, hyller, lysekroner og gardiner legges til i trinn. |
| Kjøkken 0–3 | Fire forskjellige kjøkkenstasjoner, fra enkelt vedfyrt utstyr til profesjonelt kjøkken. |
| Stoler 0–5 | Gradvis flere bordgrupper i hovedsalen. Illustrasjonen viser et utsnitt av restauranten; kapasitetstallet i menyen er den faktiske spillkapasiteten. |
| Komfort 0–3 | Nye stoler, duker, planter, gardiner og mer påkostede bord. |
| Servering 0–2 | Serveringsvogner legges til. |
| Tank 0–3 | Tre forskjellige fisketanker i økende størrelse. |

Illustrasjonen påvirker ingen spillverdier. Den samme innredningen vises ved planlegging og servering. På desktop kan bildet og menyen vises ved siden av hverandre; på mobil ligger bildet over menyen og kan foldes sammen. Serveringsknappen er fortsatt tilgjengelig nederst.

## Ressursbruk og vedlikehold

Grafikkmodulen inneholder 75 PNG-bilder, inkludert 24 vegetasjonsframes, 26 dekor-/lysressurser, fire bakketeksturer, 20 restaurantdeler og rombakgrunnen. Palettpakking reduserer modulen fra omtrent 2 MB til 0,63 MB før HTTP-komprimering. Bilder dekodes og gjenbrukes. Terrenget beholder den eksisterende grensen på 96 forhåndstegnede utsnitt. Restaurantbildet tegnes bare på nytt når innredningen eller fasen endrer seg, eller bilder fortsatt lastes.

Redigerbare atlas finnes i `assets/vegetation-wind.png`, `assets/coastal-props.png` og `assets/restaurant-layers.png`, med rommet i `assets/restaurant-room.png`. Bygg kildedata med `tests/normalize-art-direction.ps1`, og kjør deretter `node tests/pack-art.cjs` én gang på de upakkede dataene. Palettpakken forventer originale RGB-/RGBA-PNG-filer fra normaliseringen.

`tests/art-review.html` er en lokal grafikkprøve for restaurantnivåer, dybde og lys. `tests/art-direction.test.cjs` kontrollerer alle vegetasjonsframes og rotfester, dybdekøen, dagslys, hvert oppgraderingsnivå, fravær av personer i restaurantscenen, uendrede spillverdier og gjenbruk av bildebufferen. Den eksisterende spillsuiten er også kjørt.
