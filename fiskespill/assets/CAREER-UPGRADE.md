# Karriererunde, naturfiske og ny fisker

Dagsrapporten har to sider: rykte/inntekt og fangst/fremgang. Hver side har ett stort rulleområde, tydelige kort og faste knapper nederst. Inntekten viser hver gjest, råvare/meny, tilberedning og grossistsalg. Fiskene har bilder på fangstsiden. Rapportene kan åpnes begge veier uten å kjøre salget igjen.

Startøkonomi: en kontrollert kveld med to beskjedne abborretter gir 229 kr, inkludert 4 kr for resten til grossist. Gjesten betaler nå for både tilberedning og menyen. To normale kvelder er nok til første stoloppgradering fra startkapitalen. Grossistsatsen starter fortsatt på 10 %. Summen av inntektslinjene skal alltid være lik inntekten.

Fisk fra land: enkelt utstyr på grunt saltvann gir overveiende små torsk. I den faste testen er 81,7 % av den vektede artssjansen torsk, og 90 % av torsken veier under 1,41 kg. Steinbit har ca. 0,0092 % av artsvekten på samme punkt med startutstyr. Dette er et eksempelpunkt, ikke en universell fangstrate. Store overraskelser er fremdeles mulige, men båt, dybde og utstyr gir en tydelig fordel.

Naturplassene i src/fishingFeatures.js er faktiske vannpunkter: sivkant og sunket stamme i tjernet, strømvirvel og bakevje i elva, tareskog i fjordbukta. Riktige arter får høyere vekt ved kast nær dem. Synlige fisk får også ankere der og søker mot lyet. Effekten kombineres med stimene, uten å garantere napp eller art.

Fjorden har en uregelmessig kyst og en bukt nordøst for landsbyen. Elvemunningen overlapper fjorden. Dybdene følger avstanden til den faktiske kystlinjen. Bryggas gangflate er begrenset til plankene. Restaurantverkstedet bruker nå en 384-pikslers variant av originaltegningen, og vises større i verden; den gamle 128-pikslers miniatyren brukes ikke til dette bygget.

## Nye figurark

Laget med den innebygde bildegeneratoren, med assets/fisherman.png som identitetsreferanse:

- fisher-walk-atlas.png: 4 retninger × 4 gangruter.
- fisher-cast-atlas.png: 4 retninger × 4 kastestillinger.
- fisher-boat-atlas.png: 4 retninger × 4 sittestillinger for roing og fiske.

48 normaliserte PNG-ruter ligger i fisher/. Alle har 96×112 lerret, samme skala og fast fotanker. src/fisherArtData.js bygger inn rutene. src/fisherAnimator.js velger retning og handling, og fester den stive stanga ved hendene. Kastet har oppspenn, fremføring og etterbevegelse; agnet flyr i en bue. Shift gir løping med raskere gangsyklus og begrenset utholdenhet. Fullt utslag på mobiljoysticken gir samme løping. I båten brukes bøyde knær og sittestillinger.

Promptsett: «Same stocky friendly fisherman as reference, green brimmed hat, olive coat, brown trousers/boots, canvas creel, detailed Nordic RPG pixel clusters, transparent background, exactly four columns and four rows, fixed scale and ground anchor, no labels or scenery. Rows face down/right/up/left. Walking sheet: neutral, left step, passing, right step. Casting sheet: prepare grip, shoulder windup, forward release, steady follow-through; engine supplies long rod. Boat sheet: seated reach, seated pull, steady fishing, seated windup; engine supplies boat and rod.»

Kontrollert med spill-/verdenstester, 58 696 terrengpunkter, 838 stipunkter, egen fangst-/inntektsbalansetest og kontroll av alle 48 figurrutene. Lokal nettlesertest dekker de to rapportsidene, neste morgen, figuren, stanggrep, brygge og båt. Testkarrieren bruker egen lagringsnøkkel.
