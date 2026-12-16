# Samtaler, skogsrunde, kast og båter · 16. desember 2026

Astrid, Ivar og Mina kan snakkes med fra kort avstand. Bruk «Snakk med …», E eller vanlig samhandling der en butikk ikke har prioritet. Samtalen pauser dagen og har «En replikk til», «Ha det!» og vanlig lukkeknapp/Escape. Replikkene varierer mellom morgen, landsby, skog, havn, ettermiddag og hjemtur. Tipsene gjelder de faktiske agn- og fiskereglene: mark i ferskvann, spinner i bevegelse, reke/Norskesilden ved sjøen, naturlig ly og stimer, samt reisetiden til fjellvannet. Replikkene roterer uten å gjenta samme førstevalg hver gang. Ingen nye butikkjøp, økonomibonuser eller gjestepuljer er koblet til figurene.

Mina har mørk brun hud, krøllete svart hår, blågrønn turjakke, oransje skjerf og ryggsekk. Hun bor i `house0`. Hennes faste skogsrunde går fra bygda til østsiden av tjernet, via nordstien/broa til skoglysningen vest for elva, tilbake mot bygda og innom fiskeutstyr. Hun går hjem kl. 17 som de andre. Gangnettet er utvidet, og kantene mellom rutepunkter kontrolleres mot terrenget; dette hindrer at en rute med trygge endepunkter skjærer gjennom en buet tjernkant. Ruter kan beregnes på nytt dersom en eldre lagret rute blir blokkert.

De tre store veivisningsskiltene er fjernet fra verdenen. Kartet er beholdt.

## Kast og snøre

Null sidelengs retning ble tidligere tolket som høyre, slik at opp/ned kunne bli diagonale kast. Dette er rettet. Stanga og kastet bruker samme vinkelberegning, med 180 graders siktebue. Vinkelen låses ved klikket; kasteposene endrer ikke utkastvinkelen. Stanglengden er fortsatt fast. Det er mulig å ta frem stanga dersom et kast innenfor siktebuen når vann, også når midtretningen peker langs bredden.

Mens agnet ligger ute skiller spillet mellom kort trykk og hold. Kort trykk, registrert ved slipp, trekker en sluk/spinner/pilk litt inn og øker nappmuligheten som før. Tre sekunders sammenhengende hold tar inn hele snøret, også med passive agn. En fremdriftsmåler vises under holdet. Nappforsøk pauses under selve innhentingen, så spilleren ikke blir låst i en fiskekamp på vei hjem. Fokusbrudd avbryter holdet. Aktiv fiskekamp beholder sine vanlige kontroller. Utstyrsmenyens «Ta opp snøret» er også beholdt.

## Bilder og lag

Nye bilder ble laget med den innebygde bildegeneratoren, med eksisterende figur- og bygningstegninger som stilreferanser. Brukerens egne fiskebilder og fiskeren er bevart.

- `assets/resident-mina-atlas.png`: transparent figurark, fire retninger × fire gangstillinger.
- `assets/residents/mina-*.png`: 16 normaliserte ruter på 96×112 lerret, samme fotanker som de andre.
- `src/residentArtData.js`: alle 48 bilderuter for de tre personene, innebygd for nettsiden.
- `assets/boats-atlas.png`: robåt, motorbåt og havkutter, hver i sør/øst/nord/vest.
- `assets/boats/*.png`: 12 normaliserte båtbilder, 160×160 med gjennomsiktig bakgrunn.
- `src/boatArtData.js`: de samme båtbilder innebygd for nettsiden.
- `tests/normalize-boats.ps1`, `tests/build-boat-art.cjs`: normalisering og innbygging.

Båtene har egne sitteankere etter størrelse og retning. Tegnerekkefølgen er båt, sittende fisker, fremre skrog/rekke og til slutt stang. Det skjuler beina på en naturlig måte og lar stanga tegnes over båten. Størrelse øker mellom båtnivåene; fart, bagplass og kjøpsregler er uendret.

Promptsett:

> Mina: cozy Nordic pixel RPG, same short stocky proportions and pixel-cluster style as reference. Dark brown skin, short black curly hair, teal outdoor jacket, burnt-orange scarf, olive hiking trousers, brown boots and backpack. One transparent 4×4 walk sheet: rows front/right/back/left; columns neutral, left step, passing, right step. Fixed identity, skin tone, clothing, scale and baseline, no scenery, rod or labels.

> Boats: one transparent 4-column × 3-row atlas in the supplied Nordic RPG style, top-down three-quarter camera. Columns south/east/north/west. Rows wooden rowing skiff, cream/blue motorboat, navy/cream coastal cutter. Empty boats with a clear central seating area, detailed planks, ropes and gunwales. Bigger craft at each tier, consistent scale within rows, no water, shadows, people or labels. Correction: remove outboards only from the rowing-boat row, keeping its oars and all other tiers unchanged.

## Kontroll

`tests/social-fishing-boats.test.cjs` dekker alle fire hovedretninger og fem valgte kastvinkler, låst vinkel gjennom utkastet, tresekunders hold for fire agn/sluk, korte sveivetrykk, avbrutt hold, kontekstavhengig samtale, Minas faktiske skogstur, og alle 12 båtbilder med lagdeling. Den utvidede rutinetesten simulerer tre dager og 16 209 figurtilstander, med hjemkomst før kl. 18. Lokale visuelle kontroller dekker samtaler med alle tre, skoglysningen, robåt, motorbåt og havkutter med sittende fisker. Et faktisk tastaturhold på 3,15 sekunder i spillvisningen hentet inn snøret og avsluttet i normal bevegelsesmodus, uten nettleserfeil.
