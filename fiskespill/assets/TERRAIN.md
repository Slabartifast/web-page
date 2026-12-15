# Vann og terreng · desember 2026

water-terrain-atlas.png er et nytt, generert 4×4 ark med pikselteksturer. Normaliserte 64×64 PNG-tiles ligger i terrain/. Det innebygde src/terrainArt.js bruker disse bildene, slik at publiseringen ikke trenger separate bildefiler. Eksisterende fisk, fisker og bygninger er bevart.

Prompt: grovt pikseltegnet, nordisk RPG-terreng, rolig og lesbart; tjern med grunne/dype grønnblå partier, strøm i elv, turkis grunt sjøvann, fjord og mørkt hav; gress, skogbunn, sand, våt sand, mudder og grus; land øverst/vann nederst i egne kant-tiles for tjern, elv, strand og fjellvann. Ingen tekst, rutenett eller mellomrom mellom cellene.

src/terrain.js legger teksturene etter verdens faktiske vannformer. Vann som møtes får ingen falsk bredd mellom seg. Stranddybden avrundes rundt neset. Skogbunn følger de samme lundene som trærne. Stier har sand med gruskant. Tilgrensende teksturkanter tones sammen, dybder blandes gradvis, og lysreflekser beveger seg forskjellig på tjern, elv og sjø. Elvestrømmen går nedover mot fjorden. Sjøens sandparti gjentas ikke ute på vannet.

Terrenget tegnes først til gjenbrukbare 256×256 felt i halv oppløsning. Kun synlige felt tegnes; høyst 96 felt beholdes (ca. 6 MiB rå pikseldata). Ingen nye bilder lages for hvert animasjonsbilde. Terrenget påvirker ikke kollisjoner eller fiskekampens styring.

Fiskekamper har eksplisitte profiler for alle 18 arter i src/fishBehavior.js. Laue og mort hviler nær bunnen; abbor gjør små avstikkere; harr svever; gjedde veksler mellom ro og angrep; ørret gjør ujevne rykk; laks hopper; steinbit holder bunnen før et kraftig løp; kveite krysser nesten hele måleren. Bevegelsene har begrenset fart og myke retningsskifter. Testet ved 30, 60 og 120 oppdateringer per sekund.

Lokale tester: tests/fish-behavior.test.cjs, tests/terrain.test.cjs og tests/fishing-balance.cjs, samt eksisterende spill-/verdens-/stimtester. Fiskebalansen bruker en presis teststyring og er ikke et anslag for en menneskelig spillers fangstrate.
