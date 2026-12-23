# Cup, utslagsløp og felles rekorder

Cupen spiller alle tre baner, med valgt bane først. Bilfarger, poengoppsett og CPU-førernes grunnverdier beholdes gjennom cupen. Poeng: 10, 8, 6, 5, 4, 3, 2, 1. Lik poengsum avgjøres av antall seire, deretter plassering i siste løp. Omkamp etter finalen starter en ny cup.

I utslagsløp fjernes siste aktive bil hver gang lederen fullfører en ny runde. Utslåtte biler tegnes ikke og deltar ikke lenger i kollisjoner. Siste gjenværende bil vinner.

Tidskjøring er solo, med vanlig bilvalg og nøyaktig tre poeng. Beste hele runde lagres lokalt og kan deles med et valgt navn. Hver bane har egen Supabase-tavle (`tt-circle-v1`, `tt-eight-v1`, `tt-twist-v1`). Måling bruker simuleringstid og inkluderer ikke pauser. Tavlen lagrer heltallskoden `3600000 - rundetid_i_millisekunder`, slik at den eksisterende best-only-triggeren også beskytter raskeste tid. Gyldig intervall er 5–600 sekunder. Ved vesentlig endring i fysikk eller bane må regelversjonen økes. Dette er klientrapporterte hobbyrekorder, ikke serververifisert konkurranse.

Fiskespillets tavle for dagsomsetning beholdes. En separat tavle `fiskespill/reputation` viser høyeste rykte (1–100). En setter registrerer økningene i `stats.bestReputation`, og en lokal livstidsrekord bevares gjennom nye karrierer. Eksisterende lagringer starter med høyeste kjente verdi: nåværende rykte eller tidligere lagret ryktetopp; tapte historiske topper kan ikke rekonstrueres. Karriere med utviklermodus kan ikke sende rekorder. Aktivering av gratis utvikleroppgraderinger merkes permanent i karrieren. Etter første deling fra fiskespillets eget rekordpanel synkes nye ryktetopper automatisk hvert 15. sekund når spillet er åpent og nettet fungerer.

Begge spill bruker samme eksisterende Supabase-prosjekt, anonym innlogging og den offentlige publishable-nøkkelen. Eksisterende RLS og best-only-trigger beholdes. Ingen service_role-nøkler brukes. `racing-time-and-reputation.sql` dokumenterer den anvendte migreringen. Databasetesten oppretter en midlertidig testidentitet i en transaksjon og verifiserer eierskap, offentlige tavlelesninger og best-only-oppdateringer før rollback. Ingen testrekorder blir stående.

Tester: `node racingspill/modes.test.mjs`, `node racingspill/simulation.test.mjs`, `node racingspill/input.test.mjs`, `node fiskespill/tests/reputation-record.test.cjs`. Eksisterende fiskespilltest kjøres fra fiskespillmappen: `node tests/gameplay.test.js`.
