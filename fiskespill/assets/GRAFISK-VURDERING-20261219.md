# Grafisk gjennomgang av Fjord & Fritert

19. desember 2026. Vurdert i selve spillet på desktop og i mobilbredde (390 × 844), med utsnitt fra landsbyen, enga, skogstjernet og fjellvannet. Forslagene nedenfor er vurderinger av dagens grafikk, ikke nye funksjoner som er implementert.

## Utført i denne oppdateringen

- Bølgelagene er omtrent 25 prosent tydeligere. Litt større utslag i krusninger og virvler, uendret rolig tempo og sørlig elvestrøm.
- 16 nye originale natur-sprites: fire typer gresstuer, kløver, prestekrager, blåklokker, lyng, to bregner, kratt, blåbærlyng, mosegrodd stein, småstein, bjørkegrein og løv.
- Variasjon følger terrenget. Skog får bregner, kløver og løv; mer åpne og utsatte områder får andre gresstyper. Tidligere tegninger er fortsatt i bruk.
- Gressbakken kombinerer to forskjøvede og bøyde teksturprøver, med langsom fargevariasjon over større felt. Dette bryter opp den tidligere speilingen og gjentakelsen hver 128. verdenspiksel. Mer dempet detaljkontrast gjør at sprites leses bedre.
- Vind er en liten, felles animasjonsberegning, ikke egne animasjonsbilder for hver plante. Naturpakken er omtrent 52 kB ukomprimert og cacher maksimalt 16 bilder. Terrenget bruker fortsatt den eksisterende grensen på 96 forhåndstegnede utsnitt. Ingen ny renderløkke eller partikkelmotor.

## Prioriterte forslag

| Prioritet | Forslag | Konkret endring og begrunnelse | Arbeidsmengde |
| --- | --- | --- | --- |
| 1 | Mer naturlige stier | Stiene har svært jevn bredde, markert kant og noen skarpe knekk. Behold hovedveien i bygda, men lag smalere skogsstier, slitte kanter, grusflekker og mykere kryss. Stor virkning på hvor håndlaget verden føles. | Middels |
| 2 | Bedre dybde og kontakt med bakken | Samle spiller, beboere, bygninger og høye planter i en felles sortering etter føttenes plassering. Spilleren tegnes i dag etter verden. Små, konsistente kontaktskygger vil også få figurer og rekvisitter til å høre bedre sammen. | Middels |
| 3 | Mer plass til verden i brukerflaten | Øvre informasjonskort og nedre knapper har mye ramme og luft. Samle nøkkelinformasjon mer kompakt, og start med minimert logg på mobil. I mobilvisningen dekker loggen en betydelig del av nederste spillområde. | Liten–middels |
| 4 | Løft de enkleste rekvisittene | Hus og figurer er langt mer detaljerte enn blant annet tang, flagg, tauverk og enkelte småting ved havna. Tegn de siste som små sprites med samme palett og pikselskala som husene. | Liten–middels |
| 5 | Tydeligere forskjell mellom naturtypene | Fjellvannet har fortsatt mye av den samme grønne bakken som lavlandet. Gi det mer bart berg, grågrønn mose og lav, og la skogbunnen få mykere overganger via løv og bregner. Færre, større vegetasjonsgrupper vil ofte virke mer naturlig enn jevnt fordelt pynt. | Middels |
| 6 | Lys som viser dagens gang | Svakt kjølig morgenlys, varmere ettermiddag og lys i vinduer mot kvelden. Bruk en billig fargetoning og noen få tegnede lyssprites. Dette kan knytte tidsfristen klokken 18 til det spilleren ser. | Middels |
| 7 | Klarere tegn på hva man kan gjøre | En liten markering ved dører og en kort handlingstekst med tast/trykk-symbol. Bygg videre på dagens «Åpne restaurant» over spilleren, men gjør det lettere å forstå hvilken bygning og handling som er aktiv. | Liten |
| 8 | Gi restauranten et eget visuelt øyeblikk | Kveldens servering er i stor grad presentert som tekst og fremdrift. Et lite illustrert rom med et par bord, gjester og mat på tallerkener ville knytte fangsten tydeligere til restaurantdelen. Kan bygges med et lite statisk bakgrunnsbilde og noen gjenbrukte sprites. | Større |

Jeg ville tatt stiene, dybdesorteringen og den kompakte brukerflaten først. Husenes uttrykk og figurene gir allerede en god stil å bygge videre på. Videre arbeid bør først og fremst få terreng, smårekvisitter og grensesnitt til å støtte dette uttrykket.

## Kontroll og kildefiler

`tests/nature-variation.test.cjs` kontrollerer at alle 16 sprites er forskjellige, at variantene faktisk plasseres i verden, at skogdetaljer står på land, at teksturkoordinater er kontinuerlige, og at ressursbruken er avgrenset. Eksisterende tester kontrollerer fortsatt vanngeometri, kollisjon, lagring og spilling. Natur og vann er også visuelt kontrollert i nettleseren.

`assets/nature-variants.png` er et redigerbart atlas med fire kolonner og fire rader. `src/natureArtData.js` inneholder de samme 64 × 64-spritene innebygd, med felles bakkefeste ved y=55. `tests/normalize-nature.ps1` kan bygge runtime-dataene på nytt fra et atlas med samme oppsett. `src/nature.js` velger variantene og tegner dem; `src/terrain.js` varierer gressbakken.
