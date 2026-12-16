# Landsbyboere og roligere vann · 16. desember 2026

## Figurer

Astrid og Ivar har hvert sitt hus i den eksisterende landsbyen: Astrid bor i det sørlige huset ved restaurantverkstedet (`house3`), Ivar i huset nord for båtbyggeren (`house2`).

- Astrid: rødbrun cardigan, lys lue, flette og skulderveske. Besøker fiskeutstyr og restaurantverksted.
- Ivar: gul ullgenser, blå arbeidsbukse, mørk lue og skjegg. Besøker agnbutikken og båtbyggeren.
- Begge tar pauser ved brønnen og havet. Tre rutiner veksler fra dag til dag: butikkrunde, morgen ved havet og landsbytur. De starter på ulike rutiner.
- Kl. 17 går begge hjem langs faktiske gangbare ruter. De forsvinner først når de har gått inn i hvert sitt hus. I den lokale kontrollen var begge inne kl. 17.30.
- Butikkbesøk omfatter inngang, en kort pause inne og utgang til gata. Figurene har ingen kjøps- eller restaurantfunksjon; kveldssalget har fortsatt én bordsetning.

Felles gangnett bruker et lite rutenett rundt landsbyen, ikke hele verden. Vann og bygninger kontrolleres både når ruten finnes og under bevegelse. Hjørner kan ikke kuttes. Ruter mellom kjente punkter mellomlagres, maks 64. Posisjoner og ruter følger den lokale lagringen. Menypause stopper både klokka og figurene. Nye dager starter figurene hjemme. Tegning sorteres sammen med bygningene etter bakkenivå, slik at de skjules naturlig ved dører og bak hus.

## Bildefiler og fremstilling

Bildene ble laget med den innebygde bildegeneratoren, med den eksisterende fiskeren som stilreferanse. Original fisker og fisketegninger er bevart.

- `assets/resident-astrid-atlas.png`: originalt 4×4 figurark.
- `assets/resident-ivar-atlas.png`: originalt 4×4 figurark.
- `assets/residents/`: 32 normaliserte ruter, 96×112 PNG, fire retninger og fire gangstillinger per figur. Felles skala innen hvert ark, fast fotanker og justering etter hodets sentrum hindrer størrelse- og sidehopp.
- `src/residentArtData.js`: samme PNG-ruter innebygd for nettsiden.
- `assets/calm-water-atlas.png`: seks rolige grunnfliser, tre kolonner og to rader.
- `assets/terrain-calm/`: seks 64×64 PNG-fliser for grunt/dypt tjern, elv, grunt hav, fjord og dypt hav.
- `src/calmWaterArt.js`: samme vannfliser innebygd for nettsiden.
- `tests/normalize-village-life.ps1` og `tests/build-village-life.cjs`: normalisering og innbygging fra de lokale kildearkene.

Promptsett, komprimert uten å endre produksjonskravene:

> Cozy detailed Nordic pixel RPG sprites matching the supplied fisherman reference. Astrid: russet/red wool cardigan, cream blouse, dark skirt, brown boots, auburn braid, cream knitted cap and cloth satchel. Ivar: navy watch cap, dark beard, mustard wool jumper, blue work trousers, brown boots and belt pouch. Each character is one transparent 4×4 sheet: rows down/right/up/left; columns neutral, left step, passing, right step. Same identity, palette, scale and proportions throughout, fixed baseline, generous cell padding, crisp pixel clusters and dark contours. No rods, scenery, labels or background.

> Calm pixel-art water base atlas, three columns and two rows. Entire cells contain quiet nearly uniform colours with sparse horizontal flecks, less than 8 percent brightness contrast. Row 1 shallow pond green-teal, deep pond teal, clear river blue-teal; row 2 shallow sea turquoise, fjord medium blue, deep sea dark blue. Seamless flat lighting, no white lines, foam, waves, shoreline, sand, stones, plants, labels or borders. Animated highlights are a separate layer.

## Vannlag

Den nye grunnflaten ligger fast og beholder dybdefargene. Et sparsomt lag med de eksisterende tegnede bølgerutene ligger oppå, filtrert til lyse krusninger uten den blå bakgrunnen. Tydelig hvitt skum velges med en strengere terskel; blå kroppspiksler er gjennomsiktige. Ingen ny vektorgrafikk brukes til bølgene.

Overflatene bruker fire malte ruter med myk overlapping, ikke harde rutebytter: tjern/fjellvann 12 sekunder per sløyfe, hav 10 og elv 8. Maksimal opasitet er 16–22 prosent, fordelt mellom de to rutene. Summen av lagvektene er konstant, så overgangene gir ikke lysblink. Ruter vises først etter at det gjennomsiktige skumlaget er klart; rå blå bildeflater kan ikke blinke frem under innlasting. Små, kontinuerlige bevegelser og ulik fase mellom feltene gir variasjon.

Der ulike vann møtes, blandes de underliggende fargene etter avstanden til vannflatene. Den skarpe blå kilen mellom elv og skogstjern er fjernet. Strender og elvebredder bruker fortsatt de eksisterende tegningene, og dybde, kollisjon og fiskepopulasjoner er uendret. Bakken mellomlagres fortsatt i maksimalt 96 felt; bare det lette krusningslaget animeres.

## Kontroller

`node tests/residents-water.test.cjs` simulerer tre hele dager med 10 806 figurtilstander. Den kontrollerer fire butikkinnganger, egne hjem, hjemtur fra kl. 17, hjemkomst før kl. 18, ganghastighet uten teleportering, kollisjon, lagringskontinuitet, 32 bilderuter, seks vannfliser, glidende overganger og fortsatt én bordsetning.

Lokal nettlesertest dekker begge figurene i verdenen, butikkbesøk, hjemtur kl. 17, begge inne kl. 17.30, havn, tjern/elvemøte og integrasjonen i vanlig spillvisning. Ingen registrerte feil i nettleseren. Den oppvarmede lokale spillvisningen viste rundt 68 bilder per sekund i denne testen; dette er ikke en garanti for andre enheter.
