# Levende vann, eng og landsby

To nye bildeark er laget med den innebygde bildegeneratoren og normalisert i faste ruter:

- living-water-grass-atlas.png: fire ruter per animasjon for tjernkrusninger, elvestrøm, sjøskum og gresstuster. 16 normaliserte 64×64 PNG-ruter ligger i animation/. Vann importeres som et lyst, transparent skumlag over dybdeteksturene; rutene veksler i ulik fase for å unngå synkroniserte rekker. Gresset beholder fast rotpunkt.
- world-props-atlas.png: to trebroer, to bryggevarianter, fire steinvarianter, steingard, piknikbord, høyhesje og bautastein. Separate PNG-bilder ligger i world-props/. I verden brukes begge broene, brygga med fortøyninger, alle steinene og de fire landemerkene.

Prompt for animasjonsarket: «Nordic fishing RPG pixel art, exactly 4 columns × 4 rows, four coherent looping frames per row: mint pond ripples, white-blue river foam, sea wavelets, one olive meadow grass clump swaying right/upright/left; transparent background, fixed scale and root anchor, no labels, grid, scenery or text.»

Prompt for rekvisittene: «Nordic fishing village, coarse pixel clusters, dark outlines, muted moss/stone/timber; 4×3 transparent atlas: horizontal footbridge, vertical pier, arched horizontal bridge, mooring pier; moss boulder, split rock, pebble cluster, flat slate; dry-stone wall, picnic table, haystack on stand, standing stone. Walkable decks, no scenery, grid or labels.»

Bildene er innebygd i src/worldArtData.js for publisering. Opprinnelige spiller-, fiske- og bygningstegninger er beholdt. Restaurantverkstedet er vist ved 240 i stedet for 190 verdenspiksler, med opprinnelige proporsjoner og plass til hele bygningen ved inngangen.

Verdensformen følger kartskissen: et stort uregelmessig fjellvann, en svingete elv gjennom et bredere tjern og videre til sjøen. Elvebredder, dybde, synlig fisk, kollisjoner og utforskningskart bruker samme geometri. To broer har gangbare forbindelser; brygga kan gås på og båten settes ut ved siden av den. Enga har en rasteplass, høyhesje, bautastein og små lunder. Gressets forurensede ytterkant og gjentatte lysflekker er filtrert ved innlasting.

Ressursbruk: to genereringer, gjenbruk av eksisterende trær/vegetasjon, dekoding av animasjonsrutene én gang, bare synlige terrengfelt og rekvisitter tegnes. Komplekse bredder samples til et lokalt avstandsfelt før teksturlegging. Utforskningskartet gjenbrukes mens spilleren står stille.

Lokal kontroll: tests/world-layout.test.cjs sjekker 838 punkter langs stiene, sammenhengende elv og båtutsetting; tests/terrain.test.cjs sammenligner 58 696 punkter med kollisjonsvannet; tests/world-art.test.cjs kontrollerer faktiske, ulike animasjonsruter og faste størrelser. Vanlige spill-, fiske-, stim- og verdenstester kjøres i tillegg. Testkarrieren i /__playtest har egen lagringsnøkkel.
