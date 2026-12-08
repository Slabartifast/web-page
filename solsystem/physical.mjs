// NASA NSSDCA Planetary Fact Sheet (checked 2026-12-08).
// mass in kg, rotation and solar day in hours, density kg/m³, escape speed km/s.
// Moon counts: JPL's IAU-recognized catalogue, checked 2026-12-08.
export const checked='8. desember 2026';
const rows={
 mercury:[.330e24,1407.6,4222.6,167,5429,4.3,0,false],
 venus:[4.87e24,-5832.5,2802,464,5243,10.4,0,false],
 earth:[5.97e24,23.9,24,15,5514,11.2,1,false],
 moon:[.073e24,655.7,708.7,-20,3340,2.4,0,false],
 mars:[.642e24,24.6,24.7,-65,3934,5,2,false],
 jupiter:[1898e24,9.9,9.9,-110,1326,59.5,115,true],
 saturn:[568e24,10.7,10.7,-140,687,35.5,293,true],
 uranus:[86.8e24,-17.2,17.2,-195,1270,21.3,29,true],
 neptune:[102e24,16.1,16.1,-200,1638,23.5,16,true],
 pluto:[.013e24,-153.3,153.3,-225,1850,1.2,5,false]
};
export const physical=Object.fromEntries(Object.entries(rows).map(([id,[mass,rotation,day,temperature,density,escape,moonCount,rings]])=>[id,{mass,rotation,day,temperature,density,escape,moonCount,rings}]));
export const metricsNote='Temperatur er en avrundet referanseverdi, ikke dagens vær eller temperatur overalt. For kjempeplanetene gjelder den atmosfæren ved omtrent 1 bars trykk, ikke en fast overflate. Rotasjonstid måles mot stjernene; soldøgn er tiden fra én lokal middag til den neste. Retrograd rotasjon vises med tekst. Måneantall gjelder JPLs IAU-anerkjente katalog, kontrollert '+checked+'. Kataloger kan avvike og nye måner kan komme til. «Ikke oppgitt» betyr at denne datasamlingen ikke har en kontrollert verdi, ikke at verdien er null.';
